export type Party = "patient" | "clinic" | "insurer" | "regulator";

export type EventType =
  | "order_created"
  | "requirement_requested"
  | "document_provided"
  | "preauth_submitted"
  | "insurer_received"
  | "info_requested"
  | "decision_approved"
  | "decision_denied"
  | "claim_submitted"
  | "claim_rejected"
  | "resubmitted"
  | "payment_made"
  | "escalation_sent"
  | "human_approved"
  | "human_rejected";

export type ServiceCategory =
  | "elective_outpatient"
  | "elective_inpatient"
  | "emergency";

export type EventDetail = {
  itemId?: string;
  label?: string;
  heldBy?: "patient" | "clinic";
  override?: boolean;
  text?: string;
  answers?: string;
};

export type Event = {
  id: string;
  caseId: string;
  type: EventType;
  actor: Party;
  at: string | null;
  source: string;
  evidenceRef: string | null;
  provenance: "synthetic";
  detail?: EventDetail;
};

export type CaseService = {
  code: string;
  name: string;
};

export type Case = {
  id: string;
  patientLabel: string;
  clinicLabel: string;
  insurerLabel: string;
  service: CaseService;
  serviceCategory: ServiceCategory;
  events: Event[];
  /** Fixture label for the synthetic dataset. Not used by the clock. */
  scenario?: string;
};

export type FindingOutcome =
  | "on_time"
  | "late_verified"
  | "overdue_unverified"
  | "cannot_verify"
  | "not_applicable"
  | "pending";

export type Finding = {
  ruleId: string;
  outcome: FindingOutcome;
  reason: string;
  evidenceRefs: string[];
  ownerParty: Party | "unknown";
  dueAt: string | null;
};

export type RequirementItem = {
  itemId: string;
  label: string;
  heldBy: "patient" | "clinic";
  source: string;
  verified: boolean;
};

export type RequirementRow = {
  insurerLabel: string;
  serviceCode: string;
  serviceName: string;
  serviceCategory: ServiceCategory;
  items: RequirementItem[];
};
