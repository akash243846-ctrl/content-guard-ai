import { useEffect, useState } from 'react';
import { useReducedMotionSafe } from './useReducedMotionSafe';

export function useAnimatedCounter(
  target: number,
  durationMs = 850
): number {
  const prefersReduced = useReducedMotionSafe();
  const [value, setValue] = useState<number>(prefersReduced ? target : 0);

  useEffect(() => {
    if (prefersReduced) {
      setValue(target);
      return;
    }

    let animationFrame = 0;
    const startValue = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startValue + (target - startValue) * eased);
      setValue(next);
      if (progress < 1) {
        animationFrame = requestAnimationFrame(step);
      }
    };

    animationFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrame);
  }, [target, durationMs, prefersReduced]);

  return value;
}
