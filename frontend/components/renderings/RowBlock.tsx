'use client';

import { RowRendering } from '@/types';
import { RenderingBlock } from './RenderingBlock';

interface RowBlockProps {
  rendering: RowRendering;
  path?: number[];
}

const alignmentClasses: Record<string, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  stretch: 'justify-stretch',
  'space-between': 'justify-between',
};

export function RowBlock({ rendering, path = [] }: RowBlockProps) {
  const alignClass = alignmentClasses[rendering.align || 'start'] || 'justify-start';
  const gap = rendering.gap ?? 8;

  return (
    <div 
      className={`flex flex-row flex-wrap items-start ${alignClass}`}
      style={{ gap: `${gap}px` }}
    >
      {rendering.children.map((child, index) => (
        <RenderingBlock 
          key={index} 
          rendering={child} 
          path={[...path, index]} 
        />
      ))}
    </div>
  );
}

