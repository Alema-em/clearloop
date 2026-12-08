import { connection } from "next/server";
import { loadNamedScenario } from "../../../src/server/session";

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  const name = body && typeof body === "object" && "name" in body ? (body as { name: unknown }).name : null;
  if (typeof name !== "string") {
    return Response.json({ error: "name is required" }, { status: 400 });
  }
  try {
    return Response.json(loadNamedScenario(name));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load the scenario";
    return Response.json({ error: message }, { status: 400 });
  }
}
