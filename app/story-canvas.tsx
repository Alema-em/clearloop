"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const StoryScene = dynamic(() => import("./story-scene"), { ssr: false });

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function StoryCanvas({ progress, looping }: { progress: number; looping: boolean }) {
  const [ready, setReady] = useState(false);
  const [webgl, setWebgl] = useState(true);

  useEffect(() => {
    setWebgl(webglAvailable());
    const timer = window.setTimeout(() => setReady(true), 40);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="story-canvas-slot">
      <div className="story-poster" aria-hidden="true">
        <span className="story-dot party-patient" />
        <span className="story-dot party-clinic" />
        <span className="story-dot party-insurer" />
        <span className="story-dot party-regulator" />
      </div>
      {ready && webgl ? <StoryScene progress={progress} looping={looping} /> : null}
    </div>
  );
}
