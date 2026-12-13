'use client';

import { useEffect, useState } from 'react';
import { relativeTo } from '@/lib/format';

/** Relative time ("in 3 h"), filled in on the client so server and browser clocks never disagree. */
export function RelTime({ iso, className }: { iso: string; className?: string }) {
  const [text, setText] = useState('');
  useEffect(() => {
    const tick = () => setText(relativeTo(iso));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [iso]);
  return (
    <span className={className} suppressHydrationWarning>
      {text}
    </span>
  );
}
