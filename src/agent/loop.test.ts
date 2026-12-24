import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases, loadRequirements } from "../data/load";
import heroScriptJson from "../sim/scripts/dx-1042.json";
import { parseScript } from "../sim/parties";
import { World } from "../sim/world";
import { createLoop, type Loop } from "./loop";
import type { ProposedAction } from "./types";

const START = new Date("2026-04-06T09:00:00.000Z");
const CASE_ID = "DX-1042";
const ACCUSATION = /violated|breach|non-compliant|noncompliant/i;

function heroWorld(): World {
  const hero = loadCases().find((item) => item.id === CASE_ID);
  assert.ok(hero);
  return new World(hero, parseScript(heroScriptJson), START);
}

function proposed(loop: Loop): ProposedAction[] {
  return loop.actions().filter((action) => action.status === "proposed");
}

function releaseInfo(world: World): void {
  let guard = 0;
  while (!world.inbox().some((message) => message.body.includes("clinical summary"))) {
    world.advance(0.5);
    guard += 1;
    if (guard > 24) throw new Error("insurer information request did not arrive");
  }
}

test("running step twice with no new events does not duplicate the action", async () => {
  const world = heroWorld();
  const loop = createLoop();
  await loop.step(world, CASE_ID, world.now());
  const first = loop.actions();
  await loop.step(world, CASE_ID, world.now());
  assert.equal(loop.actions().length, 1);
  assert.equal(loop.actions()[0]?.id, first[0]?.id);
  assert.equal(world.outbox().length, 0);
  const senses = loop.audit().filter((entry) => entry.step === "sense");
  assert.equal(senses.length, 2);
  assert.match(senses[1]?.detail ?? "", /no new events/);
});

test("reject leaves the message unsent and records who rejected it", async () => {
  const world = heroWorld();
  const loop = createLoop();
  await loop.step(world, CASE_ID, world.now());
  const action = proposed(loop)[0];
  assert.ok(action);
  loop.reject(action.id, "Amina Reviewer", "ask later");
  assert.equal(loop.actions()[0]?.status, "rejected");
  assert.equal(world.outbox().length, 0);
  assert.ok(loop.audit().some((entry) => entry.step === "reject" && entry.detail.includes("Amina Reviewer")));
});

test("edit keeps the action proposed and the approved send uses the new body", async () => {
  const world = heroWorld();
  const loop = createLoop();
  await loop.step(world, CASE_ID, world.now());
  const action = proposed(loop)[0];
  assert.ok(action);
  const edited = "Please send the Referral letter. Edited for the clinic file.";
  loop.edit(action.id, edited);
  assert.equal(loop.actions()[0]?.status, "proposed");
  assert.equal(loop.actions()[0]?.draftBody, edited);
  assert.equal(world.outbox().length, 0);
  loop.approve(world, action.id, "Amina Reviewer");
  assert.equal(world.outbox().length, 1);
  assert.equal(world.outbox()[0]?.body, edited);
  assert.equal(world.outbox()[0]?.approvedBy, "Amina Reviewer");
  assert.equal(world.outbox()[0]?.from, "agent");
  assert.equal(loop.actions()[0]?.status, "sent");
});

test("a third revision of the same draft is refused", async () => {
  const world = heroWorld();
  const loop = createLoop();
  await loop.step(world, CASE_ID, world.now());
  const action = proposed(loop)[0];
  assert.ok(action);
  loop.edit(action.id, "Please send the Referral letter. Revision 1.");
  loop.edit(action.id, "Please send the Referral letter. Revision 2.");
  loop.edit(action.id, "Please send the Referral letter. Revision 3.");
  assert.equal(loop.actions()[0]?.draftBody, "Please send the Referral letter. Revision 2.");
  assert.equal(loop.actions()[0]?.status, "proposed");
  assert.ok(loop.audit().some((entry) => entry.step === "edit" && entry.detail.includes("revision cap")));
});

