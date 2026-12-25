import { useEffect } from 'react';

interface ShortcutHandlers {
  onToggleTimer: () => void;
  onNewTask: () => void;
  onOpenSearch: () => void;
  onEscape?: () => void;
}

export const useKeyboardShortcuts = ({
  onToggleTimer,
  onNewTask,
  onOpenSearch,
  onEscape,
}: ShortcutHandlers): void => {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if ((event.ctrlKey || event.metaKey) && event.code === 'Space') {
        event.preventDefault();
        onToggleTimer();
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpenSearch();
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
        if (isTyping) return;
        event.preventDefault();
        onNewTask();
        return;
      }

      if (event.key === 'Escape' && onEscape) {
        onEscape();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onEscape, onNewTask, onOpenSearch, onToggleTimer]);
};
