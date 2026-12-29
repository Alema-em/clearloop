export const RELAY_PARTIES = [
  { id: "patient", label: "Patient", color: "#e8735a" },
  { id: "clinic", label: "Clinic", color: "#2fbf84" },
  { id: "insurer", label: "Insurer", color: "#4c8df6" },
  { id: "regulator", label: "Regulator", color: "#9b6fd6" },
] as const;

export const NODE_RADIUS = 2.08;
export const NODE_SIZE = 1.18;
export const LOOP_TRAVEL_S = 2.4;
export const LOOP_PAUSE_S = 0.75;

export type RelayPoint = { x: number; y: number; z: number };

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

export function nodePosition(index: number): RelayPoint {
  const wrapped = ((index % 4) + 4) % 4;
  const angle = Math.PI / 2 - wrapped * (Math.PI / 2);
  return {
    x: Math.cos(angle) * NODE_RADIUS,
    y: Math.sin(angle) * NODE_RADIUS * 0.78,
    z: Math.sin(angle) * 0.42,
  };
}

export function nodeDistance(a: number, b: number): number {
  const left = nodePosition(a);
  const right = nodePosition(b);
  const dx = left.x - right.x;
  const dy = left.y - right.y;
  const dz = left.z - right.z;
  return Math.hypot(dx, dy, dz);
}

export function storyStepIndex(progress: number): number {
  return Math.min(3, Math.floor(clamp01(progress) * 4 + 1e-9));
}

export function storyCurveT(progress: number): number {
  const scaled = clamp01(progress) * 4;
  const step = Math.min(3, Math.floor(scaled + 1e-9));
  if (step >= 3) return 0.75;
  const local = scaled - step;
  return (step + easeInOutCubic(local)) / 4;
}

export function loopCurveT(elapsedSeconds: number): number {
  const leg = LOOP_TRAVEL_S + LOOP_PAUSE_S;
  const cycle = leg * 4;
  const wrapped = ((elapsedSeconds % cycle) + cycle) % cycle;
  const index = Math.floor(wrapped / leg);
  const local = wrapped - index * leg;
  if (local <= LOOP_PAUSE_S) return index / 4;
  const travel = (local - LOOP_PAUSE_S) / LOOP_TRAVEL_S;
  return (index + easeInOutCubic(travel)) / 4;
}

export function nearestNode(curveT: number): number {
  const wrapped = ((curveT % 1) + 1) % 1;
  return Math.round(wrapped * 4) % 4;
}

export function posterPercents(index: number): { left: number; top: number } {
  const point = nodePosition(index);
  return {
    left: 50 + (point.x / NODE_RADIUS) * 28,
    top: 50 - (point.y / (NODE_RADIUS * 0.78)) * 26,
  };
}
