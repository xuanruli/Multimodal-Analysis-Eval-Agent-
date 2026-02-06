'use client';

import { useState } from 'react';
import { AudioRendering } from '@/types';
import { useThreadId } from './ThreadContext';
import { useEditContextOptional } from './EditContext';
import { Edit3, Music2, AlertCircle } from 'lucide-react';

interface AudioPlayerProps {
  rendering: AudioRendering;
  path?: number[];
}

function transformAudioPath(path: string, threadId: string | null): string {
  const basePath = path.replace(/^\/data\//, '/api/');
  if (threadId) {
    return `${basePath}?thread_id=${encodeURIComponent(threadId)}`;
  }
  return basePath;
}

export function AudioPlayer({ rendering, path = [] }: AudioPlayerProps) {
  const threadId = useThreadId();
  const audioPath = transformAudioPath(rendering.path, threadId);
  const editContext = useEditContextOptional();
  const isEditing = editContext?.isEditing ?? false;
  const [localCaption, setLocalCaption] = useState(rendering.caption || '');
  const [loadError, setLoadError] = useState(false);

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
    <figure className="my-6">
      <div className="rounded-xl overflow-hidden shadow-md bg-gradient-to-r from-slate-800 to-slate-900 p-4">
        {loadError ? (
          <div className="flex items-center gap-2 p-4 bg-red-900/50 text-red-200 rounded-lg">
            <AlertCircle size={20} />
            <span className="text-sm">Failed to load audio: {rendering.path}</span>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <div className="shrink-0 w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Music2 className="w-6 h-6 text-white" />
            </div>
            <audio 
              src={audioPath}
              controls
              className="flex-1 h-10"
              style={{ minWidth: 0 }}
              onError={() => setLoadError(true)}
            >
              Your browser does not support the audio element.
            </audio>
          </div>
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
      ) : rendering.caption ? (
        <figcaption className="mt-2 text-sm text-slate-500 italic text-center">
          {rendering.caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

