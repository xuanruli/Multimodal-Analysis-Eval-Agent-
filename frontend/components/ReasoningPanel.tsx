'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronRight, Loader2 } from 'lucide-react';

interface ReasoningPanelProps {
  reasoningText: string;
  isStreaming: boolean;
}

export function ReasoningPanel({ reasoningText, isStreaming }: ReasoningPanelProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const wasStreamingRef = useRef(false);

  useEffect(() => {
    if (isExpanded && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [reasoningText, isExpanded]);

  useEffect(() => {
    if (isStreaming) {
      setIsExpanded(true);
      wasStreamingRef.current = true;
    } else if (!isStreaming && wasStreamingRef.current && reasoningText) {
      setIsExpanded(false);
      wasStreamingRef.current = false;
    }
  }, [isStreaming, reasoningText]);

  if (!isStreaming && !reasoningText) {
    return null;
  }

  return (
    <div className="mb-3 transition-all duration-300 ease-out">
      <div className="bg-violet-50/80 backdrop-blur-sm border border-violet-200/50 rounded-xl overflow-hidden shadow-sm">
        {/* Header - clickable to toggle */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center gap-2 px-3 py-2 hover:bg-violet-100/50 transition-colors"
        >
          {isStreaming && !reasoningText ? (
            <Loader2 size={14} className="text-violet-500 animate-spin" />
          ) : (
            <ChevronRight 
              size={14} 
              className={`text-violet-400 transition-transform duration-200 ${
                isExpanded ? 'rotate-90' : ''
              }`}
            />
          )}
          <span className="text-[11px] text-violet-500 uppercase tracking-wider font-medium">
            Thinking
          </span>
          {isStreaming ? (
            <span className="flex items-center gap-1.5 ml-auto">
              <span className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-pulse" />
              <span className="text-[10px] text-violet-400">
                {reasoningText ? 'streaming' : 'waiting...'}
              </span>
            </span>
          ) : (
            <span className="text-[10px] text-violet-400 ml-auto">
              {reasoningText.length} chars
            </span>
          )}
        </button>

        {/* Content - collapsible (only show if there's text) */}
        {reasoningText && (
          <div
            className={`transition-all duration-300 ease-out overflow-hidden ${
              isExpanded ? 'max-h-32 opacity-100' : 'max-h-0 opacity-0'
            }`}
          >
            <div
              ref={scrollRef}
              className="px-3 pb-3 max-h-32 overflow-y-auto"
            >
              <p className="text-[13px] text-violet-600/70 font-mono leading-relaxed whitespace-pre-wrap">
                {reasoningText}
                {isStreaming && (
                  <span className="inline-block w-1.5 h-4 bg-violet-500/60 ml-0.5 animate-pulse" />
                )}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

