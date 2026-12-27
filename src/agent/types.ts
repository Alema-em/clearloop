import type { Party } from "../domain/types";

export type ActionKind =
  | "request_item"
  | "submit_preauth"
  | "follow_up"
  | "escalate"
  | "propose_requirement_update";

export type ActionStatus = "proposed" | "approved" | "rejected" | "sent" | "accepted";

/** A review queue. Not a party, and never a message recipient. */
export const HUMAN_REVIEW_QUEUE = "human_review";
export type ReviewQueue = typeof HUMAN_REVIEW_QUEUE;

export type ProposedAction = {
  id: string;
  caseId: string;
  kind: ActionKind;
  /** Set when the action is a message to a party. Null for a review-queue proposal. */
  toParty: Party | null;
  /** Set when the action waits on a queue instead of a party. */
  queue: ReviewQueue | null;
  draftSubject: string;
  draftBody: string;
  draftBodyAr: string | null;
  reasonFindingIds: string[];
  status: ActionStatus;
  evidence: string[];
};

export type AuditEntry = {
  at: string;
  step: string;
  detail: string;
};

export type DraftRequest = {
  kind: ActionKind;
  caseId: string;
  toParty: Party | null;
};
