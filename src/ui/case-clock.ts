export type ClockEvent = {
  type: string;
  at: string | null;
};

export type ClockCase = {
  scenario?: string;
  events: ClockEvent[];
};

/** Display clock for a dataset case. Matches the evaluation review time. */
export function datasetAsOf(caseData: ClockCase): Date {
  if (caseData.scenario === "insurer_silent") {
    const receipt = caseData.events.find((event) => event.type === "insurer_received" && event.at);
    if (receipt?.at) return new Date(new Date(receipt.at).getTime() + 7 * 3_600_000);
  }
  const times = caseData.events
    .map((event) => event.at)
    .filter((at): at is string => typeof at === "string")
    .map((at) => new Date(at).getTime())
    .filter((time) => !Number.isNaN(time));
  if (times.length === 0) return new Date("2026-04-06T12:00:00.000Z");
  return new Date(Math.max(...times));
}
