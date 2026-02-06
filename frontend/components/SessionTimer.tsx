import React, { useState, useEffect } from 'react';
import { Clock, RefreshCw } from 'lucide-react';

interface SessionTimerProps {
  createdAt: number;
  duration?: number;
  onExpire?: () => void;
}

export function SessionTimer({
  createdAt,
  duration = 5000,
  onExpire
}: SessionTimerProps) {
  const [timeLeft, setTimeLeft] = useState(duration);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = (Date.now() - createdAt) / 1000;
      const remaining = Math.max(0, duration - elapsed);

      setTimeLeft(remaining);

      if (remaining <= 0) {
        onExpire?.();
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [createdAt, duration, onExpire]);

  const percentage = (timeLeft / duration) * 100;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = Math.floor(timeLeft % 60);
  const formattedTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  let colorClass = "text-emerald-500 stroke-emerald-500";
  let bgClass = "bg-emerald-50";
  let ringClass = "ring-emerald-100";

  if (timeLeft < 60) {
    colorClass = "text-rose-500 stroke-rose-500 animate-pulse";
    bgClass = "bg-rose-50";
    ringClass = "ring-rose-100";
  } else if (timeLeft < 300) {
    colorClass = "text-amber-500 stroke-amber-500";
    bgClass = "bg-amber-50";
    ringClass = "ring-amber-100";
  }

  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  if (timeLeft <= 0) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 shadow-sm animate-in fade-in duration-300">
        <Clock size={14} className="animate-pulse" />
        <span className="text-xs font-medium">Session Expired</span>
      </div>
    );
  }

  return (
    <div
      className="relative group flex items-center"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`
          flex items-center gap-2 px-2 py-1.5 rounded-full border transition-all duration-500 ease-out
          ${isHovered ? 'pr-3 pl-2 bg-white shadow-md border-slate-200 scale-105' : 'bg-white/50 border-transparent'}
        `}
      >
        {/* Modern Ring Timer */}
        <div className="relative w-7 h-7 flex items-center justify-center">
          {/* Background Ring */}
          <svg className="transform -rotate-90 w-full h-full">
            <circle
              cx="14"
              cy="14"
              r={radius}
              stroke="currentColor"
              strokeWidth="2.5"
              fill="transparent"
              className="text-slate-100"
            />
            {/* Progress Ring */}
            <circle
              cx="14"
              cy="14"
              r={radius}
              stroke="currentColor"
              strokeWidth="2.5"
              fill="transparent"
              strokeLinecap="round"
              className={`transition-all duration-1000 ease-linear ${colorClass}`}
              style={{
                strokeDasharray: circumference,
                strokeDashoffset: strokeDashoffset
              }}
            />
          </svg>

          {/* Icon Center */}
          <div className="absolute inset-0 flex items-center justify-center">
            <Clock size={10} className={`transition-colors duration-300 ${isHovered ? 'opacity-0 scale-50' : 'opacity-100 scale-100'} ${timeLeft < 300 ? 'text-amber-500' : 'text-slate-400'}`} />
            <span className={`absolute text-[9px] font-bold transition-all duration-300 ${isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-50'} ${colorClass.split(' ')[0]}`}>
              {minutes}
            </span>
          </div>
        </div>

        {/* Expanded Text (Visible on Hover or Low Time) */}
        <div className={`overflow-hidden transition-all duration-500 flex flex-col justify-center ${isHovered || timeLeft < 300 ? 'w-16 opacity-100' : 'w-0 opacity-0'}`}>
          <span className={`text-xs font-bold leading-none whitespace-nowrap ${colorClass.split(' ')[0]}`}>
            {formattedTime}
          </span>
          <span className="text-[9px] text-slate-400 leading-none whitespace-nowrap mt-0.5">
            remaining
          </span>
        </div>
      </div>

      {/* Modern Tooltip */}
      {isHovered && (
        <div className="absolute top-full right-0 mt-2 z-50 pointer-events-none">
          <div className="bg-slate-800 text-white text-[10px] px-3 py-1.5 rounded-lg shadow-xl shadow-slate-200/50 whitespace-nowrap flex flex-col items-center animate-in slide-in-from-top-1 duration-200">
            <span className="font-medium">Session Timeout</span>
            <span className="text-slate-400 font-light">Resets on reload</span>

            {/* Tiny Arrow */}
            <div className="absolute -top-1 right-4 w-2 h-2 bg-slate-800 rotate-45" />
          </div>
        </div>
      )}
    </div>
  );
}

