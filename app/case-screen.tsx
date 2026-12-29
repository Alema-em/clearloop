"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AgentPanel, AuditLog } from "./agent-panel";
import { LaneBoard } from "./lane-board";
import { StatusMark } from "./status-mark";
import { ThemeToggle } from "./theme-toggle";
import { HERO_STORY, STORY_PAUSE_MS } from "../src/demo/story";
import type { CaseView } from "../src/server/session";
import { partyLabel } from "../src/ui/badges";
import { isCaseView } from "../src/ui/case-view";
import { languageModelLabel } from "../src/ui/hours";
import { demoCaption } from "../src/ui/captions";
import {
  clockLimitLabel,
  clockName,
  displayFindingReason,
  statusWord,
  displayOwnerReason,
  eventDetailLine,
  eventTitle,
  formatClockStamp,
  formatDayLine,
  formatHourMinute,
  heroExplanation,
  heroFocus,
  primaryProposedAction,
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

async function request(url: string, body?: unknown): Promise<CaseView> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(messageFrom(payload, "The request failed."));
  if (!isCaseView(payload)) throw new Error("The case view was incomplete.");
  return payload;
}

async function loadState(): Promise<CaseView> {
  const response = await fetch("/api/state");
  const payload: unknown = await response.json().catch(() => null);
  if (response.ok && isCaseView(payload)) return payload;
  return request("/api/demo-reset");
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function DemoMenu({
  busy,
  playing,
  showCaptions,
  previewOn,
  onReplay,
  onPlayStory,
  onDemoReset,
  onCaptions,
  onReset,
  onPreview,
}: {
  busy: boolean;
  playing: boolean;
  showCaptions: boolean;
  previewOn: boolean;
  onReplay: () => void;
  onPlayStory: () => void;
  onDemoReset: () => void;
  onCaptions: () => void;
  onReset: () => void;
  onPreview: (on: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>("button, input");
    first?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>("button, input")].filter((item) => !item.hasAttribute("disabled"));
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    }

    function onPointer(event: MouseEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    }

    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [open]);

  function closeAnd(run: () => void) {
    setOpen(false);
    run();
  }

  return (
    <div className="demo-menu">
      <button
        ref={buttonRef}
        type="button"
        className="chip-btn"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
      >
        Demo
      </button>
      {open ? (
        <>
          <button type="button" className="demo-backdrop" aria-label="Close demo menu" onClick={() => setOpen(false)}>
            <span className="visually-hidden">Close demo menu</span>
          </button>
          <div ref={panelRef} className="demo-popover" role="dialog" aria-label="Demo">
            <button type="button" className="chip-btn" disabled={busy} onClick={() => closeAnd(onReplay)}>
              Replay demo
            </button>
            <button type="button" className="chip-btn" disabled={busy} onClick={() => closeAnd(onPlayStory)}>
              Play the whole story
            </button>
            <button type="button" className="chip-btn" disabled={busy && !playing} onClick={() => closeAnd(onDemoReset)}>
              Demo reset
            </button>
            <button type="button" className="chip-btn" aria-pressed={showCaptions} onClick={onCaptions}>
              Captions
            </button>
            <button type="button" className="chip-btn" disabled={busy} onClick={() => closeAnd(onReset)}>
              Reset
            </button>
            <label className="preview-toggle">
              <input type="checkbox" checked={previewOn} onChange={(event) => onPreview(event.target.checked)} />
              {PREVIEW_TOGGLE_LABEL}
            </label>
          </div>
        </>
      ) : null}
    </div>
  );
}

function HeroActions({ children }: { children: ReactNode }) {
  return <div className="hero-actions">{children}</div>;
}

