"use client";

import { animate } from "motion/react";
import { useEffect, useState } from "react";
import { formatCountUp, parseStoryNumber } from "../src/ui/count-up";

export function CountUp({ value }: { value: string }) {
  const [text, setText] = useState(value);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setText(value);
      return;
    }
    const parsed = parseStoryNumber(value);
    setText(formatCountUp(value, 0, false));
    const controls = animate(0, parsed.head, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (latest) => {
        setText(`${Math.round(latest)}${parsed.tail}`);
      },
    });
    return () => controls.stop();
  }, [value]);

  return <p className="hero-number mono">{text}</p>;
}
