export const READER_EVENT_TYPES = ["info_requested", "decision_approved", "decision_denied", "other"] as const;

export type ReaderEventType = (typeof READER_EVENT_TYPES)[number];

export type ReaderParty = "insurer";

export type ReaderSource = "synthetic-case" | "demo-box";

export type ReaderContext = {
  caseId: string;
  source: ReaderSource | string;
  allowedTexts: string[];
};

export type ReaderEvent = {
  type: ReaderEventType;
  actor: "insurer";
  party: ReaderParty;
  requestedItemLabel?: string;
  evidenceQuote: string;
  language: string;
};

export type ReaderResult =
  | { ok: true; event: ReaderEvent; confidence: number; flagged?: "prompt_injection" }
  | { ok: false; reason: string };

export interface MessageReader {
  read(message: string, context?: ReaderContext): Promise<ReaderResult>;
}
