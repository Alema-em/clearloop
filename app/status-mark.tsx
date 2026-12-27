import type { FindingOutcome } from "../src/domain/types";
import { statusShape, statusWord } from "../src/ui/display";

export function StatusMark({
  outcome,
  word = true,
  label,
}: {
  outcome: FindingOutcome | "unknown";
  word?: boolean;
  label?: string;
}) {
  const shape = statusShape(outcome);
  const text = label ?? statusWord(outcome);
  return (
    <span className={`status-mark status-${shape} outcome-${outcome}`}>
      <span className="status-shape" aria-hidden="true" />
      {word ? <span className="status-word">{text}</span> : <span className="visually-hidden">{text}</span>}
    </span>
  );
}
