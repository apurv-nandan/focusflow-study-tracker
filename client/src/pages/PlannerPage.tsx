import { motion } from 'framer-motion';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FiCalendar, FiCheckCircle, FiClock, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, LoadingState } from '@/components/StateFeedback';
import { useStudyData } from '@/context/StudyDataContext';
import { StudyTask, TaskPriority, TaskStatus } from '@/types';
import { formatMinutesHuman, toLocalDateKey } from '@/utils/constants';

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  high: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  medium: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  low: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
};

const STATUS_STYLES: Record<TaskStatus, string> = {
  pending: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  completed: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  missed: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
};

const PlannerPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isLoading, tasks, subjects, saveTask, deleteTask } = useStudyData();
  const titleInputRef = useRef<HTMLInputElement>(null);

  const [selectedDate, setSelectedDate] = useState(toLocalDateKey());
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [priority, setPriority] = useState<TaskPriority>('medium');

  useEffect(() => {
    const dateParam = searchParams.get('date');
    const taskIdParam = searchParams.get('taskId');
    const isNew = searchParams.get('new') === '1';

    if (dateParam) {
      setSelectedDate(dateParam);
    }
    if (taskIdParam) {
      setHighlightedTaskId(taskIdParam);
    }
    if (isNew) {
      titleInputRef.current?.focus();
    }
    if (dateParam || taskIdParam || isNew) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.date === selectedDate),
    [selectedDate, tasks]
  );

  const progress = useMemo(() => {
    const total = dayTasks.length;
    const completed = dayTasks.filter((t) => t.status === 'completed').length;
    const plannedMinutes = dayTasks.reduce((acc, t) => acc + t.estimatedMinutes, 0);
    const completedMinutes = dayTasks
      .filter((t) => t.status === 'completed')
      .reduce((acc, t) => acc + t.estimatedMinutes, 0);
    return {
      total,
      completed,
      percent: total === 0 ? 0 : Math.round((completed / total) * 100),
      plannedMinutes,
      completedMinutes,
    };
  }, [dayTasks]);

  if (isLoading) return <LoadingState />;

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    const task: StudyTask = {
      id: crypto.randomUUID(),
      date: selectedDate || toLocalDateKey(),
      title: trimmed,
      subjectName: subjectName || undefined,
      estimatedMinutes: Math.max(5, Number(estimatedMinutes) || 25),
      priority,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    await saveTask(task);
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="bl-badge mb-1.5">Blue Lock // Training Drills</span>
          <h1 className="font-display text-2xl font-bold tracking-wide text-slate-900 uppercase dark:text-white">
            Daily Study Planner
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Plan focused deliverables with time estimates and priority levels.
          </p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value || toLocalDateKey())}
          className="apple-input w-auto"
        />
      </div>

      {/* Progress Summary */}
      <div className="apple-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <FiCheckCircle className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {progress.completed} of {progress.total} tasks completed ({progress.percent}%)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatMinutesHuman(progress.completedMinutes)} done of{' '}
                {formatMinutesHuman(progress.plannedMinutes)} planned
              </p>
            </div>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 sm:w-64 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Add Task Form */}
      <form onSubmit={handleAddTask} className="apple-card grid gap-3 p-4 md:grid-cols-12">
        <input
          ref={titleInputRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a study task (Ctrl+N)..."
          className="apple-input md:col-span-5"
        />
        <select
          value={subjectName}
          onChange={(e) => setSubjectName(e.target.value)}
          className="apple-input md:col-span-2"
        >
          <option value="">General</option>
          {subjects.map((sub) => (
            <option key={sub.id} value={sub.name}>
              {sub.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={5}
          max={480}
          value={estimatedMinutes}
          onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
          aria-label="Estimated minutes"
          className="apple-input md:col-span-2"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
          className="apple-input md:col-span-1"
        >
          <option value="high">High</option>
          <option value="medium">Med</option>
          <option value="low">Low</option>
        </select>
        <button type="submit" className="apple-btn-primary md:col-span-2">
          <FiPlus className="h-4 w-4" />
          Add Task
        </button>
      </form>

      {/* Task List */}
      {dayTasks.length === 0 ? (
        <EmptyState
          icon={<FiCalendar className="h-6 w-6" />}
          title="No study tasks for this date"
          description="Create your study plan above to organize your high-priority goals for the day."
        />
      ) : (
        <div className="space-y-3">
          {dayTasks.map((task, idx) => (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className={`apple-card flex flex-wrap items-center justify-between gap-4 p-4 ${
                highlightedTaskId === task.id ? 'border-accent ring-2 ring-accent/25' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-sm font-medium ${
                      task.status === 'completed'
                        ? 'text-slate-400 line-through'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {task.title}
                  </span>
                  {task.subjectName && (
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {task.subjectName}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <FiClock className="h-3.5 w-3.5" />
                    {task.estimatedMinutes}m
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${PRIORITY_STYLES[task.priority]}`}
                  >
                    {task.priority}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={task.status}
                  onChange={(e) => void saveTask({ ...task, status: e.target.value as TaskStatus })}
                  aria-label="Task status"
                  className={`rounded-xl border border-transparent px-3 py-1.5 text-xs font-medium capitalize outline-none ${STATUS_STYLES[task.status]}`}
                >
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="missed">Missed</option>
                </select>
                <button
                  type="button"
                  onClick={() => void deleteTask(task.id)}
                  aria-label={`Delete task ${task.title}`}
                  className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PlannerPage;
