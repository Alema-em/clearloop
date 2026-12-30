import { connection } from "next/server";
import { editAction } from "../../../../../src/server/session";
import { snapshotFromBody } from "../../../../../src/server/snapshot";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  await connection();
  const { id } = await context.params;
  const payload: unknown = await request.json().catch(() => null);
  const body = payload && typeof payload === "object" && "body" in payload ? (payload as { body: unknown }).body : null;
  if (typeof body !== "string" || body.trim() === "") {
    return Response.json({ error: "body is required" }, { status: 400 });
  }
  try {
    return Response.json(editAction(snapshotFromBody(payload), decodeURIComponent(id), body));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not edit the draft";
    return Response.json({ error: message }, { status: 400 });
  }
}
