'use client';

import { Streamdown } from 'streamdown';

interface MarkdownRendererProps {
  children: string;
  className?: string;
}

export function MarkdownRenderer({ children, className }: MarkdownRendererProps) {
  if (!children) {
    return null;
  }

  return (
    <div className={className}>
      <Streamdown>{children}</Streamdown>
    </div>
  );
}

