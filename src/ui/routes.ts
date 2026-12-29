export const STORY_PATH = "/";
export const CASE_PATH = "/app";
export const REGULATOR_PATH = "/app/regulator";

export function casePath(caseId?: string): string {
  if (!caseId) return CASE_PATH;
  return `${CASE_PATH}?case=${encodeURIComponent(caseId)}`;
}
