import { ThemeToggle } from "./theme-toggle";
import { CASE_PATH } from "../src/ui/routes";

export default function StoryPlaceholder() {
  return (
    <main className="screen story-placeholder">
      <header className="topbar">
        <p className="brand">Clearloop</p>
        <div className="topbar-meta">
          <span className="sim-box">Simulated data</span>
          <ThemeToggle />
        </div>
      </header>
      <h1>Every approval is a relay.</h1>
      <p className="hero-explain">
        Clearloop follows one health insurance case across the patient, the clinic, the insurer and the regulator, and
        tells you whose turn it is.
      </p>
      <p>
        <a className="role-link primary-link" href={CASE_PATH}>
          See the live case
        </a>
      </p>
      <footer className="site-footer">Simulated data. Rules from PD-05-2025 are unverified.</footer>
    </main>
  );
}
