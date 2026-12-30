import { connection } from "next/server";
import { rejectAction } from "../../../../../src/server/session";
import { snapshotFromBody } from "../../../../../src/server/snapshot";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  await connection();
  const { id } = await context.params;
  const body: unknown = await request.json().catch(() => null);
  const who = body && typeof body === "object" && "who" in body ? (body as { who: unknown }).who : null;
  const reason = body && typeof body === "object" && "reason" in body ? (body as { reason: unknown }).reason : null;
  if (typeof who !== "string" || who.trim() === "") {
    return Response.json({ error: "who is required" }, { status: 400 });
  }
  if (typeof reason !== "string" || reason.trim() === "") {
    return Response.json({ error: "reason is required" }, { status: 400 });
  }
  try {
    return Response.json(rejectAction(snapshotFromBody(body), decodeURIComponent(id), who, reason));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reject the action";
    return Response.json({ error: message }, { status: 400 });
  }
}
