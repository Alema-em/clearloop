import { connection } from "next/server";
import { resetSession } from "../../../src/server/session";

export async function POST() {
  await connection();
  return Response.json(resetSession());
}
