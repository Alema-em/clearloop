import { connection } from "next/server";
import { advanceHours } from "../../../src/server/session";
import { snapshotFromBody } from "../../../src/server/snapshot";

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  const hours = body && typeof body === "object" && "hours" in body ? (body as { hours: unknown }).hours : null;
  if (typeof hours !== "number") {
    return Response.json({ error: "hours must be a number" }, { status: 400 });
  }
  try {
    return Response.json(advanceHours(snapshotFromBody(body), hours));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not advance the clock";
    return Response.json({ error: message }, { status: 400 });
  }
}
