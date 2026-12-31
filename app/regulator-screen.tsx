"use client";

import { useEffect, useMemo, useState } from "react";
import { SimDataButton } from "./sim-data";
import { ThemeToggle } from "./theme-toggle";
import type { RegulatorSummary } from "../src/domain/regulator";
import type { LanguageModelStatus } from "../src/reader/config";
import { partyLabel } from "../src/ui/badges";
import { formatAsOf, formatDuration, regulatorHeadline } from "../src/ui/display";
import { DurationText } from "./duration-text";

function RegulatorDuration({ hours }: { hours: number | null }) {
  if (hours === null) return <>Unknown</>;
  return <DurationText value={formatDuration(-hours * 3_600_000).text} />;
}
import { isDemoSnapshot } from "../src/server/snapshot";
import { readStoredSnapshot, writeStoredSnapshot } from "../src/ui/demo-store";
import { CASE_PATH, casePath } from "../src/ui/routes";

type RegulatorView = RegulatorSummary & { languageModel: LanguageModelStatus };

const JUMPS = [
  { label: "+1 h", hours: 1 },
  { label: "+6 h", hours: 6 },
  { label: "+24 h", hours: 24 },
  { label: "+7 d", hours: 24 * 7 },
];

function messageFrom(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string") {
    return payload.error;
  }
  return fallback;
}

function statusChip(outcome: string): { label: string; tone: "ok" | "late" | "unknown" } {
  if (outcome === "on_time" || outcome === "pending") return { label: "On time", tone: "ok" };
  if (outcome === "late_verified" || outcome === "overdue_unverified") return { label: "Past the window", tone: "late" };
  if (outcome === "cannot_verify") return { label: "Cannot verify", tone: "unknown" };
  return { label: "Cannot verify", tone: "unknown" };
}

