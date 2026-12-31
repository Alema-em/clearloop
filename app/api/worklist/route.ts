import { connection } from "next/server";
import { readWorklist, startHero } from "../../../src/server/session";
import { optionalSnapshotFromBody } from "../../../src/server/snapshot";

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  try {
    const snapshot = optionalSnapshotFromBody(body) ?? startHero().snapshot;
    return Response.json({
      ...readWorklist(snapshot),
      snapshot,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The worklist could not be loaded.";
    return Response.json({ error: message }, { status: 400 });
  }
}
