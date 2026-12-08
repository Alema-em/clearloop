export function demoCaption(action: { kind: string; body: string } | null): string {
  if (!action) return "No new step. The agent is waiting.";
  if (action.kind === "request_item") return "Agent notices missing items and asks before sending.";
  if (action.kind === "submit_preauth") return "Agent asks before sending the submission request.";
  if (action.kind === "follow_up") {
    if (/cannot confirm|cannot judge/i.test(action.body)) {
      return "Agent will not call the insurer late: unverified rule.";
    }
    return "Agent asks for the missing record before judging the clock.";
  }
  if (action.kind === "propose_requirement_update") {
    return "Proposal for human review. The agent cannot change the rules.";
  }
  if (action.kind === "escalate") return "Agent asks before escalating. The window cannot be confirmed.";
  return "Agent asks before sending.";
}
