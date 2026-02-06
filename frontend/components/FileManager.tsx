'use client';

import { useState } from 'react';
import { BackendFile } from '@/types';
import {
  FolderOpen,
  File as FileIcon,
  FileCode,
  FileImage,
  FileText,
  RefreshCw,
  Server,
  Loader2,
  Video,
  ChevronDown,
  ChevronRight
} from 'lucide-react';

interface FileManagerProps {
  files: BackendFile[];
  isLoading: boolean;
  onRefresh: () => void;
}

export function FileManager({ files, isLoading, onRefresh }: FileManagerProps) {
  const [showImages, setShowImages] = useState(false);
  const [showVideos, setShowVideos] = useState(false);

  const docsFiles = files.filter(f => f.category === 'docs');
  const imageFiles = files.filter(f => f.category === 'images');
  const videoFiles = files.filter(f => f.category === 'videos');

  const getFileIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'js':
      case 'ts':
      case 'tsx':
      case 'jsx':
      case 'py':
      case 'html':
      case 'css':
      case 'json':
        return <FileCode className="text-blue-500" size={20} />;
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'webp':
      case 'gif':
      case 'svg':
        return <FileImage className="text-purple-500" size={20} />;
      case 'pdf':
      case 'md':
      case 'txt':
        return <FileText className="text-orange-500" size={20} />;
      case 'csv':
        return <FileText className="text-green-500" size={20} />;
      case 'mp4':
      case 'webm':
      case 'mov':
      case 'avi':
      case 'mkv':
        return <Video className="text-teal-500" size={20} />;
      default:
        return <FileIcon className="text-slate-400" size={20} />;
    }
  };

  const FileCard = ({ file }: { file: BackendFile }) => (
    <div
      onClick={() => file.url && window.open(file.url, '_blank')}
      className={`glass-panel p-3 rounded-xl flex items-center gap-3 hover:shadow-lg transition-shadow group ${file.url ? 'cursor-pointer hover:bg-white/50' : 'cursor-default'}`}
    >
      <div className="p-2 bg-white rounded-lg shadow-sm">
        {getFileIcon(file.type)}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-slate-700 truncate text-sm">{file.name}</h4>
        <p className="text-xs text-slate-400 mt-0.5">
          {file.type.toUpperCase()} • {file.category}
        </p>
      </div>
    </div>
  );

  const FileSection = ({
    title,
    icon,
    files: sectionFiles,
    emptyMessage
  }: {
    title: string;
    icon: React.ReactNode;
    files: BackendFile[];
    emptyMessage: string;
  }) => (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h3 className="font-medium text-slate-700">{title}</h3>
        <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
          {sectionFiles.length} files
        </span>
      </div>
      {sectionFiles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {sectionFiles.map(file => (
            <FileCard key={file.id} file={file} />
          ))}
        </div>
      ) : (
        <p className="text-slate-400 text-sm italic py-4">{emptyMessage}</p>
      )}
    </div>
  );

  return (
    <div className="p-4 sm:p-8 h-full flex flex-col overflow-hidden pb-20 sm:pb-8">
      <header className="mb-4 sm:mb-6 flex flex-col sm:flex-row justify-between items-start gap-3">
        <div>
          <h2 className="text-xl sm:text-3xl font-serif font-medium text-slate-800">Backend Files</h2>
          <p className="text-slate-500 text-sm sm:text-base mt-0.5 sm:mt-1">Files on Modal backend (read-only)</p>
        </div>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-white/60 hover:bg-white border border-white/50 rounded-xl text-slate-600 hover:text-indigo-600 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <RefreshCw size={16} />
          )}
          <span className="text-sm font-medium">Refresh</span>
        </button>
      </header>

      {/* Backend Status Banner */}
      <div className="flex items-center gap-3 bg-indigo-50/80 border border-indigo-100 rounded-xl p-3 sm:p-4 mb-4 sm:mb-6">
        <div className="p-2 bg-indigo-100 rounded-lg shrink-0">
          <Server size={18} className="sm:w-5 sm:h-5 text-indigo-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-indigo-900">Connected to Modal Backend</p>
          <p className="text-xs text-indigo-600 hidden sm:block">
            These files are pre-loaded in the evaluation sandbox. The agent can read and analyze them.
          </p>
        </div>
      </div>

      {isLoading && files.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Loader2 size={32} className="animate-spin text-indigo-400 mx-auto mb-3" />
            <p className="text-slate-500">Loading files from backend...</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <FileSection
            title="Documents"
            icon={<FolderOpen size={18} className="text-amber-500" />}
            files={docsFiles}
            emptyMessage="No documents available"
          />

          {/* Collapsible Images Section */}
          <div className="mb-6">
            <button
              onClick={() => setShowImages(!showImages)}
              className="flex items-center gap-2 mb-3 hover:bg-slate-50 rounded-lg px-2 py-1 -mx-2 transition-colors"
            >
              {showImages ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
              <FileImage size={18} className="text-purple-500" />
              <h3 className="font-medium text-slate-700">Images</h3>
              <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                {imageFiles.length} files
              </span>
            </button>
            {showImages && (
              imageFiles.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {imageFiles.map(file => (
                    <FileCard key={file.id} file={file} />
                  ))}
                </div>
              ) : (
                <p className="text-slate-400 text-sm italic py-4">No images available</p>
              )
            )}
          </div>

          {/* Collapsible Videos Section */}
          <div className="mb-6">
            <button
              onClick={() => setShowVideos(!showVideos)}
              className="flex items-center gap-2 mb-3 hover:bg-slate-50 rounded-lg px-2 py-1 -mx-2 transition-colors"
            >
              {showVideos ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
              <Video size={18} className="text-teal-500" />
              <h3 className="font-medium text-slate-700">Videos</h3>
              <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                {videoFiles.length} files
              </span>
            </button>
            {showVideos && (
              videoFiles.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {videoFiles.map(file => (
                    <FileCard key={file.id} file={file} />
                  ))}
                </div>
              ) : (
                <p className="text-slate-400 text-sm italic py-4">No videos available</p>
              )
            )}
          </div>

          {files.length === 0 && !isLoading && (
            <div className="text-center py-12 text-slate-400">
              <FileIcon size={48} className="mx-auto mb-4 opacity-30" />
              <p className="italic">No files found on backend.</p>
              <p className="text-sm mt-1">Check that the backend is deployed and running.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
