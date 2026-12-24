import { connection } from "next/server";
import { readStateOrReset } from "../../../src/server/session";

export async function GET() {
  await connection();
  return Response.json(readStateOrReset());
}
