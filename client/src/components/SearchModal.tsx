import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FiBookOpen, FiCalendar, FiClock, FiFileText, FiSearch, FiX } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useStudyData } from '@/context/StudyDataContext';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  to: string;
  icon: React.ReactNode;
}

export const SearchModal: React.FC<SearchModalProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { subjects, tasks, notes, sessions } = useStudyData();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const items: SearchResult[] = [];

    subjects.forEach((sub) => {
      if (!q || sub.name.toLowerCase().includes(q)) {
        items.push({
          id: `sub-${sub.id}`,
          title: sub.name,
          subtitle: `${sub.topics.length} topics`,
          category: 'Subject',
          to: `/syllabus?q=${encodeURIComponent(sub.name)}`,
          icon: <FiBookOpen className="h-4 w-4" />,
        });
      }
      sub.topics.forEach((topic) => {
        if (q && topic.title.toLowerCase().includes(q)) {
          items.push({
            id: `top-${topic.id}`,
            title: topic.title,
            subtitle: `Topic in ${sub.name}`,
            category: 'Topic',
            to: `/syllabus?q=${encodeURIComponent(topic.title)}`,
            icon: <FiBookOpen className="h-4 w-4" />,
          });
        }
      });
    });

    tasks.forEach((task) => {
      if (!q || task.title.toLowerCase().includes(q)) {
        items.push({
          id: `task-${task.id}`,
          title: task.title,
          subtitle: `${task.priority.toUpperCase()} · ${task.estimatedMinutes}m`,
          category: 'Planner',
          to: `/planner?date=${encodeURIComponent(task.date)}&taskId=${encodeURIComponent(task.id)}`,
          icon: <FiCalendar className="h-4 w-4" />,
        });
      }
    });

    notes.forEach((note) => {
      if (
        !q ||
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        items.push({
          id: `note-${note.id}`,
          title: note.title || 'Untitled Note',
          subtitle: note.tags.join(', ') || 'Markdown note',
          category: 'Notes',
          to: `/notes?noteId=${encodeURIComponent(note.id)}`,
          icon: <FiFileText className="h-4 w-4" />,
        });
      }
    });

    if (q) {
      sessions.forEach((ses) => {
        if (
          ses.subjectName.toLowerCase().includes(q) ||
          ses.topicName.toLowerCase().includes(q) ||
          ses.notes.toLowerCase().includes(q)
        ) {
          items.push({
            id: `ses-${ses.id}`,
            title: `${ses.subjectName} — ${ses.topicName}`,
            subtitle: `${ses.date} · ${ses.durationMinutes}m`,
            category: 'History',
            to: `/history?q=${encodeURIComponent(ses.topicName)}`,
            icon: <FiClock className="h-4 w-4" />,
          });
        }
      });
    }

    return items.slice(0, 12);
  }, [notes, query, sessions, subjects, tasks]);

  const handleSelect = (to: string) => {
    navigate(to);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 p-4 pt-20 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            role="dialog"
            aria-modal="true"
            aria-label="Global study search"
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft-lg dark:border-slate-700 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
              <FiSearch className="h-4 w-4 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search subjects, topics, tasks, notes, sessions..."
                className="flex-1 bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none dark:text-white"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <FiX className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">
                  No matching study items found.
                </p>
              ) : (
                results.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.to)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800/80"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                        {item.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="ml-3 shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {item.category}
                    </span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
