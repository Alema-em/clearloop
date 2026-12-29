export type ContrastPair = {
  name: string;
  foreground: string;
  background: string;
  minimum: number;
};

export const CONTRAST_PAIRS: ContrastPair[] = [
  { name: "light body text on paper", foreground: "#0e0f11", background: "#f6f5f2", minimum: 4.5 },
  { name: "light body text on surface", foreground: "#0e0f11", background: "#ffffff", minimum: 4.5 },
  { name: "light muted text on paper", foreground: "#5e6268", background: "#f6f5f2", minimum: 4.5 },
  { name: "light muted text on surface", foreground: "#5e6268", background: "#ffffff", minimum: 4.5 },
  { name: "light late text on surface", foreground: "#d6342b", background: "#ffffff", minimum: 4.5 },
  { name: "light late chip on surface", foreground: "#d6342b", background: "#ffffff", minimum: 4.5 },
  { name: "light ok text on paper", foreground: "#15803d", background: "#f6f5f2", minimum: 4.5 },
  { name: "light ok text on surface", foreground: "#15803d", background: "#ffffff", minimum: 4.5 },
  { name: "light ink on accent button", foreground: "#0e0f11", background: "#ff5b1f", minimum: 4.5 },
  { name: "light late number on paper", foreground: "#d6342b", background: "#f6f5f2", minimum: 3 },
  { name: "light focus ring on paper", foreground: "#0e0f11", background: "#f6f5f2", minimum: 3 },
  { name: "light accent baton on surface", foreground: "#ff5b1f", background: "#ffffff", minimum: 3 },
  { name: "dark body text on paper", foreground: "#f4f4f2", background: "#0b0c0e", minimum: 4.5 },
  { name: "dark body text on surface", foreground: "#f4f4f2", background: "#14161a", minimum: 4.5 },
  { name: "dark muted text on paper", foreground: "#9aa0a6", background: "#0b0c0e", minimum: 4.5 },
  { name: "dark muted text on surface", foreground: "#9aa0a6", background: "#14161a", minimum: 4.5 },
  { name: "dark late text on paper", foreground: "#ff6b5e", background: "#0b0c0e", minimum: 4.5 },
  { name: "dark late text on surface", foreground: "#ff6b5e", background: "#14161a", minimum: 4.5 },
  { name: "dark ok text on paper", foreground: "#3ddc97", background: "#0b0c0e", minimum: 4.5 },
  { name: "dark ink on accent button", foreground: "#0b0c0e", background: "#ff7a3d", minimum: 4.5 },
  { name: "dark focus ring on paper", foreground: "#f4f4f2", background: "#0b0c0e", minimum: 3 },
  { name: "dark accent baton on surface", foreground: "#ff7a3d", background: "#14161a", minimum: 3 },
  { name: "patient dot on dark paper", foreground: "#e8735a", background: "#0b0c0e", minimum: 3 },
  { name: "clinic dot on dark paper", foreground: "#2fbf84", background: "#0b0c0e", minimum: 3 },
  { name: "insurer dot on dark paper", foreground: "#4c8df6", background: "#0b0c0e", minimum: 3 },
  { name: "regulator dot on dark paper", foreground: "#9b6fd6", background: "#0b0c0e", minimum: 3 },
  { name: "regulator dot on light paper", foreground: "#9b6fd6", background: "#f6f5f2", minimum: 3 },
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
