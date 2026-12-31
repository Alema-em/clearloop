export type LayoutEvent = {
  id: string;
  lane: string;
  x: number;
  time: string;
  timeMs?: number;
  title: string;
  fullTitle?: string;
};

export type LayoutMarker = {
  id: string;
  ids: string[];
  lane: string;
  x: number;
  time: string;
  title: string;
  lines: string[];
  side: "above" | "below";
  align: "start" | "center" | "end";
  cluster: boolean;
  count: number;
  labelWidth: number;
};

export const CLUSTER_PX = 16;
export const CLUSTER_MS = 5 * 60_000;
export const MAX_LABEL_PX = 170;
const LABEL_GAP = 8;

export function estimateLabelWidth(text: string): number {
  return Math.min(MAX_LABEL_PX, Math.ceil(text.length * 7.2) + 8);
}

function overlaps(
  left: number,
  right: number,
  slot: { left: number; right: number } | null,
): boolean {
  if (!slot) return false;
  return left < slot.right + LABEL_GAP && right > slot.left - LABEL_GAP;
}

export function layoutLaneLabels(events: LayoutEvent[], plotWidth: number): LayoutMarker[] {
  const width = Math.max(plotWidth, 1);
  const byLane = new Map<string, LayoutEvent[]>();
  for (const event of events) {
    const list = byLane.get(event.lane) ?? [];
    list.push(event);
    byLane.set(event.lane, list);
  }

  const markers: LayoutMarker[] = [];
  for (const laneEvents of byLane.values()) {
    const sorted = [...laneEvents].sort((a, b) => a.x - b.x || a.id.localeCompare(b.id));
    const groups: LayoutEvent[][] = [];
    for (const event of sorted) {
      const last = groups[groups.length - 1];
      const previous = last?.[last.length - 1];
      const closeInTime =
        previous?.timeMs !== undefined &&
        event.timeMs !== undefined &&
        Math.abs(event.timeMs - previous.timeMs) <= CLUSTER_MS;
      if (last && previous && (event.x - previous.x < CLUSTER_PX || event.time === previous.time || closeInTime)) {
        last.push(event);
      }
      else groups.push([event]);
    }

    let lastAbove: { left: number; right: number } | null = null;
    let lastBelow: { left: number; right: number } | null = null;

    for (const group of groups) {
      const x = group.reduce((sum, item) => sum + item.x, 0) / group.length;
      const cluster = group.length > 1;
      const time = group[0].time;
      const title = cluster ? `${group.length} events` : group[0].title;
      const text = `${time} ${title}`;
      const labelWidth = estimateLabelWidth(text);
      let align: "start" | "center" | "end" = "center";
      let left = x - labelWidth / 2;
      if (left < 0) {
        align = "start";
        left = 0;
      } else if (left + labelWidth > width) {
        align = "end";
        left = Math.max(0, width - labelWidth);
      }
      const right = left + labelWidth;

      let side: "above" | "below" = "above";
      if (overlaps(left, right, lastAbove) && !overlaps(left, right, lastBelow)) side = "below";
      else if (overlaps(left, right, lastAbove) && overlaps(left, right, lastBelow)) {
        side = lastAbove && lastBelow && lastAbove.right > lastBelow.right ? "below" : "above";
      }

      if (side === "above") lastAbove = { left, right };
      else lastBelow = { left, right };

      markers.push({
        id: group[0].id,
        ids: group.map((item) => item.id),
        lane: group[0].lane,
        x,
        time,
        title,
        lines: group.map((item) => `${item.time} ${item.fullTitle ?? item.title}`),
        side,
        align,
        cluster,
        count: group.length,
        labelWidth,
      });
    }
  }
  return markers;
}
