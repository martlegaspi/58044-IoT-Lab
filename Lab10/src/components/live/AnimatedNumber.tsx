"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatValue } from "@/lib/format";

/** Tweens from the previous value to the new one (600 ms). Jumps instantly under reduced motion. */
export function AnimatedNumber({ value, decimals, className }: { value: number | null; decimals: number; className?: string }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    const from = fromRef.current;
    fromRef.current = value;
    if (reduced || value === null || from === null || from === value) {
      setShown(value);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 600);
      const eased = 1 - (1 - k) ** 3;
      setShown(from + (value - from) * eased);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  return <span className={className}>{formatValue(shown, { decimals })}</span>;
}
