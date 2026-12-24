import { connection } from "next/server";
import { resetDemo } from "../../../src/server/session";

export async function POST() {
  await connection();
  try {
    return Response.json(resetDemo());
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reset the demo";
    return Response.json({ error: message }, { status: 400 });
  }
}
