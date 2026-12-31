"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CaseScreen } from "./case-screen";
import { DurationText } from "./duration-text";
import { SimDataButton } from "./sim-data";
import { ThemeToggle } from "./theme-toggle";
import { TourOverlay } from "./tour";
import { isDemoSnapshot } from "../src/server/snapshot";
import { clearStoredSnapshot, readStoredSnapshot, writeStoredSnapshot } from "../src/ui/demo-store";
import { casePath } from "../src/ui/routes";
import type { ScreenRole } from "../src/ui/roles";
import {
  TOUR_STEPS,
  backTourStep,
  beginTour,
  closeTour,
  idleTour,
  nextTourStep,
  pauseTour,
  playTour,
  setTourSpeed,
  tourDelayMs,
  type TourState,
} from "../src/ui/tour";
import {
  filterWorklist,
  firstActionCase,
  nextUpCase,
  partyDotClass,
  sortWorklist,
  worklistCounts,
  worklistRow,
  type WorklistFilter,
  type WorklistRole,
  type WorklistRow,
  type WorklistSource,
} from "../src/ui/worklist";

const ROLES: WorklistRole[] = ["clinic", "insurer", "regulator"];
const TOUR_OFFER_KEY = "clearloop-tour-offer-v1";
const COACH_KEY = "clearloop-coach-v1";

type WorklistPayload = {
  now: string;
  rows: WorklistSource[];
  snapshot: unknown;
};

function isWorklistPayload(value: unknown): value is WorklistPayload {
  if (!value || typeof value !== "object") return false;
  const payload = value as WorklistPayload;
  return Array.isArray(payload.rows) && typeof payload.now === "string";
}

async function postSnapshot(url: string, body: Record<string, unknown> = {}): Promise<unknown> {
  const snapshot = readStoredSnapshot();
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(snapshot ? { ...body, snapshot } : body),
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error("The demo request failed.");
  if (payload && typeof payload === "object" && "snapshot" in payload && isDemoSnapshot(payload.snapshot)) {
    writeStoredSnapshot(payload.snapshot);
  }
  return payload;
}

function readOffer(): string | null {
  try {
    return sessionStorage.getItem(TOUR_OFFER_KEY);
  } catch {
    return "seen";
  }
}

function writeOffer(value: string): void {
  try {
    sessionStorage.setItem(TOUR_OFFER_KEY, value);
  } catch {
    /* storage can be blocked */
  }
}

function readCoach(): string | null {
  try {
    return sessionStorage.getItem(COACH_KEY);
  } catch {
    return "seen";
  }
}

function writeCoach(value: string): void {
  try {
    sessionStorage.setItem(COACH_KEY, value);
  } catch {
    /* storage can be blocked */
  }
}

