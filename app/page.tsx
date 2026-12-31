"use client";

import { m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CountUp } from "./count-up";
import { MotionShell } from "./motion-shell";
import { StoryCanvas } from "./story-canvas";
import { ThemeToggle } from "./theme-toggle";
import { CASE_PATH } from "../src/ui/routes";
import { storyStepIndex } from "../src/ui/relay";
import {
  STORY_FOOTER,
  STORY_HEADLINE,
  STORY_NUMBERS,
  STORY_NUMBERS_NOTE,
  STORY_DEMO_URL,
  STORY_PROMISES,
  STORY_REPO_URL,
  STORY_STEP_DETAILS,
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
            <span className="sim-box">Simulated data</span>
          </div>
        </div>
      </header>
      <p className="sim-tag story-sim-tag">Simulated data</p>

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
        <ul>
          {STORY_PROMISES.map((line, index) => (
            <m.li
              key={line}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
            >
              {line}
            </m.li>
          ))}
        </ul>
      </m.section>

      <m.section className="story-numbers story-section story-shell" {...reveal}>
        <p className="section-kicker">Results</p>
        <h2>Honest numbers</h2>
        <div className="story-number-grid">
          {STORY_NUMBERS.map((item, index) => (
            <m.article
              key={item.value}
              className="hero-card"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
            >
              <CountUp value={item.value} />
              <p className="window-detail">{item.label}</p>
            </m.article>
          ))}
        </div>
        <p className="quiet">{STORY_NUMBERS_NOTE}</p>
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
