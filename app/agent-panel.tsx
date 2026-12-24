"use client";

import { useEffect, useState } from "react";
import type { ViewAction, ViewAudit, ViewEvent, ViewFinding } from "../src/server/session";
import { partyLabel } from "../src/ui/badges";
import { formatHourMinute, formatWhen } from "../src/ui/display";
import { evidenceChipLabel, ruleLabel, sourceChipLabel } from "../src/ui/labels";
import type { ScreenRole } from "../src/ui/roles";

type AgentPanelProps = {
  role: ScreenRole;
  actions: ViewAction[];
  audit: ViewAudit[];
  findings: ViewFinding[];
  events: ViewEvent[];
  error: string | null;
  busy: boolean;
  auto: boolean;
  checking: boolean;
  onAuto: (value: boolean) => void;
  onStep: () => void;
  onApprove: (id: string, body: string) => void;
  onEdit: (id: string, body: string) => void;
  onReject: (id: string) => void;
};

export function AgentPanel(props: AgentPanelProps) {
  const proposed = props.actions.filter((action) => action.status === "proposed");
  const escalationWaiting = proposed.some((action) => action.kind === "escalate");
  const primary = proposed.filter((action) => !(escalationWaiting && action.kind === "propose_requirement_update"));
  const secondary = proposed.filter((action) => escalationWaiting && action.kind === "propose_requirement_update");
  const settled = props.actions.filter((action) => action.status !== "proposed");

  return (
    <aside className="agent-panel" aria-labelledby="agent-heading">
      <div className="agent-strip">
        <p className="agent-kicker">AGENT PROPOSES</p>
        <p className="agent-wait">{proposed.length > 0 ? "Waiting for you" : "Nothing waiting"}</p>
      </div>
      <div className="agent-tools">
        <button type="button" disabled={props.busy} onClick={props.onStep}>
          Run agent step
        </button>
        <label className="auto">
          <input type="checkbox" checked={props.auto} onChange={(event) => props.onAuto(event.target.checked)} />
          Auto
        </label>
      </div>

      {props.checking ? (
        <p className="checking" role="status">
          Agent is checking
        </p>
      ) : null}

      {props.error ? (
        <p className="alert" role="alert">
          {props.error}
        </p>
      ) : null}

      {proposed.length === 0 && !props.checking ? <p className="agent-empty">Nothing is waiting for approval.</p> : null}
      {primary.map((action) => (
        <ActionCard
          key={action.id}
          action={action}
          role={props.role}
          findings={props.findings}
          events={props.events}
          busy={props.busy}
          onApprove={props.onApprove}
          onEdit={props.onEdit}
          onReject={props.onReject}
        />
      ))}
      {secondary.map((action) => (
        <details key={action.id} className="also-waiting">
          <summary>Also waiting: proposal for human review</summary>
          <ActionCard
            action={action}
            role={props.role}
            findings={props.findings}
            events={props.events}
            busy={props.busy}
            onApprove={props.onApprove}
            onEdit={props.onEdit}
            onReject={props.onReject}
          />
        </details>
      ))}

      {settled.map((action) => (
        <article key={action.id} className="action settled">
          <p className="event-title">
            {action.queue === "human_review" ? "Human review" : partyLabel(action.toParty)} · {action.subject}
          </p>
          {action.status === "sent" ? (
            <p>Sent (simulated){action.sentAt ? ` · ${formatWhen(action.sentAt)}` : ""}</p>
          ) : action.status === "accepted" ? (
            <p>Accepted for review</p>
          ) : (
            <p>Rejected</p>
          )}
          {action.kind === "propose_requirement_update" ? (
            <p className="tag">Proposal for human review. The agent cannot change the rules.</p>
          ) : null}
        </article>
      ))}

      <p className="agent-footer">Nothing leaves until you approve. The agent cannot change the rules.</p>
    </aside>
  );
}

