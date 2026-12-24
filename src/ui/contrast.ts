export type ContrastPair = {
  name: string;
  foreground: string;
  background: string;
  minimum: number;
};

export const CONTRAST_PAIRS: ContrastPair[] = [
  { name: "body text on page", foreground: "#f2f0ea", background: "#0d1012", minimum: 4.5 },
  { name: "dim text on page", foreground: "#9aa3a8", background: "#0d1012", minimum: 4.5 },
  { name: "dim text on lane", foreground: "#9aa3a8", background: "#13171a", minimum: 4.5 },
  { name: "dim text on alternate lane", foreground: "#9aa3a8", background: "#101417", minimum: 4.5 },
  { name: "amber text on page", foreground: "#ffb000", background: "#0d1012", minimum: 4.5 },
  { name: "amber text on lane", foreground: "#ffb000", background: "#13171a", minimum: 4.5 },
  { name: "red text on page", foreground: "#ff4b3e", background: "#0d1012", minimum: 4.5 },
  { name: "green text on page", foreground: "#3ddc97", background: "#0d1012", minimum: 4.5 },
  { name: "insurer label on lane", foreground: "#5aa9ff", background: "#13171a", minimum: 4.5 },
  { name: "page text on amber panel", foreground: "#0d1012", background: "#ffb000", minimum: 4.5 },
  { name: "amber text on approve button", foreground: "#ffb000", background: "#0d1012", minimum: 4.5 },
  { name: "clock text on light stamp", foreground: "#0d1012", background: "#f2f0ea", minimum: 4.5 },
  { name: "marker ring on page", foreground: "#f2f0ea", background: "#0d1012", minimum: 3 },
  { name: "amber focus ring on page", foreground: "#ffb000", background: "#0d1012", minimum: 3 },
  { name: "patient square on lane", foreground: "#e8735a", background: "#13171a", minimum: 3 },
  { name: "clinic square on lane", foreground: "#3ddc97", background: "#13171a", minimum: 3 },
  { name: "insurer square on lane", foreground: "#5aa9ff", background: "#13171a", minimum: 3 },
  { name: "regulator square on lane", foreground: "#b58ae0", background: "#13171a", minimum: 3 },
  { name: "on-time shape on page", foreground: "#3ddc97", background: "#0d1012", minimum: 3 },
  { name: "overdue shape on page", foreground: "#ffb000", background: "#0d1012", minimum: 3 },
  { name: "cannot-verify shape on page", foreground: "#9aa3a8", background: "#0d1012", minimum: 3 },
  { name: "late shape on page", foreground: "#ff4b3e", background: "#0d1012", minimum: 3 },
  { name: "insurer window bar on lane", foreground: "#5aa9ff", background: "#13171a", minimum: 3 },
  { name: "overdue bar on lane", foreground: "#ff4b3e", background: "#13171a", minimum: 3 },
  { name: "disabled text on page", foreground: blend("#f2f0ea", "#0d1012", 0.55), background: "#0d1012", minimum: 4.5 },
  { name: "future marker label on lane", foreground: blend("#f2f0ea", "#13171a", 0.55), background: "#13171a", minimum: 4.5 },
];

function channel(value: number): number {
  const scaled = value / 255;
  return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

export function parseHex(hex: string): { r: number; g: number; b: number } {
  const raw = hex.replace("#", "");
  if (raw.length !== 6) throw new Error(`expected a 6-digit hex colour, got ${hex}`);
  return {
    r: Number.parseInt(raw.slice(0, 2), 16),
    g: Number.parseInt(raw.slice(2, 4), 16),
    b: Number.parseInt(raw.slice(4, 6), 16),
  };
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(foreground: string, background: string): number {
  const left = relativeLuminance(foreground);
  const right = relativeLuminance(background);
  const lighter = Math.max(left, right);
  const darker = Math.min(left, right);
  return (lighter + 0.05) / (darker + 0.05);
}

export function blend(foreground: string, background: string, opacity: number): string {
  const front = parseHex(foreground);
  const back = parseHex(background);
  const mix = (a: number, b: number) => Math.round(a * opacity + b * (1 - opacity));
  const hex = (value: number) => value.toString(16).padStart(2, "0");
  return `#${hex(mix(front.r, back.r))}${hex(mix(front.g, back.g))}${hex(mix(front.b, back.b))}`;
}

export function checkContrast(pairs: ContrastPair[] = CONTRAST_PAIRS): Array<ContrastPair & { ratio: number; pass: boolean }> {
  return pairs.map((pair) => {
    const ratio = contrastRatio(pair.foreground, pair.background);
    return { ...pair, ratio, pass: ratio + 1e-9 >= pair.minimum };
  });
}
