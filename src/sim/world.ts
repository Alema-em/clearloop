import type { Case, Event } from "../domain/types";
import { SimClock } from "./clock";
import { clinicReply, insurerReply, patientReply } from "./parties";
import type { Message, ScenarioScript, ScriptedEvent } from "./types";

export type WorldSnapshot = {
  start: string;
  now: string;
  initial: Case;
  script: ScenarioScript;
  cases: Case[];
  queue: Event[];
  released: string[];
  sent: Message[];
  received: Message[];
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function toEvent(event: ScriptedEvent, caseId: string, at: string): Event {
  return {
    id: event.id,
    caseId,
    type: event.type,
    actor: event.actor,
    at: event.omitTime ? null : at,
    source: event.source,
    evidenceRef: event.evidenceRef,
    provenance: "synthetic",
    detail: event.detail ? { ...event.detail } : undefined,
  };
}

export class World {
  private readonly clock: SimClock;
  private readonly origin: number;
  private readonly script: ScenarioScript;
  private readonly initial: Case;
  private cases = new Map<string, Case>();
  private queue: Event[] = [];
  private released = new Set<string>();
  private sent: Message[] = [];
  private received: Message[] = [];

  constructor(initial: Case, script: ScenarioScript, start: Date) {
    if (initial.id !== script.caseId) {
      throw new Error(`script ${script.caseId} does not match case ${initial.id}`);
    }
    this.script = script;
    this.initial = clone(initial);
    this.origin = start.getTime();
    if (Number.isNaN(this.origin)) throw new Error("world start is not a valid time");
    this.clock = new SimClock(start);
    this.cases.set(initial.id, clone(initial));
  }

  snapshot(): WorldSnapshot {
    return {
      start: new Date(this.origin).toISOString(),
      now: this.clock.now().toISOString(),
      initial: clone(this.initial),
      script: clone(this.script),
      cases: [...this.cases.values()].map((item) => clone(item)),
      queue: clone(this.queue),
      released: [...this.released],
      sent: clone(this.sent),
      received: clone(this.received),
    };
  }

  static restore(snapshot: WorldSnapshot): World {
    const world = new World(snapshot.initial, snapshot.script, new Date(snapshot.start));
    world.clock.restore(new Date(snapshot.now));
    world.cases = new Map(snapshot.cases.map((item) => [item.id, clone(item)]));
    world.queue = clone(snapshot.queue);
    world.released = new Set(snapshot.released);
    world.sent = clone(snapshot.sent);
    world.received = clone(snapshot.received);
    return world;
  }

  now(): Date {
    return this.clock.now();
  }

  getCase(caseId: string): Case {
    const found = this.cases.get(caseId);
    if (!found) throw new Error(`unknown case ${caseId}`);
    return clone(found);
  }

  outbox(): Message[] {
    return clone(this.sent);
  }

  inbox(): Message[] {
    return clone(this.received);
  }

  /** A live insurer reply typed on the case screen. Incoming, so it needs no approver. */
  receiveInsurer(caseId: string, body: string): Message {
    if (!this.cases.has(caseId)) throw new Error(`unknown case ${caseId}`);
    const message: Message = {
      id: `live-insurer-${this.received.length + 1}`,
      caseId,
      from: "insurer",
      to: "clinic",
      channel: "simulated",
      subject: "Insurer reply",
      body,
      approvedBy: null,
      receivedAt: this.clock.now().toISOString(),
    };
    this.received.push(clone(message));
    return clone(message);
  }

  send(message: Message): void {
    if (message.channel !== "simulated") {
      throw new Error("message rejected: channel must be simulated");
    }
    if (typeof message.approvedBy !== "string" || message.approvedBy.trim() === "") {
      throw new Error("message rejected: approvedBy is required");
    }
    const allowedFrom = new Set(["patient", "clinic", "insurer", "regulator", "agent"]);
    if (!allowedFrom.has(message.from)) {
      throw new Error("message rejected: sender is not allowed");
    }
    if (!this.cases.has(message.caseId)) {
      throw new Error(`message rejected: unknown case ${message.caseId}`);
    }
    this.sent.push(clone(message));
    const produced = [
      ...patientReply(this.script, message, this.clock),
      ...clinicReply(this.script, message, this.clock),
      ...insurerReply(this.script, message, this.clock),
    ];
    this.queue.push(...produced);
    this.release();
  }

  advance(hours: number): void {
    this.clock.advance(hours);
    this.release();
  }

  record(event: Event): void {
    if (event.provenance !== "synthetic") throw new Error("recorded events must be synthetic");
    if (!this.cases.has(event.caseId)) throw new Error(`unknown case ${event.caseId}`);
    this.append(clone(event));
  }

  reset(): void {
    this.clock.reset();
    this.cases = new Map([[this.initial.id, clone(this.initial)]]);
    this.queue = [];
    this.released = new Set();
    this.sent = [];
    this.received = [];
  }

  private release(): void {
    const now = this.clock.now().getTime();
    const waiting: Event[] = [];
    for (const event of this.queue) {
      const due = event.at ? new Date(event.at).getTime() : Number.POSITIVE_INFINITY;
      if (due <= now) this.append(event);
      else waiting.push(event);
    }
    this.queue = waiting;
    for (const step of this.script.scheduled) {
      if (this.released.has(step.event.id)) continue;
      const due = this.origin + step.delayMinutes * 60_000;
      if (due > now) continue;
      this.released.add(step.event.id);
      const mode = step.release ?? "both";
      if (mode !== "inbox") {
        this.append(toEvent(step.event, this.script.caseId, new Date(due).toISOString()));
      }
      if (mode !== "event" && step.inbox) {
        this.received.push({
          id: `inbox-${step.event.id}`,
          caseId: this.script.caseId,
          from: step.inbox.from,
          to: step.inbox.to,
          channel: "simulated",
          subject: step.inbox.subject,
          body: step.inbox.body,
          approvedBy: null,
          receivedAt: new Date(due).toISOString(),
        });
      }
    }
  }

  private append(event: Event): void {
    const caseData = this.cases.get(event.caseId);
    if (!caseData) return;
    if (caseData.events.some((existing) => existing.id === event.id)) return;
    caseData.events.push(event);
  }
}