export function AuditLog({ audit }: { audit: ViewAudit[] }) {
  const [open, setOpen] = useState(false);
  const newest = [...audit].slice(0, 3);
  const rows = open ? audit : newest;

  return (
    <section className="audit-block" aria-labelledby="audit-heading">
      <div className="audit-head">
        <h2 id="audit-heading">Audit log</h2>
        <p className="quiet">{audit.length} entries</p>
      </div>
      {audit.length === 0 ? <p>No audit entries yet.</p> : null}
      <ol className="audit">
        {rows.map((entry, index) => (
          <li key={`${entry.at}-${entry.step}-${index}`}>
            <p className="audit-meta">
              <span className="mono">{formatHourMinute(entry.at)}</span>
              <span className="kind-chip">{entry.step}</span>
            </p>
            <p className="audit-text">{entry.detail}</p>
            {entry.evidence.map((ref) => (
              <p key={ref} className="evidence">
                {ref}
              </p>
            ))}
          </li>
        ))}
      </ol>
      {audit.length > 3 ? (
        <button type="button" className="text-button" onClick={() => setOpen((value) => !value)}>
          {open ? "Show newest" : "Show all"}
        </button>
      ) : null}
    </section>
  );
}

function ActionCard({
  action,
  role,
  findings,
  events,
  busy,
  onApprove,
  onEdit,
  onReject,
}: {
  action: ViewAction;
  role: ScreenRole;
  findings: ViewFinding[];
  events: ViewEvent[];
  busy: boolean;
  onApprove: (id: string, body: string) => void;
  onEdit: (id: string, body: string) => void;
  onReject: (id: string) => void;
}) {
  const [draft, setDraft] = useState(action.body);
  const proposal = action.kind === "propose_requirement_update";

  useEffect(() => {
    setDraft(action.body);
  }, [action.id, action.body]);

  const linked = action.findingIds.map((ruleId) => findings.find((finding) => finding.ruleId === ruleId) ?? null);
  const recipient = action.queue === "human_review" ? "Human review queue" : partyLabel(action.toParty);

  return (
    <article className="action" aria-labelledby={`action-${action.id}`}>
      {proposal ? <p className="proposal-label">Proposal for human review</p> : null}
      <h2 id={`action-${action.id}`}>{action.subject}</h2>
      <p className="based-label">Based on</p>
      <ul className="chips">
        {linked.length === 0 ? <li className="chip">No timing finding is attached</li> : null}
        {linked.map((finding, index) =>
          finding ? (
            <li key={finding.ruleId}>
              <a className="chip" href={`#finding-${finding.ruleId}`}>
                {ruleLabel(finding.ruleId)}
              </a>
            </li>
          ) : (
            <li key={action.findingIds[index]} className="chip">
              {ruleLabel(action.findingIds[index])}
            </li>
          ),
        )}
        {action.evidence.map((ref) => {
          const event = events.find((item) => item.evidenceRef === ref) ?? null;
          return (
            <li key={ref} className="chip">
              {event ? sourceChipLabel(event) : evidenceChipLabel(ref)}
            </li>
          );
        })}
      </ul>
      {role === "insurer" && !proposal ? (
        <p className="quiet">Recipient, subject, and request</p>
      ) : null}
      <div className="draft-box">
        <p className="draft-route">
          To {recipient} · From Clearloop agent
        </p>
        <label className="visually-hidden" htmlFor={`draft-${action.id}`}>
          Draft body
        </label>
        <textarea
          id={`draft-${action.id}`}
          aria-label="Draft body"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      </div>
      <div className="agent-buttons">
        <button
          type="button"
          className="approve"
          disabled={busy || draft.trim() === ""}
          onClick={() => onApprove(action.id, draft)}
        >
          {proposal ? "Accept for review" : "Approve and send (simulated)"}
        </button>
        <button type="button" disabled={busy || draft.trim() === ""} onClick={() => onEdit(action.id, draft)}>
          Edit
        </button>
        <button type="button" className="text-button" disabled={busy} onClick={() => onReject(action.id)}>
          Reject
        </button>
      </div>
    </article>
  );
}
