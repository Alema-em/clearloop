import type { Party } from "../domain/types";

export type ActionKind =
  | "request_item"
  | "submit_preauth"
  | "follow_up"
  | "escalate"
  | "propose_requirement_update";

export type ActionStatus = "proposed" | "approved" | "rejected" | "sent";

export type ProposedAction = {
  id: string;
  caseId: string;
  kind: ActionKind;
  toParty: Party;
  draftSubject: string;
  draftBody: string;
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
  toParty: Party;
};
