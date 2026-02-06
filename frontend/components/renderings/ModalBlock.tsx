'use client';

import { useState } from 'react';
import { ModalRendering } from '@/types';
import { RenderingBlock } from './RenderingBlock';
import { X } from 'lucide-react';

interface ModalBlockProps {
  rendering: ModalRendering;
  path?: number[];
}

export function ModalBlock({ rendering, path = [] }: ModalBlockProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Trigger - wrap in a clickable container */}
      <div onClick={() => setIsOpen(true)} className="cursor-pointer inline-block">
        <RenderingBlock rendering={rendering.trigger} path={[...path, 0]} />
      </div>

      {/* Modal overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setIsOpen(false)}
        >
          <div 
            className="bg-white rounded-xl shadow-2xl max-w-3xl max-h-[90vh] overflow-auto relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-3 right-3 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X size={20} />
            </button>

            {/* Modal content */}
            <div className="p-6 pt-10">
              {rendering.children.map((child, index) => (
                <RenderingBlock 
                  key={index} 
                  rendering={child} 
                  path={[...path, index + 1]} 
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

