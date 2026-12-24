"use client";

import { useEffect, useRef, useState } from "react";
import { AgentPanel } from "./agent-panel";
import type { CaseView } from "../src/server/session";
import { leadOutcome, outcomeBadge, partyLabel } from "../src/ui/badges";
import { languageModelLabel } from "../src/ui/hours";
import { demoCaption } from "../src/ui/captions";
import type { FindingOutcome } from "../src/domain/types";
import { patientNextStep, roleSeesCaseFile, roleSeesDrafts, type ScreenRole } from "../src/ui/roles";

const ROLES: ScreenRole[] = ["patient", "clinic", "insurer", "regulator"];
const SCENARIOS = [
  { name: "hero", label: "Hero case" },
  { name: "provider-late", label: "Provider late" },
  { name: "missing-timestamp", label: "Missing timestamp" },
];

const JUMPS = [
  { label: "+1h", hours: 1 },
  { label: "+6h", hours: 6 },
  { label: "+7h", hours: 7 },
  { label: "+24h", hours: 24 },
  { label: "+7d", hours: 24 * 7 },
];

const APPROVER = "demo reviewer";

const INSURER_EXAMPLES = [
  { label: "Asks for a report", body: "Please send the attending radiologist's clinical summary." },
  { label: "Approves", body: "Your pre-authorisation is approved." },
  { label: "Denies with a reason", body: "The request is denied because the notes are incomplete." },
];

