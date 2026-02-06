'use client';

import { ButtonRendering } from '@/types';

interface ButtonBlockProps {
  rendering: ButtonRendering;
  path?: number[];
  onAction?: (action: string, context?: Record<string, unknown>) => void;
}

export function ButtonBlock({ rendering, onAction }: ButtonBlockProps) {
  const handleClick = () => {
    if (onAction) {
      onAction(rendering.action, rendering.context);
    } else {
      const event = new CustomEvent('user-action', {
        detail: {
          action: rendering.action,
          context: rendering.context,
          componentId: rendering.id,
        },
      });
      window.dispatchEvent(event);
    }
  };

  const baseClasses = 'px-4 py-2 rounded-lg font-medium text-sm transition-colors';
  const primaryClasses = 'bg-indigo-600 text-white hover:bg-indigo-700';
  const secondaryClasses = 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200';

  return (
    <button
      onClick={handleClick}
      className={`${baseClasses} ${rendering.primary ? primaryClasses : secondaryClasses}`}
    >
      {rendering.label}
    </button>
  );
}

