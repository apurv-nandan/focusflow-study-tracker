import React, { useEffect, useMemo, useState } from 'react';
import {
  FiCheck,
  FiEdit3,
  FiEye,
  FiFileText,
  FiPlus,
  FiSearch,
  FiTag,
  FiTrash2,
  FiX,
} from 'react-icons/fi';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, LoadingState } from '@/components/StateFeedback';
import { useStudyData } from '@/context/StudyDataContext';
import { StudyNote } from '@/types';
import { MarkdownPreview } from '@/utils/markdown';

interface NoteDraft {
  noteId: string;
  title: string;
  content: string;
  tags: string[];
}

const NotesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isLoading, notes, saveNote, deleteNote } = useStudyData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [viewMode, setViewMode] = useState<'split' | 'edit' | 'preview'>('split');

  const [draft, setDraft] = useState<NoteDraft | null>(null);
  const [tagInput, setTagInput] = useState('');
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  useEffect(() => {
    const requestedId = searchParams.get('noteId');
    if (requestedId && notes.some((n) => n.id === requestedId)) {
      setSelectedId(requestedId);
      setSearchParams({}, { replace: true });
    } else if (!selectedId && notes.length > 0) {
      setSelectedId(notes[0].id);
    }
  }, [notes, searchParams, selectedId, setSearchParams]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId]
  );

  // Sync draft immediately when active note switches
  useEffect(() => {
    if (!activeNote) {
      setDraft(null);
      setSaveState('saved');
      return;
    }
    setDraft((prev) => {
      if (prev && prev.noteId === activeNote.id) return prev;
      setSaveState('saved');
      return {
        noteId: activeNote.id,
        title: activeNote.title,
        content: activeNote.content,
        tags: activeNote.tags,
      };
    });
  }, [activeNote]);

  // Debounced autosave guarded by draft.noteId === activeNote.id, flushed on switch/unmount
  useEffect(() => {
    if (!activeNote || !draft || draft.noteId !== activeNote.id) return;
    if (
      draft.title === activeNote.title &&
      draft.content === activeNote.content &&
      JSON.stringify(draft.tags) === JSON.stringify(activeNote.tags)
    ) {
      setSaveState('saved');
      return;
    }

    setSaveState('saving');
    let flushed = false;
    const flushSave = () => {
      if (flushed) return;
      flushed = true;
      void saveNote({
        ...activeNote,
        title: draft.title,
        content: draft.content,
        tags: draft.tags,
      }).then(() => setSaveState('saved'));
    };

    const timer = window.setTimeout(flushSave, 450);
    return () => {
      window.clearTimeout(timer);
      flushSave();
    };
  }, [activeNote, draft, saveNote]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => n.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      const matchesTag = !tagFilter || n.tags.includes(tagFilter);
      const matchesQuery =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q));
      return matchesTag && matchesQuery;
    });
  }, [notes, search, tagFilter]);

  if (isLoading) return <LoadingState />;

  const handleCreateNote = async () => {
    const now = new Date().toISOString();
    const note: StudyNote = {
      id: crypto.randomUUID(),
      title: 'Untitled Study Note',
      content: '# New Note\n\nStart writing in **Markdown**...',
      tags: [],
      createdAt: now,
      updatedAt: now,
    };
    await saveNote(note);
    setSelectedId(note.id);
    setDraft({
      noteId: note.id,
      title: note.title,
      content: note.content,
      tags: note.tags,
    });
    setSaveState('saved');
  };

  const currentTitle =
    draft && activeNote && draft.noteId === activeNote.id ? draft.title : (activeNote?.title ?? '');
  const currentContent =
    draft && activeNote && draft.noteId === activeNote.id
      ? draft.content
      : (activeNote?.content ?? '');
  const currentTags =
    draft && activeNote && draft.noteId === activeNote.id ? draft.tags : (activeNote?.tags ?? []);

  const updateDraft = (updates: Partial<Omit<NoteDraft, 'noteId'>>) => {
    if (!activeNote) return;
    setDraft({
      noteId: activeNote.id,
      title: updates.title ?? currentTitle,
      content: updates.content ?? currentContent,
      tags: updates.tags ?? currentTags,
    });
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tagInput.trim();
    if (!clean || currentTags.includes(clean)) return;
    updateDraft({ tags: [...currentTags, clean] });
    setTagInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="bl-badge mb-1.5">Blue Lock // Tactical Playbook</span>
          <h1 className="font-display text-2xl font-bold tracking-wide text-slate-900 uppercase dark:text-white">
            Study Notes
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Markdown-supported notes with instant tags, search, and automatic saving.
          </p>
        </div>
        <button type="button" onClick={() => void handleCreateNote()} className="apple-btn-primary">
          <FiPlus className="h-4 w-4" />
          New Note
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="space-y-3 lg:col-span-4">
          <div className="apple-card flex items-center gap-2 px-3.5 py-2.5">
            <FiSearch className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTagFilter('')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  tagFilter === ''
                    ? 'bg-accent text-white'
                    : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                All
              </button>
              {allTags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTagFilter(tagFilter === t ? '' : t)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    tagFilter === t
                      ? 'bg-accent text-white'
                      : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  #{t}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2">
            {filteredNotes.map((n) => (
              <div
                key={n.id}
                onClick={() => setSelectedId(n.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setSelectedId(n.id);
                }}
                className={`apple-card cursor-pointer p-4 transition ${
                  n.id === selectedId
                    ? 'border-accent ring-2 ring-accent/20'
                    : 'hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {n.title || 'Untitled Note'}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void deleteNote(n.id);
                      if (selectedId === n.id) setSelectedId(null);
                    }}
                    aria-label="Delete note"
                    className="rounded p-1 text-slate-400 hover:text-rose-500"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  {n.content.replace(/[#>*`-]/g, '').trim() || 'Empty note'}
                </p>
                {n.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {n.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </aside>

        <section className="lg:col-span-8">
          {!activeNote ? (
            <EmptyState
              icon={<FiFileText className="h-6 w-6" />}
              title="No note selected"
              description="Select a note on the left or create a new Markdown study note."
              action={
                <button
                  type="button"
                  onClick={() => void handleCreateNote()}
                  className="apple-btn-primary"
                >
                  Create First Note
                </button>
              }
            />
          ) : (
            <div className="apple-card flex flex-col p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <input
                  type="text"
                  value={currentTitle}
                  onChange={(e) => updateDraft({ title: e.target.value })}
                  placeholder="Note title..."
                  className="flex-1 bg-transparent text-lg font-semibold text-slate-900 outline-none dark:text-white"
                />

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                    <FiCheck className="h-3.5 w-3.5 text-emerald-500" />
                    {saveState === 'saving' ? 'Saving...' : 'Autosaved'}
                  </span>
                  <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setViewMode('edit')}
                      className={`rounded-lg px-2.5 py-1 ${
                        viewMode === 'edit' ? 'bg-white shadow-sm dark:bg-slate-900' : ''
                      }`}
                    >
                      <FiEdit3 className="inline h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('split')}
                      className={`hidden rounded-lg px-2.5 py-1 sm:inline-block ${
                        viewMode === 'split' ? 'bg-white shadow-sm dark:bg-slate-900' : ''
                      }`}
                    >
                      Split
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('preview')}
                      className={`rounded-lg px-2.5 py-1 ${
                        viewMode === 'preview' ? 'bg-white shadow-sm dark:bg-slate-900' : ''
                      }`}
                    >
                      <FiEye className="inline h-3.5 w-3.5" /> Preview
                    </button>
                  </div>
                </div>
              </div>

              <div className="my-3 flex flex-wrap items-center gap-2">
                <FiTag className="h-3.5 w-3.5 text-slate-400" />
                {currentTags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => updateDraft({ tags: currentTags.filter((x) => x !== t) })}
                      aria-label={`Remove tag ${t}`}
                    >
                      <FiX className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <form onSubmit={handleAddTag} className="inline-flex items-center gap-1">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="+ add tag"
                    className="w-24 bg-transparent text-xs text-slate-600 placeholder-slate-400 outline-none dark:text-slate-300"
                  />
                </form>
              </div>

              <div
                className={`mt-2 grid gap-4 ${
                  viewMode === 'split' ? 'md:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {viewMode !== 'preview' && (
                  <textarea
                    rows={16}
                    value={currentContent}
                    onChange={(e) => updateDraft({ content: e.target.value })}
                    placeholder="Write Markdown notes (# Heading, **bold**, `code`, - list)..."
                    className="apple-input min-h-[360px] resize-y font-mono text-xs leading-relaxed"
                  />
                )}
                {viewMode !== 'edit' && (
                  <div className="min-h-[360px] rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30">
                    <MarkdownPreview content={currentContent} />
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default NotesPage;
