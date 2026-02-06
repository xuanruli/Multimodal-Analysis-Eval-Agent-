'use client';

import { useState } from 'react';
import { ChoiceRendering } from '@/types';
import { Check, Circle } from 'lucide-react';

interface ChoiceBlockProps {
  rendering: ChoiceRendering;
  path?: number[];
  onAction?: (action: string, context?: Record<string, unknown>) => void;
}

export function ChoiceBlock({ rendering, onAction }: ChoiceBlockProps) {
  const [selected, setSelected] = useState<string[]>(rendering.value ?? []);
  const isMulti = rendering.multi ?? false;

  const handleSelect = (option: string) => {
    let newSelected: string[];

    if (isMulti) {
      if (selected.includes(option)) {
        newSelected = selected.filter((s) => s !== option);
      } else {
        newSelected = [...selected, option];
      }
    } else {
      newSelected = [option];
    }

    setSelected(newSelected);

    if (rendering.onChange) {
      if (onAction) {
        onAction(rendering.onChange, { value: newSelected, id: rendering.id });
      } else {
        // Dispatch custom event for action handling
        const event = new CustomEvent('user-action', {
          detail: {
            action: rendering.onChange,
            context: { value: newSelected, id: rendering.id },
            componentId: rendering.id,
          },
        });
        window.dispatchEvent(event);
      }
    }
  };

  return (
    <div className="my-4">
      <label className="block text-sm font-medium text-slate-700 mb-2">
        {rendering.label}
      </label>
      <div className="space-y-2">
        {rendering.options.map((option, index) => {
          const isSelected = selected.includes(option);

          return (
            <button
              key={index}
              onClick={() => handleSelect(option)}
              className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg border transition-colors text-left ${
                isSelected
                  ? 'border-indigo-300 bg-indigo-50'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isMulti ? (
                <div
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600'
                      : 'border-slate-300'
                  }`}
                >
                  {isSelected && <Check size={14} className="text-white" />}
                </div>
              ) : (
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    isSelected
                      ? 'border-indigo-600'
                      : 'border-slate-300'
                  }`}
                >
                  {isSelected && (
                    <Circle size={10} className="fill-indigo-600 text-indigo-600" />
                  )}
                </div>
              )}
              <span className="text-sm text-slate-700">{option}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

