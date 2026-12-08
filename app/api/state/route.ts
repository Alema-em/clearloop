import { connection } from "next/server";
import { readState } from "../../../src/server/session";

export async function GET() {
  await connection();
  return Response.json(readState());
}
