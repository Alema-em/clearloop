"use client";

import { useEffect, useRef, useState } from "react";
import { CountUp } from "./count-up";
import { StoryCanvas } from "./story-canvas";
import { ThemeToggle } from "./theme-toggle";
import { CASE_PATH } from "../src/ui/routes";
import { storyStepIndex } from "../src/ui/relay";
import {
  STORY_FOOTER,
  STORY_HEADLINE,
  STORY_NUMBERS,
  STORY_NUMBERS_NOTE,
  STORY_PROMISES,
  STORY_REPO_URL,
  STORY_STEPS,
  STORY_SUB,
} from "../src/ui/story";

export default function StoryPage() {
  const howRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);
  const [inStory, setInStory] = useState(false);

  useEffect(() => {
    function onScroll() {
      const node = howRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const total = node.offsetHeight - window.innerHeight;
      const raw = total <= 0 ? 0 : Math.min(1, Math.max(0, -rect.top / total));
      setProgress(raw);
      setStep(storyStepIndex(raw));
      setInStory(rect.top < window.innerHeight * 0.72 && rect.bottom > window.innerHeight * 0.28);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <main className="story-page">
      <header className="app-header story-header">
        <p className="brand">Clearloop</p>
        <div className="header-end">
          <ThemeToggle />
          <span className="sim-box">Simulated data</span>
        </div>
      </header>

      <div className="story-stage">
        <div className="story-canvas-pin">
          <StoryCanvas progress={inStory ? progress : 0} looping={!inStory} highlight={inStory ? step : 0} />
        </div>

        <section className="story-hero">
          <div className="story-hero-copy">
            <h1>{STORY_HEADLINE}</h1>
            <p>{STORY_SUB}</p>
            <div className="hero-actions">
              <a className="primary-btn role-link" href={CASE_PATH}>
                See the live case
              </a>
              <a className="text-button role-link" href="#how-it-works">
                How it works
              </a>
            </div>
          </div>
        </section>

        <section id="how-it-works" ref={howRef} className="story-how">
          <div className="story-how-pin">
            <p className="quiet">How it works</p>
            <h2>{STORY_STEPS[step]}</h2>
            <ol className="story-steps">
              {STORY_STEPS.map((line, index) => (
                <li key={line} className={index === step ? "is-current" : ""}>
                  {line}
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      <section className="story-promises">
        <h2>Three promises</h2>
        <ul>
          {STORY_PROMISES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="story-numbers">
        <h2>Honest numbers</h2>
        <div className="story-number-grid">
          {STORY_NUMBERS.map((item) => (
            <article key={item.value} className="hero-card">
              <CountUp value={item.value} />
              <p className="window-detail">{item.label}</p>
            </article>
          ))}
        </div>
        <p className="quiet">{STORY_NUMBERS_NOTE}</p>
      </section>

      <footer className="site-footer story-footer">
        <p>{STORY_FOOTER}</p>
        <p>
          <a href={CASE_PATH}>Open the live case</a>
          {STORY_REPO_URL ? (
            <>
              {" · "}
              <a href={STORY_REPO_URL}>Repository</a>
            </>
          ) : null}
        </p>
      </footer>
    </main>
  );
}
