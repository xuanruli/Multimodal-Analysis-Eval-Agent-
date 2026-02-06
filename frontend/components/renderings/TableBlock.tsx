'use client';

import { useState } from 'react';
import { TableRendering, TableCell } from '@/types';
import { X } from 'lucide-react';
import { useThreadId, transformImagePath } from './ThreadContext';
import { MarkdownRenderer } from '../shared/MarkdownRenderer';

function transformVideoPath(path: string, threadId: string | null): string {
  const basePath = path.replace(/^\/data\//, '/api/');
  if (threadId) {
    return `${basePath}?thread_id=${encodeURIComponent(threadId)}`;
  }
  return basePath;
}
import { useEditContextOptional } from './EditContext';

interface TableBlockProps {
  rendering: TableRendering;
  path?: number[];
}

function EmptyCell() {
  return (
    <div className="flex items-center justify-center h-16 w-full rounded-lg bg-gradient-to-br from-slate-50 to-slate-100/50">
      <span className="text-slate-300 text-xs">Empty</span>
    </div>
  );
}

interface CellImageProps {
  path: string;
  label?: string;
  onClick: () => void;
  threadId: string | null;
}

function CellImage({ path, label, onClick, threadId }: CellImageProps) {
  const imagePath = transformImagePath(path, threadId);
  return (
    <div className="relative group w-full">
      <img
        src={imagePath}
        alt={label || 'Image'}
        className="w-full max-w-full h-auto object-cover rounded-lg cursor-pointer 
                   border border-slate-200 shadow-sm
                   hover:shadow-md transition-all duration-200"
        style={{ minHeight: '100px', maxHeight: '300px' }}
        onClick={onClick}
      />
      {label && (
        <div className="mt-1.5 text-xs text-slate-500 text-center truncate font-medium">
          {label}
        </div>
      )}
    </div>
  );
}

interface CellVideoProps {
  path: string;
  label?: string;
  threadId: string | null;
}

function CellVideo({ path, label, threadId }: CellVideoProps) {
  const videoPath = transformVideoPath(path, threadId);

  return (
    <div className="relative group w-full" data-video-src={videoPath}>
      {/* Native video with controls hidden until hover via CSS */}
      <video
        src={videoPath}
        controls
        className="w-full max-w-full h-auto rounded-lg bg-black
                   [&::-webkit-media-controls]:opacity-0 [&::-webkit-media-controls]:transition-opacity
                   group-hover:[&::-webkit-media-controls]:opacity-100"
        style={{ minHeight: '100px', maxHeight: '300px' }}
        playsInline
      >
        Your browser does not support the video tag.
      </video>
      {label && (
        <div className="mt-1.5 text-xs text-slate-500 text-center truncate font-medium">
          {label}
        </div>
      )}
    </div>
  );
}

interface EditableCellProps {
  cell: TableCell;
  onCellChange: (cell: TableCell) => void;
  onImageClick: (path: string) => void;
  threadId: string | null;
  isEditing: boolean;
}

function EditableCell({ cell, onCellChange, onImageClick, threadId, isEditing }: EditableCellProps) {
  const [localContent, setLocalContent] = useState(cell.content || '');
  const [localLabel, setLocalLabel] = useState(cell.label || '');
  const [showPreview, setShowPreview] = useState(false);

  const handleContentChange = (newContent: string) => {
    setLocalContent(newContent);
    onCellChange({ ...cell, content: newContent });
  };

  const handleLabelChange = (newLabel: string) => {
    setLocalLabel(newLabel);
    onCellChange({ ...cell, label: newLabel });
  };

  switch (cell.type) {
    case 'text':
      if (isEditing) {
        return (
          <div className="w-full">
            {/* Textarea */}
            <textarea
              value={localContent}
              onChange={(e) => handleContentChange(e.target.value)}
              placeholder="Markdown..."
              className="w-full min-h-[100px] p-3 text-sm text-slate-700 bg-slate-50/80 border-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:bg-white resize-y font-mono leading-relaxed placeholder:text-slate-300 transition-all"
            />
            
            {/* Preview toggle & preview */}
            {localContent.trim() && (
              <div className="mt-2">
                <button
                  onClick={() => setShowPreview(!showPreview)}
                  className="text-[10px] text-slate-400 hover:text-indigo-500 transition-colors"
                >
                  {showPreview ? '▼ Hide preview' : '▶ Show preview'}
                </button>
                
                {showPreview && (
                  <div className="mt-2 p-3 bg-white rounded-lg border border-slate-100 max-h-[150px] overflow-y-auto">
                    <MarkdownRenderer className="markdown-body prose prose-sm prose-slate max-w-none prose-p:my-1 prose-headings:my-2 prose-strong:font-bold prose-strong:text-slate-800 prose-code:bg-indigo-500/10 prose-code:text-indigo-600 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:font-medium prose-code:before:content-none prose-code:after:content-none break-words">
                      {localContent}
                    </MarkdownRenderer>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      }
      if (!cell.content || cell.content.trim() === '') {
        return <EmptyCell />;
      }
      return (
        <div className="w-full table-cell-scroll">
          <MarkdownRenderer className="markdown-body prose prose-sm prose-slate max-w-none
                          prose-p:my-1 prose-headings:my-2 prose-strong:font-bold prose-strong:text-slate-800
                          prose-code:bg-indigo-500/10 prose-code:text-indigo-600 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:font-medium prose-code:before:content-none prose-code:after:content-none
                          break-words [word-break:break-word]">
            {cell.content}
          </MarkdownRenderer>
        </div>
      );
    
    case 'image':
      if (!cell.path) {
        return <EmptyCell />;
      }
      return (
        <div className="w-full overflow-hidden">
          <CellImage
            path={cell.path}
            label={cell.label}
            onClick={() => !isEditing && onImageClick(cell.path || '')}
            threadId={threadId}
          />
          {isEditing && (
            <input
              type="text"
              value={localLabel}
              onChange={(e) => handleLabelChange(e.target.value)}
              placeholder="Add label..."
              className="mt-2 w-full px-2 py-1.5 text-xs text-slate-600 bg-slate-50/80 border-0 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all"
            />
          )}
        </div>
      );
    
    case 'images':
      if (!cell.paths || cell.paths.length === 0) {
        return <EmptyCell />;
      }
      return (
        <div className="w-full overflow-hidden grid grid-cols-2 gap-2">
          {cell.paths.map((path, idx) => (
            <CellImage
              key={idx}
              path={path}
              onClick={() => !isEditing && onImageClick(path)}
              threadId={threadId}
            />
          ))}
        </div>
      );

    case 'video':
      if (!cell.path) {
        return <EmptyCell />;
      }
      return (
        <div className="w-full overflow-hidden">
          <CellVideo
            path={cell.path}
            label={cell.label}
            threadId={threadId}
          />
          {isEditing && (
            <input
              type="text"
              value={localLabel}
              onChange={(e) => handleLabelChange(e.target.value)}
              placeholder="Add label..."
              className="mt-2 w-full px-2 py-1.5 text-xs text-slate-600 bg-slate-50/80 border-0 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all"
            />
          )}
        </div>
      );

    case 'videos':
      if (!cell.paths || cell.paths.length === 0) {
        return <EmptyCell />;
      }
      return (
        <div className="w-full overflow-hidden grid grid-cols-2 gap-2">
          {cell.paths.map((videoPath, idx) => (
            <CellVideo
              key={idx}
              path={videoPath}
              threadId={threadId}
            />
          ))}
        </div>
      );
    
    default:
      return <EmptyCell />;
  }
}

export function TableBlock({ rendering, path = [] }: TableBlockProps) {
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const threadId = useThreadId();
  const editContext = useEditContextOptional();
  const isEditing = editContext?.isEditing ?? false;
  const { headers, rows } = rendering;

  const handleCellChange = (rowIdx: number, colIdx: number, cell: TableCell) => {
    if (editContext && path.length > 0) {
      editContext.updateTableCell(path, rowIdx, colIdx, cell);
    }
  };

  if (!rows || rows.length === 0) {
    return (
      <div className="flex items-center justify-center p-8 bg-slate-50 rounded-lg border-2 border-dashed border-slate-200">
        <span className="text-slate-400 italic">Empty table</span>
      </div>
    );
  }

  const isImageGrid = !headers && rows.every(row => 
    row.every(cell => cell.type === 'image' || cell.type === 'images')
  );

  if (isImageGrid) {
    // Render as image grid without table structure
    const cols = rows[0]?.length || 2;
    return (
      <>
        <div 
          className="grid gap-4 my-4 p-4 bg-slate-50 rounded-xl overflow-x-auto"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(180px, 1fr))` }}
        >
          {rows.flatMap((row, rowIdx) =>
            row.map((cell, colIdx) => (
              <div key={`${rowIdx}-${colIdx}`} className="overflow-hidden">
                <EditableCell 
                  cell={cell} 
                  onCellChange={(c) => handleCellChange(rowIdx, colIdx, c)}
                  onImageClick={setLightboxImage} 
                  threadId={threadId}
                  isEditing={isEditing}
                />
              </div>
            ))
          )}
        </div>

        {/* Lightbox */}
        {lightboxImage && (
          <div 
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={() => setLightboxImage(null)}
          >
            <button 
              className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
              onClick={() => setLightboxImage(null)}
            >
              <X size={32} />
            </button>
            <img 
              src={transformImagePath(lightboxImage, threadId)} 
              alt="Expanded view"
              className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </>
    );
  }

  // Calculate column count for even distribution
  const columnCount = headers?.length || rows[0]?.length || 1;

  // Render as table
  return (
    <>
      <div className={`my-4 overflow-x-auto rounded-xl border ${isEditing ? 'border-indigo-200 shadow-md shadow-indigo-100/50' : 'border-slate-200 shadow-sm'} bg-white transition-all
                      scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100`}>
        <table className="w-full border-collapse" style={{ tableLayout: 'fixed', minWidth: `${columnCount * 200}px` }}>
          <colgroup>
            {Array.from({ length: columnCount }).map((_, idx) => (
              <col key={idx} style={{ width: `${100 / columnCount}%`, minWidth: '200px' }} />
            ))}
          </colgroup>
          {headers && headers.length > 0 && (
            <thead className="sticky top-0 z-10">
              <tr className="bg-gradient-to-b from-slate-100 to-slate-50">
                {headers.map((header, idx) => (
                  <th 
                    key={idx} 
                    className="px-5 py-3.5 text-left text-sm font-bold text-slate-700 
                               border-b-2 border-slate-200 uppercase tracking-wide
                               overflow-hidden"
                  >
                    <div className="truncate">{header}</div>
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, rowIdx) => (
              <tr 
                key={rowIdx} 
                className="hover:bg-slate-50/50 transition-colors"
              >
                {row.map((cell, colIdx) => (
                  <td 
                    key={colIdx} 
                    className="px-5 py-4 align-top"
                    style={{ overflow: 'hidden', maxWidth: '0' }}
                  >
                    <div className="w-full overflow-hidden">
                      <EditableCell 
                        cell={cell} 
                        onCellChange={(c) => handleCellChange(rowIdx, colIdx, c)}
                        onImageClick={setLightboxImage} 
                        threadId={threadId}
                        isEditing={isEditing}
                      />
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Lightbox */}
      {lightboxImage && (
        <div 
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setLightboxImage(null)}
        >
          <button 
            className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
            onClick={() => setLightboxImage(null)}
          >
            <X size={32} />
          </button>
          <img 
            src={transformImagePath(lightboxImage, threadId)} 
            alt="Expanded view"
            className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
