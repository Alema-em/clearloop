export const STORY_HEADLINE = "Every approval is a relay.";
export const STORY_SUB =
  "Clearloop follows one health insurance case across the patient, the clinic, the insurer and the regulator and tells you whose turn it is.";

export const STORY_STEPS = [
  "The order starts the clock.",
  "The clinic submits. The baton moves.",
  "The insurer replies or asks for more.",
  "Plain code checks the clocks. If it cannot verify, it says so.",
] as const;

export const STORY_STEP_DETAILS = [
  "DX-1042 starts at 09:00 with a physician order. The clinic then has 1 hour to submit.",
  "Palm Clinic sends the MRI request. Clearloop moves the next action to Northgate Health.",
  "Northgate Health may ask for a report that is not on the requirements list.",
  "The insurer has 6 hours for an elective outpatient request. Clearloop checks the clock, not the claim.",
] as const;

export const STORY_PROMISES = [
  {
    number: "01",
    title: "Plain code decides deadlines.",
    body: "A deadline is arithmetic. The model never touches it.",
  },
  {
    number: "02",
    title: "A person approves everything.",
    body: "The agent drafts. Nothing leaves without a yes and every action is logged.",
  },
  {
    number: "03",
    title: "Unknown stays unknown.",
    body: "If a rule or a timestamp is missing the answer is \"cannot verify\" and never a guess.",
  },
] as const;

export const STORY_NUMBERS = [
  { value: "127/127", label: "Clock outcomes on our synthetic key" },
  { value: "25/25", label: "Next owner on the 25 synthetic cases" },
  { value: "82/82", label: "Missing items on the synthetic files" },
  { value: "23/30", label: "Held-out reader messages" },
] as const;

export const STORY_NUMBERS_NOTE = "These are our own synthetic tests. They are not real-world accuracy.";
export const STORY_FOOTER = "Simulated data. Rules from PD-05-2025 are unverified.";
export const STORY_REPO_URL = "https://github.com/Alema-em/clearloop";
export const STORY_DEMO_URL = "https://clearloop-brown.vercel.app";
