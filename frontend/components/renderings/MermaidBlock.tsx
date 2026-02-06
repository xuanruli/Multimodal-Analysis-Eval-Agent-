'use client';

import { useEffect, useRef, useState, useId } from 'react';
import { MermaidRendering } from '@/types';
import { Wand2 } from 'lucide-react';

export const FIX_REQUEST_EVENT = 'fix-request';
export interface FixRequestDetail {
  componentType: string;
  errorMessage: string;
  content: string;
}

interface MermaidBlockProps {
  rendering: MermaidRendering;
}

export function MermaidBlock({ rendering }: MermaidBlockProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const uniqueId = useId().replace(/:/g, '-');

  // Cleanup any orphaned SVG/div elements created by Mermaid in the document body
  const cleanupMermaidElements = () => {
    // Mermaid creates elements with various ID patterns containing our uniqueId
    document.querySelectorAll(`[id*="${uniqueId}"]`).forEach(el => {
      // Only remove if it's outside our component (orphaned in body)
      if (!containerRef.current?.contains(el)) {
        el.remove();
      }
    });
  };

  useEffect(() => {
    let cancelled = false;

    const renderMermaid = async () => {
      try {
        const mermaid = (await import('mermaid')).default;
        
        mermaid.initialize({
          startOnLoad: false,
          theme: 'default',
          securityLevel: 'loose',
          fontFamily: 'Inter, system-ui, sans-serif',
          flowchart: {
            useMaxWidth: false,
            htmlLabels: true,
            nodeSpacing: 50,
            rankSpacing: 50,
          },
        });

        const { svg: renderedSvg } = await mermaid.render(
          `mermaid-${uniqueId}`,
          rendering.content
        );

        if (!cancelled) {
          setSvg(renderedSvg);
          setError(null);
          cleanupMermaidElements();
        }
      } catch (err) {
        if (!cancelled) {
          const errorMessage = err instanceof Error ? err.message : 'Failed to render diagram';
          console.error('Mermaid render error:', err);
          setError(errorMessage);
          cleanupMermaidElements();
        }
      }
    };

    renderMermaid();

    return () => {
      cancelled = true;
      cleanupMermaidElements();
    };
  }, [rendering.content, uniqueId]);

  const handleAskFix = () => {
    if (!error) return;
    window.dispatchEvent(new CustomEvent<FixRequestDetail>(FIX_REQUEST_EVENT, {
      detail: {
        componentType: 'mermaid',
        errorMessage: error,
        content: rendering.content,
      }
    }));
  };

  return (
    <div className="my-4">
      {rendering.title && (
        <h4 className="text-lg font-semibold text-slate-800 mb-3">
          {rendering.title}
        </h4>
      )}
      
      <div 
        ref={containerRef}
        className="bg-white rounded-xl border border-slate-100 p-4 overflow-x-auto"
      >
        {error ? (
          <div className="text-red-500 text-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium">Diagram Error:</span>
              <button
                onClick={handleAskFix}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
              >
                <Wand2 size={14} />
                Ask Agent to Fix
              </button>
            </div>
            <pre className="bg-red-50 p-3 rounded-lg text-xs overflow-auto">
              {error}
            </pre>
            <details className="mt-2">
              <summary className="cursor-pointer text-slate-500 text-xs">
                Show raw code
              </summary>
              <pre className="mt-2 bg-slate-100 p-3 rounded-lg text-xs overflow-auto">
                {rendering.content}
              </pre>
            </details>
          </div>
        ) : svg ? (
          <div 
            className="flex justify-center overflow-auto max-h-[400px] [&>svg]:max-h-[380px]"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div className="flex items-center justify-center py-8 text-slate-400">
            <div className="animate-pulse">Loading diagram...</div>
          </div>
        )}
      </div>
    </div>
  );
}

