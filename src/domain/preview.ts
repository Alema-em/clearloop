import { checkCase } from "./check";
import { getRules, type Rule } from "./rules";
import type { Case, Finding } from "./types";

export const PREVIEW_TOGGLE_LABEL = "Preview: assume rules verified";
export const PREVIEW_BANNER = "PREVIEW ONLY: rules are shown as if verified. They are not.";
export const PREVIEW_LATE_LABEL = "Late (preview)";

/** In-memory copies only. The shipped rules stay verified: false. */
export function rulesAssumedVerified(rules: Rule[] = getRules()): Rule[] {
  return rules.map((rule) => ({
    ...rule,
    appliesTo: [...rule.appliesTo],
    clockEndAny: rule.clockEndAny ? [...rule.clockEndAny] : undefined,
    sources: [...rule.sources],
    verified: rule.kind === "clock",
  }));
}

export function checkCasePreview(caseData: Case, now: Date): Finding[] {
  return checkCase(caseData, now, rulesAssumedVerified());
}

export function previewOutcomeLabel(outcome: Finding["outcome"], preview: boolean): string | null {
  if (preview && outcome === "late_verified") return PREVIEW_LATE_LABEL;
  return null;
}
