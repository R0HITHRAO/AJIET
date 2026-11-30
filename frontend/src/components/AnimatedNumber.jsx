import React, { useEffect, useRef, useState } from 'react';

/** Smoothly interpolates displayed numeric KPI counters using cubic ease-out animation. */
export default function AnimatedNumber({
  value = 0,
  decimals = 0,
  locale,
  prefix = '',
  suffix = '',
  duration = 650,
}) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [displayValue, setDisplayValue] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || duration <= 0) {
      currentRef.current = target;
      setDisplayValue(target);
      return undefined;
    }

    const startValue = currentRef.current;
    const delta = target - startValue;
    if (Math.abs(delta) < 0.0001) {
      setDisplayValue(target);
      return undefined;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const next = startValue + delta * eased;
      currentRef.current = next;
      setDisplayValue(next);
      if (elapsed < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        currentRef.current = target;
        setDisplayValue(target);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  const rounded = decimals > 0 ? Number(displayValue.toFixed(decimals)) : Math.round(displayValue);
  const formatted = rounded.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
}
