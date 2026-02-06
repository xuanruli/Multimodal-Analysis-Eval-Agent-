'use client';

import { Brain, Wrench, CheckCircle, ChevronRight, Eye, Zap } from 'lucide-react';

type NodeName = 'generate' | 'execute_tools' | 'handle_outputs' | 'finish' | null;
type PhaseName = 'execute_code' | 'analyze_multimodal' | null;

interface AgentStatusBarProps {
  currentNode: NodeName;
  currentPhase: PhaseName;
  isStreaming: boolean;
  isExecuting: boolean;
  iteration?: number;
  maxIterations?: number;
}

const NODES = [
  { id: 'generate', label: 'Generate', icon: Brain },
  { id: 'execute_tools', label: 'Execute', icon: Wrench },
  { id: 'handle_outputs', label: 'Process', icon: Zap },
  { id: 'finish', label: 'Finish', icon: CheckCircle },
] as const;

// Phase labels for display
const PHASE_LABELS: Record<string, string> = {
  execute_code: 'Running',
  analyze_multimodal: 'Analyzing',
};

export function AgentStatusBar({
  currentNode,
  currentPhase,
  isStreaming,
  isExecuting,
  iteration,
  maxIterations = 50,
}: AgentStatusBarProps) {
  const isActive = isStreaming || isExecuting;
  const isAnalyzing = currentPhase === 'analyze_multimodal';

  const getStatusText = () => {
    if (currentNode === 'handle_outputs') return 'Processing';
    if (isAnalyzing) return 'Analyzing';
    if (isExecuting) return 'Running';
    if (isStreaming) return 'Thinking';
    return 'Ready';
  };

  const getStatusColor = () => {
    if (currentNode === 'handle_outputs') return 'bg-yellow-400 animate-pulse';
    if (isAnalyzing) return 'bg-purple-400 animate-pulse';
    if (isExecuting) return 'bg-orange-400 animate-pulse';
    if (isStreaming) return 'bg-blue-400 animate-pulse';
    return 'bg-emerald-400';
  };

  return (
    <div className="flex items-center gap-1 bg-gradient-to-r from-slate-50 to-white rounded-xl px-3 py-2 border border-slate-200/60 shadow-sm">
      {/* Pipeline visualization */}
      <div className="flex items-center gap-0.5">
        {NODES.map((node, idx) => {
          const Icon = node.icon;
          const isCurrent = currentNode === node.id;
          const isPast = currentNode && NODES.findIndex(n => n.id === currentNode) > idx;
          const isCompleted = isPast || (currentNode === 'finish' && node.id === 'finish');

          // Special styling for analyze phase
          const isAnalyzePhase = isCurrent && node.id === 'execute_tools' && isAnalyzing;

          return (
            <div key={node.id} className="flex items-center">
              {/* Node */}
              <div
                className={`
                  flex items-center gap-1.5 px-2 py-1 rounded-lg transition-all duration-300
                  ${isAnalyzePhase
                    ? 'bg-purple-100 text-purple-700 shadow-sm ring-1 ring-purple-200'
                    : isCurrent && isActive
                      ? 'bg-indigo-100 text-indigo-700 shadow-sm ring-1 ring-indigo-200'
                      : isCompleted
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'text-slate-400'
                  }
                `}
              >
                <div className="relative">
                  {isAnalyzePhase ? (
                    <Eye size={14} className="animate-pulse" />
                  ) : (
                    <Icon
                      size={14}
                      className={isCurrent && isActive ? 'animate-pulse' : ''}
                    />
                  )}
                  {isCurrent && isActive && (
                    <span 
                      className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full animate-ping ${
                        isAnalyzePhase ? 'bg-purple-500' : 'bg-indigo-500'
                      }`} 
                    />
                  )}
                </div>
                <span className="text-[10px] font-medium uppercase tracking-wide hidden sm:inline">
                  {isAnalyzePhase ? 'Analyze' : node.label}
                </span>
              </div>

              {/* Arrow between nodes */}
              {idx < NODES.length - 1 && (
                <ChevronRight
                  size={12}
                  className={`mx-0.5 ${isPast ? 'text-emerald-400' : 'text-slate-300'}`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Separator */}
      <div className="w-px h-4 bg-slate-200 mx-2" />

      {/* Status indicator */}
      <div className="flex items-center gap-1.5">
        <span className={`w-2 h-2 rounded-full ${getStatusColor()}`} />
        <span className="text-[10px] font-medium text-slate-600 uppercase tracking-wide">
          {getStatusText()}
        </span>
      </div>

      {/* Iteration counter */}
      {iteration !== undefined && iteration > 0 && (
        <>
          <div className="w-px h-4 bg-slate-200 mx-2" />
          <span className="text-[10px] font-mono text-slate-500">
            {iteration}/{maxIterations}
          </span>
        </>
      )}
    </div>
  );
}
