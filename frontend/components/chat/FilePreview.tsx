'use client';

import { FileText, X } from 'lucide-react';

interface PendingFile {
  file: File;
  previewUrl: string | null;
}

interface FilePreviewProps {
  files: PendingFile[];
  onRemove: (index: number) => void;
}

export function FilePreview({ files, onRemove }: FilePreviewProps) {
  if (files.length === 0) return null;

  return (
    <div className="mb-2 flex flex-wrap gap-2">
      {files.map((pf, index) => (
        <div 
          key={index}
          className="p-2 bg-white/80 rounded-xl border border-slate-200 flex items-center gap-2 max-w-[200px]"
        >
          {pf.previewUrl ? (
            <img 
              src={pf.previewUrl} 
              alt="Preview" 
              className="w-10 h-10 object-cover rounded-lg shrink-0"
            />
          ) : (
            <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center shrink-0">
              <FileText size={18} className="text-slate-400" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-slate-700 truncate">{pf.file.name}</p>
            <p className="text-[10px] text-slate-400">
              {(pf.file.size / 1024).toFixed(1)} KB
            </p>
          </div>
          <button
            onClick={() => onRemove(index)}
            className="p-1 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
          >
            <X size={14} className="text-slate-400" />
          </button>
        </div>
      ))}
    </div>
  );
}
