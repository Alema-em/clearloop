import { connection } from "next/server";
import { languageModelStatus } from "../../../src/reader/config";
import { readRegulator, startHero } from "../../../src/server/session";
import { optionalSnapshotFromBody } from "../../../src/server/snapshot";

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  try {
    const snapshot = optionalSnapshotFromBody(body) ?? startHero().snapshot;
    return Response.json({
      ...readRegulator(snapshot),
      languageModel: languageModelStatus(),
      snapshot,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The regulator view could not be loaded.";
    return Response.json({ error: message }, { status: 400 });
  }
}
