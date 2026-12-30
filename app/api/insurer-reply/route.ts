import { connection } from "next/server";
import { playInsurer } from "../../../src/server/session";
import { snapshotFromBody } from "../../../src/server/snapshot";

export async function POST(request: Request) {
  await connection();
  const payload: unknown = await request.json().catch(() => null);
  const body = payload && typeof payload === "object" && "body" in payload ? (payload as { body: unknown }).body : null;
  if (typeof body !== "string") {
    return Response.json({ error: "body is required" }, { status: 400 });
  }
  try {
    return Response.json(await playInsurer(snapshotFromBody(payload), body));
  } catch (error) {
    const message = error instanceof Error ? error.message : "The reader could not understand that message. Nothing was changed.";
    return Response.json({ error: message }, { status: 400 });
  }
}
