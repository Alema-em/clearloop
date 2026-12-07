import type { Sender } from "./types";

export function senderLabel(sender: Sender): string {
  if (sender === "agent") return "Clearloop agent";
  if (sender === "patient") return "Patient";
  if (sender === "clinic") return "Clinic";
  if (sender === "insurer") return "Insurer";
  return "Regulator";
}
