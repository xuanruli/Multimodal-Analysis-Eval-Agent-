'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Message, Sender, Attachment, StreamReportDslOutputEvent } from '@/types';
import { Send, Loader2, Square, RotateCcw, Activity, Zap, Paperclip, ArrowDown } from 'lucide-react';
import { askAgentStream, cancelAgent } from '@/lib/agentService';
import { useFileUpload } from '@/hooks/useFileUpload';
import { ChatMessage, FilePreview } from './chat';
import { ThreadContext } from './renderings';
import { AgentStatusBar } from './AgentStatusBar';
import { SessionTimer } from './SessionTimer';
import { FIX_REQUEST_EVENT, FixRequestDetail } from './renderings/MermaidBlock';

interface ChatInterfaceProps {
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  threadId: string;
  sandboxTimeout: number;
  onResetRuntime: () => void;
  onReportDslOutput?: (event: StreamReportDslOutputEvent) => void;
  onFilesUpdated?: () => void;
}

export function ChatInterface({
  messages,
  setMessages,
  threadId,
  sandboxTimeout,
  onResetRuntime,
  onReportDslOutput,
  onFilesUpdated
}: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [currentNode, setCurrentNode] = useState<string | null>(null);
  const [currentPhase, setCurrentPhase] = useState<string | null>(null);
  const [reasoningText, setReasoningText] = useState('');
  const [showScrollButton, setShowScrollButton] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isExecutingRef = useRef(false);
  const isStoppingRef = useRef(false);
  const wasCancelledRef = useRef(false);

  const {
    pendingFiles,
    isUploading,
    fileInputRef,
    handleFileSelect,
    handleRemoveFile,
    uploadPendingFiles,
    openFilePicker,
    handlePaste,
    allowedExtensions,
  } = useFileUpload(threadId);

  // Scroll to bottom function
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior });
    }
  }, []);

  useEffect(() => {
    scrollToBottom('instant');
  }, [messages.length, scrollToBottom]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollButton(!isNearBottom);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-resize textarea
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);

    // Auto-resize
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, []);

  useEffect(() => {
    if (!input && textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [input]);

  const sendFixRequest = useCallback(async (message: string) => {
    if (isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text: message,
      sender: Sender.USER,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    setTimeout(() => scrollToBottom(), 100);

    const agentMsgId = (Date.now() + 1).toString();
    setMessages(prev => [...prev, {
      id: agentMsgId,
      text: '',
      sender: Sender.AGENT,
      timestamp: new Date(),
      isThinking: true
    }]);

    setIsStreaming(true);
    setReasoningText('');
    let accumulatedText = '';
    let accumulatedReasoning = '';

    const controller = new AbortController();
    abortControllerRef.current = controller;

    await askAgentStream(
      message,
      { threadId, signal: controller.signal },
      {
        onToken: (content) => {
          if (content) {
            accumulatedText += content;
            if (!isExecutingRef.current) {
              setMessages(prev => prev.map(msg =>
                msg.id === agentMsgId
                  ? { ...msg, text: accumulatedText, isThinking: false }
                  : msg
              ));
            }
          }
        },
        onReasoning: (content) => {
          if (content) {
            accumulatedReasoning += content;
            setReasoningText(prev => prev + content);
            setMessages(prev => prev.map(msg =>
              msg.id === agentMsgId
                ? { ...msg, reasoningText: accumulatedReasoning }
                : msg
            ));
          }
        },
        onUpdate: (node) => {
          setCurrentNode(node);
          if (node === 'execute_tools') {
            setIsExecuting(true);
            isExecutingRef.current = true;
          } else if (node === 'generate') {
            setIsExecuting(false);
            isExecutingRef.current = false;
            setCurrentPhase(null);
          } else if (node === 'finish') {
            setIsExecuting(false);
            isExecutingRef.current = false;
            setCurrentPhase(null);
            setMessages(prev => prev.map(msg =>
              msg.id === agentMsgId && !msg.renderings
                ? { ...msg, text: accumulatedText, isThinking: false }
                : msg
            ));
          }
        },
        onPhase: (event) => {
          if (event.status === 'started') {
            setCurrentPhase(event.name);
          } else if (event.status === 'completed') {
            setCurrentPhase(null);
          }
        },
        onReportDslOutput: (event) => onReportDslOutput?.(event),
        onFilesUpdated: () => onFilesUpdated?.(),
        onDone: () => {
          setIsLoading(false);
          setIsStreaming(false);
          setIsExecuting(false);
          isExecutingRef.current = false;
          setCurrentNode(null);
          setCurrentPhase(null);

          setMessages(prev => prev.map(msg =>
            msg.id === agentMsgId
              ? {
                ...msg,
                text: msg.renderings ? '' : accumulatedText,
                isThinking: false,
                reasoningText: accumulatedReasoning || undefined,
              }
              : msg
          ));
        },
        onError: (error) => {
          isExecutingRef.current = false;
          if (isStoppingRef.current) {
            isStoppingRef.current = false;
            setMessages(prev => prev.map(msg =>
              msg.id === agentMsgId
                ? { ...msg, text: accumulatedText || '[Cancelled]', isThinking: false, reasoningText: accumulatedReasoning || undefined }
                : msg
            ));
          } else {
            console.error('Streaming error:', error);
            setMessages(prev => prev.map(msg =>
              msg.id === agentMsgId
                ? { ...msg, text: accumulatedText || `Error: ${error.message}`, isThinking: false, reasoningText: accumulatedReasoning || undefined }
                : msg
            ));
          }
          setIsLoading(false);
          setIsStreaming(false);
          setIsExecuting(false);
          setCurrentNode(null);
          setCurrentPhase(null);
        }
      }
    );
  }, [isLoading, threadId, setMessages, scrollToBottom, onReportDslOutput, onFilesUpdated]);

  useEffect(() => {
    const handleFixRequest = (e: Event) => {
      const { componentType, errorMessage, content } = (e as CustomEvent<FixRequestDetail>).detail;
      
      const fixRequest = `The ${componentType} diagram has a rendering error. Please fix it.

**Error:** ${errorMessage}

**Current code:**
\`\`\`
${content}
\`\`\`

Please regenerate with correct syntax.`;
      
      sendFixRequest(fixRequest);
    };
    
    window.addEventListener(FIX_REQUEST_EVENT, handleFixRequest);
    return () => window.removeEventListener(FIX_REQUEST_EVENT, handleFixRequest);
  }, [sendFixRequest]);

  const handleSend = async () => {
    if ((!input.trim() && pendingFiles.length === 0) || isLoading) return;

    let uploadedAttachments: Attachment[] = [];
    if (pendingFiles.length > 0) {
      try {
        uploadedAttachments = await uploadPendingFiles();
      } catch {
        return;
      }
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      text: input,
      sender: Sender.USER,
      timestamp: new Date(),
      attachments: uploadedAttachments.length > 0 ? uploadedAttachments : undefined,
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    setTimeout(() => scrollToBottom(), 100);

    const agentMsgId = (Date.now() + 1).toString();
    setMessages(prev => [...prev, {
      id: agentMsgId,
      text: '',
      sender: Sender.AGENT,
      timestamp: new Date(),
      isThinking: true
    }]);

    setIsStreaming(true);
    setReasoningText('');
    let accumulatedText = '';
    let accumulatedReasoning = '';

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let questionToSend = userMsg.text;
    if (wasCancelledRef.current) {
      questionToSend = `[Previous request was cancelled by user.]\n${userMsg.text}`;
      wasCancelledRef.current = false;
    }

    await askAgentStream(
      questionToSend,
      {
        threadId,
        attachments: uploadedAttachments.length > 0 ? uploadedAttachments : undefined,
        signal: controller.signal,
      },
      {
        onToken: (content) => {
          if (content) {
            accumulatedText += content;
            if (!isExecutingRef.current) {
              setMessages(prev => prev.map(msg =>
                msg.id === agentMsgId
                  ? { ...msg, text: accumulatedText, isThinking: false }
                  : msg
              ));
            }
          }
        },
        onReasoning: (content) => {
          if (content) {
            accumulatedReasoning += content;
            setReasoningText(prev => prev + content);
            setMessages(prev => prev.map(msg =>
              msg.id === agentMsgId
                ? { ...msg, reasoningText: accumulatedReasoning }
                : msg
            ));
          }
        },
        onUpdate: (node) => {
          setCurrentNode(node);
          if (node === 'execute_tools') {
            setIsExecuting(true);
            isExecutingRef.current = true;
          } else if (node === 'generate') {
            setIsExecuting(false);
            isExecutingRef.current = false;
            setCurrentPhase(null);
          } else if (node === 'finish') {
            setIsExecuting(false);
            isExecutingRef.current = false;
            setCurrentPhase(null);
            setMessages(prev => prev.map(msg =>
              msg.id === agentMsgId && !msg.renderings
                ? { ...msg, text: accumulatedText, isThinking: false }
                : msg
            ));
          }
        },
        onPhase: (event) => {
          // Track current tool phase for status bar
          if (event.status === 'started') {
            setCurrentPhase(event.name);
          } else if (event.status === 'completed') {
            setCurrentPhase(null);
          }
        },
        onReportDslOutput: (event) => onReportDslOutput?.(event),
        onFilesUpdated: () => onFilesUpdated?.(),
        onDone: () => {
          setIsLoading(false);
          setIsStreaming(false);
          setIsExecuting(false);
          isExecutingRef.current = false;
          setCurrentNode(null);
          setCurrentPhase(null);

          setMessages(prev => prev.map(msg =>
            msg.id === agentMsgId
              ? {
                ...msg,
                text: msg.renderings ? '' : accumulatedText,
                isThinking: false,
                reasoningText: accumulatedReasoning || undefined,
              }
              : msg
          ));
        },
        onError: (error) => {
          isExecutingRef.current = false;
          if (isStoppingRef.current) {
            isStoppingRef.current = false;
            setMessages(prev => prev.map(msg =>
              msg.id === agentMsgId
                ? { ...msg, text: accumulatedText || '[Cancelled]', isThinking: false, reasoningText: accumulatedReasoning || undefined }
                : msg
            ));
          } else {
            console.error('Streaming error:', error);
            setMessages(prev => prev.map(msg =>
              msg.id === agentMsgId
                ? { ...msg, text: accumulatedText || `Error: ${error.message}`, isThinking: false, reasoningText: accumulatedReasoning || undefined }
                : msg
            ));
          }
          setIsLoading(false);
          setIsStreaming(false);
          setIsExecuting(false);
          setCurrentNode(null);
          setCurrentPhase(null);
        }
      }
    );
  };

  const handleStop = async () => {
    isStoppingRef.current = true;
    wasCancelledRef.current = true;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    await cancelAgent(threadId);
    
    setIsLoading(false);
    setIsStreaming(false);
    setIsExecuting(false);
    isExecutingRef.current = false;
    setCurrentNode(null);
    setCurrentPhase(null);
  };

  const handleReset = () => {
    onResetRuntime();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isBusy = isLoading || isStreaming || isUploading;

  const sessionCreatedAt = parseInt(threadId.split('-')[1] || Date.now().toString());

  return (
    <ThreadContext.Provider value={{ threadId }}>
      <div className="flex flex-col h-full relative">
        {/* Header */}
        <header className="flex-none p-4 sm:p-6 pb-3 sm:pb-4 border-b border-white/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2 className="text-xl sm:text-3xl font-serif font-medium text-slate-800">Project Discussion</h2>
            <p className="text-slate-500 text-sm sm:text-base mt-0.5 sm:mt-1">Collaborate with EvalAgent</p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
            <AgentStatusBar
              currentNode={currentNode as 'generate' | 'execute_tools' | 'handle_outputs' | 'finish' | null}
              currentPhase={currentPhase as 'execute_code' | 'analyze_multimodal' | null}
              isStreaming={isStreaming}
              isExecuting={isExecuting}
            />

            <div className="flex items-center gap-1 bg-white/60 p-1 rounded-lg border border-slate-200/50">
              <div className="mr-2">
                <SessionTimer
                  createdAt={sessionCreatedAt}
                  duration={sandboxTimeout}
                  onExpire={handleReset}
                />
              </div>

              <button
                onClick={handleStop}
                disabled={!isBusy}
                className="p-1.5 text-slate-500 hover:text-red-500 hover:bg-white rounded-md transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                title="Stop"
              >
                <Square size={14} fill="currentColor" />
              </button>

              <button
                onClick={handleReset}
                className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-white rounded-md transition-all"
                title="Restart Runtime"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>
        </header>

        {/* Messages */}
        <div
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto px-3 sm:px-6 py-3 sm:py-4 space-y-4 sm:space-y-6 scroll-smooth relative"
        >
          {messages.map((msg, index) => {
            const isLastAgentMessage = msg.sender === Sender.AGENT && index === messages.length - 1;
            // Only the latest agent message with renderings should be expanded
            // Older messages show collapsed previews to reduce memory usage
            const isLatest = index === messages.length - 1 || (msg.sender === Sender.AGENT && isLastAgentMessage);
            return (
              <ChatMessage
                key={msg.id}
                message={msg}
                reasoningText={isLastAgentMessage ? reasoningText : undefined}
                isStreaming={isLastAgentMessage ? isStreaming : undefined}
                isLatest={isLatest}
              />
            );
          })}

          {isExecuting && (
            <div className="flex justify-center py-4">
              <div className="bg-white/80 backdrop-blur px-3 sm:px-4 py-2 rounded-full border border-indigo-100 shadow-lg flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-indigo-800">
                <Activity size={14} className="sm:w-4 sm:h-4 animate-spin" />
                <span className="font-medium">Executing...</span>
              </div>
            </div>
          )}

          <div ref={scrollRef} />

          {/* Scroll to bottom button */}
          {showScrollButton && (
            <button
              onClick={() => scrollToBottom()}
              className="sticky bottom-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-sm border border-slate-200 shadow-lg rounded-full p-2.5 hover:bg-white hover:scale-105 transition-all z-10"
              title="Scroll to bottom"
            >
              <ArrowDown size={18} className="text-slate-600" />
            </button>
          )}
        </div>

        {/* Input Area */}
        <div className="flex-none p-3 sm:p-6 pt-2 pb-20 sm:pb-6">
          <FilePreview files={pendingFiles} onRemove={handleRemoveFile} />

          <div className="glass-panel p-2 rounded-2xl flex items-end gap-2 shadow-lg shadow-indigo-100/50">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={allowedExtensions.join(',')}
              onChange={handleFileSelect}
              className="hidden"
            />

            <button
              onClick={openFilePicker}
              disabled={isBusy}
              className="p-2.5 sm:p-3 text-slate-500 hover:text-indigo-600 hover:bg-white rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0 relative"
              title="Attach files"
            >
              {isUploading ? (
                <Loader2 size={18} className="sm:w-5 sm:h-5 animate-spin" />
              ) : (
                <>
                  <Paperclip size={18} className="sm:w-5 sm:h-5" />
                  {pendingFiles.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-white text-[10px] rounded-full flex items-center justify-center">
                      {pendingFiles.length}
                    </span>
                  )}
                </>
              )}
            </button>

            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={pendingFiles.length > 0 ? "Add a message (optional)..." : "Ask EvalAgent..."}
              className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-2 sm:py-3 px-2 text-sm sm:text-base text-slate-700 placeholder:text-slate-400 focus:outline-none"
              rows={1}
              style={{ minHeight: '44px', maxHeight: '200px' }}
            />

            <button
              type="submit"
              onClick={handleSend}
              disabled={(!input.trim() && pendingFiles.length === 0) || isBusy}
              className={`p-2.5 sm:p-3 rounded-xl transition-all duration-300 shrink-0 ${(input.trim() || pendingFiles.length > 0) && !isBusy
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-300 hover:bg-indigo-700 hover:scale-105'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
            >
              {isUploading ? <Loader2 size={18} className="sm:w-5 sm:h-5 animate-spin" /> :
                isStreaming ? <Zap size={18} className="sm:w-5 sm:h-5 animate-pulse" /> :
                  isLoading ? <Loader2 size={18} className="sm:w-5 sm:h-5 animate-spin" /> :
                    <Send size={18} className="sm:w-5 sm:h-5" />}
            </button>
          </div>

          <div className="text-center mt-2 text-[10px] sm:text-xs text-slate-400">
            {isUploading ? 'Uploading files...' :
              isStreaming ? 'Streaming response...' :
                'Connected to Modal backend (streaming mode). AI can make mistakes.'}
          </div>
        </div>
      </div>
    </ThreadContext.Provider>
  );
}
