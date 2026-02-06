'use client';

import { useState } from 'react';
import { TextRendering } from '@/types';
import { useEditContextOptional } from './EditContext';
import { Columns2, Square } from 'lucide-react';
import { MarkdownRenderer } from '../shared/MarkdownRenderer';

interface TextBlockProps {
  rendering: TextRendering;
  path?: number[];
}

export function TextBlock({ rendering, path = [] }: TextBlockProps) {
  const editContext = useEditContextOptional();
  const isEditing = editContext?.isEditing ?? false;
  const [showPreview, setShowPreview] = useState(false);
  const [localContent, setLocalContent] = useState(rendering.content);

  // Sync local content when rendering changes (e.g., from parent state)
  if (localContent !== rendering.content && !isEditing) {
    setLocalContent(rendering.content);
  }

  const handleContentChange = (newContent: string) => {
    setLocalContent(newContent);
    if (editContext && path.length > 0) {
      editContext.updateRendering(path, {
        ...rendering,
        content: newContent
      });
    }
  };

  if (!isEditing) {
    return (
      <MarkdownRenderer className="markdown-body prose prose-slate max-w-none prose-headings:font-semibold prose-headings:text-slate-800 prose-h2:text-xl prose-h2:mt-4 prose-h2:mb-3 prose-h3:text-lg prose-h3:mt-3 prose-h3:mb-2 prose-p:text-base prose-p:text-slate-600 prose-p:leading-relaxed prose-strong:text-slate-800 prose-strong:font-bold prose-li:text-slate-600 prose-pre:max-h-[400px] prose-pre:overflow-auto prose-code:bg-indigo-500/10 prose-code:text-indigo-600 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:font-medium prose-code:before:content-none prose-code:after:content-none">
        {rendering.content}
      </MarkdownRenderer>
    );
  }

  // Edit mode
  return (
    <div className="group">
      {/* Minimal toolbar */}
      <div className="flex items-center justify-end mb-2 opacity-60 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => setShowPreview(!showPreview)}
          className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded-md transition-all ${
            showPreview 
              ? 'text-indigo-600 bg-indigo-50' 
              : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
          }`}
        >
          {showPreview ? <Columns2 size={12} /> : <Square size={12} />}
          {showPreview ? 'Split' : 'Editor'}
        </button>
      </div>

      <div className={`${showPreview ? 'grid grid-cols-2 gap-4' : ''}`}>
        {/* Editor */}
        <div className="relative">
          <textarea
            value={localContent}
            onChange={(e) => handleContentChange(e.target.value)}
            className="w-full min-h-[200px] p-4 text-sm text-slate-800 bg-slate-50/50 border-0 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:bg-white resize-y font-mono leading-relaxed placeholder:text-slate-300 transition-all"
            placeholder="Write markdown here..."
          />
          <div className="absolute bottom-3 right-3 text-[10px] text-slate-300 font-mono">
            {localContent.length} chars
          </div>
        </div>

        {/* Preview */}
        {showPreview && (
          <div className="p-4 bg-white rounded-xl border border-slate-100 overflow-auto max-h-[400px]">
            {localContent.trim() ? (
              <MarkdownRenderer className="markdown-body prose prose-sm prose-slate max-w-none prose-headings:font-semibold prose-p:text-slate-600 prose-p:leading-relaxed prose-code:bg-indigo-500/10 prose-code:text-indigo-600 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:font-medium prose-code:before:content-none prose-code:after:content-none">
                {localContent}
              </MarkdownRenderer>
            ) : (
              <p className="text-slate-300 italic">Preview will appear here...</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
