import { languageModelStatus } from "../../../src/reader/config";

export async function GET() {
  return Response.json({
    ok: true,
    synthetic: true,
    languageModel: languageModelStatus(),
  });
}
