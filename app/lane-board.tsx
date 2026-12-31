"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ViewEvent, ViewFinding } from "../src/server/session";
import { layoutLaneLabels } from "../src/ui/board-layout";
import {
  boardRange,
  clockLimitLabel,
  eventBoardTitle,
  eventTitle,
  formatDayLine,
  formatHourMinute,
  isKeyTimelineEvent,
  hourTicks,
  positionInRange,
  visibleRulerTicks,
} from "../src/ui/display";

const LANES = [
  { id: "patient", label: "Patient", short: "P" },
  { id: "clinic", label: "Clinic", short: "C" },
  { id: "insurer", label: "Insurer", short: "I" },
  { id: "regulator", label: "Regulator", short: "R" },
] as const;

type LaneId = (typeof LANES)[number]["id"];

function laneOf(actor: string): LaneId {
  if (actor === "patient" || actor === "clinic" || actor === "insurer" || actor === "regulator") return actor;
  return "clinic";
}

function laneIndex(id: LaneId): number {
  return LANES.findIndex((lane) => lane.id === id);
}

export function LaneBoard({
  now,
  events,
  findings,
  ownerParty,
  selectedId,
  hoverId,
  onSelect,
  onHover,
}: {
  now: string;
  events: ViewEvent[];
  findings: ViewFinding[];
  ownerParty: string;
  selectedId: string | null;
  hoverId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const [vertical, setVertical] = useState(false);
  const [plotWidth, setPlotWidth] = useState(960);
  const [overlaySize, setOverlaySize] = useState({ width: 960, height: 544 });
  const [openCluster, setOpenCluster] = useState<string | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const sync = () => setVertical(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const node = trackRef.current;
    if (!node) return;
    const sync = () => {
      const rect = node.getBoundingClientRect();
      setPlotWidth((vertical ? rect.height : rect.width) || 960);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => observer.disconnect();
  }, [vertical]);

  useEffect(() => {
    const node = overlayRef.current;
    if (!node) return;
    const sync = () => {
      const rect = node.getBoundingClientRect();
      setOverlaySize({
        width: rect.width || 960,
        height: rect.height || 544,
      });
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => observer.disconnect();
  }, [vertical]);

  const range = useMemo(() => boardRange(now, events, findings), [now, events, findings]);
  const ticks = useMemo(() => visibleRulerTicks(hourTicks(range, plotWidth < 720), range, plotWidth), [range, plotWidth]);
  const nowMs = Date.parse(now);
  const nowPct = Number.isNaN(nowMs) ? 0 : positionInRange(nowMs, range);

  const timed = events
    .filter((event) => event.at && !Number.isNaN(Date.parse(event.at)))
    .slice()
    .sort((a, b) => Date.parse(a.at as string) - Date.parse(b.at as string));

  const missing = events.filter((event) => !event.at || Number.isNaN(Date.parse(event.at)));

  const points = timed.map((event) => ({
    id: event.id,
    lane: laneOf(event.actor),
    pct: positionInRange(Date.parse(event.at as string), range),
    title: eventBoardTitle(event, true),
    fullTitle: eventTitle(event),
    time: formatHourMinute(event.at),
    future: Date.parse(event.at as string) > nowMs,
    keyEvent: isKeyTimelineEvent(event.type),
  }));

  const laidOut = useMemo(
    () =>
      layoutLaneLabels(
        points.map((point) => ({
          id: point.id,
          lane: point.lane,
          x: (point.pct / 100) * plotWidth,
          time: point.time,
          timeMs: Date.parse(events.find((event) => event.id === point.id)?.at ?? ""),
          title: point.title,
          fullTitle: point.fullTitle,
        })),
        plotWidth,
      ),
    [events, points, plotWidth],
  );

  const ownerLane: LaneId =
    ownerParty === "patient" || ownerParty === "clinic" || ownerParty === "insurer" || ownerParty === "regulator"
      ? ownerParty
      : "clinic";

  const pathPoints = collapsePath([
    ...points.map((point) => ({ pct: point.pct, lane: point.lane })),
    { pct: nowPct, lane: ownerLane },
  ]);

  const receipt = events.find((event) => event.type === "insurer_received" && event.at);
  const insurerFinding = findings.find((finding) => finding.ruleId.startsWith("insurer_response"));
  const windowStart = receipt?.at ? Date.parse(receipt.at) : NaN;
  const windowDue = insurerFinding?.dueAt ? Date.parse(insurerFinding.dueAt) : NaN;
  const showWindow = !Number.isNaN(windowStart) && !Number.isNaN(windowDue);
  const windowLeft = showWindow ? positionInRange(windowStart, range) : 0;
  const windowDuePct = showWindow ? positionInRange(windowDue, range) : 0;
  const overdue = showWindow && nowMs > windowDue;
  const overdueEnd = overdue ? nowPct : windowDuePct;

  const place = (pct: number) => (vertical ? 16 + pct * 0.74 : pct);
  const insurerShift = vertical
    ? (8 / overlaySize.width) * 100
    : (4 / overlaySize.height) * 100;
  const path = orthogonalPath(
    pathPoints.map((point) => ({ ...point, pct: place(point.pct) })),
    vertical,
    insurerShift,
  );
  const waitShift = ownerLane === "insurer" ? insurerShift : 0;

  if (vertical) {
    return (
      <section className="lane-board is-vertical quiet-timeline" data-demo="lanes" aria-labelledby="board-heading">
        <h2 id="board-heading" className="visually-hidden">
          Case timeline
        </h2>
        <p className="day-line">{formatDayLine(new Date(range.startMs).toISOString())}</p>
        <ol className="vertical-timeline" data-demo="first-event">
          {points.map((event) => (
            <li key={event.id}>
              <button
                type="button"
                className={`timeline-event ${event.future ? "is-future" : ""}`}
                aria-label={`${event.time}, ${LANES.find((lane) => lane.id === event.lane)?.label ?? "Clinic"}, ${event.fullTitle}`}
                onClick={() => onSelect(event.id)}
              >
                <span className={`party-square party-${event.lane}`} />
                <span className="marker-time">{event.time}</span>
                <span>{event.fullTitle}</span>
              </button>
            </li>
          ))}
          <li className="timeline-now">
            <span className="now-tag">Now</span>
            <span>Waiting for {ownerLane}</span>
          </li>
        </ol>
        {missing.length > 0 ? (
          <p className="missing-board">
            {missing.length === 1 ? "One event has no time." : `${missing.length} events have no time.`} Time missing stays
            unjudged.
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <section className={`lane-board ${vertical ? "is-vertical" : "is-horizontal"}`} aria-labelledby="board-heading">
      <h2 id="board-heading" className="visually-hidden">
        Case timeline board
      </h2>
      <div className="board-legend" data-demo="lanes" aria-hidden="true">
        {LANES.map((lane) => (
          <span key={lane.id} className="legend-party">
            <span className={`party-square party-${lane.id}`} />
            {vertical ? lane.short : lane.label}
          </span>
        ))}
      </div>
      <p className="day-line">{formatDayLine(new Date(range.startMs).toISOString())}</p>
      <div className="board-frame">
        <div className="board-ruler" aria-hidden="true">
          {ticks.map((tick, index) => {
            const pct = positionInRange(tick, range);
            const edge = index === 0 ? "ruler-start" : index === ticks.length - 1 ? "ruler-end" : "";
            return (
              <span
                key={tick}
                className={`ruler-tick ${edge}`}
                style={vertical ? { top: `${place(pct)}%` } : { left: `${pct}%` }}
              >
                {formatHourMinute(new Date(tick).toISOString())}
              </span>
            );
          })}
        </div>
        <div className="board-lanes">
          {LANES.map((lane, laneNumber) => (
            <div key={lane.id} className={`lane lane-${lane.id}`}>
              <div className="lane-name">
                <span className={`party-square party-${lane.id}`} />
                <span className="lane-full">{lane.label}</span>
                <span className="lane-short" aria-hidden="true">
                  {lane.short}
                </span>
                <span className="visually-hidden">{lane.label}</span>
              </div>
              <div className="lane-track" ref={laneNumber === 0 ? trackRef : undefined}>
                {lane.id === "insurer" && showWindow ? (
                  <>
                    <span
                      className="window-bar"
                      style={
                        vertical
                          ? { top: `${place(windowLeft)}%`, height: `${Math.max(0, place(windowDuePct) - place(windowLeft))}%` }
                          : { left: `${windowLeft}%`, width: `${Math.max(0, windowDuePct - windowLeft)}%` }
                      }
                    >
                      <span className="window-label">{clockLimitLabel(insurerFinding?.ruleId ?? "")} window</span>
                    </span>
                    {overdue ? (
                      <span
                        className="overdue-bar"
                        style={
                          vertical
                            ? { top: `${place(windowDuePct)}%`, height: `${Math.max(0, place(overdueEnd) - place(windowDuePct))}%` }
                            : { left: `${windowDuePct}%`, width: `${Math.max(0, overdueEnd - windowDuePct)}%` }
                        }
                      />
                    ) : null}
                    <span
                      className="due-tick"
                      style={vertical ? { top: `${place(windowDuePct)}%` } : { left: `${windowDuePct}%` }}
                    >
                      Due {formatHourMinute(insurerFinding?.dueAt ?? null)}
                    </span>
                  </>
                ) : null}
                {lane.id === "regulator" && ownerParty !== "regulator" ? (
                  <span className="lane-idle">No action required</span>
                ) : null}
                {laidOut.every((marker) => marker.lane !== lane.id) && !(lane.id === "regulator" && ownerParty !== "regulator") ? (
                  <span className="lane-idle">No events</span>
                ) : null}
                {laidOut
                  .filter((marker) => marker.lane === lane.id)
                  .map((marker) => {
                    const pct = plotWidth > 0 ? (marker.x / plotWidth) * 100 : 0;
                    const hot = marker.ids.includes(selectedId ?? "") || marker.ids.includes(hoverId ?? "");
                    const future = marker.ids.every((id) => points.find((point) => point.id === id)?.future);
                    const showLabel = marker.ids.some((id) => points.find((point) => point.id === id)?.keyEvent) || hot;
                    const align = lane.id === "insurer" && pct > 62 ? "end" : marker.align;
                    const side = lane.id === "insurer" && pct > 62 && plotWidth < 900 ? "below" : marker.side;
                    return (
                      <button
                        key={marker.id}
                        type="button"
                        data-demo={points[0] && marker.ids.includes(points[0].id) ? "first-event" : undefined}
                        className={`marker ${future ? "is-future" : ""} ${hot ? "is-hot" : ""} ${side === "below" ? "label-below" : ""} ${align === "start" ? "label-start" : ""} ${align === "end" ? "label-end" : ""} ${marker.cluster ? "is-cluster" : ""}`}
                        style={vertical ? { top: `${place(pct)}%` } : { left: `${pct}%` }}
                        aria-label={marker.ids
                          .map((id) => {
                            const point = points.find((item) => item.id === id);
                            return point ? `${point.time}, ${lane.label}, ${point.fullTitle}` : marker.lines.join(". ");
                          })
                          .join(". ")}
                        title={marker.lines.join("\n")}
                        onClick={() => {
                          onSelect(marker.ids[0]);
                          if (marker.cluster) setOpenCluster((current) => (current === marker.id ? null : marker.id));
                        }}
                        onMouseEnter={() => {
                          onHover(marker.ids[0]);
                          if (marker.cluster) setOpenCluster(marker.id);
                        }}
                        onMouseLeave={() => {
                          onHover(null);
                          setOpenCluster(null);
                        }}
                        onFocus={() => {
                          onHover(marker.ids[0]);
                          if (marker.cluster) setOpenCluster(marker.id);
                        }}
                        onBlur={() => {
                          onHover(null);
                          setOpenCluster(null);
                        }}
                      >
                        {showLabel ? (
                          <span className="marker-label">
                            <span className="marker-time">{marker.time}</span>{" "}
                            <span className="marker-title">{marker.title}</span>
                          </span>
                        ) : null}
                        <span className="marker-dot" />
                        {marker.cluster ? <span className="cluster-count">{marker.count}</span> : null}
                        {marker.cluster && openCluster === marker.id ? (
                          <span className="cluster-pop" role="tooltip">
                            {marker.lines.map((line) => (
                              <span key={line}>{line}</span>
                            ))}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
          <div className="board-overlay" ref={overlayRef}>
            <svg className="baton-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d={path} className="baton-path" />
            </svg>
            <div
              className={`now-line ${nowPct < 6 ? "now-start" : ""} ${nowPct > 94 ? "now-end" : ""}`}
              style={vertical ? { top: `${place(nowPct)}%` } : { left: `${nowPct}%` }}
            >
              <span className="now-tag">Now</span>
            </div>
            <div
              className={`wait-dot ${nowPct > 78 ? "wait-end" : ""}`}
              style={
                vertical
                  ? { top: `${place(nowPct)}%`, left: `${(laneIndex(ownerLane) + 0.5) * 25 - waitShift}%` }
                  : { left: `${nowPct}%`, top: `${(laneIndex(ownerLane) + 0.5) * 25 - waitShift}%` }
              }
            >
              <span className="wait-word">Waiting for {ownerLane}</span>
            </div>
            <div
              className="future-dim"
              style={
                vertical
                  ? { top: `${place(nowPct)}%`, height: `${Math.max(0, 100 - place(nowPct))}%` }
                  : { left: `${nowPct}%`, width: `${Math.max(0, 100 - nowPct)}%` }
              }
            />
          </div>
        </div>
      </div>
      {vertical ? (
        <ol className="board-event-list">
          {points.map((event) => (
            <li key={event.id}>
              <button
                type="button"
                aria-label={`${event.time}, ${LANES.find((lane) => lane.id === event.lane)?.label ?? "Clinic"}, ${event.fullTitle}`}
                onClick={() => onSelect(event.id)}
              >
                <span className="marker-time">{event.time}</span> {event.title}
              </button>
            </li>
          ))}
        </ol>
      ) : null}
      {missing.length > 0 ? (
        <p className="missing-board">
          {missing.length === 1 ? "One event has no time." : `${missing.length} events have no time.`} Time missing stays
          unjudged.
        </p>
      ) : null}
    </section>
  );
}

function collapsePath(points: Array<{ pct: number; lane: LaneId }>): Array<{ pct: number; lane: LaneId }> {
  const collapsed: Array<{ pct: number; lane: LaneId }> = [];
  for (const point of points) {
    const last = collapsed[collapsed.length - 1];
    if (last && last.lane === point.lane && Math.abs(last.pct - point.pct) < 0.05) continue;
    collapsed.push(point);
  }
  return collapsed;
}

function orthogonalPath(
  points: Array<{ pct: number; lane: LaneId }>,
  vertical: boolean,
  insurerShift: number,
): string {
  if (points.length === 0) return "";
  const coords = points.map((point) => {
    const lane = laneIndex(point.lane) + 0.5;
    const shift = point.lane === "insurer" ? insurerShift : 0;
    if (vertical) return { x: lane * 25 - shift, y: point.pct };
    return { x: point.pct, y: lane * 25 - shift };
  });
  let d = `M ${coords[0].x} ${coords[0].y}`;
  for (let index = 1; index < coords.length; index += 1) {
    const prev = coords[index - 1];
    const next = coords[index];
    if (prev.x === next.x || prev.y === next.y) {
      d += ` L ${next.x} ${next.y}`;
      continue;
    }
    if (vertical) d += ` L ${next.x} ${prev.y} L ${next.x} ${next.y}`;
    else d += ` L ${prev.x} ${next.y} L ${next.x} ${next.y}`;
  }
  return d;
}
