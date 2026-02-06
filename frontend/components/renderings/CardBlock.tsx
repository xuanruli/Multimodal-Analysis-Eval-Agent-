'use client';

import { CardRendering } from '@/types';
import { RenderingBlock } from './RenderingBlock';

interface CardBlockProps {
  rendering: CardRendering;
  path?: number[];
}

export function CardBlock({ rendering, path = [] }: CardBlockProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden my-4">
      {rendering.title && (
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
          <h4 className="font-medium text-slate-800">{rendering.title}</h4>
        </div>
      )}
      <div className="p-4">
        {rendering.children.map((child, index) => (
          <RenderingBlock 
            key={index} 
            rendering={child} 
            path={[...path, index]} 
          />
        ))}
      </div>
    </div>
  );
}

