export function parseStoryNumber(value: string): { head: number; tail: string } {
  const match = /^(\d+)(.*)$/.exec(value);
  if (!match) return { head: 0, tail: value };
  return { head: Number(match[1]), tail: match[2] };
}

export function countUpFrame(head: number, progress: number): number {
  const t = Math.min(1, Math.max(0, progress));
  return Math.round(head * t);
}

export function formatCountUp(value: string, progress: number, reduced: boolean): string {
  if (reduced || progress >= 1) return value;
  const parsed = parseStoryNumber(value);
  return `${countUpFrame(parsed.head, progress)}${parsed.tail}`;
}
