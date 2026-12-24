import type { EventDetail, EventType, Party } from "../domain/types";

/** "agent" is the Clearloop sender. It is not a party and never an event actor. */
export type Sender = Party | "agent";

export type Message = {
  id: string;
  caseId: string;
  from: Sender;
  to: Party;
  channel: "simulated";
  subject: string;
  body: string;
  approvedBy: string | null;
  /** Simulated arrival time. Scripted inbox messages keep the scheduled time. */
  receivedAt?: string;
};

export type ScriptedEvent = {
  id: string;
  type: EventType;
  actor: Party;
  source: string;
  evidenceRef: string | null;
  detail?: EventDetail;
  /** When true, the event is released with no timestamp. */
  omitTime?: boolean;
};

export type ScheduledStep = {
  delayMinutes: number;
  /** "inbox" keeps the free text for the reader and does not write the event itself. */
  release?: "event" | "inbox" | "both";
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
