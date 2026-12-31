import { resetDemo, startHero, stepCase, type SessionResult } from "../server/session";
import type { DemoSnapshot } from "../server/snapshot";

export type TourAction = "prepare" | "approve" | "unknown-case" | "worklist";

export type TourStep = {
  id: string;
  target: string;
  title: string;
  text: string;
  durationMs: number;
  action?: TourAction;
};

export const TOUR_STEPS: TourStep[] = [
  {
    id: "parties",
    target: "lanes",
    title: "One approval, four parties.",
    text: "A case moves between the patient, the clinic, the insurer and the regulator. The timeline shows who acted.",
    durationMs: 8000,
  },
  {
    id: "order",
    target: "first-event",
    title: "A doctor orders the scan at 09:00. The clock starts.",
    text: "The first event is the physician order. Plain code starts the documented clock from that time.",
    durationMs: 8000,
  },
  {
    id: "clock",
    target: "hero-timer",
    title: "Plain code checks the documented clock. The clinic has 1 hour to submit.",
    text: "The hero card shows the time left on the current window. A language model never sets this number.",
    durationMs: 8000,
  },
  {
    id: "draft",
    target: "agent-card",
    title: "The agent notices the file is missing a referral letter and drafts a request.",
    text: "The draft stays on this screen until a person reviews it.",
    durationMs: 8000,
    action: "prepare",
  },
  {
    id: "decide",
    target: "draft-actions",
    title: "Nothing is sent yet. A person decides.",
    text: "Approve and send, Edit or Reject. Nothing leaves until you approve.",
    durationMs: 8000,
  },
  {
    id: "approve",
    target: "approve",
    title: "A person approves the draft.",
    text: "The draft changes to Sent (simulated) and the audit log gains an entry. This send stays inside the demo.",
    durationMs: 9000,
    action: "approve",
  },
  {
    id: "baton",
    target: "hero",
    title: "The baton moves. Now the insurer holds the case and a new clock runs.",
    text: "After the clinic submits, the next owner and the next window come from the same checker the case screen uses.",
    durationMs: 8000,
  },
  {
    id: "unknown",
    target: "status-chip",
    title: "If a rule or a timestamp is missing the answer is cannot verify, never a guess.",
    text: "This prepared case is missing a receipt time, so the finding stays cannot verify.",
    durationMs: 8000,
    action: "unknown-case",
  },
  {
    id: "done",
    target: "worklist",
    title: "That is Clearloop. Try it yourself.",
    text: "Pick a case that needs you. Review the draft and approve it. Nothing is sent without you.",
    durationMs: 8000,
    action: "worklist",
  },
];

export type TourState = {
  open: boolean;
  index: number;
  paused: boolean;
  speed: 1 | 1.5;
  visitor: DemoSnapshot | null;
  sandboxKey: string | null;
};

export function idleTour(): TourState {
  return { open: false, index: 0, paused: false, speed: 1, visitor: null, sandboxKey: null };
}

export function beginTour(visitor: DemoSnapshot | null, sandboxKey: string): TourState {
  return { open: true, index: 0, paused: false, speed: 1, visitor, sandboxKey };
}

export function pauseTour(state: TourState): TourState {
  return { ...state, paused: true };
}

export function playTour(state: TourState): TourState {
  return { ...state, paused: false };
}

export function nextTourStep(state: TourState): TourState {
  if (!state.open) return state;
  if (state.index >= TOUR_STEPS.length - 1) return state;
  return { ...state, index: state.index + 1 };
}

export function backTourStep(state: TourState): TourState {
  if (!state.open) return state;
  return { ...state, index: Math.max(0, state.index - 1) };
}

export function closeTour(state: TourState): { state: TourState; visitor: DemoSnapshot | null } {
  return { state: idleTour(), visitor: state.visitor };
}

export function setTourSpeed(state: TourState, speed: 1 | 1.5): TourState {
  return { ...state, speed };
}

export function tourDelayMs(state: TourState, reducedMotion: boolean): number | null {
  if (!state.open || state.paused || reducedMotion) return null;
  if (state.index >= TOUR_STEPS.length - 1) return null;
  const step = TOUR_STEPS[state.index];
  if (!step) return null;
  return Math.round(step.durationMs / state.speed);
}

export async function startTourSandbox(): Promise<SessionResult> {
  const hero = resetDemo();
  return stepCase(hero.snapshot, hero.caseId);
}

export function sandboxFingerprint(view: SessionResult): string {
  return [view.caseId, view.now, view.scenario, String(view.actions.filter((action) => action.status === "proposed").length)].join("|");
}

export function visitorAfterTour(before: DemoSnapshot | null, afterClose: DemoSnapshot | null): boolean {
  return JSON.stringify(before) === JSON.stringify(afterClose);
}

export function freshHeroSnapshot(): DemoSnapshot {
  return startHero().snapshot;
}
