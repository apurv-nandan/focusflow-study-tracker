import React from 'react';
import { BlueLockEmblem } from '@/components/BlueLockEmblem';

export const LoadingState: React.FC<{ label?: string }> = ({
  label = 'Initializing Blue Lock HUD...',
}) => (
  <div className="flex min-h-[280px] flex-col items-center justify-center gap-4 p-8 text-center">
    <div className="relative flex h-20 w-20 items-center justify-center">
      <div className="absolute inset-0 animate-spin rounded-full border-2 border-blue-200/40 border-t-accent dark:border-cyan-500/20 dark:border-t-cyan-400" />
      <div
        className="absolute inset-2 animate-spin rounded-full border-2 border-transparent border-b-cyan-400"
        style={{ animationDirection: 'reverse', animationDuration: '1.4s' }}
      />
      <BlueLockEmblem size={36} className="bl-aura-pulse" />
    </div>
    <div>
      <p className="font-display text-sm font-semibold tracking-widest text-slate-700 uppercase dark:text-cyan-200">
        {label}
      </p>
      <div className="bl-skeleton mx-auto mt-2.5 h-1.5 w-36 rounded-full" />
    </div>
  </div>
);

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <div className="apple-card flex flex-col items-center justify-center px-6 py-12 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/30 bg-accent-soft text-accent shadow-[0_0_20px_-6px_rgb(var(--color-accent)/0.45)]">
      {icon}
    </div>
    <h3 className="font-display text-base font-bold tracking-wide text-slate-900 uppercase dark:text-white">
      {title}
    </h3>
    <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);
