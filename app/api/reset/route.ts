import { connection } from "next/server";
import { resetSession } from "../../../src/server/session";
import { snapshotFromBody } from "../../../src/server/snapshot";

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  try {
    return Response.json(resetSession(snapshotFromBody(body)));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reset the case";
    return Response.json({ error: message }, { status: 400 });
  }
}
