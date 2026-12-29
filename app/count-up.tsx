"use client";

import { useEffect, useRef, useState } from "react";
import { formatCountUp } from "../src/ui/count-up";

export function CountUp({ value }: { value: string }) {
  const [text, setText] = useState(value);
  const started = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setText(value);
      return;
    }
    if (!started.current) {
      started.current = true;
      setText(formatCountUp(value, 0, false));
    }
    const start = performance.now();
    const duration = 900;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setText(formatCountUp(value, progress, false));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);

  return <p className="hero-number mono">{text}</p>;
}