export function RegulatorScreen() {
  const [summary, setSummary] = useState<RegulatorView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState("all");
  const [insurer, setInsurer] = useState("all");

  function rememberSnapshot(payload: unknown): void {
    if (payload && typeof payload === "object" && "snapshot" in payload && isDemoSnapshot(payload.snapshot)) {
      writeStoredSnapshot(payload.snapshot);
    }
  }

  async function load() {
    const snapshot = readStoredSnapshot();
    const response = await fetch("/api/regulator", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(snapshot ? { snapshot } : {}),
    });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new Error(messageFrom(payload, "The regulator view could not be loaded."));
    rememberSnapshot(payload);
    return payload as RegulatorView;
  }

  useEffect(() => {
    let cancel = false;
    setBusy(true);
    load()
      .then((next) => {
        if (!cancel) {
          setSummary(next);
          setError(null);
        }
      })
      .catch((reason: unknown) => {
        if (!cancel) setError(reason instanceof Error ? reason.message : "The regulator view could not be loaded.");
      })
      .finally(() => {
        if (!cancel) setBusy(false);
      });
    return () => {
      cancel = true;
    };
  }, []);

  async function advance(hours: number) {
    setBusy(true);
    setError(null);
    try {
      const snapshot = readStoredSnapshot();
      const response = await fetch("/api/advance", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hours, snapshot }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(messageFrom(payload, "The clock could not move."));
      rememberSnapshot(payload);
      setSummary(await load());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The clock could not move.");
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setBusy(true);
    setError(null);
    try {
      const snapshot = readStoredSnapshot();
      const response = await fetch("/api/reset", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ snapshot }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(messageFrom(payload, "The clock could not be reset."));
      rememberSnapshot(payload);
      setSummary(await load());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The clock could not be reset.");
    } finally {
      setBusy(false);
    }
  }

  const insurers = useMemo(() => {
    const names = new Set((summary?.rows ?? []).map((row) => row.insurerLabel));
    return [...names].sort();
  }, [summary]);

  const rows = useMemo(() => {
    const source = summary?.rows ?? [];
    return source.filter((row) => {
      if (outcome !== "all" && row.worstOutcome !== outcome) return false;
      if (insurer !== "all" && row.insurerLabel !== insurer) return false;
      return true;
    });
  }, [summary, outcome, insurer]);

  const counts = {
    overdue: summary?.rows.filter((row) => row.worstOutcome === "overdue_unverified").length ?? 0,
    cannot: summary?.rows.filter((row) => row.worstOutcome === "cannot_verify").length ?? 0,
    late: summary?.rows.filter((row) => row.worstOutcome === "late_verified").length ?? 0,
  };

  return (
    <main className="screen regulator-screen">
      <header className="app-header">
        <a className="brand" href={CASE_PATH}>
          Clearloop
        </a>
        <a className="case-picker-btn" href={CASE_PATH}>
          Case
        </a>
        <div className="header-end">
          <ThemeToggle />
          <SimDataButton />
        </div>
      </header>

      <section className="hero-card" aria-labelledby="regulator-heading">
        <div className="hero-card-top">
          <p className="hero-clock">{summary ? formatAsOf(summary.now) : "Loading…"}</p>
          <span className="status-chip tone-unknown">Timing only</span>
        </div>
        <h1 id="regulator-heading" className="regulator-headline">
          {summary
            ? regulatorHeadline({
                caseCount: summary.caseCount,
                overdueUnverified: counts.overdue,
                lateVerified: counts.late,
                cannotVerify: counts.cannot,
              })
            : "Loading the regulator view"}
        </h1>
        <p className="window-detail">
          Counts use documented timing rules. Unverified rules stay overdue unverified. No real data.
        </p>
        <div className="fast-forward" role="group" aria-label="Move the simulated clock">
          {JUMPS.map((jump) => (
            <button key={jump.label} type="button" disabled={busy} onClick={() => advance(jump.hours)}>
              {jump.label}
            </button>
          ))}
          <button type="button" disabled={busy} onClick={reset}>
            Reset
          </button>
        </div>
      </section>

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      <section className="cases-block" aria-labelledby="table-heading">
        <h2 id="table-heading">Cases</h2>
        <div className="filters">
          <label>
            Status
            <select value={outcome} onChange={(event) => setOutcome(event.target.value)}>
              <option value="all">All outcomes</option>
              <option value="late_verified">Late verified</option>
              <option value="overdue_unverified">Overdue unverified</option>
              <option value="cannot_verify">Cannot verify</option>
              <option value="on_time">On time</option>
              <option value="pending">Pending</option>
            </select>
          </label>
          <label>
            Insurer
            <select value={insurer} onChange={(event) => setInsurer(event.target.value)}>
              <option value="all">All insurers</option>
              {insurers.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="table-wrap">
          <table className="calm-table">
            <thead>
              <tr>
                <th scope="col">Case</th>
                <th scope="col">Insurer</th>
                <th scope="col">Status</th>
                <th scope="col">Owner</th>
                <th scope="col">Past due</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const chip = statusChip(row.worstOutcome);
                return (
                  <tr key={row.caseId}>
                    <td>
                      <a href={casePath(row.caseId)}>{row.caseId}</a>
                    </td>
                    <td>{row.insurerLabel}</td>
                    <td>
                      <span className={`status-chip tone-${chip.tone}`}>{chip.label}</span>
                    </td>
                    <td>
                      <span className={`party-square party-${row.ownerParty}`} /> {partyLabel(row.ownerParty === "none" ? null : row.ownerParty)}
                    </td>
                    <td>
                      <RegulatorDuration hours={row.ageHours} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="case-cards">
          {rows.map((row) => {
            const chip = statusChip(row.worstOutcome);
            return (
              <article key={row.caseId} className="case-card">
                <p>
                  <a href={casePath(row.caseId)}>{row.caseId}</a>
                </p>
                <p>{row.insurerLabel}</p>
                <p>
                  <span className={`status-chip tone-${chip.tone}`}>{chip.label}</span>
                </p>
                <p>
                  <span className={`party-square party-${row.ownerParty}`} /> {partyLabel(row.ownerParty === "none" ? null : row.ownerParty)}
                </p>
                <p>
                  <RegulatorDuration hours={row.ageHours} />
                </p>
              </article>
            );
          })}
        </div>
        {rows.length === 0 ? <p>No cases match this filter.</p> : null}
        <p className="quiet">
          {rows.length} of {summary?.caseCount ?? 0} cases shown.
        </p>
        <p className="note">The regulator view shows timing only. It never shows drafts or patient detail.</p>
      </section>
      <footer className="site-footer">Simulated data. Fictional parties only. Nothing is sent outside this demo.</footer>
    </main>
  );
}
