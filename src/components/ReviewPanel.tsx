import { useState } from "react";

import {
  playIntroTestTone,
  type IntroAudioStatus,
} from "../audio/createIntroSoundscape";
import type { IntroPlaybackStatus, IntroSpeed } from "./IntroScreen";
import { mockupContent } from "../content/mockupContent";
import { publicAsset } from "../lib/publicAsset";
import type { MockupState, ScreenId, Wq01Pair } from "../state/mockupState";

interface ReviewPanelProps {
  state: MockupState;
  viewport: { width: number; height: number };
  onNavigate: (screen: ScreenId) => void;
  onIntroReplay: () => void;
  onPairChange: (pair: Wq01Pair) => void;
  introMuted: boolean;
  introVolume: number;
  introAudioStatus: IntroAudioStatus;
  introSpeed: IntroSpeed;
  introStatus: IntroPlaybackStatus;
  onIntroMutedChange: (muted: boolean) => void;
  onIntroVolumeChange: (volume: number) => void;
  onIntroSpeedChange: (speed: IntroSpeed) => void;
  onReset: () => void;
}

const screenLinks: Array<{ id: ScreenId; label: string }> = [
  { id: "intro", label: "Intro" },
  { id: "wq01", label: "WQ-01" },
  { id: "wq02", label: "WQ-02" },
  { id: "wq03", label: "WQ-03" },
  { id: "wq04", label: "WQ-04" },
  { id: "wq05", label: "WQ-05" },
  { id: "email", label: "Email" },
  { id: "completion", label: "Completion" },
];

