'use client';

import { useState } from 'react';
import { ImageRendering } from '@/types';
import { X, Edit3, AlertCircle } from 'lucide-react';
import { useThreadId, transformImagePath } from './ThreadContext';
import { useEditContextOptional } from './EditContext';

interface SingleImageProps {
  rendering: ImageRendering;
  path?: number[];
}

export function SingleImage({ rendering, path = [] }: SingleImageProps) {
  const [expanded, setExpanded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const threadId = useThreadId();
  const imagePath = transformImagePath(rendering.path, threadId);
  const editContext = useEditContextOptional();
  const isEditing = editContext?.isEditing ?? false;
  const [localCaption, setLocalCaption] = useState(rendering.caption || rendering.label || '');

  const handleCaptionChange = (newCaption: string) => {
    setLocalCaption(newCaption);
    if (editContext && path.length > 0) {
      editContext.updateRendering(path, {
        ...rendering,
        caption: newCaption
      });
    }
  };

  return (
    <>
      <figure className="my-4">
        <div 
          className={`inline-block ${!isEditing ? 'cursor-pointer hover:opacity-90' : ''} transition-opacity`}
          onClick={() => !isEditing && !loadError && setExpanded(true)}
        >
          {loadError ? (
            <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600">
              <AlertCircle size={20} />
              <span className="text-sm">Failed to load image: {rendering.path}</span>
            </div>
          ) : (
            <img 
              src={imagePath} 
              alt={rendering.caption || rendering.label || 'Image'}
              className="rounded-lg shadow-md max-w-full"
              onError={() => setLoadError(true)}
            />
          )}
        </div>
        
        {isEditing ? (
          <div className="mt-2 flex items-center gap-2">
            <Edit3 size={12} className="text-indigo-400 shrink-0" />
            <input
              type="text"
              value={localCaption}
              onChange={(e) => handleCaptionChange(e.target.value)}
              placeholder="Enter caption..."
              className="flex-1 px-2 py-1 text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </div>
        ) : (rendering.caption || rendering.label) ? (
          <figcaption className="mt-2 text-sm text-slate-500 italic text-center">
            {rendering.caption || rendering.label}
          </figcaption>
        ) : null}
      </figure>

      {/* Lightbox */}
      {expanded && (
        <div 
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setExpanded(false)}
        >
          <button 
            className="absolute top-4 right-4 text-white hover:text-gray-300"
            onClick={() => setExpanded(false)}
          >
            <X size={32} />
          </button>
          <img 
            src={imagePath} 
            alt={rendering.caption || rendering.label || 'Expanded view'}
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
