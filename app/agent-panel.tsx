"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ViewAction, ViewAudit, ViewEvent, ViewFinding } from "../src/server/session";
import { partyLabel } from "../src/ui/badges";
import { formatHourMinute } from "../src/ui/display";
import { evidenceChipLabel, ruleLabel, sourceChipLabel } from "../src/ui/labels";
import { ARABIC_DRAFT_LABEL } from "../src/agent/drafts";
import { splitArabicDraft } from "../src/ui/arabic";

type AgentPanelProps = {
  actions: ViewAction[];
  findings: ViewFinding[];
  events: ViewEvent[];
  busy: boolean;
  onApprove: (id: string, body: string) => void;
  onEdit: (id: string, body: string) => void;
  onReject: (id: string) => void;
  plannerLabel?: string;
  error?: string | null;
  onRetry?: () => void;
};

export function AgentPanel(props: AgentPanelProps) {
  const proposed = props.actions.filter((action) => action.status === "proposed");
  const settled = [...props.actions]
    .reverse()
    .find((action) => action.status === "sent" || action.status === "rejected");
  const escalationWaiting = proposed.some((action) => action.kind === "escalate");
  const primary = proposed.filter((action) => !(escalationWaiting && action.kind === "propose_requirement_update"));
  const secondary = proposed.filter((action) => escalationWaiting && action.kind === "propose_requirement_update");

  return (
    <aside className="agent-panel" aria-labelledby="agent-heading">
      <div className="agent-strip">
        <p className="agent-kicker">The agent proposes</p>
      </div>
      {settled ? <SettledCard action={settled} /> : null}
      {primary.map((action) => (
        <ActionCard
          key={action.id}
          action={action}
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
            findings={props.findings}
            events={props.events}
            busy={props.busy}
            onApprove={props.onApprove}
            onEdit={props.onEdit}
            onReject={props.onReject}
          />
        </details>
      ))}
      {props.error ? (
        <div className="action-error" role="alert">
          <p>{props.error}</p>
          {props.onRetry ? (
            <button type="button" disabled={props.busy} onClick={props.onRetry}>
              Try again
            </button>
          ) : null}
        </div>
      ) : null}
      <p className="agent-footer">Nothing leaves until you approve.</p>
    </aside>
  );
}

function SettledCard(props: { action: ViewAction }) {
  const { action } = props;
  const titleId = `action-${action.id}`;
  const status = action.status === "sent" ? "Sent (simulated)" : "Rejected";
  return (
    <article className={`action is-${action.status}`} aria-labelledby={titleId}>
      <p className="settled-status">{status}</p>
      <h2 id={titleId}>{action.subject}</h2>
      <p className="draft-route">
        To {partyLabel(action.toParty)} · From Clearloop agent
      </p>
      <p className="settled-body">{action.body}</p>
    </article>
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
            {open
              ? entry.evidence.map((ref) => (
                  <p key={ref} className="evidence">
                    {ref}
                  </p>
                ))
              : null}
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
  findings,
  events,
  busy,
  onApprove,
  onEdit,
  onReject,
}: {
  action: ViewAction;
  findings: ViewFinding[];
  events: ViewEvent[];
  busy: boolean;
  onApprove: (id: string, body: string) => void;
  onEdit: (id: string, body: string) => void;
  onReject: (id: string) => void;
}) {
  const [draft, setDraft] = useState(action.body);
  const [arabic, setArabic] = useState(false);
  const [editingEnglish, setEditingEnglish] = useState(false);
  const draftRef = useRef<HTMLTextAreaElement | null>(null);
  const proposal = action.kind === "propose_requirement_update";
  const canArabic = Boolean(action.bodyAr) && (action.toParty === "clinic" || action.toParty === "insurer");
  const shown = arabic && action.bodyAr ? action.bodyAr : draft;

  useEffect(() => {
    setDraft(action.body);
    setArabic(false);
    setEditingEnglish(false);
  }, [action.id, action.body]);

  useLayoutEffect(() => {
    const node = draftRef.current;
    if (!node) return;
    const fit = () => {
      if (node.clientWidth === 0) return;
      node.style.height = "auto";
      node.style.height = `${node.scrollHeight}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node.parentElement ?? node);
    return () => observer.disconnect();
  }, [draft, arabic, shown]);

  const linked = action.findingIds.map((ruleId) => findings.find((finding) => finding.ruleId === ruleId) ?? null);
  const recipient = action.queue === "human_review" ? "Human review queue" : partyLabel(action.toParty);
  const titleId = `action-${action.id}`;

  return (
    <article className="action" aria-labelledby={titleId}>
      {proposal ? <p className="proposal-label">Proposal for human review</p> : null}
      <h2 id={titleId}>{action.subject}</h2>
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
      <div className="draft-box">
        <p className="draft-route">
          To {recipient} · From Clearloop agent
        </p>
        {canArabic ? (
          <button type="button" className="chip-btn" aria-pressed={arabic} onClick={() => setArabic((value) => !value)}>
            {arabic ? "View in English" : "View in Arabic"}
          </button>
        ) : null}
        {arabic ? <p className="arabic-label">{ARABIC_DRAFT_LABEL}</p> : null}
        {editingEnglish ? (
          <p className="arabic-label">Editing the English source. The Arabic draft is regenerated after you save.</p>
        ) : null}
        <label className="visually-hidden" htmlFor={`draft-${action.id}`}>
          Draft body
        </label>
        {arabic && action.bodyAr ? (
          <p className="arabic-draft" dir="rtl" lang="ar">
            {splitArabicDraft(action.bodyAr).map((part, index) =>
              part.ltr ? (
                <bdi key={`${part.text}-${index}`} dir="ltr">
                  {part.text}
                </bdi>
              ) : (
                <span key={`${part.text}-${index}`}>{part.text}</span>
              ),
            )}
          </p>
        ) : (
          <textarea
            ref={draftRef}
            id={`draft-${action.id}`}
            aria-label="Draft body"
            dir="ltr"
            lang="en"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        )}
      </div>
      <div className="agent-buttons" data-demo="draft-actions">
        <button
          type="button"
          className="approve"
          data-demo="approve"
          disabled={busy || shown.trim() === ""}
          onClick={() => onApprove(action.id, shown)}
        >
          {proposal ? "Accept for review" : "Approve and send"}
        </button>
        <button
          type="button"
          disabled={busy || draft.trim() === ""}
          onClick={() => {
            if (arabic) {
              setArabic(false);
              setEditingEnglish(true);
              window.setTimeout(() => draftRef.current?.focus(), 0);
              return;
            }
            onEdit(action.id, draft);
            setEditingEnglish(false);
          }}
        >
          Edit
        </button>
        <button type="button" className="text-button" disabled={busy} onClick={() => onReject(action.id)}>
          Reject
        </button>
      </div>
    </article>
  );
}
