"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AgentPanel, AuditLog } from "./agent-panel";
import { DurationText } from "./duration-text";
import { Drawer } from "./drawer";
import { LaneBoard } from "./lane-board";
import { StatusMark } from "./status-mark";
import { SimDataButton } from "./sim-data";
import { ThemeToggle } from "./theme-toggle";
import { HERO_STORY, STORY_PAUSE_MS } from "../src/demo/story";
import type { CaseView } from "../src/server/session";
import { isDemoSnapshot } from "../src/server/snapshot";
import { partyLabel } from "../src/ui/badges";
import { isCaseView } from "../src/ui/case-view";
import { clearStoredSnapshot, readStoredSnapshot, writeStoredSnapshot } from "../src/ui/demo-store";
import { languageModelLabel } from "../src/ui/hours";
import { demoCaption } from "../src/ui/captions";
import {
  clockLimitLabel,
  clockName,
  displayFindingReason,
  displayOwnerReason,
  eventDetailLine,
  eventTitle,
  formatDayLine,
  formatAsOf,
  formatHourMinute,
  heroExplanation,
  heroFocus,
  heroStatusChip,
  primaryProposedAction,
  statusWord,
} from "../src/ui/display";
import { sourceChipLabel } from "../src/ui/labels";
import { defaultPreviewOn, shownOutcomeWord } from "../src/ui/preview";
import { patientNextStep, roleSeesCaseFile, roleSeesDrafts, type ScreenRole } from "../src/ui/roles";
import { PREVIEW_BANNER, PREVIEW_TOGGLE_LABEL } from "../src/domain/preview";
import { REGULATOR_PATH } from "../src/ui/routes";

const ROLES: ScreenRole[] = ["patient", "clinic", "insurer", "regulator"];
const SCENARIOS = [
  { name: "hero", label: "Hero case" },
  { name: "provider-late", label: "Provider late" },
  { name: "missing-timestamp", label: "Missing timestamp" },
];

const JUMPS = [
  { label: "+1 h", hours: 1 },
  { label: "+6 h", hours: 6 },
  { label: "+7 h", hours: 7 },
  { label: "+24 h", hours: 24 },
  { label: "+7 d", hours: 24 * 7 },
];

const APPROVER = "demo reviewer";

const INSURER_EXAMPLES = [
  { label: "Asks for a report", body: "Please send the attending radiologist's clinical summary." },
  { label: "Approves", body: "Your pre-authorisation is approved." },
  { label: "Denies with a reason", body: "The request is denied because the notes are incomplete." },
];

const DETAIL_TABS = [
  { id: "happened", label: "What happened" },
  { id: "evidence", label: "Evidence and sources" },
  { id: "audit", label: "Audit log" },
  { id: "findings", label: "Timing findings" },
] as const;

type DetailTab = (typeof DETAIL_TABS)[number]["id"];

function threadRows(view: CaseView): Array<{
  id: string;
  at: string | null;
  dot: string;
  title: string;
  detail: string;
  evidence: string | null;
}> {
  const events = view.events.map((event) => ({
    id: event.id,
    at: event.at,
    dot: `party-${event.actor}`,
    title: eventTitle(event),
    detail: eventDetailLine(event),
    evidence: event.evidenceRef ? sourceChipLabel(event) : null,
  }));
  const sent = view.actions
    .filter((action) => action.status !== "proposed")
    .map((action) => ({
      id: action.id,
      at: action.sentAt,
      dot: "party-agent",
      title: action.subject,
      detail:
        action.status === "sent"
          ? "Sent (simulated)"
          : action.status === "accepted"
            ? "Accepted for review"
            : "Rejected",
      evidence: null,
    }));
  return [...events, ...sent].sort((a, b) => {
    const left = a.at ? Date.parse(a.at) : Number.POSITIVE_INFINITY;
    const right = b.at ? Date.parse(b.at) : Number.POSITIVE_INFINITY;
    return left - right;
  });
}

function messageFrom(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string") {
    return payload.error;
  }
  return fallback;
}

