import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FiBookOpen,
  FiCheck,
  FiChevronDown,
  FiChevronRight,
  FiEdit2,
  FiMenu,
  FiPlus,
  FiSearch,
  FiTrash2,
} from 'react-icons/fi';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, LoadingState } from '@/components/StateFeedback';
import { useStudyData } from '@/context/StudyDataContext';
import { Subject, Subtopic, Topic } from '@/types';
import { ACCENT_COLORS, calculateSubjectProgress } from '@/utils/constants';

const SyllabusPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isLoading, subjects, saveSubject, saveAllSubjects, deleteSubject } = useStudyData();
  const [search, setSearch] = useState('');

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setSearch(qParam);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});

  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState<string>(ACCENT_COLORS[0].hex);
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [subjectSuccess, setSubjectSuccess] = useState<string | null>(null);
  const subjectInputRef = useRef<HTMLInputElement>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);
  const [newTopicTitleBySubject, setNewTopicTitleBySubject] = useState<Record<string, string>>({});
  const [newSubtopicTitleByTopic, setNewSubtopicTitleByTopic] = useState<Record<string, string>>(
    {}
  );

  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editingSubjectName, setEditingSubjectName] = useState('');
  const [draggedSubjectId, setDraggedSubjectId] = useState<string | null>(null);
  const [draggedTopic, setDraggedTopic] = useState<{ subjectId: string; topicId: string } | null>(
    null
  );

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subjects;
    return subjects
      .map((sub) => {
        const subMatches = sub.name.toLowerCase().includes(q);
        const matchingTopics = sub.topics.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.subtopics.some((st) => st.title.toLowerCase().includes(q))
        );
        if (subMatches) return sub;
        if (matchingTopics.length > 0) return { ...sub, topics: matchingTopics };
        return null;
      })
      .filter((s): s is Subject => s !== null);
  }, [search, subjects]);

  const overallProgress = useMemo(() => {
    let total = 0;
    let completed = 0;
    subjects.forEach((sub) => {
      const prog = calculateSubjectProgress(sub);
      total += prog.total;
      completed += prog.completed;
    });
    return total === 0 ? 0 : Math.round((completed / total) * 100);
  }, [subjects]);

  if (isLoading) return <LoadingState />;

  const isSubjectExpanded = (id: string) => expandedSubjects[id] ?? true;
  const isTopicExpanded = (id: string) => expandedTopics[id] ?? true;

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSubjectName.trim();
    if (!trimmed) {
      setSubjectError('Please enter a subject name first (e.g. System Design).');
      setSubjectSuccess(null);
      subjectInputRef.current?.focus();
      return;
    }
    setSubjectError(null);
    const now = new Date().toISOString();
    const subject: Subject = {
      id: crypto.randomUUID(),
      name: trimmed,
      color: newSubjectColor,
      order: subjects.length,
      topics: [],
      createdAt: now,
      updatedAt: now,
    };
    await saveSubject(subject, true);
    setNewSubjectName('');
    setSearch('');
    setSubjectSuccess(`Added "${trimmed}" to your syllabus.`);
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setSubjectSuccess(null), 3000);
  };

  const getOriginalSubject = (subject: Subject): Subject =>
    subjects.find((s) => s.id === subject.id) ?? subject;

  const handleAddTopic = async (filteredOrFullSubject: Subject) => {
    const subject = getOriginalSubject(filteredOrFullSubject);
    const title = (newTopicTitleBySubject[subject.id] ?? '').trim();
    if (!title) return;
    const nextTopic: Topic = {
      id: crypto.randomUUID(),
      title,
      completed: false,
      order: subject.topics.length,
      subtopics: [],
    };
    await saveSubject({ ...subject, topics: [...subject.topics, nextTopic] });
    setNewTopicTitleBySubject((prev) => ({ ...prev, [subject.id]: '' }));
  };

  const handleAddSubtopic = async (filteredOrFullSubject: Subject, topicId: string) => {
    const subject = getOriginalSubject(filteredOrFullSubject);
    const title = (newSubtopicTitleByTopic[topicId] ?? '').trim();
    if (!title) return;
    const updatedTopics = subject.topics.map((t) => {
      if (t.id !== topicId) return t;
      const nextSt: Subtopic = {
        id: crypto.randomUUID(),
        title,
        completed: false,
        order: t.subtopics.length,
      };
      return { ...t, completed: false, subtopics: [...t.subtopics, nextSt] };
    });
    await saveSubject({ ...subject, topics: updatedTopics });
    setNewSubtopicTitleByTopic((prev) => ({ ...prev, [topicId]: '' }));
  };

  const toggleTopic = async (filteredOrFullSubject: Subject, topicId: string) => {
    const subject = getOriginalSubject(filteredOrFullSubject);
    const updatedTopics = subject.topics.map((t) => {
      if (t.id !== topicId) return t;
      const nextCompleted = !t.completed;
      return {
        ...t,
        completed: nextCompleted,
        subtopics: t.subtopics.map((st) => ({ ...st, completed: nextCompleted })),
      };
    });
    await saveSubject({ ...subject, topics: updatedTopics });
  };

  const toggleSubtopic = async (
    filteredOrFullSubject: Subject,
    topicId: string,
    subtopicId: string
  ) => {
    const subject = getOriginalSubject(filteredOrFullSubject);
    const updatedTopics = subject.topics.map((t) => {
      if (t.id !== topicId) return t;
      const nextSubtopics = t.subtopics.map((st) =>
        st.id === subtopicId ? { ...st, completed: !st.completed } : st
      );
      const allDone = nextSubtopics.length > 0 && nextSubtopics.every((st) => st.completed);
      return { ...t, completed: allDone, subtopics: nextSubtopics };
    });
    await saveSubject({ ...subject, topics: updatedTopics });
  };

  const deleteTopic = async (filteredOrFullSubject: Subject, topicId: string) => {
    const subject = getOriginalSubject(filteredOrFullSubject);
    await saveSubject({
      ...subject,
      topics: subject.topics.filter((t) => t.id !== topicId),
    });
  };

  const deleteSubtopic = async (
    filteredOrFullSubject: Subject,
    topicId: string,
    subtopicId: string
  ) => {
    const subject = getOriginalSubject(filteredOrFullSubject);
    const updatedTopics = subject.topics.map((t) => {
      if (t.id !== topicId) return t;
      const nextSubtopics = t.subtopics.filter((st) => st.id !== subtopicId);
      const allDone = nextSubtopics.length > 0 && nextSubtopics.every((st) => st.completed);
      return { ...t, completed: allDone, subtopics: nextSubtopics };
    });
    await saveSubject({ ...subject, topics: updatedTopics });
  };

  const handleSubjectDrop = async (targetSubjectId: string) => {
    if (!draggedSubjectId || draggedSubjectId === targetSubjectId) return;
    const list = [...subjects];
    const fromIdx = list.findIndex((s) => s.id === draggedSubjectId);
    const toIdx = list.findIndex((s) => s.id === targetSubjectId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    const reordered = list.map((s, idx) => ({ ...s, order: idx }));
    setDraggedSubjectId(null);
    await saveAllSubjects(reordered);
  };

  const handleTopicDrop = async (filteredOrFullSubject: Subject, targetTopicId: string) => {
    const subject = getOriginalSubject(filteredOrFullSubject);
    if (
      !draggedTopic ||
      draggedTopic.subjectId !== subject.id ||
      draggedTopic.topicId === targetTopicId
    ) {
      return;
    }
    const list = [...subject.topics];
    const fromIdx = list.findIndex((t) => t.id === draggedTopic.topicId);
    const toIdx = list.findIndex((t) => t.id === targetTopicId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    const reorderedTopics = list.map((t, idx) => ({ ...t, order: idx }));
    setDraggedTopic(null);
    await saveSubject({ ...subject, topics: reorderedTopics });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="bl-badge mb-1.5">Blue Lock // Weapon Arsenal</span>
          <h1 className="font-display text-2xl font-bold tracking-wide text-slate-900 uppercase dark:text-white">
            Topic & Syllabus Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Organize subjects, topics, and subtopics. Drag handles to reorder.
          </p>
        </div>
        <div className="apple-card flex items-center gap-3 px-4 py-2.5">
          <img
            src="/images/bluelock/bachira.png"
            alt="Meguru Bachira"
            className="h-10 w-10 shrink-0 rounded-xl border border-amber-400/40 bg-[#07112B] object-cover object-top"
          />
          <div>
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Overall Syllabus · #8 Bachira
            </span>
            <span className="font-display text-sm font-bold text-accent">{overallProgress}%</span>
          </div>
        </div>
      </div>

      {/* Add Subject + Search */}
      <div className="grid gap-4 lg:grid-cols-5">
        <form
          onSubmit={handleAddSubject}
          className="apple-card flex flex-col gap-2 p-4 lg:col-span-3"
        >
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={subjectInputRef}
              type="text"
              value={newSubjectName}
              onChange={(e) => {
                setNewSubjectName(e.target.value);
                if (subjectError) setSubjectError(null);
              }}
              placeholder="New subject (e.g. System Design, DBMS)..."
              aria-label="New subject name"
              className={`apple-input w-auto min-w-[180px] flex-1 ${
                subjectError ? 'border-rose-400 ring-2 ring-rose-500/20' : ''
              }`}
            />
            <input
              type="color"
              aria-label="Subject color"
              value={newSubjectColor}
              onChange={(e) => setNewSubjectColor(e.target.value)}
              className="h-10 w-10 shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-transparent p-1 dark:border-slate-700"
            />
            <button type="submit" className="apple-btn-primary shrink-0">
              <FiPlus className="h-4 w-4" />
              Add Subject
            </button>
          </div>
          {subjectError && (
            <p role="alert" className="text-xs font-medium text-rose-500">
              {subjectError}
            </p>
          )}
          {subjectSuccess && (
            <p role="status" className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {subjectSuccess}
            </p>
          )}
        </form>

        <div className="apple-card flex items-center gap-2.5 px-4 py-2.5 lg:col-span-2">
          <FiSearch className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter subjects or topics..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none dark:text-white"
          />
        </div>
      </div>

      {/* Subjects List */}
      {filteredSubjects.length === 0 ? (
        <EmptyState
          icon={<FiBookOpen className="h-6 w-6" />}
          title="No subjects found"
          description="Add a subject above or adjust your search query to start tracking your syllabus."
        />
      ) : (
        <div className="space-y-4">
          {filteredSubjects.map((subject) => {
            const prog = calculateSubjectProgress(subject);
            const expanded = isSubjectExpanded(subject.id);

            return (
              <motion.section
                key={subject.id}
                layout
                draggable
                onDragStart={() => setDraggedSubjectId(subject.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => void handleSubjectDrop(subject.id)}
                className="apple-card overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800/80">
                  <div className="flex items-center gap-3">
                    <span
                      className="cursor-grab text-slate-400 hover:text-slate-600"
                      title="Drag to reorder subject"
                    >
                      <FiMenu className="h-4 w-4" />
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSubjects((prev) => ({
                          ...prev,
                          [subject.id]: !expanded,
                        }))
                      }
                      aria-label={expanded ? 'Collapse subject' : 'Expand subject'}
                      className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {expanded ? (
                        <FiChevronDown className="h-4 w-4" />
                      ) : (
                        <FiChevronRight className="h-4 w-4" />
                      )}
                    </button>
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: subject.color }}
                    />
                    {editingSubjectId === subject.id ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (editingSubjectName.trim()) {
                            const original = getOriginalSubject(subject);
                            await saveSubject({ ...original, name: editingSubjectName.trim() });
                          }
                          setEditingSubjectId(null);
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={editingSubjectName}
                          onChange={(e) => setEditingSubjectName(e.target.value)}
                          className="apple-input py-1"
                          autoFocus
                        />
                        <button type="submit" className="apple-btn-primary py-1 text-xs">
                          Save
                        </button>
                      </form>
                    ) : (
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        {subject.name}
                      </h2>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2.5">
                      <div className="h-2.5 w-28 overflow-hidden rounded-full bg-slate-200/80 sm:w-36 dark:bg-slate-800">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${prog.percent}%` }}
                          transition={{ duration: 0.45, ease: 'easeOut' }}
                          className="h-full rounded-full"
                          style={{
                            backgroundColor: subject.color,
                            boxShadow: prog.percent > 0 ? `0 0 12px ${subject.color}99` : undefined,
                          }}
                        />
                      </div>
                      <span
                        className={`min-w-[44px] text-right font-mono text-xs font-semibold ${
                          prog.percent === 100
                            ? 'text-cyan-500 dark:text-cyan-300'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {prog.percent}%
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubjectId(subject.id);
                        setEditingSubjectName(subject.name);
                      }}
                      aria-label={`Edit ${subject.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <FiEdit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteSubject(subject.id)}
                      aria-label={`Delete ${subject.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"
                    >
                      <FiTrash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-3 p-5"
                    >
                      {subject.topics.map((topic) => {
                        const topicExp = isTopicExpanded(topic.id);
                        return (
                          <div
                            key={topic.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDraggedTopic({ subjectId: subject.id, topicId: topic.id });
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.stopPropagation();
                              void handleTopicDrop(subject, topic.id);
                            }}
                            className={`rounded-xl border p-3.5 transition-all duration-200 ${
                              topic.completed
                                ? 'border-cyan-400/45 bg-cyan-500/5 shadow-[0_0_18px_-6px_rgba(0,229,255,0.45)] dark:bg-cyan-400/[0.06]'
                                : 'border-slate-200/70 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/35'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span className="cursor-grab text-slate-400">
                                  <FiMenu className="h-3.5 w-3.5" />
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedTopics((prev) => ({
                                      ...prev,
                                      [topic.id]: !topicExp,
                                    }))
                                  }
                                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                >
                                  {topicExp ? (
                                    <FiChevronDown className="h-4 w-4" />
                                  ) : (
                                    <FiChevronRight className="h-4 w-4" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void toggleTopic(subject, topic.id)}
                                  className={`flex h-5 w-5 items-center justify-center rounded-md border transition ${
                                    topic.completed
                                      ? 'border-cyan-400 bg-accent text-white shadow-[0_0_12px_rgba(0,229,255,0.65)]'
                                      : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                                  }`}
                                >
                                  {topic.completed && <FiCheck className="h-3.5 w-3.5" />}
                                </button>
                                <span
                                  className={`text-sm font-medium ${
                                    topic.completed
                                      ? 'text-slate-400 line-through'
                                      : 'text-slate-800 dark:text-slate-100'
                                  }`}
                                >
                                  {topic.title}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => void deleteTopic(subject, topic.id)}
                                aria-label={`Delete topic ${topic.title}`}
                                className="rounded p-1 text-slate-400 hover:text-rose-500"
                              >
                                <FiTrash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {topicExp && (
                              <div className="mt-3 space-y-2 pl-9">
                                {topic.subtopics.map((st) => (
                                  <div
                                    key={st.id}
                                    className="flex items-center justify-between gap-2 text-sm"
                                  >
                                    <label className="flex cursor-pointer items-center gap-2.5">
                                      <input
                                        type="checkbox"
                                        checked={st.completed}
                                        onChange={() =>
                                          void toggleSubtopic(subject, topic.id, st.id)
                                        }
                                        className="h-4 w-4 rounded accent-accent"
                                      />
                                      <span
                                        className={
                                          st.completed
                                            ? 'text-slate-400 line-through'
                                            : 'text-slate-700 dark:text-slate-300'
                                        }
                                      >
                                        {st.title}
                                      </span>
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => void deleteSubtopic(subject, topic.id, st.id)}
                                      aria-label={`Delete subtopic ${st.title}`}
                                      className="rounded p-1 text-slate-400 hover:text-rose-500"
                                    >
                                      <FiTrash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                ))}

                                <div className="flex items-center gap-2 pt-1">
                                  <input
                                    type="text"
                                    value={newSubtopicTitleByTopic[topic.id] ?? ''}
                                    onChange={(e) =>
                                      setNewSubtopicTitleByTopic((prev) => ({
                                        ...prev,
                                        [topic.id]: e.target.value,
                                      }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        void handleAddSubtopic(subject, topic.id);
                                      }
                                    }}
                                    placeholder="Add subtopic..."
                                    className="apple-input py-1.5 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => void handleAddSubtopic(subject, topic.id)}
                                    className="apple-btn-secondary py-1.5 text-xs"
                                  >
                                    <FiPlus className="h-3.5 w-3.5" />
                                    Add
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={newTopicTitleBySubject[subject.id] ?? ''}
                          onChange={(e) =>
                            setNewTopicTitleBySubject((prev) => ({
                              ...prev,
                              [subject.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleAddTopic(subject);
                            }
                          }}
                          placeholder={`Add topic to ${subject.name}...`}
                          className="apple-input"
                        />
                        <button
                          type="button"
                          onClick={() => void handleAddTopic(subject)}
                          className="apple-btn-secondary shrink-0"
                        >
                          <FiPlus className="h-4 w-4" />
                          Add Topic
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SyllabusPage;
