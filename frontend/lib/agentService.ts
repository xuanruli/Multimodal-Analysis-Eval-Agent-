import { Attachment, FilesResponse, HealthResponse, StreamEvent, StreamReportDslOutputEvent, StreamPhaseEvent } from '@/types';

export interface ExportRequest {
  reportId: string;
  title: string;
  html: string;  // HTML content from frontend
  threadId: string;  // For reading sandbox files
}

export interface ExportResponse {
  url?: string;
  error?: string;
}

export interface ConfigResponse {
  sandbox_timeout: number;
  max_iterations: number;
  max_upload_size: number;
}

export async function healthCheck(): Promise<boolean> {
  try {
    const response = await fetch('/api/agent/health');
    if (!response.ok) return false;

    const data: HealthResponse = await response.json();
    return data.status === 'ok';
  } catch (error) {
    console.error('Health check failed:', error);
    return false;
  }
}

export async function getBackendConfig(): Promise<ConfigResponse | null> {
  try {
    const response = await fetch('/api/agent/config');
    if (!response.ok) {
      console.error('Failed to fetch config:', response.status);
      return null;
    }

    const data: ConfigResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Config fetch failed:', error);
    return null;
  }
}

export async function cancelAgent(threadId: string): Promise<boolean> {
  try {
    const response = await fetch(`/api/agent/cancel/${threadId}`, {
      method: 'POST',
    });
    if (!response.ok) {
      console.error('Failed to cancel agent:', response.status);
      return false;
    }
    const data = await response.json();
    return data.status === 'cancelled';
  } catch (error) {
    console.error('Cancel agent failed:', error);
    return false;
  }
}

export async function listBackendFiles(threadId?: string): Promise<FilesResponse> {
  try {
    const url = threadId ? `/api/agent/files?thread_id=${threadId}` : '/api/agent/files';
    const response = await fetch(url);

    if (!response.ok) {
      console.error('Failed to list files:', response.status);
      return { docs: [], images: [], videos: [] };
    }

    const data: FilesResponse = await response.json();
    return { docs: data.docs || [], images: data.images || [], videos: data.videos || [] };
  } catch (error) {
    console.error('List files failed:', error);
    return { docs: [], images: [], videos: [] };
  }
}

export async function createConnectToken(threadId: string): Promise<{ url: string; token: string } | null> {
  try {
    const response = await fetch(`/api/agent/sandbox/${threadId}/connect`);
    if (!response.ok) {
      console.error('Failed to create connect token:', response.status);
      return null;
    }
    return await response.json();
  } catch (error) {
    console.error('Connect token creation failed:', error);
    return null;
  }
}

export async function uploadFile(
  file: File,
  threadId: string
): Promise<Attachment> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('thread_id', threadId);

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Upload failed: ${response.status}`);
  }

  return await response.json();
}

export async function askAgentStream(
  question: string,
  options: {
    threadId?: string;
    debug?: boolean;
    attachments?: Attachment[];
    signal?: AbortSignal;
  } = {},
  callbacks: {
    onToken: (content: string) => void;
    onUpdate: (node: string, data: Record<string, unknown>) => void;
    onReportDslOutput?: (event: StreamReportDslOutputEvent) => void;
    onReasoning?: (content: string) => void;
    onPhase?: (event: StreamPhaseEvent) => void;
    onFilesUpdated?: (event: StreamEvent) => void;
    onDone: () => void;
    onError: (error: Error) => void;
  }
): Promise<void> {
  try {
    const response = await fetch('/api/agent/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        question,
        thread_id: options.threadId ?? 'default',
        debug: options.debug ?? false,
        attachments: options.attachments ?? null,
      }),
      signal: options.signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Server returned ${response.status} - ${errorData.error || 'Unknown error'}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Response body is not readable');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6).trim();

          if (data === '[DONE]') {
            callbacks.onDone();
            return;
          }

          try {
            const event: StreamEvent = JSON.parse(data);

            if (event.type === 'token') {
              callbacks.onToken(event.content);
              if (event.tool_calls && Array.isArray(event.tool_calls)) {
                for (const tc of event.tool_calls) {
                  if (tc.name === 'analyze_multimodal') {
                    callbacks.onPhase?.({ type: 'phase', name: 'analyze_multimodal', status: 'started' });
                  } else if (tc.name === 'execute_code') {
                    callbacks.onPhase?.({ type: 'phase', name: 'execute_code', status: 'started' });
                  }
                }
              }
            } else if (event.type === 'update') {
              callbacks.onUpdate(event.node, event.data as Record<string, unknown>);
            } else if (event.type === 'report_dsl_output') {
              callbacks.onReportDslOutput?.(event);
            } else if (event.type === 'reasoning') {
              callbacks.onReasoning?.(event.content);
            } else if (event.type === 'phase') {
              callbacks.onPhase?.(event);
            } else if (event.type === 'files_updated') {
              callbacks.onFilesUpdated?.(event);
            } else if (event.type === 'error') {
              callbacks.onError(new Error(event.message));
              return;
            }
          } catch (parseError) {
            console.warn('Failed to parse SSE event:', data, parseError);
          }
        }
      }
    }

    if (buffer.startsWith('data: ')) {
      const data = buffer.slice(6).trim();
      if (data && data !== '[DONE]') {
        try {
          const event: StreamEvent = JSON.parse(data);
          if (event.type === 'token') {
            callbacks.onToken(event.content);
          }
        } catch {
        }
      }
    }

    callbacks.onDone();
  } catch (error) {
    console.error('Stream agent failed:', error);
    callbacks.onError(error instanceof Error ? error : new Error('Unknown streaming error'));
  }
}

export async function exportReportToGCS(request: ExportRequest): Promise<ExportResponse> {
  try {
    const response = await fetch('/api/agent/export', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    const data = await response.json();

    if (!response.ok) {
      return { error: data.error || `Export failed: ${response.status}` };
    }

    return { url: data.url };
  } catch (error) {
    console.error('Export failed:', error);
    return { error: error instanceof Error ? error.message : 'Export failed' };
  }
}
