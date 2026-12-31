import { formatDuration } from "../src/ui/display";

export function DurationText({ value }: { value: string }) {
  const match = /^(.*) (left|over)$/.exec(value);
  if (!match) return <>{value}</>;
  const amount = match[1];
  const direction = match[2];
  if (amount === "less than a minute") {
    return (
      <>
        less than a minute {direction}
      </>
    );
  }
  return (
    <>
      <span className="mono">{amount}</span> {direction}
    </>
  );
}

export function DurationFromMs({ ms }: { ms: number }) {
  return <DurationText value={formatDuration(ms).text} />;
}
