import type { ReaderContext } from "./types";

/** Synthetic demo case ids look like DX-1042 or EM-10001. */
export const SYNTHETIC_CASE_ID = /^[A-Z]{2}-\d{4,5}$/;

export const BLOCKED_NOT_SYNTHETIC = "blocked: not synthetic";

export function isSyntheticCaseId(caseId: string): boolean {
  return SYNTHETIC_CASE_ID.test(caseId);
}

function allowedSource(source: string): boolean {
  return source === "synthetic-case" || source === "demo-box";
}

function textFromAllowedSource(message: string, context: ReaderContext): boolean {
  const trimmed = message.trim();
  if (trimmed === "") return false;
  if (context.source === "demo-box") return true;
  return context.allowedTexts.some((text) => text === message || text.trim() === trimmed);
}

export function syntheticGuard(
  message: string,
  context?: ReaderContext,
): { ok: true } | { ok: false; reason: typeof BLOCKED_NOT_SYNTHETIC } {
  if (!context) return { ok: false, reason: BLOCKED_NOT_SYNTHETIC };
  if (!isSyntheticCaseId(context.caseId)) return { ok: false, reason: BLOCKED_NOT_SYNTHETIC };
  if (!allowedSource(context.source)) return { ok: false, reason: BLOCKED_NOT_SYNTHETIC };
  if (!textFromAllowedSource(message, context)) return { ok: false, reason: BLOCKED_NOT_SYNTHETIC };
  return { ok: true };
}

export function caseSyntheticTexts(input: {
  events: Array<{ evidenceRef: string | null; detail?: { text?: string; label?: string } }>;
  inboxBodies: string[];
}): string[] {
  const texts = new Set<string>();
  for (const body of input.inboxBodies) {
    if (body.trim() !== "") texts.add(body);
  }
  for (const event of input.events) {
    if (event.evidenceRef) texts.add(event.evidenceRef);
    if (event.detail?.text) texts.add(event.detail.text);
    if (event.detail?.label) texts.add(event.detail.label);
  }
  return [...texts];
}
