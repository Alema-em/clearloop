export const DEMO_START = "2026-04-06T09:00:00.000Z";
export const STORY_PAUSE_MS = 1500;
export const DEMO_APPROVER = "demo reviewer";

export type StoryOp =
  | { kind: "step" }
  | { kind: "approve" }
  | { kind: "advance"; hours: number };

export const HERO_STORY: StoryOp[] = [
  { kind: "step" },
  { kind: "approve" },
  { kind: "step" },
  { kind: "approve" },
  { kind: "step" },
  { kind: "approve" },
  { kind: "step" },
  { kind: "advance", hours: 6 },
  { kind: "step" },
  { kind: "approve" },
  { kind: "advance", hours: 1 },
  { kind: "step" },
];

export function isStoryOp(value: unknown): value is StoryOp {
  if (!value || typeof value !== "object") return false;
  const op = value as { kind?: unknown; hours?: unknown };
  if (op.kind === "step" || op.kind === "approve") return true;
  return op.kind === "advance" && typeof op.hours === "number" && Number.isFinite(op.hours) && op.hours >= 0;
}
