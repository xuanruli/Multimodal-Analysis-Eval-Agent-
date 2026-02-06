'use client';

import { createContext, useContext } from 'react';

interface ThreadContextType {
  threadId: string | null;
}

export const ThreadContext = createContext<ThreadContextType>({ threadId: null });

export function useThreadId() {
  const context = useContext(ThreadContext);
  return context.threadId;
}

export function transformImagePath(path: string, threadId: string | null): string {
  const basePath = path.replace(/^\/data\/images\//, '/api/images/');
  if (threadId) {
    return `${basePath}?thread_id=${encodeURIComponent(threadId)}`;
  }
  return basePath;
}

