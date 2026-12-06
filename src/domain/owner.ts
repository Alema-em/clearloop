import { checkCase, hasMissingTimestamp } from "./check";
import type { Case, Party } from "./types";

export type NextOwner = {
  party: Party | "unknown";
  reason: string;
};

function hasPreauth(caseData: Case): boolean {
  return caseData.events.some((event) => event.type === "preauth_submitted");
}

function hasDecision(caseData: Case): boolean {
  return caseData.events.some(
    (event) => event.type === "decision_approved" || event.type === "decision_denied",
  );
}

function unansweredInfo(caseData: Case): boolean {
  const submittedTimes = caseData.events
    .filter((event) => event.type === "preauth_submitted" && event.at !== null)
    .map((event) => new Date(event.at as string).getTime())
    .filter((time) => !Number.isNaN(time));
  if (submittedTimes.length === 0) return false;
  const submittedTime = Math.min(...submittedTimes);
  const requests = caseData.events.filter((event) => event.type === "info_requested" && event.at !== null);
  return requests.some((request) => {
    const requestTime = new Date(request.at as string).getTime();
    if (Number.isNaN(requestTime) || requestTime < submittedTime) return false;
    const itemId = request.detail?.itemId;
    return !caseData.events.some((event) => {
      if (event.type !== "document_provided" || event.at === null) return false;
      if (new Date(event.at).getTime() < requestTime) return false;
      if (itemId && event.detail?.itemId !== itemId) return false;
      return true;
    });
  });
}

function missingRequestedItems(caseData: Case): Array<{ itemId: string; heldBy: "patient" | "clinic" }> {
  const provided = new Set(
    caseData.events
      .filter((event) => event.type === "document_provided" && event.detail?.itemId)
      .map((event) => event.detail?.itemId as string),
  );
  const missing: Array<{ itemId: string; heldBy: "patient" | "clinic" }> = [];
  for (const event of caseData.events) {
    if (event.type !== "requirement_requested") continue;
    const itemId = event.detail?.itemId;
    const heldBy = event.detail?.heldBy;
    if (!itemId || (heldBy !== "patient" && heldBy !== "clinic")) continue;
    if (provided.has(itemId)) continue;
    if (missing.some((item) => item.itemId === itemId)) continue;
    missing.push({ itemId, heldBy });
  }
  return missing;
}

export function nextOwner(caseData: Case, now: Date): NextOwner {
  if (checkCase(caseData, now).some((item) => item.reason === "events are contradictory")) {
    return { party: "unknown", reason: "events are contradictory" };
  }
  if (hasMissingTimestamp(caseData)) {
    return { party: "unknown", reason: "a timestamp is missing, so the next owner cannot be judged" };
  }
  if (unansweredInfo(caseData)) {
    return {
      party: "clinic",
      reason: "an information request is unanswered and the clinic holds the reply",
    };
  }
  if (!hasPreauth(caseData)) {
    const missing = missingRequestedItems(caseData);
    if (missing.length === 1) {
      return {
        party: missing[0].heldBy,
        reason: `${missing[0].heldBy} holds missing item ${missing[0].itemId}`,
      };
    }
    if (missing.length > 1) {
      const holders = [...new Set(missing.map((item) => item.heldBy))];
      if (holders.length === 1) {
        return {
          party: holders[0],
          reason: `${holders[0]} holds missing items ${missing.map((item) => item.itemId).join(", ")}`,
        };
      }
      return {
        party: "clinic",
        reason: `missing items are held by ${missing.map((item) => `${item.heldBy} (${item.itemId})`).join(", ")}`,
      };
    }
    return {
      party: "clinic",
      reason: "the order is recorded and the pre-authorisation has not been submitted",
    };
  }
  if (!hasDecision(caseData)) {
    return { party: "insurer", reason: "the pre-authorisation is submitted and the insurer has not decided" };
  }
  const rejected = caseData.events.some((event) => event.type === "claim_rejected");
  const resubmitted = caseData.events.some((event) => event.type === "resubmitted");
  if (rejected && !resubmitted) {
    return { party: "clinic", reason: "the claim was rejected and has not been resubmitted" };
  }
  const claimed = caseData.events.some((event) => event.type === "claim_submitted" || event.type === "resubmitted");
  const paid = caseData.events.some((event) => event.type === "payment_made");
  if (claimed && !paid) {
    return { party: "insurer", reason: "a claim is open and payment has not been recorded" };
  }
  return { party: "unknown", reason: "no open action on this case" };
}
