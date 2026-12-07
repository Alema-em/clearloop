export const READER_EVENT_TYPES = ["info_requested", "decision_approved", "decision_denied", "other"] as const;

export type ReaderEventType = (typeof READER_EVENT_TYPES)[number];

export type ReaderEvent = {
  type: ReaderEventType;
  actor: "insurer";
  requestedItemLabel?: string;
  evidenceQuote: string;
};

export type ReaderResult =
  | { ok: true; event: ReaderEvent; confidence: number }
  | { ok: false; reason: string };

export interface MessageReader {
  read(message: string): Promise<ReaderResult>;
}
