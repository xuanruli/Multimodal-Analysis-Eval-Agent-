'use client';

import { ColumnRendering } from '@/types';
import { RenderingBlock } from './RenderingBlock';

interface ColumnBlockProps {
  rendering: ColumnRendering;
  path?: number[];
}

const alignmentClasses: Record<string, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};

export function ColumnBlock({ rendering, path = [] }: ColumnBlockProps) {
  const alignClass = alignmentClasses[rendering.align || 'stretch'] || 'items-stretch';
  const gap = rendering.gap ?? 8;

  return (
    <div 
      className={`flex flex-col ${alignClass}`}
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

