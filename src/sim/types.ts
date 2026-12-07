import type { EventDetail, EventType, Party } from "../domain/types";

export type Message = {
  id: string;
  caseId: string;
  from: Party;
  to: Party;
  channel: "simulated";
  subject: string;
  body: string;
  approvedBy: string | null;
};

export type ScriptedEvent = {
  id: string;
  type: EventType;
  actor: Party;
  source: string;
  evidenceRef: string | null;
  detail?: EventDetail;
};

export type ScheduledStep = {
  delayMinutes: number;
  event: ScriptedEvent;
  inbox?: {
    from: Party;
    to: Party;
    subject: string;
    body: string;
  };
};

export type ReplyStep = {
  to: Party;
  bodyIncludes: string;
  delayMinutes: number;
  events: ScriptedEvent[];
};

export type ScenarioScript = {
  caseId: string;
  scheduled: ScheduledStep[];
  replies: ReplyStep[];
};
