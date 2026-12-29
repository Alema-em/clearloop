export const STORY_HEADLINE = "Every approval is a relay.";
export const STORY_SUB =
  "Clearloop follows one health insurance case across the patient, the clinic, the insurer and the regulator, and tells you whose turn it is.";

export const STORY_STEPS = [
  "The order starts the clock.",
  "The clinic submits. The baton moves.",
  "The insurer replies, or asks for more.",
  "Plain code checks the clocks. If it cannot verify, it says so.",
] as const;

export const STORY_PROMISES = [
  "Plain code decides deadlines.",
  "A person approves everything.",
  "Unknown stays \"cannot verify\".",
] as const;

export const STORY_NUMBERS = [
  { value: "127/127", label: "Clock outcomes on our synthetic key" },
  { value: "25/25", label: "Next owner on the 25 synthetic cases" },
  { value: "82/82", label: "Missing items on the synthetic files" },
  { value: "23/30", label: "Held-out reader messages" },
] as const;

export const STORY_NUMBERS_NOTE = "These are our own synthetic tests. They are not real-world accuracy.";
export const STORY_FOOTER = "Simulated data. Rules from PD-05-2025 are unverified.";
// Fill in when the public repository is published. Leave empty until then.
export const STORY_REPO_URL = "";
