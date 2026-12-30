import type { LoopSnapshot } from "../agent/loop";
import type { PlannerUse } from "../agent/planner";
import { isScenarioName, type ScenarioName } from "../sim/scenarios";
import type { WorldSnapshot } from "../sim/world";

export type SessionName = ScenarioName | "fixture";

export type DemoSnapshot = {
  version: 1;
  name: SessionName;
  caseId: string;
  world: WorldSnapshot;
  loop: LoopSnapshot;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPlannerUse(value: unknown): value is PlannerUse {
  return value === "model" || value === "rules-fallback";
}

function isWorldSnapshot(value: unknown): value is WorldSnapshot {
  if (!isRecord(value)) return false;
  return (
    typeof value.start === "string" &&
    typeof value.now === "string" &&
    isRecord(value.initial) &&
    isRecord(value.script) &&
    Array.isArray(value.cases) &&
    Array.isArray(value.queue) &&
    Array.isArray(value.released) &&
    Array.isArray(value.sent) &&
    Array.isArray(value.received)
  );
}

function isLoopSnapshot(value: unknown): value is LoopSnapshot {
  if (!isRecord(value)) return false;
  return (
    Array.isArray(value.actions) &&
    Array.isArray(value.auditLog) &&
    isRecord(value.seen) &&
    isRecord(value.planKeyByAction) &&
    isRecord(value.revisions) &&
    typeof value.sequence === "number" &&
    (value.lastNow === null || typeof value.lastNow === "string") &&
    Array.isArray(value.readMessages) &&
    isPlannerUse(value.plannerUse) &&
    typeof value.plannerReason === "string" &&
    Array.isArray(value.plannerEvidence) &&
    (value.lastPlan === null || isRecord(value.lastPlan))
  );
}

export function isDemoSnapshot(value: unknown): value is DemoSnapshot {
  if (!isRecord(value)) return false;
  const name = value.name;
  return (
    value.version === 1 &&
    typeof value.caseId === "string" &&
    value.caseId.trim() !== "" &&
    (name === "fixture" || (typeof name === "string" && isScenarioName(name))) &&
    isWorldSnapshot(value.world) &&
    isLoopSnapshot(value.loop)
  );
}

export function snapshotFromBody(body: unknown): DemoSnapshot {
  if (!isRecord(body) || !("snapshot" in body)) throw new Error("demo state is required");
  if (!isDemoSnapshot(body.snapshot)) throw new Error("demo state is incomplete");
  return body.snapshot;
}

export function optionalSnapshotFromBody(body: unknown): DemoSnapshot | null {
  if (body === null || body === undefined) return null;
  if (!isRecord(body) || !("snapshot" in body) || body.snapshot === null || body.snapshot === undefined) {
    return null;
  }
  if (!isDemoSnapshot(body.snapshot)) throw new Error("demo state is incomplete");
  return body.snapshot;
}
