import { connection } from "next/server";
import { openFixtureCase } from "../../../src/server/session";

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  const id = body && typeof body === "object" && "id" in body ? (body as { id: unknown }).id : null;
  if (typeof id !== "string" || id.trim() === "") {
    return Response.json({ error: "id is required" }, { status: 400 });
  }
  try {
    return Response.json(openFixtureCase(id));
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown case";
    return Response.json({ error: message }, { status: 400 });
  }
}
