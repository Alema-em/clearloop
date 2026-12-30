"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { RELAY_PARTIES, posterPercents } from "../src/ui/relay";

const StoryScene = dynamic(() => import("./story-scene"), { ssr: false });

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function StoryPoster() {
  const baton = posterPercents(0);
  return (
    <div className="story-poster" aria-hidden="true">
      <svg className="story-poster-ring" viewBox="0 0 100 100">
        <ellipse cx="50" cy="50" rx="28" ry="26" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.28" />
      </svg>
      {RELAY_PARTIES.map((party, index) => {
        const place = posterPercents(index);
        return (
          <span
            key={party.id}
            className="story-poster-node"
            style={{ left: `${place.left}%`, top: `${place.top}%`, background: party.color }}
          >
            <span className="story-poster-label">
              <span className="story-node-dot" style={{ background: party.color }} />
              {party.label}
            </span>
          </span>
        );
      })}
      <span className="story-poster-baton" style={{ left: `${baton.left}%`, top: `${baton.top - 7}%` }} />
    </div>
  );
}

export function StoryCanvas({
  progress,
  looping,
  highlight,
}: {
  progress: number;
  looping: boolean;
  highlight: number;
}) {
  const [ready, setReady] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [painted, setPainted] = useState(false);

  useEffect(() => {
    setWebgl(webglAvailable());
    setReady(true);
  }, []);

  return (
    <div className={`story-canvas-slot ${painted ? "is-painted" : ""}`}>
      <StoryPoster />
      {ready && webgl ? (
        <StoryScene progress={progress} looping={looping} highlight={highlight} onReady={() => setPainted(true)} />
      ) : null}
    </div>
  );
}
