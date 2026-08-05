import { useEffect, useMemo, useState } from "react";
import type { DragEvent, FormEvent } from "react";

import {
  createInitialIntroAudioStatus,
  type IntroAudioStatus,
} from "../audio/createIntroSoundscape";
import { ChoiceButton } from "../components/ChoiceButton";
import { INTRO_DURATION_SECONDS, IntroScreen } from "../components/IntroScreen";
import type { IntroPlaybackStatus, IntroSpeed } from "../components/IntroScreen";
import { QuestLayout } from "../components/QuestLayout";
import { ReviewPanel } from "../components/ReviewPanel";
import { mockupContent } from "../content/mockupContent";
import { useViewportSize } from "../hooks/useViewportSize";
import { publicAsset } from "../lib/publicAsset";
import {
  clearMockupState,
  defaultMockupState,
  persistMockupState,
  readMockupState,
} from "../state/mockupState";
import type {
  MockupState,
  QuestId,
  ScreenId,
  Wq01Pair,
  Wq05Choice,
} from "../state/mockupState";

const previousScreens: Partial<Record<ScreenId, ScreenId>> = {
  wq02: "wq01",
  wq03: "wq02",
  wq04: "wq03",
  wq05: "wq04",
  email: "wq05",
  completion: "wq05",
};

const isDefaultState = (state: MockupState) =>
  state.currentScreen === defaultMockupState.currentScreen &&
  state.introCompleted === defaultMockupState.introCompleted &&
  state.completedQuestIds.length === 0 &&
  state.selectedWq01Pair === defaultMockupState.selectedWq01Pair &&
  state.wq02Interpretation === null &&
  state.wq05ConnectionChoice === null &&
  state.emailMockStatus === defaultMockupState.emailMockStatus;