function formatWhen(iso: string | null): string {
  if (!iso) return "time missing";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "time missing";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = String(date.getUTCDate()).padStart(2, "0");
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${day} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}, ${hours}:${minutes} UTC`;
}

function roleHeading(role: ScreenRole): string {
  if (role === "patient") return "What this means for the patient";
  if (role === "clinic") return "What this means for the clinic";
  if (role === "insurer") return "What this means for the insurer";
  return "What this means for the regulator";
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
  return payload as CaseView;
}

export function CaseScreen() {
  const [view, setView] = useState<CaseView | null>(null);
  const [role, setRole] = useState<ScreenRole>("clinic");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(true);
  const [showCaptions, setShowCaptions] = useState(false);
  const [insurerText, setInsurerText] = useState("");
  const autoRef = useRef(true);
  const lock = useRef(false);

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
        const loaded = requested
          ? await request("/api/case", { id: requested })
          : await (async () => {
              const response = await fetch("/api/state");
              const payload: unknown = await response.json().catch(() => null);
              if (!response.ok) throw new Error(messageFrom(payload, "The case could not be loaded."));
              return payload as CaseView;
            })();
        if (cancel) return;
        setView(loaded);
        const waiting = loaded.actions.some((action) => action.status === "proposed");
        if (autoRef.current && !waiting) {
          const stepped = await request("/api/step", { caseId: loaded.caseId });
          if (!cancel) setView(stepped);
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
    setShowCaptions(true);
    setRole("clinic");
    change("/api/scenario", { name: "hero" });
  }

  function change(url: string, body: unknown) {
    return run(async () => {
      let next = await request(url, body);
      if (autoRef.current) next = await request("/api/step", { caseId: next.caseId });
      return next;
    });
  }

  if (!view) {
    return (
      <main className="screen">
        <p role={error ? "alert" : "status"}>{error ?? "Loading the simulated case…"}</p>
      </main>
    );
  }

  const lead = leadOutcome(view.findings.map((finding) => finding.outcome));
  const leadBadge = lead ? outcomeBadge(lead) : { label: "No open clock", tone: "neutral" as const };
  const missing = view.items.filter((item) => item.status === "missing");
  const seesFile = roleSeesCaseFile(role);
  const seesDrafts = roleSeesDrafts(role);

  return (
    <main className="screen">
      <header className="top">
        <div>
          <p className="brand">Clearloop</p>
          <h1>
            Case {view.caseId} <span className="badge teal">SIMULATED DATA</span>
          </h1>
          <p className="quiet">
            {view.patientLabel} · {view.clinicLabel} · {view.insurerLabel} · {view.serviceName}
          </p>
          <p className="quiet">{languageModelLabel(view.languageModel)}</p>
        </div>
        <div className="clock-block">
          <p className="quiet">Simulated time</p>
          <p className="clock" aria-live="polite">
            {formatWhen(view.now)}
          </p>
          <div className="jumps" role="group" aria-label="Move the simulated clock">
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
            <button type="button" disabled={busy} onClick={() => change("/api/reset", {})}>
              Reset
            </button>
          </div>
        </div>
      </header>

      <div className="toolbar">
        <fieldset className="roles">
          <legend>View as</legend>
          {ROLES.filter((item) => item !== "regulator").map((item) => (
            <button key={item} type="button" aria-pressed={role === item} onClick={() => setRole(item)}>
              {partyLabel(item)}
            </button>
          ))}
          <a className="role-link" href="/regulator">
            Regulator
          </a>
        </fieldset>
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
        <div className="jumps">
          <button type="button" disabled={busy} onClick={startDemo}>
            Demo mode
          </button>
          <button type="button" aria-pressed={showCaptions} onClick={() => setShowCaptions((value) => !value)}>
            Captions
          </button>
        </div>
      </div>

      <section className="card" aria-labelledby="role-heading">
        <h2 id="role-heading">{roleHeading(role)}</h2>
        {role === "patient" ? (
          <p className="turn">{patientNextStep(view.items)}</p>
        ) : (
          <p className="turn">
            <strong>{partyLabel(view.ownerParty)}</strong> — {view.ownerReason}
          </p>
        )}
        <p>
          Clock status <span className={`badge ${leadBadge.tone}`}>{leadBadge.label}</span>
        </p>
      </section>

      {error && !seesDrafts ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      <section className="card insurer-box" aria-labelledby="insurer-heading">
        <h2 id="insurer-heading">Play the insurer</h2>
        <p className="quiet">Type any reply as the insurer. The reader turns it into an event. Simulated data only.</p>
        <div className="jumps" role="group" aria-label="Example insurer replies">
          {INSURER_EXAMPLES.map((example) => (
            <button
              key={example.label}
              type="button"
              disabled={busy}
              onClick={() => setInsurerText(example.body)}
            >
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
      </section>

      {showCaptions ? (
        <p className="caption" aria-live="polite">
          {demoCaption(
            [...view.actions].reverse().find((action) => action.status === "proposed") ??
              view.actions[view.actions.length - 1] ??
              null,
          )}
        </p>
      ) : null}

      <div className="board">
        <div className="case-column">
          {role === "clinic" ? (
            <section className="card" aria-labelledby="missing-heading">
              <h2 id="missing-heading">Missing items</h2>
              {missing.length === 0 ? <p>No required items are missing.</p> : null}
              <ul className="findings">
                {missing.map((item) => (
                  <li key={item.itemId}>
                    {item.label} — held by {partyLabel(item.heldBy).toLowerCase()}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {seesFile ? (
            <div className="columns">
              <section className="card" aria-labelledby="timeline-heading">
                <h2 id="timeline-heading">Timeline</h2>
                {view.events.length === 0 ? <p>No events yet.</p> : null}
                <ol className="timeline">
                  {view.events.map((event) => (
                    <li key={event.id}>
                      <p className="event-title">
                        {event.type.replaceAll("_", " ")} · {partyLabel(event.actor)}
                      </p>
                      <p className={event.at ? "" : "missing-time"}>{event.at ? formatWhen(event.at) : "time missing"}</p>
                      <p className="quiet">Source: {event.source}</p>
                      <p>
                        <span className="badge neutral">synthetic</span>{" "}
                        <span className="evidence">Evidence: {event.evidenceRef ?? "none recorded"}</span>
                      </p>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="card" aria-labelledby="findings-heading">
                <h2 id="findings-heading">Timing findings</h2>
                {view.findings.length === 0 ? <p>No timing findings yet.</p> : null}
                <ul className="findings">
                  {view.findings.map((finding, index) => {
                    const badge = outcomeBadge(finding.outcome as FindingOutcome);
                    return (
                      <li key={`${finding.ruleId}-${index}`} id={`finding-${finding.ruleId}`}>
                        <p>
                          <span className={`badge ${badge.tone}`}>{badge.label}</span>{" "}
                          <span className="rule">{finding.ruleId}</span>
                        </p>
                        <p>{finding.reason}</p>
                        {finding.unverified ? <p className="tag">rule not yet verified</p> : null}
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          ) : null}
        </div>

        {seesDrafts ? (
          <AgentPanel
            role={role}
            actions={view.actions}
            audit={view.audit}
            findings={view.findings}
            error={error}
            busy={busy}
            auto={auto}
            onAuto={setAuto}
            onStep={() => run(() => request("/api/step", { caseId: view.caseId }))}
            onApprove={(id, body) =>
              run(async () => {
                const current = view.actions.find((action) => action.id === id);
                if (current && body !== current.body) {
                  await request(`/api/action/${encodeURIComponent(id)}/edit`, { body });
                }
                let next = await request(`/api/action/${encodeURIComponent(id)}/approve`, { who: APPROVER });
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
        ) : null}
      </div>

      <p className="note">This agent checks documented timing only. It does not judge coverage or medical necessity.</p>
    </main>
  );
}
