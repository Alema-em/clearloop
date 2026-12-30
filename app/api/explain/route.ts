import { connection } from "next/server";
import { explainCase, factsFromFindings } from "../../../src/agent/explain";
import { readStateOrStart } from "../../../src/server/session";
import { optionalSnapshotFromBody } from "../../../src/server/snapshot";

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  try {
    const view = readStateOrStart(optionalSnapshotFromBody(body));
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
  } catch (error) {
    const message = error instanceof Error ? error.message : "The explanation could not be loaded.";
    return Response.json({ error: message }, { status: 400 });
  }
}
