import { connection } from "next/server";
import { readRegulator } from "../../../src/server/session";

export async function GET() {
  await connection();
  return Response.json(readRegulator());
}
