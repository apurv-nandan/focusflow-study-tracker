import React, { useEffect, useMemo, useState } from 'react';
import { FiClock, FiSearch, FiTrash2 } from 'react-icons/fi';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, LoadingState } from '@/components/StateFeedback';
import { useStudyData } from '@/context/StudyDataContext';
import { formatMinutesHuman } from '@/utils/constants';

const HistoryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isLoading, sessions, updateSession, deleteSession } = useStudyData();
  const [search, setSearch] = useState('');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setSearch(qParam);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.subjectName.toLowerCase().includes(q) ||
        s.topicName.toLowerCase().includes(q) ||
        s.notes.toLowerCase().includes(q) ||
        s.date.includes(q)
    );
  }, [search, sessions]);

  const totalFocusMinutes = useMemo(
    () =>
      filtered.filter((s) => s.mode === 'pomodoro').reduce((acc, s) => acc + s.durationMinutes, 0),
    [filtered]
  );

  if (isLoading) return <LoadingState />;

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="bl-badge mb-1.5">Blue Lock // Match Archive</span>
          <h1 className="font-display text-2xl font-bold tracking-wide text-slate-900 uppercase dark:text-white">
            Session History
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Permanently stored in IndexedDB across refreshes.
          </p>
        </div>

        <div className="apple-card flex items-center gap-3 px-4 py-2.5 text-sm">
          <span className="text-slate-500 dark:text-slate-400">Filtered Focus:</span>
          <span className="font-semibold text-accent">{formatMinutesHuman(totalFocusMinutes)}</span>
        </div>
      </div>

      <div className="apple-card flex items-center gap-2.5 px-4 py-3">
        <FiSearch className="h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by subject, topic, date (YYYY-MM-DD), or notes..."
          className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 outline-none dark:text-white"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FiClock className="h-6 w-6" />}
          title="No sessions recorded"
          description="Complete a Pomodoro session and it will appear here permanently."
        />
      ) : (
        <div className="apple-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Time</th>
                  <th className="px-5 py-3.5">Duration</th>
                  <th className="px-5 py-3.5">Subject & Topic</th>
                  <th className="px-5 py-3.5">Notes</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.map((ses) => (
                  <tr
                    key={ses.id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {ses.date}
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                      {formatTime(ses.startTime)} – {formatTime(ses.endTime)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent">
                        {ses.durationMinutes} min
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900 dark:text-white">
                        {ses.subjectName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{ses.topicName}</p>
                    </td>
                    <td className="max-w-xs px-5 py-4">
                      {editingNotesId === ses.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={notesDraft}
                            onChange={(e) => setNotesDraft(e.target.value)}
                            className="apple-input py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await updateSession(ses.id, { notes: notesDraft });
                              setEditingNotesId(null);
                            }}
                            className="apple-btn-primary py-1 text-xs"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNotesId(ses.id);
                            setNotesDraft(ses.notes);
                          }}
                          className="text-left text-xs text-slate-600 hover:text-accent dark:text-slate-300"
                        >
                          {ses.notes || 'Click to add note...'}
                        </button>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteSession(ses.id)}
                        aria-label="Delete session"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"
                      >
                        <FiTrash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryPage;