export function CaseScreen() {
  const [view, setView] = useState<CaseView | null>(null);
  const [role, setRole] = useState<ScreenRole>("clinic");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(true);
  const [showCaptions, setShowCaptions] = useState(false);
  const [insurerText, setInsurerText] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [showAllClocks, setShowAllClocks] = useState(false);
  const autoRef = useRef(true);
  const lock = useRef(false);
  const playToken = useRef(0);
  const previousOwner = useRef<string | null>(null);
  const [ownerNote, setOwnerNote] = useState("");
  const [playing, setPlaying] = useState(false);
  const [previewOn, setPreviewOn] = useState(defaultPreviewOn);
  const [explainOpen, setExplainOpen] = useState(false);
  const [explainRole, setExplainRole] = useState<"patient" | "clinic" | "insurer" | "regulator">("patient");
  const [explainText, setExplainText] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    autoRef.current = auto;
  }, [auto]);

  useEffect(() => {
    let cancel = false;
    lock.current = true;
    setBusy(true);
    (async () => {
      try {
        const requested = new URLSearchParams(window.location.search).get("case");
        let loaded: CaseView;
        try {
          loaded = requested ? await request("/api/case", { id: requested }) : await loadState();
        } catch {
          loaded = await request("/api/demo-reset");
        }
        if (cancel) return;
        setView(loaded);
        const waiting = loaded.actions.some((action) => action.status === "proposed");
        if (autoRef.current && !waiting) {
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
  }, []);

  async function run(task: () => Promise<CaseView>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      setView(await task());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The request failed.");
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
    return run(async () => request("/api/demo-reset"));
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
    setShowAllEvents(true);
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
      <main className="screen">
        <p role={error ? "alert" : "status"}>{error ?? "Loading the simulated case…"}</p>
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
  const windowBox = focus.window;
  const proposed = primaryProposedAction(view.actions);

  return (
    <main className="screen case-screen">
      <header className="topbar">
        <div className="topbar-brand">
          <p className="brand">Clearloop</p>
          <p className="case-line">
            {view.caseId} · {view.serviceName} · {view.patientLabel} · {view.clinicLabel} · {view.insurerLabel}
          </p>
        </div>
        <div className="topbar-meta">
          <span className="sim-box">Simulated data</span>
          <ThemeToggle />
          <p className="clock-box" aria-live="polite">
            {formatClockStamp(view.now)}
          </p>
        </div>
      </header>

      <div className="toolbar">
        <fieldset className="roles roles-wide">
          <legend className="visually-hidden">View as</legend>
          {ROLES.filter((item) => item !== "regulator").map((item) => (
            <button key={item} type="button" className="chip-btn" aria-pressed={role === item} onClick={() => setRole(item)}>
              <span className={`party-square party-${item}`} />
              {partyLabel(item)}
            </button>
          ))}
          <a className="role-link chip-btn" href={REGULATOR_PATH}>
            <span className="party-square party-regulator" />
            Regulator
          </a>
        </fieldset>
        <label className="roles-narrow" htmlFor="role-select">
          <span className="visually-hidden">View as</span>
          <select
            id="role-select"
            value={role}
            onChange={(event) => {
              const next = event.target.value;
              if (next === "regulator") {
                window.location.href = REGULATOR_PATH;
                return;
              }
              setRole(next as ScreenRole);
            }}
          >
            <option value="patient">Patient</option>
            <option value="clinic">Clinic</option>
            <option value="insurer">Insurer</option>
            <option value="regulator">Regulator</option>
          </select>
        </label>
        <label className="scenario" htmlFor="scenario">
          <span className="visually-hidden">Scenario</span>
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
        {seesDrafts ? (
          <div className="toolbar-actions">
            <button type="button" className="chip-btn" disabled={busy} onClick={() => run(() => request("/api/step", { caseId: view.caseId }))}>
              Run agent step
            </button>
            <label className="auto chip-btn">
              <input type="checkbox" checked={auto} onChange={(event) => setAuto(event.target.checked)} />
              Auto
            </label>
          </div>
        ) : null}
        <DemoMenu
          busy={busy}
          playing={playing}
          showCaptions={showCaptions}
          previewOn={previewOn}
          onReplay={startDemo}
          onPlayStory={() => void playWholeStory()}
          onDemoReset={() => void demoReset()}
          onCaptions={() => setShowCaptions((value) => !value)}
          onReset={() => change("/api/reset", {})}
          onPreview={setPreviewOn}
        />
        <p className="quiet model-chip">{languageModelLabel(view.languageModel)}</p>
      </div>

      {previewOn ? (
        <p className="preview-banner" role="status">
          {PREVIEW_BANNER}
        </p>
      ) : null}

      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <p className="next-kicker">NEXT ACTION</p>
          <h1 id="hero-heading">
            <span className="hero-wait">{headline.kicker}</span>
            <span className="hero-who">{headline.name}</span>
          </h1>
          <p className="hero-explain">{explanation}</p>
          <HeroActions>
            <button
              type="button"
              className="chip-btn"
              disabled={busy}
              onClick={() => {
                setExplainOpen(true);
                void fetch("/api/explain", { method: "POST" })
                  .then((response) => response.json())
                  .then((payload: { views?: Record<string, string> }) => {
                    if (payload.views) setExplainText(payload.views);
                  })
                  .catch(() => setExplainText(null));
              }}
            >
              Explain this case
            </button>
            {explainOpen ? (
              <div className="explain-box">
                <div className="example-row" role="group" aria-label="Explanation views">
                  {(["patient", "clinic", "insurer", "regulator"] as const).map((item) => (
                    <button key={item} type="button" className="chip-btn" aria-pressed={explainRole === item} onClick={() => setExplainRole(item)}>
                      {item}
                    </button>
                  ))}
                </div>
                <p>{explainText?.[explainRole] ?? "Loading the explanation…"}</p>
              </div>
            ) : null}
            {missing.length === 0 ? <p className="file-complete">File complete</p> : null}
          </HeroActions>
          <p className="live-region" aria-live="polite">
            {ownerNote}
            {proposed ? ` The agent proposes: ${proposed.subject}.` : ""}
          </p>
        </div>
        <div className={`window-box tone-${windowBox.tone}`}>
          <p className="window-label">{windowBox.label}</p>
          <p className="window-value">{windowBox.value}</p>
          <p className="window-detail">{windowBox.detail}</p>
        </div>
      </section>

      {seesDrafts ? (
        <div className="agent-slot agent-phone">
          <AgentPanel
            actions={view.actions}
            findings={view.findings}
            events={view.events}
            busy={busy}
            plannerLabel={view.planner.label}
            onApprove={(id, body) =>
              run(async () => {
                const current = view.actions.find((action) => action.id === id);
                if (current && body !== current.body) {
                  await request(`/api/action/${encodeURIComponent(id)}/edit`, { body });
                }
                let next = await request(`/api/action/${encodeURIComponent(id)}/approve`, { who: APPROVER, body });
                if (autoRef.current) next = await request("/api/step", { caseId: next.caseId });
                return next;
              })
            }
            onEdit={(id, body) => change(`/api/action/${encodeURIComponent(id)}/edit`, { body })}
            onReject={(id) =>
              change(`/api/action/${encodeURIComponent(id)}/reject`, {
                who: APPROVER,
                reason: "rejected from the case screen",
              })
            }
          />
        </div>
      ) : null}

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

      <p className="guide">Read left to right. The amber line is the baton: it shows who had the case and who has it now.</p>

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
      ) : null}

      <div className="fast-forward" role="group" aria-label="Move the simulated clock">
        {JUMPS.map((jump) => (
          <button
            key={jump.label}
            type="button"
            disabled={busy}
            onClick={() => change("/api/advance", { hours: jump.hours })}
          >
            {jump.label}
          </button>
        ))}
        <button type="button" className="replay" disabled={busy} onClick={startDemo}>
          Replay demo
        </button>
      </div>

      {showCaptions ? (
        <p className="caption" aria-live="polite">
          {demoCaption(proposed ?? view.actions[view.actions.length - 1] ?? null)}
        </p>
      ) : null}

      <details className="insurer-box">
        <summary id="insurer-heading">Demo: play the insurer</summary>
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

      <div className="detail">
        <div className="detail-left">
          {role === "clinic" && missing.length > 0 ? (
            <section className="missing-block" aria-labelledby="missing-heading">
              <h2 id="missing-heading">Missing items</h2>
              <ul>
                {missing.map((item) => (
                  <li key={item.itemId}>
                    {item.label} — held by {partyLabel(item.heldBy).toLowerCase()}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {seesFile ? (
            <section className="thread-block" aria-labelledby="thread-heading">
              <h2 id="thread-heading">What happened</h2>
              <p className="day-line">{formatDayLine(view.now)}</p>
              {view.events.length === 0 ? <p>No events yet.</p> : null}
              <ol className="thread">
                {(showAllEvents ? threadRows(view) : threadRows(view).slice(-5)).map((row) => (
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
              {threadRows(view).length > 5 ? (
                <button type="button" className="text-button" onClick={() => setShowAllEvents((value) => !value)}>
                  {showAllEvents ? "Show newest" : `Show all (${threadRows(view).length})`}
                </button>
              ) : null}
            </section>
          ) : (
            <section className="thread-block">
              <h2>What this means for the patient</h2>
              <p>{patientNextStep(view.items)}</p>
            </section>
          )}

          <details className="raw-details">
            <summary>Details</summary>
            <ul>
              {view.events.map((event) => (
                <li key={event.id}>
                  {event.id} · {event.type} · {event.source}
                  {event.evidenceRef ? ` · ${event.evidenceRef}` : ""}
                </li>
              ))}
              {view.findings.map((finding, index) => (
                <li key={`${finding.ruleId}-${index}`}>
                  {finding.ruleId} · {finding.outcome}
                </li>
              ))}
            </ul>
          </details>

          <AuditLog audit={view.audit} />
        </div>

        <div className="detail-right">
          {seesDrafts ? (
            <div className="agent-slot agent-desktop">
              <AgentPanel
                actions={view.actions}
                findings={view.findings}
                events={view.events}
                busy={busy}
                plannerLabel={view.planner.label}
                onApprove={(id, body) =>
                  run(async () => {
                    const current = view.actions.find((action) => action.id === id);
                    if (current && body !== current.body) {
                      await request(`/api/action/${encodeURIComponent(id)}/edit`, { body });
                    }
                    let next = await request(`/api/action/${encodeURIComponent(id)}/approve`, { who: APPROVER, body });
                    if (autoRef.current) next = await request("/api/step", { caseId: next.caseId });
                    return next;
                  })
                }
                onEdit={(id, body) => change(`/api/action/${encodeURIComponent(id)}/edit`, { body })}
                onReject={(id) =>
                  change(`/api/action/${encodeURIComponent(id)}/reject`, {
                    who: APPROVER,
                    reason: "rejected from the case screen",
                  })
                }
              />
            </div>
          ) : null}

          {seesFile ? (
            <section className="findings-block" aria-labelledby="findings-heading">
              <h2 id="findings-heading">Timing findings</h2>
              <h3 className="status-title">Status of each clock</h3>
              <div className="status-table" role="table" aria-label="Status of each clock">
                <div className="status-row status-head" role="row">
                  <span role="columnheader">Clock</span>
                  <span role="columnheader">Limit</span>
                  <span role="columnheader">Due</span>
                  <span role="columnheader">Status</span>
                </div>
                {shownFindings
                  .filter((finding) => showAllClocks || finding.outcome !== "not_applicable")
                  .map((finding, index) => (
                  <div
                    key={`${finding.ruleId}-${index}`}
                    id={`finding-${finding.ruleId}`}
                    className="status-row"
                    role="row"
                  >
                    <span role="cell" data-label="Clock">
                      {clockName(finding.ruleId)}
                    </span>
                    <span role="cell" data-label="Limit" className="mono">
                      {clockLimitLabel(finding.ruleId)}
                    </span>
                    <span role="cell" data-label="Due" className="mono">
                      {finding.dueAt ? formatHourMinute(finding.dueAt) : "—"}
                    </span>
                    <span role="cell" data-label="Status">
                      <StatusMark
                        outcome={finding.outcome}
                        label={shownOutcomeWord(finding.outcome, previewOn, statusWord(finding.outcome))}
                      />
                    </span>
                    <div className="finding-foot">
                      <p className="finding-reason">{displayFindingReason(finding.reason)}</p>
                      {finding.unverified && !displayFindingReason(finding.reason).toLowerCase().includes("not yet verified") ? (
                        <p className="tag">Rule not yet verified</p>
                      ) : null}
                      <details className="rule-evidence">
                        <summary>Rule evidence</summary>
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
                    </div>
                  </div>
                ))}
                <div className="status-row" role="row">
                  <span role="cell" data-label="Clock">
                    Info request pauses clock?
                  </span>
                  <span role="cell" data-label="Limit">
                    Unknown
                  </span>
                  <span role="cell" data-label="Due" className="mono">
                    —
                  </span>
                  <span role="cell" data-label="Status">
                    <StatusMark outcome="cannot_verify" />
                  </span>
                  <div className="finding-foot">
                    <p className="finding-reason">
                      Whether an information request pauses the insurer clock is unknown.
                    </p>
                    <details className="rule-evidence">
                      <summary>Rule evidence</summary>
                      <p>{view.pauseEvidence.limitLabel}</p>
                      <p>{view.pauseEvidence.evidenceWords}</p>
                      <p>No secondary source states this rule.</p>
                      <p>{view.pauseEvidence.uncheckedLine}</p>
                    </details>
                  </div>
                </div>
              </div>
              {view.findings.some((finding) => finding.outcome === "not_applicable") ? (
                <button type="button" className="text-button" onClick={() => setShowAllClocks((value) => !value)}>
                  {showAllClocks ? "Hide clocks that do not apply" : "Show all clocks"}
                </button>
              ) : null}
              <p className="note">This agent checks documented timing only. It does not judge coverage or medical necessity.</p>
            </section>
          ) : (
            <p className="note">This agent checks documented timing only. It does not judge coverage or medical necessity.</p>
          )}
        </div>
      </div>
      <footer className="site-footer">Simulated data. Fictional parties only. Nothing is sent outside this demo.</footer>
    </main>
  );
}
