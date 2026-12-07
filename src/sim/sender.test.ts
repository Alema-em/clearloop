import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../data/load";
import { senderLabel } from "./sender";
import heroScriptJson from "./scripts/dx-1042.json";
import { parseScript } from "./parties";
import { World } from "./world";
import type { Message } from "./types";

test("the agent sender is labelled Clearloop agent and is not a party name", () => {
  assert.equal(senderLabel("agent"), "Clearloop agent");
  assert.equal(senderLabel("clinic"), "Clinic");
  assert.equal(senderLabel("insurer"), "Insurer");
});

test("a scripted reply matches the recipient and the body, not the sender", () => {
  const hero = loadCases().find((item) => item.id === "DX-1042");
  assert.ok(hero);
  const world = new World(hero, parseScript(heroScriptJson), new Date("2026-04-06T09:00:00.000Z"));
  const message: Message = {
    id: "from-agent",
    caseId: "DX-1042",
    from: "agent",
    to: "clinic",
    channel: "simulated",
    subject: "Request",
    body: "Please send the Referral letter.",
    approvedBy: "reviewer",
  };
  world.send(message);
  assert.equal(world.outbox()[0]?.from, "agent");
  assert.equal(senderLabel(world.outbox()[0]?.from ?? "agent"), "Clearloop agent");
  assert.ok(world.getCase("DX-1042").events.some((event) => event.detail?.itemId === "referral_letter"));
  assert.ok(world.getCase("DX-1042").events.every((event) => event.actor !== ("agent" as never)));
});
