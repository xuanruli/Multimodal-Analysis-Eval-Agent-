'use client';

import { useState } from 'react';
import { Message, Sender, Rendering } from '@/types';
import { User, Bot, FileText, Image as ImageIcon, ChevronDown, ChevronRight, Layers } from 'lucide-react';
import { MarkdownRenderer } from '../shared/MarkdownRenderer';
import { RenderingBlock } from '../renderings';
import { ReasoningPanel } from '../ReasoningPanel';

interface ChatMessageProps {
  message: Message;
  reasoningText?: string;
  isStreaming?: boolean;
  isLatest?: boolean;
}

function summarizeRenderings(renderings: Rendering[]): string {
  const counts: Record<string, number> = {};
  
  for (const r of renderings) {
    counts[r.type] = (counts[r.type] || 0) + 1;
  }
  
  const parts: string[] = [];
  for (const [type, count] of Object.entries(counts)) {
    parts.push(`${count} ${type}${count > 1 ? 's' : ''}`);
  }
  
  return parts.join(', ');
}

export function ChatMessage({ message, reasoningText, isStreaming, isLatest = true }: ChatMessageProps) {
  const isUser = message.sender === Sender.USER;
  const [expanded, setExpanded] = useState(isLatest);

  return (
    <div className={`flex gap-2 sm:gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
        isUser ? 'bg-indigo-100 text-indigo-600' : 'bg-white text-emerald-600'
      }`}>
        {isUser ? <User size={16} className="sm:w-[18px] sm:h-[18px]" /> : <Bot size={16} className="sm:w-[18px] sm:h-[18px]" />}
      </div>
      
      <div className={`rounded-2xl p-3 sm:p-5 shadow-sm text-sm leading-relaxed ${
        isUser 
          ? 'max-w-[85%] sm:max-w-[80%] bg-indigo-600 text-white rounded-br-none' 
          : 'flex-1 bg-white/90 text-slate-700 rounded-bl-none border border-white/50'
      }`}>
        {/* Attachments */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="mb-2 space-y-2">
            {message.attachments.map((attachment, idx) => (
              <div key={idx} className={`flex items-center gap-2 p-2 rounded-lg ${
                isUser ? 'bg-indigo-500/30' : 'bg-slate-100'
              }`}>
                {attachment.previewUrl ? (
                  <img 
                    src={attachment.previewUrl} 
                    alt={attachment.name}
                    className="w-10 h-10 object-cover rounded"
                  />
                ) : attachment.type.startsWith('image/') ? (
                  <div className={`w-10 h-10 rounded flex items-center justify-center ${
                    isUser ? 'bg-indigo-400/30' : 'bg-slate-200'
                  }`}>
                    <ImageIcon size={16} />
                  </div>
                ) : (
                  <div className={`w-10 h-10 rounded flex items-center justify-center ${
                    isUser ? 'bg-indigo-400/30' : 'bg-slate-200'
                  }`}>
                    <FileText size={16} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{attachment.name}</p>
                  <p className={`text-[10px] ${isUser ? 'text-indigo-200' : 'text-slate-400'}`}>
                    {(attachment.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Message content */}
        {!isUser ? (
          <div className="markdown-body prose prose-sm max-w-none prose-p:my-1 prose-headings:font-serif prose-strong:font-bold prose-strong:text-slate-800">
            {/* Reasoning panel - shows when thinking, streaming, or has stored reasoning */}
            {(message.isThinking || isStreaming || reasoningText || message.reasoningText) && (
              <ReasoningPanel 
                reasoningText={reasoningText || message.reasoningText || ''} 
                isStreaming={message.isThinking || isStreaming || false} 
              />
            )}
            
            {message.renderings && message.renderings.length > 0 ? (
              expanded ? (
                <div className="space-y-4">
                  {message.renderings.map((rendering, idx) => (
                    <RenderingBlock key={idx} rendering={rendering} path={[idx]} />
                  ))}
                </div>
              ) : (
                <button
                  onClick={() => setExpanded(true)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors w-full text-left"
                >
                  <Layers size={16} className="text-slate-400 shrink-0" />
                  <span className="text-sm text-slate-600 flex-1">
                    Report: {summarizeRenderings(message.renderings)}
                  </span>
                  <ChevronRight size={16} className="text-slate-400" />
                </button>
              )
            ) : message.text ? (
              <MarkdownRenderer>{message.text}</MarkdownRenderer>
            ) : null}
          </div>
        ) : (
          <span className="whitespace-pre-wrap">{message.text || (message.attachments ? '' : '')}</span>
        )}
        
        <div className={`text-[10px] mt-2 opacity-70 ${isUser ? 'text-indigo-200' : 'text-slate-400'}`}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
}

