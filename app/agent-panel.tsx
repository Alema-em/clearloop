"use client";

import { useEffect, useState } from "react";
import type { ViewAction, ViewAudit, ViewFinding } from "../src/server/session";
import { partyLabel } from "../src/ui/badges";
import type { ScreenRole } from "../src/ui/roles";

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

type AgentPanelProps = {
  role: ScreenRole;
  actions: ViewAction[];
  audit: ViewAudit[];
  findings: ViewFinding[];
  error: string | null;
  busy: boolean;
  auto: boolean;
  onAuto: (value: boolean) => void;
  onStep: () => void;
  onApprove: (id: string, body: string) => void;
  onEdit: (id: string, body: string) => void;
  onReject: (id: string) => void;
};

export function AgentPanel(props: AgentPanelProps) {
  const proposed = props.actions.filter((action) => action.status === "proposed");
  const settled = props.actions.filter((action) => action.status !== "proposed");

  return (
    <aside className="card agent" aria-labelledby="agent-heading">
      <div className="agent-head">
        <h2 id="agent-heading">Agent</h2>
        <button type="button" disabled={props.busy} onClick={props.onStep}>
          Run agent step
        </button>
        <label className="auto">
          <input
            type="checkbox"
            checked={props.auto}
            onChange={(event) => props.onAuto(event.target.checked)}
          />
          Auto
        </label>
      </div>

      {props.error ? (
        <p className="alert" role="alert">
          {props.error}
        </p>
      ) : null}

      {proposed.length === 0 ? <p>Nothing is waiting for approval.</p> : null}
      {proposed.map((action) => (
        <ActionCard
          key={action.id}
          action={action}
          role={props.role}
          findings={props.findings}
          busy={props.busy}
          onApprove={props.onApprove}
          onEdit={props.onEdit}
          onReject={props.onReject}
        />
      ))}

      {settled.map((action) => (
        <article key={action.id} className="action settled">
          <p className="event-title">
            {action.queue === "human_review" ? "Human review" : partyLabel(action.toParty)} · {action.subject}
          </p>
          {action.status === "sent" ? (
            <p>
              Sent (simulated){action.sentAt ? ` · ${formatWhen(action.sentAt)}` : ""}
            </p>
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

      <h3>Audit log</h3>
      {props.audit.length === 0 ? <p>No audit entries yet.</p> : null}
      <ul className="audit">
        {props.audit.map((entry, index) => (
          <li key={`${entry.at}-${entry.step}-${index}`}>
            <details>
              <summary>
                {formatWhen(entry.at)} · {entry.step}
              </summary>
              <p>{entry.detail}</p>
              {entry.evidence.length === 0 ? <p className="quiet">No evidence reference on this line.</p> : null}
              {entry.evidence.map((ref) => (
                <p key={ref} className="evidence">
                  Evidence: {ref}
                </p>
              ))}
            </details>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function ActionCard({
  action,
  role,
  findings,
  busy,
  onApprove,
  onEdit,
  onReject,
}: {
  action: ViewAction;
  role: ScreenRole;
  findings: ViewFinding[];
  busy: boolean;
  onApprove: (id: string, body: string) => void;
  onEdit: (id: string, body: string) => void;
  onReject: (id: string) => void;
}) {
  const [draft, setDraft] = useState(action.body);

  useEffect(() => {
    setDraft(action.body);
  }, [action.id, action.body]);

  const linked = action.findingIds.map((ruleId) => findings.find((finding) => finding.ruleId === ruleId) ?? null);

  return (
    <article className="action" aria-labelledby={`action-${action.id}`}>
      {action.kind === "propose_requirement_update" ? (
        <p className="tag">Proposal for human review. The agent cannot change the rules.</p>
      ) : null}
      <h3 id={`action-${action.id}`}>Proposed action</h3>
      {action.queue === "human_review" ? (
        <>
          <p>Human review queue</p>
          <p className="event-title">{action.subject}</p>
          <label htmlFor={`draft-${action.id}`}>Draft body</label>
          <textarea id={`draft-${action.id}`} value={draft} onChange={(event) => setDraft(event.target.value)} />
        </>
      ) : role === "insurer" ? (
        <dl className="fields">
          <div>
            <dt>Recipient</dt>
            <dd>{partyLabel(action.toParty)}</dd>
          </div>
          <div>
            <dt>Subject</dt>
            <dd>{action.subject}</dd>
          </div>
          <div>
            <dt>
              <label htmlFor={`draft-${action.id}`}>Request</label>
            </dt>
            <dd>
              <textarea id={`draft-${action.id}`} value={draft} onChange={(event) => setDraft(event.target.value)} />
            </dd>
          </div>
        </dl>
      ) : (
        <>
          <p>For the {partyLabel(action.toParty).toLowerCase()}</p>
          <p className="event-title">{action.subject}</p>
          <label htmlFor={`draft-${action.id}`}>Draft body</label>
          <textarea id={`draft-${action.id}`} value={draft} onChange={(event) => setDraft(event.target.value)} />
        </>
      )}
      <p className="quiet">Based on</p>
      <ul className="links">
        {linked.length === 0 ? <li>No timing finding is attached.</li> : null}
        {linked.map((finding, index) =>
          finding ? (
            <li key={finding.ruleId}>
              <a href={`#finding-${finding.ruleId}`}>{finding.ruleId}</a>
            </li>
          ) : (
            <li key={action.findingIds[index]}>{action.findingIds[index]}</li>
          ),
        )}
      </ul>
      <div className="jumps">
        <button type="button" disabled={busy || draft.trim() === ""} onClick={() => onApprove(action.id, draft)}>
          Approve
        </button>
        <button type="button" disabled={busy || draft.trim() === ""} onClick={() => onEdit(action.id, draft)}>
          Edit
        </button>
        <button type="button" disabled={busy} onClick={() => onReject(action.id)}>
          Reject
        </button>
      </div>
    </article>
  );
}
