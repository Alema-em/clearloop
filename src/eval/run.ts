import { evaluate, failsGate, formatTable, writeReports } from "./score";

async function main(): Promise<void> {
  const result = await evaluate();
  console.log(formatTable(result));
  writeReports(result);
  if (failsGate(result)) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "eval failed");
  process.exitCode = 1;
});
