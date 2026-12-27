import { connection } from "next/server";
import { explainCase, factsFromFindings } from "../../../src/agent/explain";
import { readStateOrReset } from "../../../src/server/session";

export async function POST() {
  await connection();
  const view = readStateOrReset();
  const findings = view.findings.map((finding) => ({
    ruleId: finding.ruleId,
    outcome: finding.outcome,
    reason: finding.reason,
    evidenceRefs: [] as string[],
    ownerParty: finding.ownerParty as "patient" | "clinic" | "insurer" | "regulator" | "unknown",
    dueAt: finding.dueAt,
  }));
  const result = await explainCase(factsFromFindings(view.caseId, findings));
  return Response.json(result);
}
