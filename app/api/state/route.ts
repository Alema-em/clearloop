import { connection } from "next/server";
import { readStateOrStart } from "../../../src/server/session";
import { optionalSnapshotFromBody } from "../../../src/server/snapshot";

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  try {
    return Response.json(readStateOrStart(optionalSnapshotFromBody(body)));
  } catch (error) {
    const message = error instanceof Error ? error.message : "The case could not be loaded.";
    return Response.json({ error: message }, { status: 400 });
  }
}
