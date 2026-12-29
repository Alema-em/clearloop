"use client";

import { useEffect, useMemo, useState } from "react";
import { StatusMark } from "./status-mark";
import { ThemeToggle } from "./theme-toggle";
import type { RegulatorSummary } from "../src/domain/regulator";
import type { FindingOutcome } from "../src/domain/types";
import type { LanguageModelStatus } from "../src/reader/config";
import { partyLabel } from "../src/ui/badges";
import { formatClockStamp, regulatorHeadline } from "../src/ui/display";
import { formatHoursPastDue, languageModelLabel } from "../src/ui/hours";
import { ruleLabel } from "../src/ui/labels";
import { CASE_PATH, REGULATOR_PATH, casePath } from "../src/ui/routes";

type RegulatorView = RegulatorSummary & { languageModel: LanguageModelStatus };

const JUMPS = [
  { label: "+1 h", hours: 1 },
  { label: "+6 h", hours: 6 },
  { label: "+24 h", hours: 24 },
  { label: "+7 d", hours: 24 * 7 },
];

const OUTCOME_ORDER: Array<FindingOutcome | "none"> = [
  "cannot_verify",
  "late_verified",
  "overdue_unverified",
  "pending",
  "on_time",
  "not_applicable",
  "none",
];

type SortKey = "caseId" | "insurerLabel" | "worstOutcome" | "ownerParty" | "ruleId" | "ageHours";

function messageFrom(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string") {
    return payload.error;
  }
  return fallback;
}

function worstRank(outcome: string): number {
  const index = OUTCOME_ORDER.indexOf(outcome as FindingOutcome | "none");
  return index === -1 ? OUTCOME_ORDER.length : index;
}

