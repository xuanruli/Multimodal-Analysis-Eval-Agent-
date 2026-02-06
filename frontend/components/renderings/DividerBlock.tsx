'use client';

import { DividerRendering } from '@/types';

interface DividerBlockProps {
  rendering: DividerRendering;
  path?: number[];
}

export function DividerBlock({ rendering }: DividerBlockProps) {
  const isVertical = rendering.axis === 'vertical';

  if (isVertical) {
    return (
      <div className="w-px bg-slate-200 self-stretch mx-2" />
    );
  }

  return (
    <hr className="border-t border-slate-200 my-4" />
  );
}

