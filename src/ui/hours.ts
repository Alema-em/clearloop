export function languageModelLabel(status: "on" | "off"): string {
  return status === "on" ? "Language model: on" : "Language model: off (mock)";
}

/** Hours past due on the regulator table. A clock that has not reached its limit is not yet due. */
export function formatHoursPastDue(hours: number | null): string {
  if (hours === null) return "not timed";
  if (hours < 0) return "not yet due";
  const shown = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
  return `${shown} h`;
}