export function RegulatorScreen() {
  const [summary, setSummary] = useState<RegulatorView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState("all");
  const [insurer, setInsurer] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("caseId");
  const [sortAsc, setSortAsc] = useState(true);

  async function load() {
    const response = await fetch("/api/regulator");
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new Error(messageFrom(payload, "The regulator view could not be loaded."));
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
      const response = await fetch("/api/advance", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hours }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(messageFrom(payload, "The clock could not move."));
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
      const response = await fetch("/api/reset", { method: "POST" });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(messageFrom(payload, "The clock could not be reset."));
      setSummary(await load());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The clock could not be reset.");
    } finally {
      setBusy(false);
    }
  }

  function sortBy(key: SortKey) {
    if (sortKey === key) setSortAsc((value) => !value);
    else {
      setSortKey(key);
      setSortAsc(key === "ageHours" ? false : true);
    }
  }

  const insurers = useMemo(() => {
    const names = new Set((summary?.rows ?? []).map((row) => row.insurerLabel));
    return [...names].sort();
  }, [summary]);

  const rows = useMemo(() => {
    const source = summary?.rows ?? [];
    const filtered = source.filter((row) => {
      if (outcome !== "all" && row.worstOutcome !== outcome) return false;
      if (insurer !== "all" && row.insurerLabel !== insurer) return false;
      return true;
    });
    const direction = sortAsc ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortKey === "ageHours") {
        const left = a.ageHours ?? Number.NEGATIVE_INFINITY;
        const right = b.ageHours ?? Number.NEGATIVE_INFINITY;
        return (left - right) * direction;
      }
      if (sortKey === "worstOutcome") return (worstRank(a.worstOutcome) - worstRank(b.worstOutcome)) * direction;
      const left = a[sortKey] ?? "";
      const right = b[sortKey] ?? "";
      return String(left).localeCompare(String(right)) * direction;
    });
  }, [summary, outcome, insurer, sortKey, sortAsc]);

  const counts = {
    onTime: summary?.rows.filter((row) => row.worstOutcome === "on_time").length ?? 0,
    overdue: summary?.rows.filter((row) => row.worstOutcome === "overdue_unverified").length ?? 0,
    cannot: summary?.rows.filter((row) => row.worstOutcome === "cannot_verify").length ?? 0,
    late: summary?.rows.filter((row) => row.worstOutcome === "late_verified").length ?? 0,
  };

  const maxDelay = Math.max(1, ...(summary?.delaysByParty ?? []).map((item) => item.count));

  function header(key: SortKey, label: string) {
    const active = sortKey === key;
    return (
      <th scope="col" aria-sort={active ? (sortAsc ? "ascending" : "descending") : "none"}>
        <button type="button" onClick={() => sortBy(key)}>
          {label}
          {active ? (sortAsc ? " ↑" : " ↓") : ""}
        </button>
      </th>
    );
  }

  return (
    <main className="screen regulator-screen">
      <header className="topbar">
        <div className="topbar-brand">
          <p className="brand">Clearloop</p>
          <p className="case-line">Regulator view · 25 synthetic cases</p>
          <p className="quiet">{languageModelLabel(summary?.languageModel ?? "off")}</p>
        </div>
        <div className="topbar-meta">
          <span className="sim-box">Simulated data</span>
          <ThemeToggle />
          <p className="clock-box" aria-live="polite">
            {summary ? formatClockStamp(summary.now) : "Loading…"}
          </p>
        </div>
      </header>

      <nav className="toolbar" aria-label="View as">
        <a className="role-link" href={CASE_PATH}>
          Case
        </a>
        <a className="role-link" href={REGULATOR_PATH} aria-current="page">
          Regulator
        </a>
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
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <p className="next-kicker">NEXT ACTION</p>
          <h1 className="regulator-headline">
            {summary
              ? regulatorHeadline({
                  caseCount: summary.caseCount,
                  overdueUnverified: counts.overdue,
                  lateVerified: counts.late,
                  cannotVerify: counts.cannot,
                })
              : "Loading the regulator view"}
          </h1>
          <p className="hero-explain">
            Counts use documented timing rules. Rules marked unverified are shown as overdue, unverified, not as
            violations. No real data.
          </p>
        </div>
      </section>

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      <div className="tiles">
        <p className="tile">
          <StatusMark outcome="on_time" />
          <span className="tile-value">{counts.onTime}</span>
        </p>
        <p className="tile">
          <StatusMark outcome="overdue_unverified" />
          <span className="tile-value">{counts.overdue}</span>
        </p>
        <p className="tile">
          <StatusMark outcome="cannot_verify" />
          <span className="tile-value">{counts.cannot}</span>
        </p>
        <p className="tile">
          <StatusMark outcome="late_verified" />
          <span className="tile-value">{counts.late}</span>
        </p>
      </div>

      <section className="delay-block" aria-labelledby="delay-heading">
        <h2 id="delay-heading">Who owns the open delays</h2>
        <p className="quiet">An open delay is an overdue (unverified) or late (verified) clock. The number is the count.</p>
        {(summary?.delaysByParty.length ?? 0) === 0 ? <p>No open delays at this time.</p> : null}
        <ul className="bars">
          {(summary?.delaysByParty ?? []).map((item) => (
            <li key={item.label}>
              <span className="bar-label">
                <span className={`party-square party-${item.label}`} />
                {partyLabel(item.label)}
              </span>
              <span className="bar-track" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${(item.count / maxDelay) * 100}%` }} />
              </span>
              <span className="bar-count">{item.count}</span>
            </li>
          ))}
        </ul>
        <h3>Delays by insurer</h3>
        {(summary?.delaysByInsurer.length ?? 0) === 0 ? <p>No insurer has an open delay at this time.</p> : null}
        <ul className="plain-list">
          {(summary?.delaysByInsurer ?? []).map((item) => (
            <li key={item.label}>
              {item.label}: {item.count}
            </li>
          ))}
        </ul>
        <p className="note">The regulator view shows timing only. It never shows drafts or patient detail.</p>
      </section>

      <section className="cases-block" aria-labelledby="table-heading">
        <h2 id="table-heading">Cases</h2>
        <div className="filters">
          <label>
            Worst outcome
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
          <table>
            <thead>
              <tr>
                {header("caseId", "Case")}
                <th scope="col">Service</th>
                {header("insurerLabel", "Insurer")}
                {header("worstOutcome", "State")}
                {header("ownerParty", "Owner")}
                {header("ruleId", "Rule")}
                {header("ageHours", "Past due")}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.caseId}>
                  <td data-label="Case">
                    <a href={casePath(row.caseId)}>{row.caseId}</a>
                  </td>
                  <td data-label="Service">{row.serviceName}</td>
                  <td data-label="Insurer">{row.insurerLabel}</td>
                  <td data-label="State">
                    {row.worstOutcome === "none" ? "None" : <StatusMark outcome={row.worstOutcome} />}
                  </td>
                  <td data-label="Owner">
                    <span className={`party-square party-${row.ownerParty}`} />{" "}
                    {partyLabel(row.ownerParty === "none" ? null : row.ownerParty)}
                  </td>
                  <td data-label="Rule">{row.ruleId ? ruleLabel(row.ruleId) : "none"}</td>
                  <td data-label="Past due">{formatHoursPastDue(row.ageHours)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="case-cards">
          {rows.map((row) => (
            <article key={row.caseId} className="case-card">
              <p>
                <a href={casePath(row.caseId)}>{row.caseId}</a> · {row.serviceName}
              </p>
              <p>{row.insurerLabel}</p>
              <p>{row.worstOutcome === "none" ? "None" : <StatusMark outcome={row.worstOutcome} />}</p>
              <p>
                <span className={`party-square party-${row.ownerParty}`} />{" "}
                {partyLabel(row.ownerParty === "none" ? null : row.ownerParty)}
              </p>
              <p>Past due: {formatHoursPastDue(row.ageHours)}</p>
            </article>
          ))}
        </div>
        {rows.length === 0 ? <p>No cases match this filter.</p> : null}
        <p className="quiet">
          {rows.length} of {summary?.caseCount ?? 0} cases shown.
        </p>
      </section>
      <footer className="site-footer">Simulated data. Fictional parties only. Nothing is sent outside this demo.</footer>
    </main>
  );
}
