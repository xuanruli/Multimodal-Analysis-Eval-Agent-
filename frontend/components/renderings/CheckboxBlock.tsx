'use client';

import { useState } from 'react';
import { CheckboxRendering } from '@/types';
import { Check } from 'lucide-react';

interface CheckboxBlockProps {
  rendering: CheckboxRendering;
  path?: number[];
  onAction?: (action: string, context?: Record<string, unknown>) => void;
}

export function CheckboxBlock({ rendering, onAction }: CheckboxBlockProps) {
  const [checked, setChecked] = useState(rendering.checked ?? false);

  const handleChange = () => {
    const newValue = !checked;
    setChecked(newValue);

    if (rendering.onChange) {
      if (onAction) {
        onAction(rendering.onChange, { checked: newValue, id: rendering.id });
      } else {
        // Dispatch custom event for action handling
        const event = new CustomEvent('user-action', {
          detail: {
            action: rendering.onChange,
            context: { checked: newValue, id: rendering.id },
            componentId: rendering.id,
          },
        });
        window.dispatchEvent(event);
      }
    }
  };

  return (
    <label className="flex items-center gap-3 cursor-pointer group">
      <div
        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
          checked
            ? 'bg-indigo-600 border-indigo-600'
            : 'border-slate-300 group-hover:border-slate-400'
        }`}
        onClick={handleChange}
      >
        {checked && <Check size={14} className="text-white" />}
      </div>
      <span className="text-slate-700 text-sm">{rendering.label}</span>
    </label>
  );
}

