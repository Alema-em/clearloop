"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SIM_DATA_CLOCKS_HREF, SIM_DATA_LINES } from "../src/ui/sim-data";

export function SimDataButton({ clocksHref = SIM_DATA_CLOCKS_HREF }: { clocksHref?: string }) {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const sync = () => setPhone(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>("a[href], button");
    first?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>("a[href], button")];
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
      const target = event.target;
      if (!(target instanceof Node)) return;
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

  return (
    <div className="sim-data">
      <button
        ref={buttonRef}
        type="button"
        className="sim-box"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? titleId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        Simulated data
      </button>
      {open ? (
        <>
          {phone ? (
            <button type="button" className="drawer-backdrop" aria-label="Close simulated data" onClick={() => setOpen(false)} />
          ) : null}
          <div
            ref={panelRef}
            id={titleId}
            className={phone ? "sim-sheet" : "sim-popover"}
            role="dialog"
            aria-modal={phone}
            aria-labelledby={`${titleId}-title`}
          >
            <p id={`${titleId}-title`} className="sim-popover-title">
              Simulated data
            </p>
            {SIM_DATA_LINES.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <a href={clocksHref} onClick={() => setOpen(false)}>
              How the rules were checked
            </a>
          </div>
        </>
      ) : null}
    </div>
  );
}
