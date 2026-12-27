import type { CaseView } from "../server/session";

export function isCaseView(value: unknown): value is CaseView {
  if (!value || typeof value !== "object") return false;
  const view = value as Partial<CaseView>;
  return (
    typeof view.caseId === "string" &&
    typeof view.now === "string" &&
    typeof view.scenario === "string" &&
    Array.isArray(view.events) &&
    Array.isArray(view.findings) &&
    Array.isArray(view.previewFindings) &&
    Array.isArray(view.items) &&
    Array.isArray(view.actions) &&
    Array.isArray(view.audit)
  );
}
