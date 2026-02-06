'use client';

import { useState, useEffect, useCallback } from 'react';
import { Navigation } from '@/components/Navigation';
import { ModelEvalLogo } from '@/components/Logo';
import { ChatInterface } from '@/components/ChatInterface';
import { FileManager } from '@/components/FileManager';
import { ReportViewer } from '@/components/ReportViewer';
import { View, Message, Sender, BackendFile, Report, Rendering, StreamReportDslOutputEvent, TableCell, SectionRendering, StreamEvent } from '@/types';
import { listBackendFiles, getBackendConfig, createConnectToken } from '@/lib/agentService';
import { useAuth } from '@/lib/auth';

const THREAD_ID_KEY = 'evalagent_thread_id';
const DEFAULT_SANDBOX_TIMEOUT = 5000;

function generateThreadId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: '1',
    text: "Hello! I'm EvalAgent, your AI evaluation assistant. I have access to evaluation data and can help you analyze model performance. What would you like to explore?",
    sender: Sender.AGENT,
    timestamp: new Date()
  }
];

const INITIAL_REPORTS: Report[] = [];

export default function Home() {
  const { user, isLoading: isAuthLoading, isAuthenticated, logout } = useAuth();
  const [currentView, setCurrentView] = useState<View>(View.CHAT);
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [backendFiles, setBackendFiles] = useState<BackendFile[]>([]);
  const [reports, setReports] = useState<Report[]>(INITIAL_REPORTS);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);

  const [threadId, setThreadId] = useState<string>('');
  const [sandboxTimeout, setSandboxTimeout] = useState(DEFAULT_SANDBOX_TIMEOUT);

  useEffect(() => {
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    const isReload = navEntries.length > 0 && navEntries[0].type === 'reload';

    if (isReload) {
      const newId = generateThreadId();
      sessionStorage.setItem(THREAD_ID_KEY, newId);
      setThreadId(newId);
      setMessages(INITIAL_MESSAGES);
    } else {
      const stored = sessionStorage.getItem(THREAD_ID_KEY);
      if (stored) {
        setThreadId(stored);
      } else {
        const newId = generateThreadId();
        sessionStorage.setItem(THREAD_ID_KEY, newId);
        setThreadId(newId);
      }
    }

    getBackendConfig().then(config => {
      if (config?.sandbox_timeout) {
        setSandboxTimeout(config.sandbox_timeout);
      }
    });
  }, []);

  const handleResetSession = useCallback(() => {
    const newId = generateThreadId();
    sessionStorage.setItem(THREAD_ID_KEY, newId);
    setThreadId(newId);
    setMessages(INITIAL_MESSAGES);
    fetchBackendFiles();
  }, []);

  useEffect(() => {
    if (isAuthenticated && threadId) {
      fetchBackendFiles();
    }
  }, [isAuthenticated, threadId]);

  const fetchBackendFiles = async () => {
    if (!threadId) return;

    setIsLoadingFiles(true);
    try {
      const files = await listBackendFiles(threadId);

      const mapFile = (name: string, category: 'docs' | 'images' | 'videos'): BackendFile => {
        const url = `/api/${category}/${name}?thread_id=${threadId}`;
        return {
          id: name,
          name: name,
          type: name.split('.').pop() || 'unknown',
          size: 0,
          mtime: Date.now(),
          url,
          category
        };
      };

      const docsFiles = files.docs.map((name: string) => mapFile(name, 'docs'));
      const imageFiles = files.images.map((name: string) => mapFile(name, 'images'));
      const videoFiles = (files.videos || []).map((name: string) => mapFile(name, 'videos'));

      setBackendFiles([...docsFiles, ...imageFiles, ...videoFiles]);
    } catch (error) {
      console.error('Failed to fetch backend files:', error);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleFilesUpdated = useCallback(() => {
    fetchBackendFiles();
  }, [threadId]);

  const handleResetRuntime = () => {
    handleResetSession();
  };

  // Transform image paths: /data/images/ -> /api/images/
  const transformPath = (path: string): string => {
    return path.replace(/\/data\/images\//g, '/api/images/');
  };

  // Transform paths in a TableCell
  const transformCell = (cell: TableCell): TableCell => {
    const result = { ...cell };
    if (result.path) {
      result.path = transformPath(result.path);
    }
    if (result.paths) {
      result.paths = result.paths.map(transformPath);
    }
    return result;
  };

  const transformRenderingPaths = (rendering: Rendering): Rendering => {
    switch (rendering.type) {
      case 'text':
        return { ...rendering, content: transformPath(rendering.content) };
      case 'image':
        return { ...rendering, path: transformPath(rendering.path) };
      case 'video':
        return { ...rendering, path: transformPath(rendering.path) };
      case 'table':
        return {
          ...rendering,
          rows: rendering.rows.map(row => row.map(transformCell))
        };
      case 'section':
        return {
          ...rendering,
          children: rendering.children.map(transformRenderingPaths)
        };
      default:
        return rendering;
    }
  };

  const extractTitle = (renderings?: Rendering[]): string => {
    if (renderings && renderings.length > 0) {
      for (const r of renderings) {
        if (r.type === 'text' && r.content) {
          const match = r.content.match(/^##?\s+(.+)$/m);
          if (match) return match[1].replace(/[✅❌⚠️🔶]/g, '').trim();
        }
        if (r.type === 'section' && (r as SectionRendering).title) {
          return (r as SectionRendering).title;
        }
      }
    }
    return `Report - ${new Date().toLocaleString()}`;
  };

  const handleReportUpdate = (reportId: string, renderings: Rendering[]) => {
    setReports(prev => prev.map(report =>
      report.id === reportId
        ? { ...report, renderings }
        : report
    ));
  };

  const playNotificationSound = useCallback(() => {
    try {
      const ctx = new AudioContext();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      
      oscillator.frequency.value = 880;
      oscillator.type = 'sine';
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.15);
      
      setTimeout(() => {
        const ctx2 = new AudioContext();
        const osc2 = ctx2.createOscillator();
        const gain2 = ctx2.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx2.destination);
        osc2.frequency.value = 1100;
        osc2.type = 'sine';
        gain2.gain.setValueAtTime(0.2, ctx2.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, ctx2.currentTime + 0.2);
        osc2.start();
        osc2.stop(ctx2.currentTime + 0.2);
      }, 150);
    } catch (e) {
      console.log('Audio not supported');
    }
  }, []);

  const handleReportDslOutput = useCallback((event: StreamReportDslOutputEvent) => {
    if (!event.renderings || event.renderings.length === 0) {
      return;
    }

    playNotificationSound();

    const timestamp = Date.now();
    const transformedRenderings = event.renderings.map(transformRenderingPaths);
    const title = extractTitle(event.renderings);

    const newReport: Report = {
      id: timestamp.toString(),
      title,
      renderings: transformedRenderings,
      generatedAt: new Date(),
      tags: ['Agent Generated'],
      threadId,
    };

    setReports(prev => [newReport, ...prev]);

    setMessages(prev => {
      const lastAgentMsgIndex = prev.findLastIndex(m => m.sender === Sender.AGENT);
      if (lastAgentMsgIndex === -1) {

        return [...prev, {
          id: (timestamp + 1).toString(),
          text: '',
          sender: Sender.AGENT,
          timestamp: new Date(),
          renderings: transformedRenderings
        }];
      }
      const updated = [...prev];
      updated[lastAgentMsgIndex] = {
        ...updated[lastAgentMsgIndex],
        text: '', // Clear text
        renderings: transformedRenderings,
        isThinking: false
      };
      return updated;
    });
  }, [threadId, playNotificationSound]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center flex flex-col items-center">
          <div className="animate-pulse mb-6">
            <ModelEvalLogo size={80} />
          </div>
          <p className="text-indigo-900/60 font-medium tracking-wide">
            Initializing EvalAgent...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen flex overflow-hidden">
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="blob bg-purple-200 w-64 sm:w-96 h-64 sm:h-96 top-0 left-0 translate-x-[-30%] translate-y-[-20%]"></div>
        <div className="blob bg-indigo-200 w-72 sm:w-[500px] h-72 sm:h-[500px] bottom-0 right-0 translate-x-[20%] translate-y-[20%]"></div>
        <div className="blob bg-amber-100 w-48 sm:w-64 h-48 sm:h-64 top-1/2 left-1/2 translate-x-[-50%] translate-y-[-50%] opacity-40"></div>
        <div className="absolute inset-0 bg-white/30 backdrop-blur-[100px]"></div>
      </div>

      {/* User Info Bar */}
      {user && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 bg-white/80 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg">
          {user.avatarUrl && (
            <img
              src={user.avatarUrl}
              alt={user.name || 'User'}
              className="w-8 h-8 rounded-full"
            />
          )}
          <span className="text-sm text-gray-700 font-medium">
            {user.name || user.email || 'User'}
          </span>
          <button
            onClick={logout}
            className="text-xs text-gray-500 hover:text-red-500 transition-colors"
          >
            Logout
          </button>
        </div>
      )}

      <div className="relative z-10 flex w-full h-full p-2 sm:p-4 md:p-6 gap-2 sm:gap-4 md:gap-6">
        <Navigation currentView={currentView} onViewChange={setCurrentView} />

        <main className="flex-1 glass-panel rounded-2xl sm:rounded-3xl shadow-2xl shadow-indigo-200/50 overflow-hidden relative flex flex-col">
          {currentView === View.CHAT && threadId && (
            <ChatInterface
              messages={messages}
              setMessages={setMessages}
              threadId={threadId}
              sandboxTimeout={sandboxTimeout}
              onResetRuntime={handleResetRuntime}
              onReportDslOutput={handleReportDslOutput}
              onFilesUpdated={handleFilesUpdated}
            />
          )}
          {currentView === View.FILES && (
            <FileManager
              files={backendFiles}
              isLoading={isLoadingFiles}
              onRefresh={fetchBackendFiles}
            />
          )}
          {currentView === View.REPORTS && (
            <ReportViewer reports={reports} onReportUpdate={handleReportUpdate} />
          )}
        </main>
      </div>
    </div>
  );
}
