import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../data/load";
import heroScriptJson from "./scripts/dx-1042.json";
import { parseScript } from "./parties";
import type { Message } from "./types";
import { World } from "./world";

const START = new Date("2026-04-06T09:00:00.000Z");
const INFO_TEXT = "Please send the attending radiologist's clinical summary.";

function heroWorld(): World {
  const hero = loadCases().find((item) => item.id === "DX-1042");
  assert.ok(hero);
  return new World(hero, parseScript(heroScriptJson), START);
}

function approved(partial: Pick<Message, "id" | "to" | "body">): Message {
  return {
    id: partial.id,
    caseId: "DX-1042",
    from: "agent",
    to: partial.to,
    channel: "simulated",
    subject: "Request",
    body: partial.body,
    approvedBy: "reviewer",
  };
}

test("an unapproved message is rejected and nothing is stored", () => {
  const world = heroWorld();
  const message = approved({ id: "m1", to: "clinic", body: "Please send the referral letter." });
  assert.throws(() => world.send({ ...message, approvedBy: null }), /approvedBy is required/);
  assert.throws(() => world.send({ ...message, approvedBy: "  " }), /approvedBy is required/);
  assert.equal(world.outbox().length, 0);
  assert.equal(world.getCase("DX-1042").events.length, 1);
});

test("fast-forward releases scripted events only once they are due", () => {
  const world = heroWorld();
  world.advance(0.5);
  assert.equal(
    world.getCase("DX-1042").events.some((event) => event.type === "preauth_submitted"),
    false,
  );
  world.advance(0.5);
  const atTen = world.getCase("DX-1042");
  const preauth = atTen.events.find((event) => event.id === "dx-preauth");
  const receipt = atTen.events.find((event) => event.id === "dx-receipt");
  assert.equal(preauth?.at, "2026-04-06T09:40:00.000Z");
  assert.equal(receipt?.at, "2026-04-06T09:40:00.000Z");
  assert.equal(atTen.events.some((event) => event.type === "info_requested"), false);
  world.advance(4);
  assert.equal(world.getCase("DX-1042").events.some((event) => event.type === "info_requested"), false);
  world.advance(1);
  assert.equal(world.getCase("DX-1042").events.some((event) => event.type === "info_requested"), false);
  assert.equal(world.inbox().some((message) => message.body === INFO_TEXT), true);
  assert.equal(world.inbox()[0]?.receivedAt, "2026-04-06T14:40:00.000Z");
  assert.equal(world.getCase("DX-1042").events.some((event) => event.type === "decision_approved"), false);
});

test("the hero script plays from the order through the insurer reply", () => {
  const world = heroWorld();
  world.send(approved({ id: "m-referral", to: "clinic", body: "Please send the Referral letter." }));
  world.send(approved({ id: "m-card", to: "patient", body: "Please send the Insurance card copy." }));
  world.advance(0.5);
  world.advance(0.5);
  world.advance(4);
  world.advance(1);
  world.send(
    approved({
      id: "m-summary",
      to: "clinic",
      body: "Please send the Attending radiologist's clinical summary.",
    }),
  );
  assert.equal(
    world.getCase("DX-1042").events.some((event) => event.detail?.itemId === "clinical_summary"),
    false,
  );
  world.advance(10 / 60);
  const events = world.getCase("DX-1042").events;
  assert.deepEqual(
    events.map((event) => event.type),
    [
      "order_created",
      "document_provided",
      "document_provided",
      "preauth_submitted",
      "insurer_received",
      "document_provided",
    ],
  );
  assert.deepEqual(
    events.filter((event) => event.type === "document_provided").map((event) => event.detail?.itemId),
    ["referral_letter", "insurance_card_copy", "clinical_summary"],
  );
  assert.equal(events.find((event) => event.id === "dx-preauth")?.at, "2026-04-06T09:40:00.000Z");
  assert.equal(events.find((event) => event.id === "dx-summary")?.at, "2026-04-06T15:10:00.000Z");
  assert.equal(world.outbox().length, 3);
  assert.equal(world.inbox()[0]?.body, INFO_TEXT);
  assert.equal(world.inbox()[0]?.receivedAt, "2026-04-06T14:40:00.000Z");
});

test("a live insurer reply lands in the inbox and reset clears it", () => {
  const world = heroWorld();
  const message = world.receiveInsurer("DX-1042", "Your pre-authorisation is approved.");
  assert.equal(message.from, "insurer");
  assert.equal(world.inbox().length, 1);
  assert.equal(world.getCase("DX-1042").events.length, 1);
  world.reset();
  assert.equal(world.inbox().length, 0);
});

test("reset restores the clock, the case and the messages", () => {
  const world = heroWorld();
  world.send(approved({ id: "m-referral", to: "clinic", body: "Please send the Referral letter." }));
  world.advance(6);
  world.reset();
  assert.equal(world.now().toISOString(), "2026-04-06T09:00:00.000Z");
  assert.deepEqual(
    world.getCase("DX-1042").events.map((event) => event.type),
    ["order_created"],
  );
  assert.equal(world.outbox().length, 0);
  assert.equal(world.inbox().length, 0);
});

test("a world snapshot restores the clock, events and messages", () => {
  const world = heroWorld();
  world.send(approved({ id: "m-referral", to: "clinic", body: "Please send the Referral letter." }));
  world.advance(1);
  const restored = World.restore(world.snapshot());
  assert.equal(restored.now().toISOString(), world.now().toISOString());
  assert.deepEqual(
    restored.getCase("DX-1042").events.map((event) => event.id),
    world.getCase("DX-1042").events.map((event) => event.id),
  );
  assert.equal(restored.outbox().length, 1);
  restored.advance(5);
  assert.equal(world.now().toISOString(), "2026-04-06T10:00:00.000Z");
  assert.equal(restored.now().toISOString(), "2026-04-06T15:00:00.000Z");
  assert.equal(restored.inbox().some((message) => message.body === INFO_TEXT), true);
});
