'use client';

import { useState, useCallback, useRef } from 'react';
import { Report, Rendering } from '@/types';
import { FileText, Calendar, Tag, Edit3, X, Check, Upload, Loader2 } from 'lucide-react';
import { RenderingBlock, EditProvider, ThreadContext } from './renderings';
import { exportReportToGCS } from '@/lib/agentService';
import { MarkdownRenderer } from './shared/MarkdownRenderer';

interface ReportViewerProps {
  reports: Report[];
  onReportUpdate?: (reportId: string, renderings: Rendering[]) => void;
}

// When user export the report, parse tailwind css and don't rely on next js
function generateHTMLDocument(
  contentHtml: string, 
  title: string, 
  generatedAt: string, 
  tags: string[],
  extractedStyles: string = ''
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <!-- Google Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Playfair+Display:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">
  <!-- Extracted styles from the app -->
  <style>
    ${extractedStyles}
  </style>
  <!-- 
    Only override FONTS here. Colors come from extractedStyles above.
    DO NOT use !important on colors - it breaks Tailwind's color utilities.
  -->
  <style>
    /* === FONT OVERRIDES ONLY (from globals.css) === */
    
    /* Body font - Inter */
    body {
      /* Match Tailwind config stack: sans: ['Inter','system-ui','sans-serif'] */
      font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI',
        Roboto, 'Helvetica Neue', Arial, 'Noto Sans', 'Liberation Sans', sans-serif !important;
      font-weight: 500 !important; /* Slightly heavier than default 400 */
      color: #1e293b !important; /* Darker base text color (slate-800) */
    }

    /* Font rendering - use auto instead of antialiased for bolder appearance */
    html {
      -webkit-text-size-adjust: 100%;
      text-rendering: optimizeLegibility;
      -webkit-font-smoothing: auto; /* 'auto' renders heavier than 'antialiased' */
      -moz-osx-font-smoothing: auto;
      font-feature-settings: normal;
      font-variation-settings: normal;
    }
    
    /* Bold text - ensure it's actually bold */
    strong, b, th, .font-bold, .font-semibold {
      font-weight: 700 !important;
      color: #0f172a !important; /* Even darker for bold (slate-900) */
    }
    
    /* Headings font - Playfair Display */
    h1, h2, h3, h4, h5, h6, .font-serif, .report-export-title {
      /* Match Tailwind config stack: serif: ['Playfair Display','Georgia','serif'] */
      font-family: 'Playfair Display', Georgia, 'Times New Roman', serif !important;
      font-weight: 700 !important;
      color: #0f172a !important; /* slate-900 */
    }
    
    /* Code font - Monospace */
    code, pre, kbd, samp, .markdown-body code {
      font-family: 'Menlo', 'Monaco', 'Courier New', monospace !important;
    }
    
    /* === MARKDOWN STYLES (copied from globals.css) === */
    /* These MUST be explicit because extractedStyles often misses globals.css rules */
    
    /* Code blocks - dark background */
    .markdown-body pre {
      background-color: #1e1e1e !important;
      border-radius: 0.5rem !important;
      padding: 1rem !important;
      overflow-x: auto !important;
      margin: 1rem 0 !important;
      color: #d4d4d4 !important;
      border: 1px solid rgba(255, 255, 255, 0.1) !important;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1) !important;
      /* Prevent code blocks from overflowing */
      max-width: 100% !important;
      white-space: pre-wrap !important;
      word-wrap: break-word !important;
    }
    
    /* Code font inside pre - MUST override any conflicting styles */
    .markdown-body pre code,
    pre code,
    .prose pre code,
    .prose-slate pre code {
      font-family: 'Menlo', 'Monaco', 'Courier New', monospace !important;
      font-size: 0.875em !important;
      background: none !important;
      background-color: transparent !important;
      padding: 0 !important;
      color: #d4d4d4 !important; /* Explicit light gray, not inherit */
      white-space: pre-wrap !important;
    }
    
    /* Inline code - purple style */
    .markdown-body :not(pre) > code {
      background-color: rgba(99, 102, 241, 0.1) !important;
      color: #4f46e5 !important;
      padding: 0.2em 0.4em !important;
      border-radius: 0.25rem !important;
      font-weight: 500 !important;
      font-size: 0.875em !important;
    }
    
    /* Lists */
    .markdown-body ul {
      list-style-type: disc !important;
      padding-left: 1.5rem !important;
      margin: 0.5rem 0 !important;
    }
    .markdown-body ol {
      list-style-type: decimal !important;
      padding-left: 1.5rem !important;
      margin: 0.5rem 0 !important;
    }
    
    /* Blockquote */
    .markdown-body blockquote {
      border-left: 4px solid #e5e7eb !important;
      padding-left: 1rem !important;
      color: #475569 !important; /* slate-600, darker than before */
      font-style: italic !important;
      margin: 1rem 0 !important;
      font-weight: 450 !important;
    }
    
    /* Paragraphs and general text */
    p, li, span {
      color: #334155 !important; /* slate-700 */
    }
    
    /* Markdown bold within text */
    .markdown-body strong, .markdown-body b,
    .prose strong, .prose b {
      font-weight: 700 !important;
      color: #0f172a !important;
    }
    
    /* === LAYOUT FIXES (not colors) === */
    html, body { 
      margin: 0; 
      padding: 0;
      min-height: 100vh;
      overflow-x: hidden;
      overflow-y: auto !important;
      background: #FDFBF7; /* fallback only, not !important */
    }
    body {
      padding: 2rem;
      line-height: 1.6;
    }
    
    /* Table cell padding - ensure spacing from edges (matches px-6 py-4) */
    th, td {
      padding: 1rem 1.5rem !important;
    }
    /* Table headers - bold and dark */
    th {
      font-weight: 700 !important;
      color: #0f172a !important;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    /* Table body text */
    td {
      color: #334155 !important; /* slate-700 */
      font-weight: 450 !important;
    }
    
    .report-export-wrapper {
      max-width: 1400px;
      margin: 0 auto;
      background: white;
      border-radius: 1rem;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
      padding: 2rem 3rem;
    }
    .report-export-header {
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 1.5rem;
      margin-bottom: 2rem;
    }
    .report-export-title {
      /* Match frontend: text-2xl sm:text-4xl */
      font-size: 1.5rem; /* 24px */
      line-height: 2rem; /* Tailwind text-2xl */
      font-weight: 700; /* browser default for h1 is bold; keep explicit */
      color: #1e293b;
      margin: 0 0 0.5rem 0;
    }
    @media (min-width: 640px) {
      .report-export-title {
        font-size: 2.25rem; /* 36px */
        line-height: 2.5rem; /* Tailwind text-4xl */
      }
    }
    .report-export-meta {
      font-size: 0.875rem;
      color: #64748b;
    }
    /* Ensure scrolling works */
    * { overflow: visible; }
    html, body { overflow-y: auto !important; }
    pre, .table-cell-scroll, td > div { overflow: auto; }
    
    /* Make sections always expanded in export */
    [class*="max-h-0"] { max-height: none !important; }
    [class*="opacity-0"] { opacity: 1 !important; }
    
    /* Image click-to-view styles */
    a[target="_blank"] > img {
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    a[target="_blank"] > img:hover {
      transform: scale(1.02);
      box-shadow: 0 8px 25px -5px rgba(0, 0, 0, 0.2);
    }
    /* Ensure images in tables aren't overly constrained */
    td img, th img {
      max-height: none !important;
      height: auto !important;
    }
    /* Figure images should display fully */
    figure img {
      max-height: none !important;
      height: auto !important;
      width: auto !important;
      max-width: 100% !important;
    }
    
    /* SVG charts and diagrams - ensure proper sizing */
    svg:not([id^="mermaid"]) {
      max-width: 100%;
      height: auto;
    }
    
    /* Mermaid diagrams - don't constrain width, allow natural sizing */
    svg[id^="mermaid"] {
      max-width: none !important;
      width: auto !important;
      height: auto !important;
    }
    
    /* recharts container styling */
    .recharts-wrapper {
      max-width: 100%;
    }
    
    @media print { 
      body { background: white; padding: 1rem; }
      .report-export-wrapper { box-shadow: none; }
    }
  </style>
</head>
<body>
  <article class="report-export-wrapper">
    <header class="report-export-header">
      <h1 class="report-export-title">${title}</h1>
      <div class="report-export-meta">
        <span>Generated: ${generatedAt}</span>
        ${tags.length > 0 ? ` • <span>Tags: ${tags.join(', ')}</span>` : ''}
      </div>
    </header>
    <main>
      ${contentHtml}
    </main>
  </article>
</body>
</html>`;
}

export function ReportViewer({ reports, onReportUpdate }: ReportViewerProps) {
  const [selectedReportId, setSelectedReportId] = useState<string | null>(
    reports.length > 0 ? reports[0].id : null
  );
  const [isEditing, setIsEditing] = useState(false);
  const [editedRenderings, setEditedRenderings] = useState<Rendering[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  
  const reportContentRef = useRef<HTMLDivElement>(null);

  const selectedReport = reports.find(r => r.id === selectedReportId);

  const handleStartEdit = useCallback(() => {
    if (selectedReport?.renderings) {
      setEditedRenderings(JSON.parse(JSON.stringify(selectedReport.renderings)));
      setIsEditing(true);
    }
  }, [selectedReport]);

  const handleCancelEdit = useCallback(() => {
    setIsEditing(false);
    setEditedRenderings([]);
  }, []);

  const handleSaveEdit = useCallback(() => {
    if (selectedReport && onReportUpdate) {
      onReportUpdate(selectedReport.id, editedRenderings);
    }
    setIsEditing(false);
  }, [selectedReport, editedRenderings, onReportUpdate]);

  const handleRenderingsChange = useCallback((newRenderings: Rendering[]) => {
    setEditedRenderings(newRenderings);
  }, []);

  const handleExport = useCallback(async () => {
    if (!selectedReport) return;
    if (!selectedReport.threadId) {
      setExportError('No threadId available. Reports must be generated by the agent to export.');
      return;
    }
    
    setIsExporting(true);
    setExportError(null);
    setExportUrl(null);

    try {
      // Get HTML content from the DOM
      const contentEl = reportContentRef.current;
      if (!contentEl) {
        throw new Error('Report content not found');
      }

      const clonedContent = contentEl.cloneNode(true) as HTMLElement;
      
      // Process custom video players
      const customVideoPlayers = clonedContent.querySelectorAll('[data-video-src]');
      customVideoPlayers.forEach((el) => {
        const videoSrc = el.getAttribute('data-video-src');
        const label = el.querySelector('.text-slate-500')?.textContent || '';
        if (videoSrc) {
          el.innerHTML = `
            <video controls src="${videoSrc}" style="width:100%;border-radius:8px;background:#000;">
              Your browser does not support the video tag.
            </video>
            ${label ? `<div style="margin-top:6px;font-size:12px;color:#64748b;text-align:center;">${label}</div>` : ''}
          `;
          el.removeAttribute('data-video-src');
        }
      });

      const images = clonedContent.querySelectorAll('img');
      images.forEach((img) => {
        const imgSrc = img.getAttribute('src');
        if (!imgSrc) return;

        img.style.maxHeight = 'none';
        img.style.height = 'auto';
        img.style.width = 'auto';
        img.style.maxWidth = '100%';
        img.style.cursor = 'pointer';

        if (img.parentElement?.tagName === 'A') return;

        const anchor = document.createElement('a');
        anchor.href = imgSrc;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.title = 'View full image';
        anchor.style.display = 'inline-block';

        img.parentNode?.insertBefore(anchor, img);
        anchor.appendChild(img);
      });
      
      const extractedStyles = Array.from(document.styleSheets)
        .map(sheet => {
          try {
            return Array.from(sheet.cssRules)
              .map(rule => rule.cssText)
              .join('\n');
          } catch {
            return '';
          }
        })
        .filter(Boolean)
        .join('\n');

      // IMPORTANT: Export needs wrapper element with `markdown-body` / `prose` classes.
      // If we export `innerHTML`, we lose those classes and the CSS won't match.
      const contentHtml = clonedContent.outerHTML;
      const fullHtml = generateHTMLDocument(
        contentHtml,
        selectedReport.title,
        selectedReport.generatedAt.toISOString(),
        selectedReport.tags,
        extractedStyles
      );
      
      const result = await exportReportToGCS({
        reportId: selectedReport.id,
        title: selectedReport.title,
        html: fullHtml,
        threadId: selectedReport.threadId,
      });
      
      if (result.error) {
        setExportError(result.error);
      } else if (result.url) {
        setExportUrl(result.url);
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setIsExporting(false);
    }
  }, [selectedReport]);

  const currentRenderings = isEditing ? editedRenderings : (selectedReport?.renderings || []);

  return (
    <div className="flex flex-col md:flex-row h-full pb-20 sm:pb-0">
      {/* Mobile Report Selector */}
      <div className="md:hidden p-4 border-b border-white/30">
        <select
          value={selectedReportId || ''}
          onChange={(e) => {
            setSelectedReportId(e.target.value || null);
            setIsEditing(false);
          }}
          className="w-full p-3 bg-white/60 border border-white/50 rounded-xl text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-300"
          disabled={isEditing}
        >
          {reports.length === 0 ? (
            <option value="">No reports yet</option>
          ) : (
            reports.map(report => (
              <option key={report.id} value={report.id}>
                {report.title} - {report.generatedAt.toLocaleDateString()}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Desktop Report List Sidebar */}
      <div className="w-64 border-r border-white/30 p-4 hidden md:block overflow-y-auto shrink-0">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 px-2">Generated Reports</h3>
        <div className="space-y-2">
          {reports.map(report => (
            <button
              key={report.id}
              onClick={() => {
                setSelectedReportId(report.id);
                setIsEditing(false);
              }}
              disabled={isEditing}
              className={`w-full text-left p-3 rounded-xl transition-all ${
                selectedReportId === report.id
                  ? 'bg-white shadow-md ring-1 ring-black/5'
                  : 'hover:bg-white/40 text-slate-600'
              } ${isEditing ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div className="font-medium text-slate-800 truncate">{report.title}</div>
              <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <Calendar size={10} />
                {report.generatedAt.toLocaleDateString()}
              </div>
            </button>
          ))}
          {reports.length === 0 && (
            <div className="text-sm text-slate-400 px-2">No reports generated yet. Ask the Agent to create one.</div>
          )}
        </div>
      </div>

      {/* Main Report Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 relative">
        {selectedReport ? (
          <div className="w-full max-w-[1400px] mx-auto">
            <div className={`glass-panel rounded-2xl sm:rounded-3xl p-5 sm:p-10 shadow-xl shadow-indigo-100/40 print:shadow-none print:border-none ${isEditing ? 'ring-2 ring-indigo-300' : ''}`}>
              {/* Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6 sm:mb-8 border-b border-slate-100 pb-4 sm:pb-6">
                <div>
                  <h1 className="text-2xl sm:text-4xl font-serif text-slate-900 mb-2">{selectedReport.title}</h1>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-slate-500">
                    <span className="flex items-center gap-1"><Calendar size={12} className="sm:w-3.5 sm:h-3.5"/> {selectedReport.generatedAt.toDateString()}</span>
                    <span className="flex items-center gap-1"><Tag size={12} className="sm:w-3.5 sm:h-3.5"/> {selectedReport.tags.join(', ')}</span>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex items-center gap-1 shrink-0">
                  {isEditing ? (
                    <>
                      <button 
                        onClick={handleCancelEdit}
                        className="px-3 py-1.5 text-sm font-medium text-slate-500 rounded-lg hover:text-slate-700 hover:bg-gradient-to-r hover:from-slate-100 hover:to-slate-50 transition-all"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={handleSaveEdit}
                        className="px-3 py-1.5 text-sm font-medium text-emerald-600 rounded-lg hover:bg-gradient-to-r hover:from-emerald-50 hover:to-green-50 transition-all flex items-center gap-1.5"
                      >
                        <Check size={14} />
                        Save
                      </button>
                    </>
                  ) : (
                    <>
                      {selectedReport.renderings && selectedReport.renderings.length > 0 && (
                        <button 
                          onClick={handleStartEdit}
                          className="px-3 py-1.5 text-sm font-medium text-slate-500 rounded-lg hover:text-slate-700 hover:bg-gradient-to-r hover:from-slate-100 hover:to-slate-50 transition-all flex items-center gap-1.5"
                          title="Edit Report"
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                      )}
                      <button 
                        onClick={handleExport}
                        disabled={isExporting || !selectedReport.threadId}
                        className="px-3 py-1.5 text-sm font-medium text-indigo-500 rounded-lg hover:bg-gradient-to-r hover:from-indigo-50 hover:to-purple-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                        title={selectedReport.threadId ? "Export to GCS" : "No threadId - cannot export"}
                      >
                        {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                        Export
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Export Status */}
              {exportUrl && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between">
                  <span className="text-sm text-green-700">Exported successfully!</span>
                  <a 
                    href={exportUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-green-600 hover:text-green-800 underline font-medium"
                  >
                    Open in GCS
                  </a>
                </div>
              )}
              {exportError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <span className="text-sm text-red-700">{exportError}</span>
                </div>
              )}

              {/* Edit Mode Banner */}
              {isEditing && (
                <div className="mb-4 p-3 bg-indigo-50 border border-indigo-200 rounded-lg flex items-center gap-2">
                  <Edit3 size={16} className="text-indigo-500" />
                  <span className="text-sm text-indigo-700 font-medium">Edit Mode</span>
                  <span className="text-sm text-indigo-500">Click on text or table cells to edit. Changes are saved when you click Save.</span>
                </div>
              )}

              {/* Content - with ref for HTML extraction */}
              <div 
                ref={reportContentRef}
                className="markdown-body prose prose-sm sm:prose-base prose-slate max-w-none prose-headings:font-serif prose-a:text-indigo-600"
              >
                {currentRenderings.length > 0 ? (
                  <ThreadContext.Provider value={{ threadId: selectedReport.threadId || null }}>
                    <EditProvider
                      isEditing={isEditing}
                      renderings={currentRenderings}
                      onRenderingsChange={handleRenderingsChange}
                    >
                      <div className="space-y-4">
                        {currentRenderings.map((rendering, idx) => (
                          <RenderingBlock key={idx} rendering={rendering} path={[idx]} />
                        ))}
                      </div>
                    </EditProvider>
                  </ThreadContext.Provider>
                ) : selectedReport.content ? (
                  <MarkdownRenderer>{selectedReport.content}</MarkdownRenderer>
                ) : (
                  <p className="text-slate-400 italic">No content available</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 py-12">
            <div className="w-20 h-20 sm:w-24 sm:h-24 bg-white rounded-full flex items-center justify-center shadow-lg mb-4">
              <FileText size={32} className="sm:w-10 sm:h-10 text-indigo-200" />
            </div>
            <p className="text-base sm:text-lg">Select a report to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}
