'use client';

import { useState } from 'react';
import { SectionRendering } from '@/types';
import { ChevronDown } from 'lucide-react';
import { RenderingBlock } from './RenderingBlock';
import { useEditContextOptional, EditProvider } from './EditContext';

interface SectionBlockProps {
  rendering: SectionRendering;
  path?: number[];
}

// Strip emojis from title for cleaner headers
function stripEmojis(text: string): string {
  return text
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '') // Surrogate pairs (most emojis)
    .replace(/[\u2600-\u27BF]/g, '') // Misc symbols
    .replace(/[\u2300-\u23FF]/g, '') // Misc technical
    .replace(/[\u2B00-\u2BFF]/g, '') // Arrows and shapes
    .replace(/[\u25A0-\u25FF]/g, '') // Geometric shapes
    .replace(/[\u3000-\u303F]/g, '') // CJK symbols
    .replace(/\u00A9|\u00AE/g, '') // Copyright, registered
    .replace(/\u2122/g, '') // Trademark
    .trim();
}

export function SectionBlock({ rendering, path = [] }: SectionBlockProps) {
  const [expanded, setExpanded] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const editContext = useEditContextOptional();
  const isEditing = editContext?.isEditing ?? false;
  const [localTitle, setLocalTitle] = useState(rendering.title);
  const cleanTitle = stripEmojis(rendering.title);

  const handleTitleChange = (newTitle: string) => {
    setLocalTitle(newTitle);
    if (editContext && path.length > 0) {
      editContext.updateRendering(path, {
        ...rendering,
        title: newTitle
      });
    }
  };

  // Preview rendering with editing disabled
  const PreviewContent = () => (
    <EditProvider isEditing={false} renderings={[]} onRenderingsChange={() => {}}>
      <div className="my-6 rounded-2xl overflow-hidden bg-white shadow-md border border-slate-200/60">
        <div className="w-full px-6 py-4 flex items-center justify-between bg-gradient-to-r from-indigo-50/80 via-slate-50 to-white">
          <h3 className="font-semibold text-slate-800 text-lg tracking-tight">{stripEmojis(localTitle)}</h3>
          <ChevronDown size={22} className="text-slate-400" />
        </div>
        {rendering.children && rendering.children.length > 0 && (
          <div className="px-6 py-5 space-y-4 border-t border-slate-100 bg-gradient-to-b from-white to-slate-50/30">
            {rendering.children.map((child, idx) => (
              <RenderingBlock key={idx} rendering={child} path={[]} />
            ))}
          </div>
        )}
      </div>
    </EditProvider>
  );

  return (
    <div className={`my-6 rounded-2xl overflow-hidden bg-white shadow-md border ${isEditing ? 'border-indigo-200' : 'border-slate-200/60'} transition-shadow hover:shadow-lg`}>
      {/* Header */}
      <div className={`w-full px-6 py-4 flex items-center justify-between ${isEditing ? 'bg-slate-50/80' : 'bg-gradient-to-r from-indigo-50/80 via-slate-50 to-white'}`}>
        {isEditing ? (
          <input
            type="text"
            value={localTitle}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="flex-1 mr-4 px-0 py-1 font-semibold text-slate-800 text-lg tracking-tight bg-transparent border-0 border-b-2 border-dashed border-slate-300 focus:outline-none focus:border-indigo-400 transition-colors"
            placeholder="Section title..."
          />
        ) : (
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex-1 text-left hover:opacity-80 transition-opacity"
          >
            <h3 className="font-semibold text-slate-800 text-lg tracking-tight">{cleanTitle}</h3>
          </button>
        )}
        <div className="flex items-center gap-1">
          {isEditing && (
            <button
              onClick={() => setShowPreview(!showPreview)}
              className={`text-[10px] px-2 py-1 rounded transition-colors ${
                showPreview 
                  ? 'text-indigo-600 bg-indigo-50' 
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {showPreview ? 'Editing' : 'Preview'}
            </button>
          )}
          <button
            onClick={() => setExpanded(!expanded)}
            className={`p-1 text-slate-400 transition-transform duration-200 ${expanded ? 'rotate-0' : '-rotate-90'} hover:text-slate-600`}
          >
            <ChevronDown size={20} />
          </button>
        </div>
      </div>

      {/* Content with smooth collapse */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          expanded ? 'max-h-none opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        {isEditing && showPreview ? (
          <div className="px-6 py-5 border-t border-slate-100 bg-slate-50">
            <div className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-3">Section Preview</div>
            <PreviewContent />
          </div>
        ) : (
          rendering.children && rendering.children.length > 0 && (
            <div className="px-6 py-5 space-y-4 border-t border-slate-100 bg-gradient-to-b from-white to-slate-50/30">
              {rendering.children.map((child, idx) => (
                <RenderingBlock 
                  key={idx} 
                  rendering={child} 
                  path={[...path, idx]}  
                />
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
