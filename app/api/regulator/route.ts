import { connection } from "next/server";
import { languageModelStatus } from "../../../src/reader/config";
import { readRegulator } from "../../../src/server/session";

export async function GET() {
  await connection();
  return Response.json({ ...readRegulator(), languageModel: languageModelStatus() });
}
