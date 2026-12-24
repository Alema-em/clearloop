"use client";

import { useEffect, useMemo, useState } from "react";
import type { RegulatorSummary } from "../src/domain/regulator";
import type { FindingOutcome } from "../src/domain/types";
import type { LanguageModelStatus } from "../src/reader/config";
import { outcomeBadge, partyLabel } from "../src/ui/badges";
import { formatHoursPastDue, languageModelLabel } from "../src/ui/hours";

type RegulatorView = RegulatorSummary & { languageModel: LanguageModelStatus };

const JUMPS = [
  { label: "+1h", hours: 1 },
  { label: "+6h", hours: 6 },
  { label: "+24h", hours: 24 },
  { label: "+7d", hours: 24 * 7 },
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

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "time missing";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = String(date.getUTCDate()).padStart(2, "0");
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${day} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}, ${hours}:${minutes} UTC`;
}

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

  const tiles = summary
    ? [
        { label: "Cases", value: summary.caseCount },
        { label: "Late verified", value: summary.rows.filter((row) => row.worstOutcome === "late_verified").length },
        { label: "Overdue unverified", value: summary.rows.filter((row) => row.worstOutcome === "overdue_unverified").length },
        { label: "Cannot verify", value: summary.rows.filter((row) => row.worstOutcome === "cannot_verify").length },
        { label: "On time", value: summary.rows.filter((row) => row.worstOutcome === "on_time").length },
        { label: "Pending", value: summary.rows.filter((row) => row.worstOutcome === "pending").length },
      ]
    : [];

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
    <main className="screen">
      <header className="top">
        <div>
          <p className="brand">Clearloop</p>
          <h1>
            Regulator view <span className="badge teal">SIMULATED DATA</span>
          </h1>
          <p className="quiet">All 25 synthetic cases at the shared simulated clock.</p>
          <p className="quiet">{languageModelLabel(summary?.languageModel ?? "off")}</p>
        </div>
        <div className="clock-block">
          <p className="quiet">Simulated time</p>
          <p className="clock" aria-live="polite">
            {summary ? formatWhen(summary.now) : "Loading…"}
          </p>
          <div className="jumps" role="group" aria-label="Move the simulated clock">
            {JUMPS.map((jump) => (
              <button key={jump.label} type="button" disabled={busy} onClick={() => advance(jump.hours)}>
                {jump.label}
              </button>
            ))}
            <button type="button" disabled={busy} onClick={reset}>
              Reset
            </button>
          </div>
        </div>
      </header>

      <nav className="roles" aria-label="View as">
        <a className="role-link" href="/">
          Case
        </a>
        <a className="role-link" href="/regulator" aria-current="page">
          Regulator
        </a>
      </nav>

      <p className="honesty">
        Counts use documented timing rules. Rules marked unverified are shown as overdue (unverified), not as violations. No real data.
      </p>

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      <div className="tiles">
        {tiles.map((tile) => (
          <p key={tile.label} className="tile">
            <span className="tile-value">{tile.value}</span>
            <span>{tile.label}</span>
          </p>
        ))}
      </div>

      <section className="card" aria-labelledby="delay-heading">
        <h2 id="delay-heading">Which party owns the most open delays</h2>
        <p className="quiet">An open delay is an overdue (unverified) or late (verified) clock. The number is the count.</p>
        {(summary?.delaysByParty.length ?? 0) === 0 ? <p>No open delays at this time.</p> : null}
        <ul className="bars">
          {(summary?.delaysByParty ?? []).map((item) => (
            <li key={item.label}>
              <span className="bar-label">{partyLabel(item.label)}</span>
              <span className="bar-track" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${(item.count / maxDelay) * 100}%` }} />
              </span>
              <span className="bar-count">{item.count}</span>
            </li>
          ))}
        </ul>
        <h3>Delays by insurer</h3>
        {(summary?.delaysByInsurer.length ?? 0) === 0 ? <p>No insurer has an open delay at this time.</p> : null}
        <ul className="findings">
          {(summary?.delaysByInsurer ?? []).map((item) => (
            <li key={item.label}>
              {item.label}: {item.count}
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="table-heading">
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
                {header("insurerLabel", "Insurer")}
                {header("worstOutcome", "Worst outcome")}
                {header("ownerParty", "Owner")}
                {header("ruleId", "Rule")}
                {header("ageHours", "Hours past due")}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const badge = row.worstOutcome === "none" ? null : outcomeBadge(row.worstOutcome);
                return (
                  <tr key={row.caseId}>
                    <td>
                      <a href={`/?case=${encodeURIComponent(row.caseId)}`}>{row.caseId}</a>
                    </td>
                    <td>{row.insurerLabel}</td>
                    <td>{badge ? <span className={`badge ${badge.tone}`}>{badge.label}</span> : "None"}</td>
                    <td>{partyLabel(row.ownerParty === "none" ? null : row.ownerParty)}</td>
                    <td>{row.ruleId ?? "none"}</td>
                    <td>{formatHoursPastDue(row.ageHours)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 ? <p>No cases match this filter.</p> : null}
        <p className="quiet">{rows.length} of {summary?.caseCount ?? 0} cases shown.</p>
      </section>
    </main>
  );
}
