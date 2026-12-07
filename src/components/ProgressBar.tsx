'use client';

import { useEffect, useRef, useState } from 'react';

type ProgressBarProps = {
  onComplete: () => void;
  disabled?: boolean;
  duration?: number;
};

export default function ProgressBar({
  onComplete,
  disabled = false,
  duration = 3400,
}: ProgressBarProps) {
  const [progress, setProgress] = useState(0);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (disabled) return;

    const startedAt = performance.now();
    let frame = 0;
    const update = (now: number) => {
      const next = Math.min((now - startedAt) / duration, 1);
      setProgress(next * 100);
      if (next >= 1) {
        onCompleteRef.current();
        return;
      }
      frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [disabled, duration]);

  return (
    <div aria-live="polite">
      <p className="mb-3 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        Loading R esume
      </p>
      <div
        className="h-1 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Loading your resume"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
      >
        <div
          className="h-full rounded-full bg-[var(--coral)]"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
