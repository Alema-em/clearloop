"use client";

import { m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CountUp } from "./count-up";
import { MotionShell } from "./motion-shell";
import { StoryCanvas } from "./story-canvas";
import { SimDataButton } from "./sim-data";
import { ThemeToggle } from "./theme-toggle";
import { CASE_PATH } from "../src/ui/routes";
import { storyStepIndex } from "../src/ui/relay";
import {
  STORY_FOOTER,
  STORY_HEADLINE,
  STORY_NUMBERS,
  STORY_NUMBERS_NOTE,
  STORY_CLOCKS,
  STORY_CLOCKS_NOTE,
  STORY_RUN_LINE,
  STORY_DEMO_URL,
  STORY_PROMISES,
  STORY_REPO_URL,
  STORY_STEP_DETAILS,
  STORY_STEPS,
  STORY_SUB,
} from "../src/ui/story";

function PromiseIcon({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg className="promise-icon" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="17" r="10" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M16 17V11M16 17l5 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M12 5h8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg className="promise-icon" viewBox="0 0 32 32" aria-hidden="true">
        <path
          d="M11 15V9.5a1.5 1.5 0 0 1 3 0V14M14 14V8.5a1.5 1.5 0 0 1 3 0V14M17 14V9.5a1.5 1.5 0 0 1 3 0V16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M11 15.5c0 5 2.2 8.5 6.2 8.5 3.4 0 5.8-2.4 5.8-6.2V16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path d="M8.5 20.5l2 2 3.6-3.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className="promise-icon" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M13.4 13.2c.4-1.6 1.6-2.4 3-2.4 1.7 0 3 1.1 3 2.7 0 2.2-3 2.4-3 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="16.4" cy="22.2" r="0.9" fill="currentColor" />
    </svg>
  );
}

export default function StoryPage() {
  const howRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);
  const [inStory, setInStory] = useState(false);
  const [clocksIn, setClocksIn] = useState(false);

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

  const reveal = {
    initial: { opacity: 0, y: 16 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.3 },
    transition: { duration: 0.4 },
  };

  return (
    <MotionShell>
    <main className="story-page">
      <header className="app-header story-header">
        <div className="story-shell story-header-inner">
          <p className="brand">Clearloop</p>
          <div className="header-end">
            <ThemeToggle />
            <SimDataButton />
          </div>
        </div>
      </header>

      <div className="story-stage">
        <div className="story-canvas-pin">
          <StoryCanvas progress={inStory ? progress : 0} looping={!inStory} highlight={inStory ? step : 0} />
        </div>

        <section className="story-hero">
          <m.div className="story-hero-copy story-shell" {...reveal}>
            <h1>{STORY_HEADLINE}</h1>
            <p>{STORY_SUB}</p>
            <div className="hero-actions">
              <a className="primary-btn role-link" href={CASE_PATH}>
                See the live case
              </a>
              <a className="text-button role-link" href={`${CASE_PATH}?tour=1`}>
                Watch the demo
              </a>
              <a className="text-button role-link" href="#how-it-works">
                How it works
              </a>
            </div>
          </m.div>
        </section>

        <section id="how-it-works" ref={howRef} className="story-how">
          <div className="story-how-pin story-shell">
            <p className="section-kicker">How it works</p>
            <h2>{STORY_STEPS[step]}</h2>
            <p className="story-step-detail">{STORY_STEP_DETAILS[step]}</p>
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

      <m.section className="story-promises story-section story-shell" {...reveal}>
        <p className="section-kicker">Promises</p>
        <h2>Three promises</h2>
        <div className="promise-grid">
          {STORY_PROMISES.map((item, index) => (
            <m.article
              key={item.number}
              className="promise-card"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
            >
              <p className="promise-number mono">{item.number}</p>
              <PromiseIcon index={index} />
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </m.article>
          ))}
        </div>
      </m.section>

      <m.section className="story-numbers story-section story-shell" {...reveal}>
        <p className="section-kicker">Results</p>
        <h2>Honest numbers</h2>
        <div className="story-number-grid">
          {STORY_NUMBERS.map((item, index) => (
            <m.article
              key={item.label}
              className="story-tile"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
            >
              <p className="story-tile-label">{item.label}</p>
              <CountUp head={item.head} of={item.of} />
              <div className="story-bar" aria-hidden="true">
                <span
                  className={item.weak ? "is-weak" : ""}
                  style={{ width: `${(item.head / item.of) * 100}%` }}
                />
              </div>
              <p className="story-tile-context">{item.context}</p>
            </m.article>
          ))}
        </div>
        <p className="story-numbers-note">{STORY_NUMBERS_NOTE}</p>
      </m.section>

      <m.section id="three-clocks" className="story-clocks story-section story-shell" {...reveal}>
        <p className="section-kicker">Timing</p>
        <h2>The three clocks</h2>
        <m.div
          className={`clock-row${clocksIn ? " is-in" : ""}`}
          onViewportEnter={() => setClocksIn(true)}
          viewport={{ once: true, amount: 0.4 }}
        >
          {STORY_CLOCKS.map((clock) => (
            <article key={clock.title} className="clock-block">
              <h3>{clock.title}</h3>
              <p>{clock.detail}</p>
            </article>
          ))}
        </m.div>
        <p className="quiet">{STORY_CLOCKS_NOTE}</p>
      </m.section>

      <m.section className="story-run story-section story-shell" {...reveal}>
        <p className="section-kicker">Live case</p>
        <h2>{STORY_RUN_LINE}</h2>
        <div className="hero-actions">
          <a className="primary-btn role-link" href={CASE_PATH}>
            Open the live case
          </a>
          {STORY_REPO_URL ? (
            <a className="text-button role-link" href={STORY_REPO_URL}>
              View the repository
            </a>
          ) : null}
        </div>
      </m.section>

      <footer className="site-footer story-footer story-section story-shell">
        <p>{STORY_FOOTER}</p>
        <p>
          <a href={CASE_PATH}>Open the live case</a>
          {STORY_DEMO_URL ? (
            <>
              {" · "}
              <a className="story-demo" href={STORY_DEMO_URL}>Live demo</a>
            </>
          ) : null}
          {STORY_REPO_URL ? (
            <>
              {" · "}
              <a className="story-repo" href={STORY_REPO_URL}>Repository</a>
            </>
          ) : null}
        </p>
      </footer>
    </main>
    </MotionShell>
  );
}
