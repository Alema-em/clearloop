"use client";

import { useEffect, useRef } from "react";
import { TOUR_STEPS, type TourState } from "../src/ui/tour";

export function TourOverlay({
  state,
  reducedMotion,
  onBack,
  onNext,
  onPause,
  onPlay,
  onSpeed,
  onClose,
  onAgain,
}: {
  state: TourState;
  reducedMotion: boolean;
  onBack: () => void;
  onNext: () => void;
  onPause: () => void;
  onPlay: () => void;
  onSpeed: (speed: 1 | 1.5) => void;
  onClose: () => void;
  onAgain: () => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const step = TOUR_STEPS[state.index];
  const last = state.index === TOUR_STEPS.length - 1;
  const progress = ((state.index + 1) / TOUR_STEPS.length) * 100;

  useEffect(() => {
    if (!state.open || !step) return;
    const target = document.querySelector<HTMLElement>(`[data-demo="${step.target}"]`);
    if (!target) {
      if (process.env.NODE_ENV !== "production") {
        console.info(`Tour skipped missing target ${step.target}`);
      }
      return;
    }
    target.scrollIntoView({ block: "center", behavior: reducedMotion ? "auto" : "smooth" });
    const ring = document.getElementById("tour-spotlight");
    const place = () => {
      const rect = target.getBoundingClientRect();
      if (!ring) return;
      ring.style.top = `${rect.top - 8}px`;
      ring.style.left = `${rect.left - 8}px`;
      ring.style.width = `${rect.width + 16}px`;
      ring.style.height = `${rect.height + 16}px`;
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [reducedMotion, state.index, state.open, step]);

  useEffect(() => {
    if (!state.open) return;
    const card = cardRef.current;
    const first = card?.querySelector<HTMLElement>("button");
    first?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === " " || event.key === "Spacebar") {
        event.preventDefault();
        if (state.paused) onPlay();
        else onPause();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        onNext();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onBack();
        return;
      }
      if (event.key !== "Tab" || !card) return;
      const items = [...card.querySelectorAll<HTMLElement>("button")].filter((item) => !item.hasAttribute("disabled"));
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem?.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onBack, onClose, onNext, onPause, onPlay, state.open, state.paused]);

  if (!state.open || !step) return null;

  return (
    <div className="tour-root">
      <div className="tour-dim" />
      <div id="tour-spotlight" className="tour-spotlight" />
      <div
        ref={cardRef}
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-live="polite"
      >
        <div className="tour-progress" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
        <p className="tour-kicker">
          Step {state.index + 1} of {TOUR_STEPS.length}
        </p>
        <h2 id="tour-title">{step.title}</h2>
        <p>{step.text}</p>
        <div className="tour-controls">
          <button type="button" onClick={onBack} disabled={state.index === 0}>
            Back
          </button>
          {reducedMotion ? null : (
            <button type="button" onClick={state.paused ? onPlay : onPause}>
              {state.paused ? "Play" : "Pause"}
            </button>
          )}
          {last ? null : (
            <button type="button" onClick={onNext}>
              Next
            </button>
          )}
          <button type="button" aria-pressed={state.speed === 1.5} onClick={() => onSpeed(state.speed === 1 ? 1.5 : 1)}>
            {state.speed === 1 ? "1x" : "1.5x"}
          </button>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
        {last ? (
          <div className="tour-controls">
            <button type="button" className="primary-btn" onClick={onClose}>
              Start exploring
            </button>
            <button type="button" onClick={onAgain}>
              Watch again
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
