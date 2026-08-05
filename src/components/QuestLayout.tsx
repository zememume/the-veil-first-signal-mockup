import type { ReactNode } from "react";

import { mockupContent } from "../content/mockupContent";

interface QuestLayoutProps {
  questNumber: number;
  label: string;
  title: string;
  speaker?: string;
  intro: ReactNode;
  objective?: string;
  onBack: () => void;
  children: ReactNode;
  footer?: ReactNode;
  workspaceClassName?: string;
}

export function QuestLayout({
  questNumber,
  label,
  title,
  speaker,
  intro,
  objective,
  onBack,
  children,
  footer,
  workspaceClassName = "",
}: QuestLayoutProps) {
  return (
    <div className="flow-screen flow-screen--quest">
      <header className="flow-topbar">
        <button type="button" className="text-button" onClick={onBack}>
          {mockupContent.ui.back}
        </button>
        <p className="flow-topbar__marker">{mockupContent.ui.draftMarker}</p>
        <p className="flow-topbar__count" aria-label={`Signal ${questNumber} of 5`}>
          {String(questNumber).padStart(2, "0")} / 05
        </p>
      </header>

      <main className="quest-grid">
        <section className="quest-copy" aria-labelledby={`quest-${questNumber}-title`}>
          <p className="eyebrow">{label}</p>
          <h1 id={`quest-${questNumber}-title`}>{title}</h1>
          {speaker ? <p className="speaker-label">{speaker}</p> : null}
          <div className="quest-intro">{intro}</div>
          {objective ? (
            <div className="objective-block">
              <p className="micro-label">OBJECTIVE</p>
              <p>{objective}</p>
            </div>
          ) : null}
        </section>

        <section className={`quest-workspace ${workspaceClassName}`.trim()}>
          {children}
        </section>
      </main>

      <footer className="flow-footer">
        <div
          className="progress-track"
          role="progressbar"
          aria-label={mockupContent.ui.signalProgress}
          aria-valuemin={1}
          aria-valuemax={5}
          aria-valuenow={questNumber}
        >
          {Array.from({ length: 5 }, (_, index) => (
            <span
              key={index}
              className={`progress-track__segment ${index < questNumber ? "is-active" : ""}`}
            />
          ))}
        </div>
        {footer}
      </footer>
    </div>
  );
}