function remember(payload: unknown): CaseView {
  if (!isCaseView(payload)) throw new Error("The case view was incomplete.");
  const snapshot = payload && typeof payload === "object" && "snapshot" in payload ? payload.snapshot : null;
  if (!isDemoSnapshot(snapshot)) throw new Error("The case view was incomplete.");
  writeStoredSnapshot(snapshot);
  return payload;
}

async function request(url: string, body?: unknown): Promise<CaseView> {
  const snapshot = readStoredSnapshot();
  const payloadBody = {
    ...(body && typeof body === "object" ? (body as Record<string, unknown>) : {}),
    ...(snapshot ? { snapshot } : {}),
  };
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payloadBody),
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(messageFrom(payload, "The request failed."));
  return remember(payload);
}

async function loadState(): Promise<CaseView> {
  try {
    return await request("/api/state", {});
  } catch {
    clearStoredSnapshot();
    return request("/api/demo-reset");
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function usePhoneSheet(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const sync = () => setPhone(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return phone;
}

export function CaseScreen({
  embedded = false,
  role: roleProp,
  onView,
  onLastApprove,
  onToast,
  preferSnapshot = false,
  advancedOpen = false,
  onAdvancedClose,
}: {
  embedded?: boolean;
  role?: ScreenRole;
  onView?: (view: CaseView | null) => void;
  onLastApprove?: () => void;
  onToast?: (message: string, undo?: boolean) => void;
  preferSnapshot?: boolean;
  advancedOpen?: boolean;
  onAdvancedClose?: () => void;
} = {}) {
  const [view, setView] = useState<CaseView | null>(null);
  const [roleState, setRole] = useState<ScreenRole>("clinic");
  const role = roleProp ?? roleState;
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [undoReject, setUndoReject] = useState(false);
  function showToast(message: string, undo = false) {
    setToast(message);
    setUndoReject(undo);
    onToast?.(message, undo);
  }
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(true);
  const [showCaptions, setShowCaptions] = useState(false);
  const [insurerText, setInsurerText] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [showAllClocks, setShowAllClocks] = useState(false);
  const autoRef = useRef(true);
  const lock = useRef(false);
  const retryAction = useRef<(() => Promise<CaseView>) | null>(null);
  const undoSnapshot = useRef<ReturnType<typeof readStoredSnapshot>>(null);
  const undoTimer = useRef<number | null>(null);
  const playToken = useRef(0);
  const previousOwner = useRef<string | null>(null);
  const [ownerNote, setOwnerNote] = useState("");
  const [playing, setPlaying] = useState(false);
  const [previewOn, setPreviewOn] = useState(defaultPreviewOn);
  const [explainOpen, setExplainOpen] = useState(false);
  const [explainRole, setExplainRole] = useState<"patient" | "clinic" | "insurer" | "regulator">("patient");
  const [explainText, setExplainText] = useState<Record<string, string> | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<DetailTab>("happened");
  const [caseMenuOpen, setCaseMenuOpen] = useState(false);
  const phone = usePhoneSheet();
  const agentRef = useRef<HTMLDivElement | null>(null);

  const closeDemo = useCallback(() => {
    setDemoOpen(false);
    onAdvancedClose?.();
  }, [onAdvancedClose]);

  useEffect(() => {
    if (advancedOpen) setDemoOpen(true);
  }, [advancedOpen]);
  const closeDetails = useCallback(() => setDetailsOpen(false), []);

  useEffect(() => {
    autoRef.current = auto;
  }, [auto]);

  useEffect(() => {
    if (!caseMenuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setCaseMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [caseMenuOpen]);

  useEffect(() => {
    let cancel = false;
    lock.current = true;
    setBusy(true);
    (async () => {
      try {
        const requested = preferSnapshot ? null : new URLSearchParams(window.location.search).get("case");
        const stored = readStoredSnapshot();
        let loaded: CaseView;
        try {
          loaded =
            requested && stored?.caseId !== requested
              ? await request("/api/case", { id: requested })
              : await loadState();
        } catch {
          loaded = await request("/api/demo-reset");
        }
        if (cancel) return;
        setView(loaded);
        onView?.(loaded);
        const waiting = loaded.actions.some((action) => action.status === "proposed");
        if (autoRef.current && !waiting && loaded.actions.length === 0) {
          try {
            const stepped = await request("/api/step", { caseId: loaded.caseId });
            if (!cancel) setView(stepped);
          } catch {
            if (!cancel) setView(loaded);
          }
        }
        if (!cancel) setError(null);
      } catch (reason) {
        if (!cancel) setError(reason instanceof Error ? reason.message : "The case could not be loaded.");
      } finally {
        lock.current = false;
        if (!cancel) setBusy(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [preferSnapshot]);

  async function run(task: () => Promise<CaseView>, fromAction = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    if (fromAction) setActionError(null);
    try {
      const next = await task();
      setView(next);
      onView?.(next);
      if (fromAction) retryAction.current = null;
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "The request failed.";
      setError(message);
      if (fromAction) {
        setActionError(message);
        retryAction.current = task;
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function startDemo() {
    playToken.current += 1;
    lock.current = false;
    setPlaying(false);
    setShowCaptions(true);
    setRole("clinic");
    change("/api/scenario", { name: "hero" });
  }

  function demoReset() {
    playToken.current += 1;
    lock.current = false;
    setPlaying(false);
    setRole("clinic");
    clearStoredSnapshot();
    setActionError(null);
    retryAction.current = null;
    return run(async () => {
      const next = await request("/api/demo-reset");
      showToast("Demo reset to the 09:00 start");
      return next;
    });
  }

  async function playWholeStory() {
    if (lock.current) return;
    const token = playToken.current + 1;
    playToken.current = token;
    lock.current = true;
    setBusy(true);
    setPlaying(true);
    setError(null);
    setRole("clinic");
    setAuto(false);
    autoRef.current = false;
    try {
      let next = await request("/api/demo-reset");
      if (playToken.current !== token) return;
      setView(next);
      for (const op of HERO_STORY) {
        await wait(STORY_PAUSE_MS);
        if (playToken.current !== token) return;
        next = await request("/api/story", op);
        if (playToken.current !== token) return;
        setView(next);
        const escalation = next.actions.find((action) => action.status === "proposed" && action.kind === "escalate");
        if (escalation) break;
      }
    } catch (reason) {
      if (playToken.current === token) {
        setError(reason instanceof Error ? reason.message : "The story could not be played.");
      }
    } finally {
      if (playToken.current === token) {
        lock.current = false;
        setBusy(false);
        setPlaying(false);
      }
    }
  }

  function change(url: string, body: unknown) {
    return run(async () => {
      let next = await request(url, body);
      if (autoRef.current) next = await request("/api/step", { caseId: next.caseId });
      return next;
    });
  }

  function selectEvent(id: string) {
    setSelectedId(id);
    setDetailTab("happened");
    setDetailsOpen(true);
    window.setTimeout(() => {
      const row = document.getElementById(`event-${id}`);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      row?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    }, 0);
  }

  useEffect(() => {
    if (!view) return;
    if (previousOwner.current !== null && previousOwner.current !== view.ownerParty) {
      setOwnerNote(`The baton is now with ${partyLabel(view.ownerParty)}.`);
    }
    previousOwner.current = view.ownerParty;
  }, [view]);

  if (!view) {
    return (
      <main className={`screen case-screen${embedded ? " is-embedded" : ""}`}>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <div className="skeleton-detail" aria-hidden="true">
            <div className="skeleton-block" />
            <div className="skeleton-block" />
            <p className="visually-hidden" role="status">
              Loading the simulated case…
            </p>
          </div>
        )}
      </main>
    );
  }

  const missing = view.items.filter((item) => item.status === "missing");
  const seesFile = roleSeesCaseFile(role);
  const seesDrafts = roleSeesDrafts(role);
  const shownFindings = previewOn ? view.previewFindings : view.findings;
  const focus = heroFocus({
    ownerParty: view.ownerParty,
    findings: shownFindings,
    labels: view,
    now: view.now,
    events: view.events,
  });
  const headline = focus.headline;
  const chip = heroStatusChip(focus.finding);
  const windowBox = focus.window;
  const proposed = primaryProposedAction(view.actions);
  const settled = view.actions.some((action) => action.status === "sent" || action.status === "rejected");
  const explanation =
    role === "patient"
      ? patientNextStep(view.items)
      : heroExplanation({
          ownerParty: view.ownerParty,
          ownerReason: view.ownerReason,
          findings: shownFindings,
          labels: view,
          missing: missing.map((item) => ({ label: item.label, heldBy: item.heldBy })),
          now: view.now,
        });

  return (
    <main className={`screen case-screen${embedded ? " is-embedded" : ""}`}>
      {embedded ? null : (
      <header className="app-header">
        <a className="brand" href="/app">
          Clearloop
        </a>
        <div className="case-picker">
          <button
            type="button"
            className="case-picker-btn"
            aria-expanded={caseMenuOpen}
            aria-haspopup="menu"
            onClick={() => setCaseMenuOpen((value) => !value)}
          >
            {view.caseId}
          </button>
          {caseMenuOpen ? (
            <div className="case-picker-menu" role="menu">
              {ROLES.map((item) =>
                item === "regulator" ? (
                  <a key={item} className="role-link" role="menuitem" href={REGULATOR_PATH}>
                    Regulator view
                  </a>
                ) : (
                  <button
                    key={item}
                    type="button"
                    role="menuitem"
                    aria-pressed={role === item}
                    onClick={() => {
                      setRole(item);
                      setCaseMenuOpen(false);
                    }}
                  >
                    View as {partyLabel(item).toLowerCase()}
                  </button>
                ),
              )}
            </div>
          ) : null}
        </div>
        <div className="header-end">
          <ThemeToggle />
          <SimDataButton />
          <button type="button" className="demo-open" onClick={() => setDemoOpen(true)}>
            Advanced
          </button>
        </div>
      </header>
      )}

      {toast ? (
        <p className="toast" role="status">
          {toast}
          {undoReject ? (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                const previous = undoSnapshot.current;
                if (!previous) return;
                writeStoredSnapshot(previous);
                setUndoReject(false);
                showToast("Reject undone");
                void run(async () => request("/api/state", {}));
              }}
            >
              Undo
            </button>
          ) : null}
        </p>
      ) : null}

      {previewOn ? (
        <p className="preview-banner" role="status">
          {PREVIEW_BANNER}
        </p>
      ) : null}

      {showCaptions ? (
        <p className="caption" aria-live="polite">
          {demoCaption(proposed ?? view.actions[view.actions.length - 1] ?? null)}
        </p>
      ) : null}

      <section className="hero-card" data-demo="hero" aria-labelledby="hero-heading">
        <div className="hero-card-top">
          <p className="hero-clock">{formatAsOf(view.now)}</p>
          <span className={`status-chip tone-${chip.tone}`} data-demo="status-chip">
            {chip.label}
          </span>
        </div>
        <h1 id="hero-heading">
          {headline.kicker} {headline.name}
        </h1>
        <p key={windowBox.value} className={`hero-number tone-${windowBox.tone}`} data-demo="hero-timer">
          <DurationText value={windowBox.value} />
        </p>
        <p className="window-detail">{windowBox.detail}</p>
        <div className="hero-actions">
          {proposed && seesDrafts ? (
            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                agentRef.current?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
              }}
            >
              Review the draft
            </button>
          ) : null}
          <button
            type="button"
            className="text-button"
            disabled={busy}
            onClick={() => {
              setExplainOpen(true);
              void fetch("/api/explain", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ snapshot: readStoredSnapshot() }),
              })
                .then((response) => response.json())
                .then((payload: { views?: Record<string, string> }) => {
                  if (payload.views) setExplainText(payload.views);
                })
                .catch(() => setExplainText(null));
            }}
          >
            Explain this case
          </button>
        </div>
        {explainOpen ? (
          <div className="explain-box">
            <div className="example-row" role="group" aria-label="Explanation views">
              {(["patient", "clinic", "insurer", "regulator"] as const).map((item) => (
                <button key={item} type="button" className="chip-btn" aria-pressed={explainRole === item} onClick={() => setExplainRole(item)}>
                  {partyLabel(item)}
                </button>
              ))}
            </div>
            <p>{explainText?.[explainRole] ?? "Loading the explanation…"}</p>
            <p className="quiet">{explanation}</p>
          </div>
        ) : null}
        <p className="live-region" aria-live="polite">
          {ownerNote}
        </p>
      </section>

      {playing ? (
        <p className="checking" role="status" aria-live="polite">
          Playing the story
        </p>
      ) : busy ? (
        <p className="checking" role="status">
          Agent is checking
        </p>
      ) : null}

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      {seesFile || role === "patient" ? (
        <LaneBoard
          now={view.now}
          events={view.events}
          findings={view.findings}
          ownerParty={view.ownerParty}
          selectedId={selectedId}
          hoverId={hoverId}
          onSelect={selectEvent}
          onHover={setHoverId}
        />
      ) : (
        <section className="hero-card">
          <h2>What this means for the patient</h2>
          <p>{patientNextStep(view.items)}</p>
        </section>
      )}

      {seesDrafts && (proposed || settled || actionError) ? (
        <div className="agent-slot" data-demo="agent-card" ref={agentRef}>
          <AgentPanel
            actions={view.actions}
            findings={view.findings}
            events={view.events}
            busy={busy}
            plannerLabel={view.planner.label}
            error={actionError}
            onRetry={() => {
              const task = retryAction.current;
              if (task) void run(task, true);
            }}
            onApprove={(id, body) =>
              run(async () => {
                const current = view.actions.find((action) => action.id === id);
                if (current && body !== current.body) {
                  await request(`/api/action/${encodeURIComponent(id)}/edit`, { body });
                }
                let next = await request(`/api/action/${encodeURIComponent(id)}/approve`, { who: APPROVER, body });
                if (autoRef.current) next = await request("/api/step", { caseId: next.caseId });
                const to = current?.toParty === "patient" ? view.patientLabel : current?.toParty === "insurer" ? view.insurerLabel : view.clinicLabel;
                showToast(`Sent to ${to.replace(/\s*\(fictional\)\s*/i, "")} (simulated)`);
                if (!next.actions.some((action) => action.status === "proposed")) onLastApprove?.();
                return next;
              }, true)
            }
            onEdit={(id, body) =>
              run(async () => {
                const next = await request(`/api/action/${encodeURIComponent(id)}/edit`, { body });
                showToast("Draft updated");
                return next;
              }, true)
            }
            onReject={(id) =>
              run(async () => {
                undoSnapshot.current = readStoredSnapshot();
                const next = await request(`/api/action/${encodeURIComponent(id)}/reject`, {
                  who: APPROVER,
                  reason: "rejected from the case screen",
                });
                showToast("Draft rejected", true);
                if (undoTimer.current) window.clearTimeout(undoTimer.current);
                undoTimer.current = window.setTimeout(() => {
                  setUndoReject(false);
                  undoSnapshot.current = null;
                }, 5000);
                return next;
              }, true)
            }
          />
        </div>
      ) : null}

      <p className="details-open-row">
        <button type="button" className="text-button" onClick={() => setDetailsOpen(true)}>
          Details
        </button>
      </p>

      <Drawer open={demoOpen} title="Advanced" side={phone ? "sheet" : "right"} onClose={closeDemo}>
        <details className="advanced-controls">
          <summary>Advanced</summary>
        <label className="scenario" htmlFor="scenario">
          Scenario
          <select
            id="scenario"
            value={view.scenario}
            disabled={busy}
            onChange={(event) => {
              if (event.target.value === "fixture") return;
              change("/api/scenario", { name: event.target.value });
            }}
          >
            {view.scenario === "fixture" ? <option value="fixture">Dataset case</option> : null}
            {SCENARIOS.map((item) => (
              <option key={item.name} value={item.name}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <div className="drawer-actions">
          {seesDrafts ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const next = await request("/api/step", { caseId: view.caseId });
                    showToast("Agent step finished");
                    return next;
                  })
                }
              >
                Run agent step
              </button>
              <label className="auto">
                <input type="checkbox" checked={auto} onChange={(event) => setAuto(event.target.checked)} />
                Auto
              </label>
            </>
          ) : null}
          <button type="button" disabled={busy} onClick={() => void playWholeStory()}>
            Play the whole story
          </button>
          <button type="button" disabled={busy} onClick={startDemo}>
            Replay
          </button>
          <button type="button" disabled={busy} onClick={() => change("/api/reset", {})}>
            Reset
          </button>
          <button type="button" disabled={busy} onClick={() => void demoReset()}>
            Demo reset
          </button>
          <button type="button" aria-pressed={showCaptions} onClick={() => setShowCaptions((value) => !value)}>
            Captions
          </button>
        </div>
        <div className="fast-forward" role="group" aria-label="Move the simulated clock">
          {JUMPS.map((jump) => (
            <button key={jump.label} type="button" disabled={busy} onClick={() => change("/api/advance", { hours: jump.hours })}>
              {jump.label}
            </button>
          ))}
        </div>
        <label className="preview-toggle">
          <input type="checkbox" checked={previewOn} onChange={(event) => setPreviewOn(event.target.checked)} />
          {PREVIEW_TOGGLE_LABEL}
        </label>
        <details className="insurer-box">
          <summary>Play the insurer</summary>
          <p className="quiet">Type any reply as the insurer. The reader turns it into an event. Simulated data only.</p>
          <div className="example-row" role="group" aria-label="Example insurer replies">
            {INSURER_EXAMPLES.map((example) => (
              <button key={example.label} type="button" disabled={busy} onClick={() => setInsurerText(example.body)}>
                {example.label}
              </button>
            ))}
          </div>
          <label className="insurer-label" htmlFor="insurer-reply">
            Insurer reply
            <textarea
              id="insurer-reply"
              value={insurerText}
              disabled={busy}
              onChange={(event) => setInsurerText(event.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const next = await request("/api/insurer-reply", { body: insurerText });
                setInsurerText("");
                return next;
              })
            }
          >
            Submit insurer reply
          </button>
        </details>
        </details>
      </Drawer>

      <Drawer open={detailsOpen} title="Details" side={phone ? "sheet" : "right"} onClose={closeDetails}>
        <div className="detail-tabs" role="tablist" aria-label="Case details">
          {DETAIL_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={detailTab === tab.id}
              className="chip-btn"
              onClick={() => setDetailTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {detailTab === "happened" ? (
          <section aria-labelledby="thread-heading">
            <h3 id="thread-heading">What happened</h3>
            <p className="day-line">{formatDayLine(view.now)}</p>
            {view.events.length === 0 ? <p>No events yet.</p> : null}
            <ol className="thread">
              {threadRows(view).map((row) => (
                <li
                  key={row.id}
                  id={`event-${row.id}`}
                  className={`${selectedId === row.id || hoverId === row.id ? "is-hot" : ""} ${row.at ? "" : "is-missing"}`}
                  onMouseEnter={() => setHoverId(row.id)}
                  onMouseLeave={() => setHoverId(null)}
                >
                  <p className="thread-time mono">{row.at ? formatHourMinute(row.at) : "time missing"}</p>
                  <span className={`thread-dot ${row.dot} ${row.at ? "" : "is-missing"}`} />
                  <div className="thread-body">
                    <p className="thread-title">{row.title}</p>
                    <p className="thread-detail">
                      <span>{row.detail}</span>
                      {row.evidence ? <span className="evidence-chip">{row.evidence}</span> : null}
                    </p>
                  </div>
                </li>
              ))}
              <li className="thread-open">
                <p className="thread-time mono">{formatHourMinute(view.now)}</p>
                <span className="thread-dot is-open" />
                <div className="thread-body">
                  <p className="thread-title">No response yet</p>
                  <p className="thread-detail">{displayOwnerReason(view.ownerReason)}</p>
                </div>
              </li>
            </ol>
          </section>
        ) : null}

        {detailTab === "evidence" ? (
          <section aria-labelledby="evidence-heading">
            <h3 id="evidence-heading">Evidence and sources</h3>
            <ul className="plain-list">
              {view.events.map((event) => (
                <li key={event.id}>
                  {eventTitle(event)}
                  {event.evidenceRef ? ` · ${sourceChipLabel(event)}` : ""}
                </li>
              ))}
            </ul>
            {shownFindings.map((finding, index) => (
              <details key={`${finding.ruleId}-${index}`} className="rule-evidence">
                <summary>{clockName(finding.ruleId)}</summary>
                <p>{finding.limitLabel}</p>
                <p>{finding.evidenceWords}</p>
                {finding.sources.length > 0 ? (
                  <ul>
                    {finding.sources.map((source) => (
                      <li key={source}>{source}</li>
                    ))}
                  </ul>
                ) : (
                  <p>No secondary source states this rule.</p>
                )}
                <p>{finding.uncheckedLine}</p>
              </details>
            ))}
            <details className="rule-evidence">
              <summary>Info request pauses clock?</summary>
              <p>{view.pauseEvidence.limitLabel}</p>
              <p>{view.pauseEvidence.evidenceWords}</p>
              <p>No secondary source states this rule.</p>
              <p>{view.pauseEvidence.uncheckedLine}</p>
            </details>
          </section>
        ) : null}

        {detailTab === "audit" ? <AuditLog audit={view.audit} /> : null}

        {detailTab === "findings" ? (
          <section className="findings-block" aria-labelledby="findings-heading">
            <h3 id="findings-heading">Timing findings</h3>
            <div className="status-table" role="table" aria-label="Status of each clock">
              {shownFindings
                .filter((finding) => showAllClocks || finding.outcome !== "not_applicable")
                .map((finding, index) => (
                  <div key={`${finding.ruleId}-${index}`} id={`finding-${finding.ruleId}`} className="status-row" role="row">
                    <span role="cell">{clockName(finding.ruleId)}</span>
                    <span role="cell" className="mono">
                      {clockLimitLabel(finding.ruleId)}
                    </span>
                    <span role="cell" className="mono">
                      {finding.dueAt ? formatHourMinute(finding.dueAt) : "—"}
                    </span>
                    <span role="cell">
                      <StatusMark
                        outcome={finding.outcome}
                        label={shownOutcomeWord(finding.outcome, previewOn, statusWord(finding.outcome))}
                      />
                    </span>
                    <p className="finding-reason">{displayFindingReason(finding.reason)}</p>
                  </div>
                ))}
              <div className="status-row" role="row">
                <span role="cell">Info request pauses clock?</span>
                <span role="cell">Unknown</span>
                <span role="cell" className="mono">
                  —
                </span>
                <span role="cell">
                  <StatusMark outcome="cannot_verify" />
                </span>
                <p className="finding-reason">Whether an information request pauses the insurer clock is unknown.</p>
              </div>
            </div>
            {view.findings.some((finding) => finding.outcome === "not_applicable") ? (
              <button type="button" className="text-button" onClick={() => setShowAllClocks((value) => !value)}>
                {showAllClocks ? "Hide clocks that do not apply" : "Show all clocks"}
              </button>
            ) : null}
            <p className="note">This agent checks documented timing only. It does not judge coverage or medical necessity.</p>
          </section>
        ) : null}

        <footer className="drawer-footer">
          <p>{languageModelLabel(view.languageModel)}</p>
          <p>{view.planner.label}</p>
          <p>Simulated data. Fictional parties only. Nothing is sent outside this demo.</p>
        </footer>
      </Drawer>
    </main>
  );
}
