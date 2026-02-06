'use client';

import { IconRendering } from '@/types';
import {
  Check, X, Edit3, Trash2, Download, RefreshCw, Search, Settings,
  Info, AlertTriangle, AlertCircle, CheckCircle, Play, Pause,
  Star, Heart, Share2, Copy, ExternalLink,
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight
} from 'lucide-react';

interface IconBlockProps {
  rendering: IconRendering;
  path?: number[];
}

const iconMap: Record<string, React.ComponentType<{ size?: number | string; className?: string }>> = {
  check: Check,
  close: X,
  edit: Edit3,
  delete: Trash2,
  download: Download,
  refresh: RefreshCw,
  search: Search,
  settings: Settings,
  info: Info,
  warning: AlertTriangle,
  error: AlertCircle,
  success: CheckCircle,
  play: Play,
  pause: Pause,
  star: Star,
  heart: Heart,
  share: Share2,
  copy: Copy,
  external_link: ExternalLink,
  arrow_up: ArrowUp,
  arrow_down: ArrowDown,
  arrow_left: ArrowLeft,
  arrow_right: ArrowRight,
};

export function IconBlock({ rendering }: IconBlockProps) {
  const IconComponent = iconMap[rendering.iconName];
  const size = rendering.size ?? 24;

  if (!IconComponent) {
    console.warn(`Unknown icon: ${rendering.iconName}`);
    return (
      <span className="text-slate-400 text-xs">
        [{rendering.iconName}]
      </span>
    );
  }

  return (
    <IconComponent size={size} className="text-slate-600 inline-block" />
  );
}

