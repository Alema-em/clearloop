"use client";

import { animate } from "motion/react";
import { useEffect, useState } from "react";
import { countUpFrame } from "../src/ui/count-up";

export function CountUp({ head, of }: { head: number; of: number }) {
  const [shown, setShown] = useState(head);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setShown(head);
      return;
    }
    setShown(0);
    const controls = animate(0, head, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (latest) => {
        setShown(countUpFrame(head, latest / Math.max(head, 1)));
      },
    });
    return () => controls.stop();
  }, [head]);

  return (
    <p className="story-tile-number mono">
      <span>{shown}</span>
      <span className="story-tile-of"> of {of}</span>
    </p>
  );
}