test("the hero case ends with an escalation waiting for approval", async () => {
  const world = heroWorld();
  const loop = createLoop();
  const requirementsBefore = JSON.stringify(loadRequirements());

  await loop.step(world, CASE_ID, world.now());
  const referral = proposed(loop)[0];
  assert.ok(referral);
  assert.equal(referral.kind, "request_item");
  assert.equal(referral.toParty, "clinic");
  assert.match(referral.draftBody, /Referral letter/);
  assert.equal(world.outbox().length, 0);
  loop.approve(world, referral.id, "Amina Reviewer");
  assert.equal(world.outbox().length, 1);
  assert.ok(world.getCase(CASE_ID).events.some((event) => event.detail?.itemId === "referral_letter"));

  await loop.step(world, CASE_ID, world.now());
  const card = proposed(loop)[0];
  assert.ok(card);
  assert.equal(card.kind, "request_item");
  assert.equal(card.toParty, "patient");
  assert.match(card.draftBody, /Insurance card copy/);
  loop.approve(world, card.id, "Amina Reviewer");
  assert.ok(world.getCase(CASE_ID).events.some((event) => event.detail?.itemId === "insurance_card_copy"));

  await loop.step(world, CASE_ID, world.now());
  const submit = proposed(loop)[0];
  assert.ok(submit);
  assert.equal(submit.kind, "submit_preauth");
  assert.equal(submit.toParty, "clinic");
  loop.approve(world, submit.id, "Amina Reviewer");
  assert.equal(world.getCase(CASE_ID).events.some((event) => event.type === "preauth_submitted"), false);

  world.advance(0.5);
  world.advance(0.5);
  const submitted = world.getCase(CASE_ID);
  assert.equal(submitted.events.some((event) => event.type === "preauth_submitted"), true);
  assert.equal(submitted.events.some((event) => event.type === "insurer_received"), true);
  assert.equal(submitted.events.some((event) => event.type === "info_requested"), false);
  await loop.step(world, CASE_ID, world.now());
  assert.equal(proposed(loop).length, 0);

  releaseInfo(world);
  assert.equal(world.getCase(CASE_ID).events.some((event) => event.type === "info_requested"), false);
  await loop.step(world, CASE_ID, world.now());
  const readEvent = world.getCase(CASE_ID).events.find((event) => event.type === "info_requested");
  assert.ok(readEvent);
  assert.equal(readEvent.source, "message-reader");
  assert.equal(readEvent.at, "2026-04-06T14:40:00.000Z");
  assert.match(readEvent.detail?.label ?? "", /clinical summary/);
  const insurerText = world.inbox().find((message) => message.body.includes("clinical summary"))?.body ?? "";
  assert.equal(readEvent.evidenceRef !== null && insurerText.includes(readEvent.evidenceRef), true);
  assert.ok(loop.audit().some((entry) => entry.step === "read" && entry.detail === "reader: mock"));
  const followUp = proposed(loop)[0];
  assert.ok(followUp);
  assert.equal(followUp.kind, "follow_up");
  assert.equal(followUp.toParty, "clinic");
  const followText = `${followUp.draftSubject}\n${followUp.draftBody}`;
  assert.match(followText, /radiologist/i);
  assert.match(followText, /cannot confirm whether the response window has passed/i);
  assert.equal(ACCUSATION.test(followText), false);
  const sentBeforeReport = world.outbox().length;
  loop.approve(world, followUp.id, "Amina Reviewer");
  assert.equal(world.outbox().length, sentBeforeReport + 1);
  assert.equal(
    world.getCase(CASE_ID).events.some((event) => event.id === "dx-summary"),
    false,
  );
  world.advance(10 / 60);
  const summary = world.getCase(CASE_ID).events.find((event) => event.id === "dx-summary");
  assert.equal(summary?.at, "2026-04-06T15:10:00.000Z");

  await loop.step(world, CASE_ID, world.now());
  const proposal = proposed(loop).find((action) => action.kind === "propose_requirement_update");
  assert.ok(proposal);
  assert.equal(proposal.status, "proposed");
  assert.equal(proposal.toParty, null);
  assert.equal(proposal.queue, "human_review");
  assert.match(proposal.draftBody, /was not changed/);
  assert.equal(proposed(loop).some((action) => action.kind === "escalate"), false);
  const outboxBeforeProposal = world.outbox().length;
  loop.approve(world, proposal.id, "Amina Reviewer");
  const accepted = loop.actions().find((action) => action.id === proposal.id);
  assert.equal(accepted?.status, "accepted");
  assert.equal(world.outbox().length, outboxBeforeProposal);
  assert.equal(world.outbox().some((message) => message.to === "regulator"), false);
  assert.ok(loop.audit().some((entry) => entry.step === "approve" && entry.detail.includes("accepted for review")));
  assert.equal(loop.audit().some((entry) => entry.step === "sent" && entry.detail.includes(proposal.id)), false);
  assert.equal(JSON.stringify(loadRequirements()), requirementsBefore);

  world.advance(7);
  await loop.step(world, CASE_ID, world.now());
  const escalation = proposed(loop).find((action) => action.kind === "escalate");
  assert.ok(escalation);
  assert.equal(escalation.status, "proposed");
  assert.equal(escalation.toParty, "insurer");
  const escalationText = `${escalation.draftSubject}\n${escalation.draftBody}`;
  assert.match(escalationText, /cannot confirm whether the response window has passed/i);
  assert.equal(ACCUSATION.test(escalationText), false);
  assert.equal(
    world.outbox().some((message) => message.body === escalation.draftBody),
    false,
  );
  assert.equal(JSON.stringify(loadRequirements()), requirementsBefore);

  const passes = [referral, card, submit, followUp, proposal, escalation];
  assert.equal(new Set(passes.map((action) => action.id)).size, passes.length);
  const senseCount = loop.audit().filter((entry) => entry.step === "sense").length;
  const findingCount = loop.audit().filter((entry) => entry.step === "findings").length;
  assert.equal(senseCount, 7);
  assert.equal(findingCount, 7);
  assert.ok(loop.audit().some((entry) => entry.step === "approve" && entry.detail.includes("Amina Reviewer")));
  assert.ok(loop.audit().every((entry) => entry.at.length > 0 && entry.detail.length > 0));
});