export function Workspace() {
  const [sources, setSources] = useState<WorklistSource[] | null>(null);
  const [role, setRole] = useState<WorklistRole>("clinic");
  const [filter, setFilter] = useState<WorklistFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [phoneDetail, setPhoneDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keysOpen, setKeysOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [demoMenu, setDemoMenu] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [filterNote, setFilterNote] = useState(false);
  const [tour, setTour] = useState<TourState>(idleTour);
  const [tourOffer, setTourOffer] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const selectedRowRef = useRef<HTMLButtonElement | null>(null);
  const visitorPlace = useRef<{ caseId: string | null; phoneDetail: boolean; href: string } | null>(null);
  const startedFromQuery = useRef(false);
  const booted = useRef(false);
  const phone = usePhone();

  const loadList = useCallback(async () => {
    const snapshot = readStoredSnapshot();
    const response = await fetch("/api/worklist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(snapshot ? { snapshot } : {}),
    });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok || !isWorklistPayload(payload)) {
      throw new Error("The worklist could not be loaded.");
    }
    setSources(payload.rows);
  }, []);

  const startTour = useCallback(async () => {
    const visitor = readStoredSnapshot();
    visitorPlace.current = {
      caseId: selectedId,
      phoneDetail,
      href: window.location.href,
    };
    writeOffer("seen");
    setTourOffer(false);
    clearStoredSnapshot();
    await postSnapshot("/api/demo-reset");
    const reset = readStoredSnapshot();
    if (reset) await postSnapshot("/api/step", { caseId: reset.caseId });
    setSelectedId("DX-1042");
    setPhoneDetail(true);
    setReloadToken((value) => value + 1);
    window.history.replaceState({}, "", "/app");
    setTour(beginTour(visitor, `sandbox-${Date.now()}`));
    void loadList();
  }, [loadList, phoneDetail, selectedId]);

  const endTour = useCallback(() => {
    const closed = closeTour(tour);
    if (closed.visitor) writeStoredSnapshot(closed.visitor);
    else clearStoredSnapshot();
    const place = visitorPlace.current;
    setTour(closed.state);
    if (place) {
      setSelectedId(place.caseId);
      setPhoneDetail(place.phoneDetail);
      window.history.replaceState({}, "", place.href);
    }
    setReloadToken((value) => value + 1);
    void loadList();
  }, [loadList, tour]);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("case");
    setSelectedId(requested);
    if (requested) setPhoneDetail(true);
    void loadList().catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "The worklist could not be loaded.");
    });
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (params.get("tour") === "1" && !startedFromQuery.current) {
      startedFromQuery.current = true;
      void startTour();
    } else if (readOffer() !== "seen") {
      setTourOffer(true);
    }
    if (readCoach() !== "seen") setCoachOpen(true);
  }, [loadList, startTour]);

  const rows = useMemo(() => {
    if (!sources) return [];
    return sortWorklist(sources.map((source) => worklistRow(source, role)));
  }, [role, sources]);
  const visible = useMemo(() => filterWorklist(rows, filter, query), [filter, query, rows]);
  const counts = worklistCounts(rows);

  function openCase(caseId: string) {
    setSelectedId(caseId);
    setPhoneDetail(true);
    window.history.pushState({}, "", casePath(caseId));
  }

  useEffect(() => {
    if (!sources || selectedId || tour.open) return;
    const first = firstActionCase(rows);
    if (!first) return;
    setSelectedId(first);
    window.history.replaceState({}, "", casePath(first));
  }, [rows, selectedId, sources, tour.open]);

  useEffect(() => {
    selectedRowRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedId, visible]);

  function goNext() {
    const next = nextUpCase(rows, selectedId);
    if (!next) return;
    openCase(next);
  }

  useEffect(() => {
    if (!tour.open) return;
    const step = TOUR_STEPS[tour.index];
    if (!step?.action) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          if (step.action === "prepare") {
            const snapshot = readStoredSnapshot();
            if (snapshot) await postSnapshot("/api/step", { caseId: snapshot.caseId });
            setReloadToken((value) => value + 1);
          }
          if (step.action === "approve") {
            document.querySelector<HTMLButtonElement>('[data-demo="approve"]')?.click();
          }
          if (step.action === "unknown-case") {
            await postSnapshot("/api/scenario", { name: "missing-timestamp" });
            await postSnapshot("/api/advance", { hours: 1 });
            setSelectedId("MS-3001");
            setReloadToken((value) => value + 1);
          }
          if (step.action === "worklist") {
            setPhoneDetail(false);
          }
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : "The tour step failed.");
        }
      })();
    }, 400);
    return () => window.clearTimeout(timer);
  }, [tour.index, tour.open]);

  useEffect(() => {
    const delay = tourDelayMs(tour, reducedMotion);
    if (delay === null) return;
    const timer = window.setTimeout(() => setTour((current) => nextTourStep(current)), delay);
    return () => window.clearTimeout(timer);
  }, [reducedMotion, tour]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (tour.open) return;
      const target = event.target;
      const typing = target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (event.key === "Escape") {
        if (query) setQuery("");
        setKeysOpen(false);
        return;
      }
      if (typing) return;
      if (event.key === "j" || event.key === "ArrowDown" || event.key === "k" || event.key === "ArrowUp") {
        event.preventDefault();
        if (visible.length === 0) return;
        const index = Math.max(0, visible.findIndex((row) => row.caseId === selectedId));
        const delta = event.key === "j" || event.key === "ArrowDown" ? 1 : -1;
        const next = visible[(index + delta + visible.length) % visible.length];
        if (next) openCase(next.caseId);
      }
      if (event.key === "Enter" && selectedId) {
        setPhoneDetail(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [query, selectedId, tour.open, visible]);

  const showList = !phone || !phoneDetail;
  const showDetail = !phone || phoneDetail;
  const screenKey = `${selectedId ?? "live"}-${reloadToken}-${tour.open ? "tour" : "live"}`;

  return (
    <main className={`workspace${tour.open ? " is-tour" : ""}`}>
      <header className="app-header workspace-header">
        <a className="brand" href="/app">
          Clearloop
        </a>
        <div className="role-switch" role="group" aria-label="Role">
          {ROLES.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={role === item}
              onClick={() => setRole(item)}
            >
              {item === "clinic" ? "Clinic" : item === "insurer" ? "Insurer" : "Regulator"}
            </button>
          ))}
        </div>
        <div className="header-end desktop-tools">
          <button type="button" className="icon-btn" title="Keyboard" aria-label="Keyboard" onClick={() => setKeysOpen((value) => !value)}>
            <KeyIcon />
          </button>
          <button type="button" className="icon-btn" title="How this works" aria-label="How this works" onClick={() => setCoachOpen(true)}>
            <HelpIcon />
          </button>
          <DemoMenu
            open={demoMenu}
            onToggle={() => setDemoMenu((value) => !value)}
            onWatch={() => {
              setDemoMenu(false);
              void startTour();
            }}
            onAdvanced={() => {
              setDemoMenu(false);
              setAdvancedOpen(true);
            }}
          />
          <ThemeToggle />
          <SimDataButton />
        </div>
        <div className="header-end phone-tools">
          <ThemeToggle />
          <button type="button" className="icon-btn" aria-label="More" title="More" aria-expanded={moreOpen} onClick={() => setMoreOpen((value) => !value)}>
            <MoreIcon />
          </button>
        </div>
      </header>
      {moreOpen ? (
        <div className="more-sheet" role="dialog" aria-label="More">
          <button type="button" onClick={() => { setMoreOpen(false); setKeysOpen(true); }}>
            Keyboard
          </button>
          <button type="button" onClick={() => { setMoreOpen(false); setCoachOpen(true); }}>
            How this works
          </button>
          <button type="button" className="demo-open" onClick={() => { setMoreOpen(false); void startTour(); }}>
            Watch the demo
          </button>
          <details>
            <summary>Advanced</summary>
            <button type="button" onClick={() => { setMoreOpen(false); setAdvancedOpen(true); }}>
              Open advanced controls
            </button>
          </details>
          <SimDataButton />
        </div>
      ) : null}
      {tourOffer && !tour.open ? (
        <p className="tour-offer" role="status">
          New here? Watch a 75 second demo.
          <button type="button" onClick={() => void startTour()}>
            Watch
          </button>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              writeOffer("seen");
              setTourOffer(false);
            }}
          >
            Skip
          </button>
        </p>
      ) : null}
      {coachOpen ? (
        <aside className="coach-panel" aria-label="How this works">
          <p>1. Pick a case that needs you.</p>
          <p>2. Check whose turn it is and how long is left.</p>
          <p>3. Review the draft and approve it. Nothing is sent without you.</p>
          <button
            type="button"
            onClick={() => {
              writeCoach("seen");
              setCoachOpen(false);
            }}
          >
            Dismiss
          </button>
        </aside>
      ) : null}
      {keysOpen ? (
        <p className="keyboard-hint" role="note">
          Arrow keys or j and k move through the list. Enter opens. / focuses search. Escape clears search.
        </p>
      ) : null}

      <div className="filter-head">
        <p className="filter-label">Filters</p>
        <button type="button" className="icon-btn filter-info" aria-label="About the counts" title="A case can be in more than one group" onClick={() => setFilterNote((value) => !value)}>
          <span aria-hidden="true">i</span>
        </button>
      </div>
      {filterNote ? (
        <p className="filter-note">A case can be in more than one group, so the counts add up to more than the total.</p>
      ) : null}
      <div className="summary-strip" role="toolbar" aria-label="Worklist filters">
        <FilterChip label="Needs your action" count={counts.needs} active={filter === "needs"} onClick={() => setFilter(filter === "needs" ? "all" : "needs")} />
        <FilterChip label="Waiting on others" count={counts.waiting} active={filter === "waiting"} onClick={() => setFilter(filter === "waiting" ? "all" : "waiting")} />
        <FilterChip label="Past the window" count={counts.past} active={filter === "past"} onClick={() => setFilter(filter === "past" ? "all" : "past")} />
        <FilterChip label="Cannot verify" count={counts.unknown} active={filter === "unknown"} onClick={() => setFilter(filter === "unknown" ? "all" : "unknown")} />
      </div>

      {toast ? (
        <p className="toast" role="status">
          {toast}
        </p>
      ) : null}
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      <div className={`workspace-body${phoneDetail ? " is-detail" : ""}`}>
        {showList ? (
          <section className="worklist" data-demo="worklist" aria-label="Worklist">
            <div className="worklist-search-row">
              <label className="worklist-search">
                <span className="visually-hidden">Search cases</span>
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search case, clinic or insurer"
                />
              </label>
              <p className="case-total">{sources?.length ?? 0} cases</p>
            </div>
            {!sources ? (
              <div className="skeleton-list" aria-hidden="true">
                <div className="skeleton-row" />
                <div className="skeleton-row" />
                <div className="skeleton-row" />
              </div>
            ) : visible.length === 0 ? (
              <div className="empty-state">
                <p>{filter === "needs" ? "Nothing needs you right now." : "No cases match this filter."}</p>
                <button type="button" onClick={() => { setFilter("all"); setQuery(""); }}>
                  Show every case
                </button>
              </div>
            ) : (
              <ul>
                {visible.map((row) => (
                  <li key={row.caseId}>
                    <button
                      type="button"
                      ref={row.caseId === selectedId ? selectedRowRef : undefined}
                      data-case={row.caseId}
                      className={`worklist-row${row.caseId === selectedId ? " is-selected" : ""}`}
                      aria-current={row.caseId === selectedId ? "true" : undefined}
                      onClick={() => openCase(row.caseId)}
                    >
                      <span className="worklist-title">{row.title}</span>
                      <span className="worklist-meta">
                        <span className={`status-chip tone-${row.tone}`}>{row.chip}</span>
                        <span className="worklist-time">
                          <DurationText value={row.timeLabel} />
                        </span>
                      </span>
                      <span className="worklist-owner">
                        <span className={`party-dot ${partyDotClass(row.ownerParty)}`} />
                        {row.ownerName}
                        {row.ownerParty === "patient" || row.ownerParty === "regulator" || row.ownerParty === "unknown" ? (
                          <span className="worklist-party">
                            {row.clinicLabel.replace(/\s*\(fictional\)\s*/i, "")}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        {showDetail ? (
          <section className="workspace-detail" aria-label="Case detail">
            <div className="detail-head">
              {phone ? (
                <button type="button" className="text-button" onClick={() => setPhoneDetail(false)}>
                  Back
                </button>
              ) : null}
              <button type="button" onClick={goNext}>
                Next up
              </button>
              {nextUpCase(rows, selectedId) ? null : <p className="quiet">Nothing needs you right now.</p>}
            </div>
            {selectedId || sources ? (
              <CaseScreen
                key={screenKey}
                embedded
                preferSnapshot={tour.open}
                advancedOpen={advancedOpen}
                onAdvancedClose={() => setAdvancedOpen(false)}
                role={role as ScreenRole}
                onView={() => {
                  void loadList();
                }}
                onLastApprove={tour.open ? undefined : goNext}
                onToast={(message) => setToast(message)}
              />
            ) : (
              <div className="skeleton-detail" aria-hidden="true">
                <div className="skeleton-block" />
                <div className="skeleton-block" />
              </div>
            )}
          </section>
        ) : null}
      </div>
      <TourOverlay
        state={tour}
        reducedMotion={reducedMotion}
        onBack={() => setTour((current) => backTourStep(current))}
        onNext={() => setTour((current) => nextTourStep(current))}
        onPause={() => setTour((current) => pauseTour(current))}
        onPlay={() => setTour((current) => playTour(current))}
        onSpeed={(speed) => setTour((current) => setTourSpeed(current, speed))}
        onClose={endTour}
        onAgain={() => void startTour()}
      />
    </main>
  );
}

function DemoMenu({
  open,
  onToggle,
  onWatch,
  onAdvanced,
}: {
  open: boolean;
  onToggle: () => void;
  onWatch: () => void;
  onAdvanced: () => void;
}) {
  return (
    <div className="demo-menu">
      <button type="button" className="demo-open" onClick={onWatch}>
        <span aria-hidden="true">▶</span> Watch the demo
      </button>
      <button type="button" className="icon-btn" aria-label="Demo menu" title="Demo menu" aria-expanded={open} onClick={onToggle}>
        <MoreIcon />
      </button>
      {open ? (
        <div className="header-pop" role="menu">
          <button type="button" onClick={onWatch}>
            Start the walkthrough
          </button>
          <details>
            <summary>Advanced</summary>
            <button type="button" onClick={onAdvanced}>
              Open advanced controls
            </button>
          </details>
        </div>
      ) : null}
    </div>
  );
}

function KeyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="6" cy="9" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 9h6M13 9v2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7.2 7.1a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.6.5-.6 1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="9" cy="12.4" r="0.7" fill="currentColor" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="4" cy="9" r="1.2" fill="currentColor" />
      <circle cx="9" cy="9" r="1.2" fill="currentColor" />
      <circle cx="14" cy="9" r="1.2" fill="currentColor" />
    </svg>
  );
}

function FilterChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`filter-chip${active ? " is-active" : ""}`} aria-pressed={active} onClick={onClick}>
      <span className="mono">{count}</span> {label}
    </button>
  );
}

function usePhone(): boolean {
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
