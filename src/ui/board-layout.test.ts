import assert from "node:assert/strict";
import { test } from "node:test";
import { CLUSTER_MS, CLUSTER_PX, MAX_LABEL_PX, estimateLabelWidth, layoutLaneLabels } from "./board-layout";

test("markers closer than 16px in the same lane become one cluster", () => {
  const markers = layoutLaneLabels(
    [
      { id: "order", lane: "clinic", x: 10, time: "09:00", title: "Physician order recorded" },
      { id: "referral", lane: "clinic", x: 10 + CLUSTER_PX - 1, time: "09:00", title: "Referral letter" },
      { id: "card", lane: "patient", x: 10, time: "09:00", title: "Insurance card copy" },
    ],
    1200,
  );
  const clinic = markers.filter((marker) => marker.lane === "clinic");
  assert.equal(clinic.length, 1);
  assert.equal(clinic[0].cluster, true);
  assert.equal(clinic[0].count, 2);
  assert.deepEqual(clinic[0].ids, ["order", "referral"]);
  assert.equal(markers.filter((marker) => marker.lane === "patient").length, 1);
});

test("markers at the same clock time become one cluster even when the plot is wide", () => {
  const markers = layoutLaneLabels(
    [
      { id: "order", lane: "clinic", x: 10, time: "09:00", title: "Physician order recorded" },
      { id: "referral", lane: "clinic", x: 40, time: "09:00", title: "Referral letter" },
    ],
    1200,
  );
  assert.equal(markers.length, 1);
  assert.equal(markers[0].cluster, true);
  assert.equal(markers[0].count, 2);
});

test("events a few minutes apart become one marker", () => {
  const markers = layoutLaneLabels(
    [
      { id: "order", lane: "clinic", x: 20, time: "09:00", timeMs: Date.UTC(2026, 3, 6, 9, 0), title: "Physician order recorded" },
      { id: "referral", lane: "clinic", x: 80, time: "09:04", timeMs: Date.UTC(2026, 3, 6, 9, 4), title: "Referral letter" },
    ],
    1200,
  );
  assert.equal(markers.length, 1);
  assert.equal(markers[0].count, 2);
  assert.ok(CLUSTER_MS === 5 * 60_000);
});

test("markers 16px or more apart stay separate and keep a 170px label cap", () => {
  const markers = layoutLaneLabels(
    [
      { id: "order", lane: "clinic", x: 20, time: "09:00", title: "Physician order recorded" },
      { id: "submit", lane: "clinic", x: 20 + CLUSTER_PX, time: "09:40", title: "Pre-authorisation submitted" },
    ],
    1200,
  );
  assert.equal(markers.length, 2);
  assert.equal(markers[0].cluster, false);
  assert.ok(markers.every((marker) => marker.labelWidth <= MAX_LABEL_PX));
  assert.ok(estimateLabelWidth("09:00 Physician order recorded") <= MAX_LABEL_PX);
});

test("a label that would leave the plot is kept on the plotting area", () => {
  const markers = layoutLaneLabels(
    [
      { id: "order", lane: "clinic", x: 4, time: "09:00", title: "Physician order recorded" },
      { id: "late", lane: "clinic", x: 1190, time: "16:00", title: "Pre-authorisation submitted" },
    ],
    1200,
  );
  assert.equal(markers[0].align, "start");
  assert.equal(markers[1].align, "end");
});

test("a label that would overlap the previous one moves below the marker", () => {
  const markers = layoutLaneLabels(
    [
      { id: "order", lane: "clinic", x: 40, time: "09:00", title: "Physician order recorded" },
      { id: "submit", lane: "clinic", x: 90, time: "09:40", title: "Pre-authorisation submitted" },
    ],
    1200,
  );
  assert.equal(markers[0].side, "above");
  assert.equal(markers[1].side, "below");
});
