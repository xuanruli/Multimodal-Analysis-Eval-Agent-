import { useState, useRef, useCallback, useEffect, ChangeEvent } from 'react';
import { Attachment } from '@/types';
import { uploadFile } from '@/lib/agentService';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.csv', '.json', '.txt', '.md'];
const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];

interface PendingFile {
  file: File;
  previewUrl: string | null;
}

export function useFileUpload(threadId: string) {
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clean up preview URLs on unmount
  useEffect(() => {
    return () => {
      pendingFiles.forEach(pf => {
        if (pf.previewUrl) {
          URL.revokeObjectURL(pf.previewUrl);
        }
      });
    };
  }, [pendingFiles]);

  const handleFileSelect = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newPendingFiles: PendingFile[] = [];

    for (const file of Array.from(files)) {
      if (file.size > MAX_FILE_SIZE) {
        alert(`File "${file.name}" too large. Maximum size is 10MB.`);
        continue;
      }

      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        alert(`File "${file.name}" type not supported. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
        continue;
      }

      const previewUrl = IMAGE_EXTENSIONS.includes(ext) 
        ? URL.createObjectURL(file) 
        : null;

      newPendingFiles.push({ file, previewUrl });
    }

    if (newPendingFiles.length > 0) {
      setPendingFiles(prev => [...prev, ...newPendingFiles]);
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleRemoveFile = useCallback((index: number) => {
    setPendingFiles(prev => {
      const toRemove = prev[index];
      if (toRemove?.previewUrl) {
        URL.revokeObjectURL(toRemove.previewUrl);
      }
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const handleRemoveAllFiles = useCallback(() => {
    pendingFiles.forEach(pf => {
      if (pf.previewUrl) {
        URL.revokeObjectURL(pf.previewUrl);
      }
    });
    setPendingFiles([]);
  }, [pendingFiles]);

  const uploadPendingFiles = useCallback(async (): Promise<Attachment[]> => {
    if (pendingFiles.length === 0) return [];

    setIsUploading(true);
    try {
      const attachments = await Promise.all(
        pendingFiles.map(async (pf) => {
          const result = await uploadFile(pf.file, threadId);
          return {
            ...result,
            previewUrl: pf.previewUrl || undefined,
          } as Attachment;
        })
      );
      
      // Clean up preview URLs
      pendingFiles.forEach(pf => {
        if (pf.previewUrl) {
          URL.revokeObjectURL(pf.previewUrl);
        }
      });
      setPendingFiles([]);
      
      return attachments;
    } catch (error) {
      console.error('Upload failed:', error);
      alert(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      throw error;
    } finally {
      setIsUploading(false);
    }
  }, [pendingFiles, threadId]);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handlePaste = useCallback((e: ClipboardEvent | React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    const newPendingFiles: PendingFile[] = [];

    for (const item of Array.from(items)) {
      if (!item.type.startsWith('image/')) continue;

      const file = item.getAsFile();
      if (!file) continue;

      if (file.size > MAX_FILE_SIZE) {
        alert(`Pasted image too large. Maximum size is 10MB.`);
        continue;
      }

      const ext = '.' + (file.type.split('/')[1] || 'png');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const namedFile = new File([file], `pasted-image-${timestamp}${ext}`, { type: file.type });

      const previewUrl = URL.createObjectURL(namedFile);
      newPendingFiles.push({ file: namedFile, previewUrl });
    }

    if (newPendingFiles.length > 0) {
      e.preventDefault();
      setPendingFiles(prev => [...prev, ...newPendingFiles]);
    }
  }, []);

  return {
    pendingFiles,
    isUploading,
    fileInputRef,
    handleFileSelect,
    handleRemoveFile,
    handleRemoveAllFiles,
    uploadPendingFiles,
    openFilePicker,
    handlePaste,
    allowedExtensions: ALLOWED_EXTENSIONS,
  };
}
