import { connection } from "next/server";
import { stepCase } from "../../../src/server/session";
import { snapshotFromBody } from "../../../src/server/snapshot";

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  const caseId = body && typeof body === "object" && "caseId" in body ? (body as { caseId: unknown }).caseId : null;
  if (typeof caseId !== "string" || caseId.trim() === "") {
    return Response.json({ error: "caseId is required" }, { status: 400 });
  }
  try {
    return Response.json(await stepCase(snapshotFromBody(body), caseId));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not run the agent step";
    return Response.json({ error: message }, { status: 400 });
  }
}
