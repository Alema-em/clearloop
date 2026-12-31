export const HEADER_WIDTHS = [360, 390, 768, 1024, 1440, 1920] as const;

const PHONE_HEADER = 80 + 168 + 44 + 44 + 24;

export function headerOverflows(width: number): boolean {
  if (width >= 1024) return width < 640;
  return width < PHONE_HEADER;
}