export function ReviewPanel({
  state,
  viewport,
  onNavigate,
  onIntroReplay,
  onPairChange,
  introMuted,
  introVolume,
  introAudioStatus,
  introSpeed,
  introStatus,
  onIntroMutedChange,
  onIntroVolumeChange,
  onIntroSpeedChange,
  onReset,
}: ReviewPanelProps) {
  const [isOpen, setIsOpen] = useState(() => window.innerWidth >= 1100);
  const [testSound, setTestSound] = useState<{
    state: "idle" | "playing" | "success" | "failed";
    message: string;
  }>({ state: "idle", message: "" });

  const runTestSound = () => {
    if (testSound.state === "playing") return;
    setTestSound({ state: "playing", message: "Playing 528 Hz test tone…" });
    void playIntroTestTone().then((result) => {
      setTestSound({
        state: result.ok ? "success" : "failed",
        message: result.message,
      });
    });
  };

  return (
    <aside className={`review-panel ${isOpen ? "is-open" : ""}`} aria-label="Mockup review tools">
      <button
        type="button"
        className="review-panel__toggle"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
      >
        {isOpen ? "CLOSE REVIEW" : "OPEN REVIEW"}
      </button>

      {isOpen ? (
        <div className="review-panel__body">
          <div className="review-panel__heading">
            <p className="micro-label">REVIEW MODE</p>
            <strong>{viewport.width} × {viewport.height}</strong>
          </div>

          <div className="review-section">
            <p className="review-section__title">Screens</p>
            <div className="review-links">
              {screenLinks.map((screen) => (
                <button
                  type="button"
                  key={screen.id}
                  className={state.currentScreen === screen.id ? "is-current" : ""}
                  onClick={() => screen.id === "intro" ? onIntroReplay() : onNavigate(screen.id)}
                >
                  {screen.label}
                </button>
              ))}
            </div>
          </div>

          <div className="review-section review-intro-controls">
            <p className="review-section__title">Intro timeline</p>
            <div className="review-intro-controls__row">
              <button
                type="button"
                onClick={() => onIntroMutedChange(!introMuted)}
                aria-pressed={!introMuted}
              >
                {introMuted ? mockupContent.intro.sound : mockupContent.intro.mute}
              </button>
              <button type="button" onClick={onIntroReplay}>REPLAY INTRO</button>
            </div>
            <div className="review-speed" aria-label="Intro timeline speed">
              {([1, 2, 4] as const).map((speed) => (
                <button
                  type="button"
                  key={speed}
                  className={introSpeed === speed ? "is-current" : ""}
                  onClick={() => onIntroSpeedChange(speed)}
                  aria-pressed={introSpeed === speed}
                >
                  {speed}×
                </button>
              ))}
            </div>
            <output className="review-intro-status">
              <span>{introStatus.phase}</span>
              <span>
                {introStatus.elapsedSeconds.toFixed(1)} / {introStatus.durationSeconds.toFixed(0)} s
                {introStatus.reducedMotion ? " · reduced" : ""}
              </span>
            </output>
            <div className="review-audio-diagnostics" aria-label="Intro audio diagnostics">
              <dl>
                <div><dt>Engine</dt><dd>{introAudioStatus.engineState}</dd></div>
                <div><dt>Playback</dt><dd>{introAudioStatus.playbackState}</dd></div>
                <div><dt>Effective</dt><dd>{introAudioStatus.effectiveVolume}%</dd></div>
                <div><dt>Ready state</dt><dd>{introAudioStatus.readyState}</dd></div>
                <div><dt>Position</dt><dd>{introAudioStatus.currentTime.toFixed(1)} s</dd></div>
                <div>
                  <dt>Duration</dt>
                  <dd>{introAudioStatus.duration?.toFixed(1) ?? "pending"}</dd>
                </div>
              </dl>
              <label className="review-volume-control">
                <span>Review volume</span>
                <output>{Math.round(introVolume * 100)}%</output>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={introVolume}
                  onChange={(event) => onIntroVolumeChange(Number(event.target.value))}
                />
              </label>
              <button
                type="button"
                className="review-test-sound"
                onClick={runTestSound}
                disabled={testSound.state === "playing"}
              >
                TEST SOUND
              </button>
              {testSound.message ? (
                <output
                  className={`review-test-sound__result is-${testSound.state}`}
                  aria-live="polite"
                >
                  {testSound.message}
                </output>
              ) : null}
              {introAudioStatus.error ? (
                <p className="review-audio-error">{introAudioStatus.error}</p>
              ) : null}
            </div>
          </div>

          <fieldset className="review-section review-pair-switch">
            <legend>WQ-01 image pair</legend>
            <label>
              <input
                type="radio"
                name="review-pair"
                checked={state.selectedWq01Pair === "primary"}
                onChange={() => onPairChange("primary")}
              />
              Primary: rock + woven
            </label>
            <label>
              <input
                type="radio"
                name="review-pair"
                checked={state.selectedWq01Pair === "alternative"}
                onChange={() => onPairChange("alternative")}
              />
              Alternative: hands
            </label>
          </fieldset>

          <div className="review-section">
            <p className="review-section__title">Atmosphere reference</p>
            <img
              src={publicAsset("mockup-assets/app-ui-moodboard-preview.webp")}
              alt="Project Owner-provided application UI moodboard preview"
              className="review-moodboard"
            />
          </div>

          <div className="review-section">
            <p className="review-section__title">State inspector</p>
            <dl className="state-inspector">
              <div><dt>Step</dt><dd>{state.currentScreen}</dd></div>
              <div><dt>Intro done</dt><dd>{state.introCompleted ? "yes" : "no"}</dd></div>
              <div><dt>Completed</dt><dd>{state.completedQuestIds.join(", ") || "none"}</dd></div>
              <div><dt>Pair</dt><dd>{state.selectedWq01Pair}</dd></div>
              <div><dt>Interpretation</dt><dd>{state.wq02Interpretation ?? "none"}</dd></div>
              <div><dt>Connection</dt><dd>{state.wq05ConnectionChoice ?? "none"}</dd></div>
              <div><dt>Email step</dt><dd>{state.emailMockStatus}</dd></div>
            </dl>
          </div>

          <button type="button" className="button button--quiet review-reset" onClick={onReset}>
            RESET MOCKUP
          </button>
        </div>
      ) : null}
    </aside>
  );
}
