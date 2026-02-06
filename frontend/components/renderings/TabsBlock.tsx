'use client';

import { useState } from 'react';
import { TabsRendering } from '@/types';
import { RenderingBlock } from './RenderingBlock';

interface TabsBlockProps {
  rendering: TabsRendering;
  path?: number[];
}

export function TabsBlock({ rendering, path = [] }: TabsBlockProps) {
  const [activeTab, setActiveTab] = useState(0);

  if (!rendering.items || rendering.items.length === 0) {
    return null;
  }

  return (
    <div className="my-4">
      {/* Tab buttons */}
      <div className="flex border-b border-slate-200">
        {rendering.items.map((item, index) => (
          <button
            key={index}
            onClick={() => setActiveTab(index)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === index
                ? 'text-indigo-600 border-b-2 border-indigo-600 -mb-px'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {item.title}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="pt-4">
        <RenderingBlock 
          rendering={rendering.items[activeTab].content} 
          path={[...path, activeTab]} 
        />
      </div>
    </div>
  );
}

