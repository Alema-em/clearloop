import type { FindingOutcome } from "../src/domain/types";
import { statusShape, statusWord } from "../src/ui/display";

export function StatusMark({
  outcome,
  word = true,
}: {
  outcome: FindingOutcome | "unknown";
  word?: boolean;
}) {
  const shape = statusShape(outcome);
  const label = statusWord(outcome);
  return (
    <span className={`status-mark status-${shape} outcome-${outcome}`}>
      <span className="status-shape" aria-hidden="true" />
      {word ? <span className="status-word">{label}</span> : <span className="visually-hidden">{label}</span>}
    </span>
  );
}
