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
  { head: 127, of: 127, label: "Clock outcomes", context: "on our synthetic key", weak: false },
  { head: 25, of: 25, label: "Next owner", context: "on the 25 synthetic cases", weak: false },
  { head: 82, of: 82, label: "Missing items", context: "on the synthetic files", weak: false },
  { head: 23, of: 30, label: "Held-out reader messages", context: "The weak one. Shown on purpose.", weak: true },
] as const;

export const STORY_NUMBERS_NOTE = "These are our own synthetic tests. They are not real-world accuracy.";
export const STORY_CLOCKS = [
  { title: "Clinic submits", detail: "1 hour from the order" },
  {
    title: "Insurer replies",
    detail: "6 hours elective outpatient or 24 hours elective inpatient or immediate in an emergency",
  },
  { title: "Payment", detail: "45 days then 30 days after a resubmission" },
] as const;
export const STORY_CLOCKS_NOTE = "From notes on directive PD-05-2025. Every rule is marked unverified.";
export const STORY_RUN_LINE = "Watch one case move from order to outcome.";
export const STORY_FOOTER = "Simulated data. Rules from PD-05-2025 are unverified.";
export const STORY_REPO_URL = "https://github.com/Alema-em/clearloop";
export const STORY_DEMO_URL = "https://clearloop-brown.vercel.app";
