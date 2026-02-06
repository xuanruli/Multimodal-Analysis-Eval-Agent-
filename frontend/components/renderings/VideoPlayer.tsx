'use client';

import { useState } from 'react';
import { VideoRendering } from '@/types';
import { useThreadId } from './ThreadContext';
import { useEditContextOptional } from './EditContext';
import { Edit3, AlertCircle } from 'lucide-react';

interface VideoPlayerProps {
  rendering: VideoRendering;
  path?: number[];
}

function transformVideoPath(path: string, threadId: string | null): string {
  const basePath = path.replace(/^\/data\//, '/api/');
  if (threadId) {
    return `${basePath}?thread_id=${encodeURIComponent(threadId)}`;
  }
  return basePath;
}

export function VideoPlayer({ rendering, path = [] }: VideoPlayerProps) {
  const threadId = useThreadId();
  const videoPath = transformVideoPath(rendering.path, threadId);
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
      <div className="rounded-xl overflow-hidden shadow-lg bg-black">
        {loadError ? (
          <div className="flex items-center gap-2 p-6 bg-red-50 text-red-600">
            <AlertCircle size={24} />
            <span>Failed to load video: {rendering.path}</span>
          </div>
        ) : (
          <video 
            src={videoPath}
            controls
            className="w-full"
            style={{ maxHeight: '500px' }}
            onError={() => setLoadError(true)}
          >
            Your browser does not support the video tag.
          </video>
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
