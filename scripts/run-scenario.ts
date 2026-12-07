import { formatTranscript, isScenarioName, runScenario } from "../src/sim/scenarios";

const requested = process.argv[2] ?? "hero";

if (!isScenarioName(requested)) {
  console.error(`Unknown scenario "${requested}". Use hero, provider-late, or missing-timestamp.`);
  process.exit(1);
}

runScenario(requested)
  .then(({ rows }) => {
    console.log(formatTranscript(requested, rows));
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "scenario failed");
    process.exit(1);
  });
