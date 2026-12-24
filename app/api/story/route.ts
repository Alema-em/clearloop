import { connection } from "next/server";
import { isStoryOp } from "../../../src/demo/story";
import { applyStoryOp } from "../../../src/server/session";

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  if (!isStoryOp(body)) {
    return Response.json({ error: "a story step is required" }, { status: 400 });
  }
  try {
    return Response.json(await applyStoryOp(body));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not play the story step";
    return Response.json({ error: message }, { status: 400 });
  }
}
