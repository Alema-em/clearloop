import { PREVIEW_LATE_LABEL } from "../domain/preview";
import type { FindingOutcome } from "../domain/types";

/** Preview is a demo overlay. It starts off and is never stored. */
export function defaultPreviewOn(): boolean {
  return false;
}

export function previewPersistsAcrossReload(): boolean {
  return false;
}

export function shownOutcomeWord(outcome: FindingOutcome, previewOn: boolean, fallback: string): string {
  if (previewOn && outcome === "late_verified") return PREVIEW_LATE_LABEL;
  return fallback;
}
