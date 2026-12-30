import { connection } from "next/server";
import { approveAction } from "../../../../../src/server/session";
import { snapshotFromBody } from "../../../../../src/server/snapshot";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  await connection();
  const { id } = await context.params;
  const body: unknown = await request.json().catch(() => null);
  const who = body && typeof body === "object" && "who" in body ? (body as { who: unknown }).who : null;
  const shown = body && typeof body === "object" && "body" in body ? (body as { body: unknown }).body : undefined;
  if (typeof who !== "string" || who.trim() === "") {
    return Response.json({ error: "who is required" }, { status: 400 });
  }
  try {
    return Response.json(
      approveAction(snapshotFromBody(body), decodeURIComponent(id), who, typeof shown === "string" ? shown : undefined),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not approve the action";
    return Response.json({ error: message }, { status: 400 });
  }
}