export default function App() {
  const [state, setState] = useState<MockupState>(readMockupState);
  const [introMuted, setIntroMuted] = useState(false);
  const [introVolume, setIntroVolume] = useState(1);
  const [introSpeed, setIntroSpeed] = useState<IntroSpeed>(1);
  const [introReplayKey, setIntroReplayKey] = useState(0);
  const [introStatus, setIntroStatus] = useState<IntroPlaybackStatus>({
    phase: "sealed",
    elapsedSeconds: 0,
    durationSeconds: INTRO_DURATION_SECONDS,
    reducedMotion: false,
  });
  const [introAudioStatus, setIntroAudioStatus] = useState<IntroAudioStatus>(
    () => createInitialIntroAudioStatus(false, 1),
  );
  const viewport = useViewportSize();
  const reviewMode = useMemo(
    () => new URLSearchParams(window.location.search).get("review") === "1",
    [],
  );

  useEffect(() => {
    if (isDefaultState(state)) {
      clearMockupState();
    } else {
      persistMockupState(state);
    }
  }, [state]);

  const navigate = (screen: ScreenId) => {
    setState((current) => ({ ...current, currentScreen: screen }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    const previous = previousScreens[state.currentScreen];
    if (previous) navigate(previous);
  };

  const completeQuest = (questId: QuestId, nextScreen: ScreenId) => {
    setState((current) => ({
      ...current,
      completedQuestIds: current.completedQuestIds.includes(questId)
        ? current.completedQuestIds
        : [...current.completedQuestIds, questId],
      currentScreen: nextScreen,
    }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const reset = () => {
    clearMockupState();
    setState({ ...defaultMockupState });
    setIntroMuted(false);
    setIntroVolume(1);
    setIntroSpeed(1);
    setIntroAudioStatus(createInitialIntroAudioStatus(false, 1));
    setIntroReplayKey((current) => current + 1);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const replayIntro = () => {
    setIntroReplayKey((current) => current + 1);
    setState((current) => ({ ...current, currentScreen: "intro" }));
    setIntroVolume(1);
    setIntroAudioStatus(createInitialIntroAudioStatus(introMuted, 1));
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const updateIntroMuted = (muted: boolean) => {
    setIntroMuted(muted);
    setIntroAudioStatus((current) => ({
      ...current,
      muted,
      effectiveVolume: muted ? 0 : Math.round(current.volume * 100),
      playbackState:
        current.playbackState === "stopped"
          ? "stopped"
          : muted ? "muted" : "playing",
    }));
  };

  const updateIntroVolume = (volume: number) => {
    setIntroVolume(volume);
    setIntroAudioStatus((current) => ({
      ...current,
      volume,
      effectiveVolume: current.muted ? 0 : Math.round(volume * 100),
    }));
  };

  const setWq01Pair = (pair: Wq01Pair) => {
    setState((current) => ({ ...current, selectedWq01Pair: pair }));
  };

  let screen;
  switch (state.currentScreen) {
    case "intro":
      screen = (
        <IntroScreen
          key={introReplayKey}
          muted={introMuted}
          speed={introSpeed}
          volume={introVolume}
          onMutedChange={updateIntroMuted}
          onAudioStatusChange={setIntroAudioStatus}
          onStatusChange={setIntroStatus}
          onComplete={() => {
            setState((current) => ({
              ...current,
              introCompleted: true,
              currentScreen: "wq01",
            }));
            window.scrollTo({ top: 0, behavior: "auto" });
          }}
        />
      );
      break;
    case "wq01":
      screen = (
        <Wq01Screen
          pair={state.selectedWq01Pair}
          previouslyCompleted={state.completedQuestIds.includes("WQ-01")}
          onContinue={() => completeQuest("WQ-01", "wq02")}
        />
      );
      break;
    case "wq02":
      screen = (
        <Wq02Screen
          interpretation={state.wq02Interpretation}
          onInterpretation={(interpretation) =>
            setState((current) => ({ ...current, wq02Interpretation: interpretation }))
          }
          onBack={goBack}
          onContinue={() => completeQuest("WQ-02", "wq03")}
        />
      );
      break;
    case "wq03":
      screen = (
        <Wq03Screen
          previouslyCompleted={state.completedQuestIds.includes("WQ-03")}
          onBack={goBack}
          onContinue={() => completeQuest("WQ-03", "wq04")}
        />
      );
      break;
    case "wq04":
      screen = (
        <Wq04Screen
          previouslyCompleted={state.completedQuestIds.includes("WQ-04")}
          onBack={goBack}
          onContinue={() => completeQuest("WQ-04", "wq05")}
        />
      );
      break;
    case "wq05":
      screen = (
        <Wq05Screen
          selectedChoice={state.wq05ConnectionChoice}
          onChoice={(choice) =>
            setState((current) => ({ ...current, wq05ConnectionChoice: choice }))
          }
          onBack={goBack}
          onContinue={(choice) => {
            setState((current) => ({
              ...current,
              completedQuestIds: current.completedQuestIds.includes("WQ-05")
                ? current.completedQuestIds
                : [...current.completedQuestIds, "WQ-05"],
              currentScreen: choice === "open" ? "email" : "completion",
              emailMockStatus: choice === "open" ? "not-started" : "skipped",
            }));
          }}
        />
      );
      break;
    case "email":
      screen = (
        <EmailScreen
          onBack={goBack}
          onComplete={(status) =>
            setState((current) => ({
              ...current,
              currentScreen: "completion",
              emailMockStatus: status,
            }))
          }
        />
      );
      break;
    case "completion":
      screen = (
        <CompletionScreen
          reviewMode={reviewMode}
          onReview={() => navigate("wq01")}
          onReset={reset}
        />
      );
      break;
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div
        className="grain"
        aria-hidden="true"
        style={{
          backgroundImage: `url("${publicAsset("mockup-assets/signal-noise.webp")}")`,
        }}
      />
      <div id="main-content" tabIndex={-1}>{screen}</div>
      {reviewMode ? (
        <ReviewPanel
          state={state}
          viewport={viewport}
          onNavigate={navigate}
          onIntroReplay={replayIntro}
          onPairChange={setWq01Pair}
          introMuted={introMuted}
          introVolume={introVolume}
          introAudioStatus={introAudioStatus}
          introSpeed={introSpeed}
          introStatus={introStatus}
          onIntroMutedChange={updateIntroMuted}
          onIntroVolumeChange={updateIntroVolume}
          onIntroSpeedChange={setIntroSpeed}
          onReset={reset}
        />
      ) : null}
    </div>
  );
}

interface Wq01ScreenProps {
  pair: Wq01Pair;
  previouslyCompleted: boolean;
  onContinue: () => void;
}

function Wq01Screen({ pair, previouslyCompleted, onContinue }: Wq01ScreenProps) {
  const { wq01 } = mockupContent;
  const [selection, setSelection] = useState<string | null>(null);
  const resolved = previouslyCompleted || selection === wq01.correctAnswer;
  const assets = pair === "primary"
    ? [
        publicAsset("mockup-assets/wq01-rock-labyrinth.webp"),
        publicAsset("mockup-assets/wq01-woven-labyrinth.webp"),
      ]
    : [
        publicAsset("mockup-assets/wq01-hand-a.webp"),
        publicAsset("mockup-assets/wq01-hand-b.webp"),
      ];
  const recordLabels = pair === "primary" ? wq01.primaryRecords : wq01.alternativeRecords;

  return (
    <div className="flow-screen first-signal-screen">
      <header className="first-signal-topbar">
        <p className="first-signal-identity">{wq01.identity}</p>
        <p className="flow-topbar__count" aria-label="Signal 1 of 5">01 / 05</p>
      </header>

      <main className="first-signal-main">
        <section className="first-signal-heading" aria-labelledby="quest-1-title">
          <div className="first-signal-meta">
            <p className="eyebrow">{wq01.label}</p>
            <p>{wq01.source}</p>
          </div>
          <h1 id="quest-1-title">{wq01.title}</h1>
          <p className="first-signal-instruction">{wq01.instruction}</p>
        </section>

        <section className="first-signal-workspace" aria-label="Signal records and answer options">
          <div className="record-pair">
            {assets.map((src, index) => (
              <figure className="record-card" key={src}>
                <img
                  src={src}
                  alt={pair === "primary"
                    ? index === 0
                      ? "Reference image showing a labyrinth form on a rock surface"
                      : "Reference image showing a labyrinth form in woven material"
                    : "Reference image showing hand-shaped marks on a rock surface"}
                />
                <figcaption>RECORD {index === 0 ? "A" : "B"} // {recordLabels[index]}</figcaption>
              </figure>
            ))}
          </div>
          <p className="reference-notice">{mockupContent.ui.referenceNotice}</p>

          <div className="choice-list choice-list--two-column">
            {wq01.options.map((option, index) => (
              <ChoiceButton
                key={option}
                indexLabel={String.fromCharCode(65 + index)}
                selected={selection === option || (previouslyCompleted && option === wq01.correctAnswer)}
                onClick={() => setSelection(option)}
              >
                {option}
              </ChoiceButton>
            ))}
          </div>

          <div className="feedback" aria-live="polite">
            {resolved ? (
              <div className="feedback__success">
                {wq01.success.map((line) => <p key={line}>{line}</p>)}
              </div>
            ) : selection ? <p>{wq01.retry}</p> : null}
          </div>
        </section>
      </main>

      <footer className="flow-footer first-signal-footer">
        <div
          className="progress-track"
          role="progressbar"
          aria-label={mockupContent.ui.signalProgress}
          aria-valuemin={1}
          aria-valuemax={5}
          aria-valuenow={1}
        >
          {Array.from({ length: 5 }, (_, index) => (
            <span
              key={index}
              className={`progress-track__segment ${index === 0 ? "is-active" : ""}`}
            />
          ))}
        </div>
        {resolved ? (
          <button type="button" className="button button--primary" onClick={onContinue}>
            {mockupContent.ui.continue}
          </button>
        ) : null}
      </footer>
    </div>
  );
}

interface Wq02ScreenProps {
  interpretation: string | null;
  onInterpretation: (interpretation: string) => void;
  onBack: () => void;
  onContinue: () => void;
}

function Wq02Screen({ interpretation, onInterpretation, onBack, onContinue }: Wq02ScreenProps) {
  const { wq02 } = mockupContent;
  return (
    <QuestLayout
      questNumber={2}
      label={wq02.label}
      title={wq02.title}
      intro={<p>{wq02.setup}</p>}
      objective={wq02.prompt}
      onBack={onBack}
      workspaceClassName="quest-workspace--medallion"
      footer={interpretation ? (
        <button type="button" className="button button--primary" onClick={onContinue}>
          {mockupContent.ui.continue}
        </button>
      ) : null}
    >
      <figure className="medallion-stage">
        <img
          src={publicAsset("mockup-assets/prototype-medallion.webp")}
          alt="Prototype reference image of a circular medallion bearing a labyrinth form"
        />
        <figcaption>{wq02.objectLabel}</figcaption>
      </figure>
      <p className="reference-notice">{mockupContent.ui.referenceNotice}</p>
      <div className="choice-list choice-list--two-column">
        {wq02.options.map((option, index) => (
          <ChoiceButton
            key={option}
            indexLabel={String(index + 1).padStart(2, "0")}
            selected={interpretation === option}
            onClick={() => onInterpretation(option)}
          >
            {option}
          </ChoiceButton>
        ))}
      </div>
      <div className="feedback" aria-live="polite">
        {interpretation ? (
          <div className="feedback__success">
            {wq02.success.map((line) => <p key={line}>{line}</p>)}
          </div>
        ) : null}
      </div>
    </QuestLayout>
  );
}

function Wq03Screen({
  previouslyCompleted,
  onBack,
  onContinue,
}: {
  previouslyCompleted: boolean;
  onBack: () => void;
  onContinue: () => void;
}) {
  const { wq03 } = mockupContent;
  const [selection, setSelection] = useState<string | null>(
    previouslyCompleted ? wq03.supportedAnswer : null,
  );
  const supported = selection === wq03.supportedAnswer;

  return (
    <QuestLayout
      questNumber={3}
      label={wq03.label}
      title={wq03.title}
      intro={wq03.setup.map((line) => <p key={line}>{line}</p>)}
      objective={wq03.objective}
      onBack={onBack}
      footer={supported ? (
        <button type="button" className="button button--primary" onClick={onContinue}>
          {mockupContent.ui.continue}
        </button>
      ) : null}
    >
      <p className="exercise-notice">{wq03.exerciseNotice}</p>
      <section className="evidence-panel" aria-labelledby="evidence-label">
        <p className="micro-label" id="evidence-label">{wq03.evidenceLabel}</p>
        <ol>
          {wq03.evidence.map((item) => <li key={item}>{item}</li>)}
        </ol>
      </section>
      <div className="claim-grid">
        <ChoiceButton
          indexLabel="CLAIM A"
          selected={selection === "claim-a"}
          onClick={() => setSelection("claim-a")}
        >
          {wq03.claimA}
        </ChoiceButton>
        <ChoiceButton
          indexLabel="CLAIM B"
          selected={selection === "claim-b"}
          onClick={() => setSelection("claim-b")}
        >
          {wq03.claimB}
        </ChoiceButton>
      </div>
      <div className="feedback" aria-live="polite">
        {supported ? (
          <div className="feedback__success">
            {wq03.success.map((line) => <p key={line}>{line}</p>)}
          </div>
        ) : selection ? <p>{wq03.unsupported}</p> : null}
      </div>
    </QuestLayout>
  );
}

function Wq04Screen({
  previouslyCompleted,
  onBack,
  onContinue,
}: {
  previouslyCompleted: boolean;
  onBack: () => void;
  onContinue: () => void;
}) {
  const { wq04 } = mockupContent;
  const [order, setOrder] = useState<number[]>(
    previouslyCompleted ? [0, 1, 2, 3] : [2, 0, 3, 1],
  );
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [attempted, setAttempted] = useState(previouslyCompleted);
  const restored = order.every((fragmentIndex, index) => fragmentIndex === index);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    setOrder((current) => {
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    setAttempted(false);
  };

  const onDrop = (event: DragEvent<HTMLLIElement>, targetIndex: number) => {
    event.preventDefault();
    if (draggedIndex !== null) move(draggedIndex, targetIndex);
    setDraggedIndex(null);
  };

  return (
    <QuestLayout
      questNumber={4}
      label={wq04.label}
      title={wq04.title}
      intro={<p className="broken-signal">{wq04.brokenSignal}</p>}
      objective={wq04.instruction}
      onBack={onBack}
      footer={restored && attempted ? (
        <button type="button" className="button button--primary" onClick={onContinue}>
          {mockupContent.ui.continue}
        </button>
      ) : null}
    >
      <p className="operation-hint">{wq04.operationHint}</p>
      <ol className="fragment-list" aria-label="Reorderable signal fragments">
        {order.map((fragmentIndex, position) => (
          <li
            key={fragmentIndex}
            className="fragment-card"
            draggable
            onDragStart={(event) => {
              setDraggedIndex(position);
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => onDrop(event, position)}
          >
            <span className="fragment-card__position">{String(position + 1).padStart(2, "0")}</span>
            <span className="fragment-card__text">{wq04.fragments[fragmentIndex]}</span>
            <span className="fragment-card__controls">
              <button
                type="button"
                onClick={() => move(position, position - 1)}
                disabled={position === 0}
                aria-label={`${wq04.moveUp}: ${wq04.fragments[fragmentIndex]}`}
              >
                {wq04.moveUp}
              </button>
              <button
                type="button"
                onClick={() => move(position, position + 1)}
                disabled={position === order.length - 1}
                aria-label={`${wq04.moveDown}: ${wq04.fragments[fragmentIndex]}`}
              >
                {wq04.moveDown}
              </button>
            </span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="button button--secondary restore-button"
        onClick={() => setAttempted(true)}
      >
        {wq04.restoreAction}
      </button>
      <div className="feedback" aria-live="polite">
        {attempted && restored ? (
          <>
            <div className="feedback__success">
              {wq04.success.map((line) => <p key={line}>{line}</p>)}
            </div>
            <blockquote className="interruption">
              <p className="micro-label">{wq04.brokenKeeperLabel}</p>
              {wq04.interruption.map((line) => <p key={line}>{line}</p>)}
            </blockquote>
          </>
        ) : attempted ? <p>{wq04.unresolved}</p> : null}
      </div>
    </QuestLayout>
  );
}

function Wq05Screen({
  selectedChoice,
  onChoice,
  onBack,
  onContinue,
}: {
  selectedChoice: Wq05Choice | null;
  onChoice: (choice: Wq05Choice) => void;
  onBack: () => void;
  onContinue: (choice: Wq05Choice) => void;
}) {
  const { wq05 } = mockupContent;
  return (
    <QuestLayout
      questNumber={5}
      label={wq05.label}
      title={wq05.title}
      speaker={wq05.speaker}
      intro={wq05.setup.map((line) => <p key={line}>{line}</p>)}
      objective={wq05.objective}
      onBack={onBack}
      workspaceClassName="quest-workspace--choice"
      footer={selectedChoice ? (
        <button
          type="button"
          className="button button--primary"
          onClick={() => onContinue(selectedChoice)}
        >
          {mockupContent.ui.continue}
        </button>
      ) : null}
    >
      <div className="commitment-choices">
        <ChoiceButton selected={selectedChoice === "open"} onClick={() => onChoice("open")}>
          {wq05.keepOpen}
        </ChoiceButton>
        <ChoiceButton selected={selectedChoice === "close"} onClick={() => onChoice("close")}>
          {wq05.close}
        </ChoiceButton>
      </div>
      <div className="feedback feedback--large" aria-live="polite">
        {selectedChoice === "open" ? (
          <div className="feedback__success"><p>{wq05.keepOpenResult}</p></div>
        ) : selectedChoice === "close" ? (
          <div className="feedback__success">
            {wq05.closeResult.map((line) => <p key={line}>{line}</p>)}
          </div>
        ) : null}
      </div>
    </QuestLayout>
  );
}

function EmailScreen({
  onBack,
  onComplete,
}: {
  onBack: () => void;
  onComplete: (status: "submitted" | "skipped") => void;
}) {
  const { email } = mockupContent;
  const [emailValue, setEmailValue] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue.trim());
    if (!validEmail) {
      setError(email.invalid);
      return;
    }

    setEmailValue("");
    setMarketingConsent(false);
    setError(null);
    onComplete("submitted");
  };

  const skip = () => {
    setEmailValue("");
    setMarketingConsent(false);
    setError(null);
    onComplete("skipped");
  };

  return (
    <main className="transition-screen">
      <header className="flow-topbar transition-screen__topbar">
        <button type="button" className="text-button" onClick={onBack}>
          {mockupContent.ui.back}
        </button>
        <p className="flow-topbar__marker">{mockupContent.ui.draftMarker}</p>
        <span />
      </header>
      <div className="transition-card">
        <p className="eyebrow">{email.eyebrow}</p>
        <h1>{email.title}</h1>
        <p className="transition-card__prompt">{email.prompt}</p>

        <form className="email-form" onSubmit={submit} noValidate>
          <label htmlFor="mock-email">{email.emailLabel}</label>
          <input
            id="mock-email"
            name="mock-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={emailValue}
            onChange={(event) => {
              setEmailValue(event.target.value);
              setError(null);
            }}
            aria-describedby="email-notice email-error"
          />
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={marketingConsent}
              onChange={(event) => setMarketingConsent(event.target.checked)}
            />
            <span>{email.consentLabel}</span>
          </label>
          <p className="mockup-notice" id="email-notice">{email.notice}</p>
          <p className="field-error" id="email-error" aria-live="polite">{error}</p>
          <button type="submit" className="button button--primary">{email.submit}</button>
          <button type="button" className="button button--quiet" onClick={skip}>{email.skip}</button>
        </form>
      </div>
    </main>
  );
}

function CompletionScreen({
  reviewMode,
  onReview,
  onReset,
}: {
  reviewMode: boolean;
  onReview: () => void;
  onReset: () => void;
}) {
  const { completion } = mockupContent;
  return (
    <main className="completion-screen">
      <div className="completion-screen__content">
        <p className="eyebrow">{completion.eyebrow}</p>
        <h1>{completion.title}</h1>
        <p className="completion-screen__body">{completion.body}</p>
        <div className="prototype-code" aria-label={`${completion.codeLabel}: ${completion.code}`}>
          <span>{completion.codeLabel}</span>
          <strong>{completion.code}</strong>
        </div>
        <div className="completion-screen__notices">
          <p>{completion.codeNotice}</p>
          <p>{completion.continuityNotice}</p>
        </div>
        <div className="completion-actions">
          <button type="button" className="button button--primary" onClick={onReview}>
            {completion.reviewAction}
          </button>
          {reviewMode ? (
            <button type="button" className="button button--quiet" onClick={onReset}>
              {completion.resetAction}
            </button>
          ) : null}
        </div>
      </div>
    </main>
  );
}
