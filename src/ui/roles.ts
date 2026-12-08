export type ScreenRole = "patient" | "clinic" | "insurer" | "regulator";

export type ListedItem = {
  label: string;
  heldBy: string;
  status: string;
};

export function patientNextStep(items: ListedItem[]): string {
  const missing = items.filter((item) => item.heldBy === "patient" && item.status === "missing");
  if (missing.length === 0) return "Nothing is waiting on you.";
  const labels = missing.map((item) => item.label.toLowerCase());
  if (labels.length === 1) return `Your next step is to send the ${labels[0]}.`;
  return `Your next step is to send the ${labels.join(" and the ")}.`;
}

export function roleSeesDrafts(role: ScreenRole): boolean {
  return role === "clinic" || role === "insurer";
}

export function roleSeesCaseFile(role: ScreenRole): boolean {
  return role !== "patient";
}
