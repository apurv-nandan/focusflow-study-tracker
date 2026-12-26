import React from 'react';

export const LoadingState: React.FC<{ label?: string }> = ({
  label = 'Initializing Blue Lock HUD...',
}) => (
  <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 p-8 text-center">
    <div className="h-9 w-9 animate-spin rounded-full border-2 border-blue-200 border-t-accent shadow-neon dark:border-cyan-500/25 dark:border-t-cyan-400" />
    <p className="font-display text-sm font-medium tracking-wide text-slate-600 dark:text-cyan-200/80">
      {label}
    </p>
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
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
      {icon}
    </div>
    <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
    <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);
