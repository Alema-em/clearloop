"use client";

import { useCallback, useEffect, useState } from "react";
import type { CaseView } from "../src/server/session";
import { leadOutcome, outcomeBadge, partyLabel } from "../src/ui/badges";
import type { FindingOutcome } from "../src/domain/types";

const ROLES = ["patient", "clinic", "insurer", "regulator"] as const;
type Role = (typeof ROLES)[number];

const JUMPS = [
  { label: "+1h", hours: 1 },
  { label: "+6h", hours: 6 },
  { label: "+24h", hours: 24 },
  { label: "+7d", hours: 24 * 7 },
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

function roleHeading(role: Role): string {
  if (role === "patient") return "What this means for the patient";
  if (role === "clinic") return "What this means for the clinic";
  if (role === "insurer") return "What this means for the insurer";
  return "What this means for the regulator";
}

export function CaseScreen() {
  const [view, setView] = useState<CaseView | null>(null);
  const [role, setRole] = useState<Role>("clinic");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/state");
    if (!response.ok) throw new Error("The case could not be loaded.");
    setView((await response.json()) as CaseView);
    setError(null);
  }, []);

  useEffect(() => {
    load().catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "The case could not be loaded.");
    });
  }, [load]);

  async function post(url: string, body?: unknown) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "The request failed.";
        throw new Error(message);
      }
      setView(payload as CaseView);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The request failed.");
    } finally {
      setBusy(false);
    }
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

  return (
    <main className="screen">
      <header className="top">
        <div>
          <p className="brand">Clearloop</p>
          <h1>
            Case {view.caseId}{" "}
            <span className="badge teal">SIMULATED DATA</span>
          </h1>
          <p className="quiet">
            {view.patientLabel} · {view.clinicLabel} · {view.insurerLabel} · {view.serviceName}
          </p>
        </div>
        <div className="clock-block">
          <p className="quiet">Simulated time</p>
          <p className="clock" aria-live="polite">
            {formatWhen(view.now)}
          </p>
          <div className="jumps" role="group" aria-label="Move the simulated clock">
            {JUMPS.map((jump) => (
              <button key={jump.label} type="button" disabled={busy} onClick={() => post("/api/advance", { hours: jump.hours })}>
                {jump.label}
              </button>
            ))}
            <button type="button" disabled={busy} onClick={() => post("/api/reset")}>
              Reset
            </button>
          </div>
        </div>
      </header>

      <fieldset className="roles">
        <legend>View as</legend>
        {ROLES.map((item) => (
          <button key={item} type="button" aria-pressed={role === item} onClick={() => setRole(item)}>
            {partyLabel(item)}
          </button>
        ))}
      </fieldset>

      <section className="card" aria-labelledby="role-heading">
        <h2 id="role-heading">{roleHeading(role)}</h2>
        <p className="turn">
          <strong>{partyLabel(view.ownerParty)}</strong> — {view.ownerReason}
        </p>
        <p>
          Clock status <span className={`badge ${leadBadge.tone}`}>{leadBadge.label}</span>
        </p>
      </section>

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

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
            {view.findings.map((finding) => {
              const badge = outcomeBadge(finding.outcome as FindingOutcome);
              return (
                <li key={finding.ruleId}>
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

      <p className="note">This agent checks documented timing only. It does not judge coverage or medical necessity.</p>
    </main>
  );
}
