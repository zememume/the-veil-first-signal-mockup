import { useEffect, useMemo, useRef, useState } from "react";

import {
  createInitialIntroAudioStatus,
  createIntroSoundscape,
  type IntroAudioStatus,
  type IntroSoundscapeController,
} from "../audio/createIntroSoundscape";
import { mockupContent } from "../content/mockupContent";
import { publicAsset } from "../lib/publicAsset";

export type IntroSpeed = 1 | 2 | 4;
export type IntroPhase =
  | "sealed"
  | "release"
  | "warning-one"
  | "warning-pause"
  | "warning-two"
  | "transition"
  | "record"
  | "quiet"
  | "noticed"
  | "decision"
  | "decision-pause"
  | "question-one"
  | "question-two"
  | "ready";

type IntroAtmospherePhase =
  | "sealed"
  | "awakening"
  | "warning"
  | "message"
  | "stone"
  | "fragments"
  | "narrative"
  | "pre-noticed"
  | "noticed"
  | "decision"
  | "question-one"
  | "question-two"
  | "follow";

export interface IntroPlaybackStatus {
  phase: IntroPhase;
  elapsedSeconds: number;
  durationSeconds: number;
  reducedMotion: boolean;
}

interface IntroScreenProps {
  muted: boolean;
  speed: IntroSpeed;
  volume: number;
  onMutedChange: (muted: boolean) => void;
  onComplete: () => void;
  onAudioStatusChange: (status: IntroAudioStatus) => void;
  onStatusChange: (status: IntroPlaybackStatus) => void;
}

export const INTRO_DURATION_SECONDS = 80;
const GATE_DISSOLVE_SECONDS = 3.6;
const WARNING_ONE_FADE_IN_START = 3.8;
const WARNING_ONE_FULL_START = 4.9;
const WARNING_ONE_FULL_END = 9.4;
const WARNING_ONE_FADE_OUT_END = 10.8;
const WARNING_TWO_FADE_IN_START = 11.5;
const WARNING_TWO_FULL_START = 12.4;
const WARNING_TWO_FULL_END = 15.2;
const WARNING_TWO_FADE_OUT_END = 16.4;
const CRAWL_START_SECONDS = 18;
const CRAWL_END_SECONDS = 57;
const QUIET_START_SECONDS = 58;
const NOTICED_START_SECONDS = 61;
const DECISION_START_SECONDS = 64;
const DECISION_FULL_START = 64.8;
const DECISION_FULL_END = 66.1;
const DECISION_FADE_END = 67.8;
const QUESTION_ONE_FADE_START = 69.3;
const QUESTION_ONE_FULL_START = 70.5;
const QUESTION_ONE_FULL_END = 74;
const QUESTION_ONE_DIM_END = 75.2;
const QUESTION_TWO_FADE_START = 74.8;
const QUESTION_TWO_FULL_START = 76;
const BUTTON_FADE_START = 77.6;
const BUTTON_FULL_START = 79;

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));

function getPhase(activated: boolean, elapsedSeconds: number): IntroPhase {
  if (!activated) return "sealed";
  if (elapsedSeconds < WARNING_ONE_FADE_IN_START) return "release";
  if (elapsedSeconds < WARNING_ONE_FADE_OUT_END) return "warning-one";
  if (elapsedSeconds < WARNING_TWO_FADE_IN_START) return "warning-pause";
  if (elapsedSeconds < WARNING_TWO_FADE_OUT_END) return "warning-two";
  if (elapsedSeconds < CRAWL_START_SECONDS) return "transition";
  if (elapsedSeconds < QUIET_START_SECONDS) return "record";
  if (elapsedSeconds < NOTICED_START_SECONDS) return "quiet";
  if (elapsedSeconds < DECISION_START_SECONDS) return "noticed";
  if (elapsedSeconds < DECISION_FADE_END) return "decision";
  if (elapsedSeconds < QUESTION_ONE_FADE_START) return "decision-pause";
  if (elapsedSeconds < QUESTION_TWO_FADE_START) return "question-one";
  if (elapsedSeconds < BUTTON_FULL_START) return "question-two";
  return "ready";
}

function getAtmospherePhase(
  activated: boolean,
  elapsedSeconds: number,
): IntroAtmospherePhase {
  if (!activated) return "sealed";
  if (elapsedSeconds < GATE_DISSOLVE_SECONDS) return "awakening";
  if (elapsedSeconds < CRAWL_START_SECONDS) return "warning";
  if (elapsedSeconds < 23) return "message";
  if (elapsedSeconds < 37) return "stone";
  if (elapsedSeconds < 52) return "fragments";
  if (elapsedSeconds < QUIET_START_SECONDS) return "narrative";
  if (elapsedSeconds < NOTICED_START_SECONDS) return "pre-noticed";
  if (elapsedSeconds < DECISION_START_SECONDS) return "noticed";
  if (elapsedSeconds < QUESTION_ONE_FADE_START) return "decision";
  if (elapsedSeconds < QUESTION_TWO_FADE_START) return "question-one";
  if (elapsedSeconds < BUTTON_FADE_START) return "question-two";
  return "follow";
}

function getDissolveOpacity(
  elapsedSeconds: number,
  fadeInStart: number,
  fullStart: number,
  fullEnd: number,
  fadeOutEnd: number,
) {
  if (elapsedSeconds < fadeInStart || elapsedSeconds >= fadeOutEnd) return 0;
  if (elapsedSeconds < fullStart) {
    return (elapsedSeconds - fadeInStart) / (fullStart - fadeInStart);
  }
  if (elapsedSeconds <= fullEnd) return 1;
  return 1 - (elapsedSeconds - fullEnd) / (fadeOutEnd - fullEnd);
}

function usePrefersReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return reducedMotion;
}

function IntroLines({ lines }: { lines: readonly string[] }) {
  return (
    <>
      {lines.map((line) => <span key={line}>{line}</span>)}
    </>
  );
}

export function IntroScreen({
  muted,
  speed,
  volume,
  onMutedChange,
  onComplete,
  onAudioStatusChange,
  onStatusChange,
}: IntroScreenProps) {
  const { intro, ui } = mockupContent;
  const reducedMotion = usePrefersReducedMotion();
  const effectivePlaybackRate = speed * (reducedMotion ? 2 : 1);
  const [activated, setActivated] = useState(false);
  const [starting, setStarting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [crawlMetrics, setCrawlMetrics] = useState({ stageHeight: 0, trackHeight: 0 });
  const elapsedRef = useRef(0);
  const timelineAnchorRef = useRef({ at: 0, offset: 0 });
  const lastPlaybackRateRef = useRef(effectivePlaybackRate);
  const audioRef = useRef<IntroSoundscapeController | null>(null);
  const audioGenerationRef = useRef(0);
  const startLockRef = useRef(false);
  const crawlStageRef = useRef<HTMLDivElement | null>(null);
  const crawlTrackRef = useRef<HTMLDivElement | null>(null);

  const phase = getPhase(activated, elapsedSeconds);
  const atmospherePhase = getAtmospherePhase(activated, elapsedSeconds);

  useEffect(() => {
    onStatusChange({
      phase,
      elapsedSeconds,
      durationSeconds: INTRO_DURATION_SECONDS,
      reducedMotion,
    });
  }, [elapsedSeconds, onStatusChange, phase, reducedMotion]);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    audioRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    onAudioStatusChange(createInitialIntroAudioStatus(muted, volume));
    return () => {
      audioGenerationRef.current += 1;
      const controller = audioRef.current;
      controller?.stop();
      audioRef.current = null;
      onAudioStatusChange({
        ...createInitialIntroAudioStatus(muted, volume),
        engineState: controller ? "closed" : "not-started",
      });
    };
  }, []);

  useEffect(() => {
    if (!activated) {
      lastPlaybackRateRef.current = effectivePlaybackRate;
      return;
    }
    if (lastPlaybackRateRef.current === effectivePlaybackRate) return;

    const currentElapsed = elapsedRef.current;
    timelineAnchorRef.current = { at: performance.now(), offset: currentElapsed };
    lastPlaybackRateRef.current = effectivePlaybackRate;
  }, [activated, effectivePlaybackRate, muted, onAudioStatusChange, volume]);

  useEffect(() => {
    if (!activated) return;

    let animationFrame = 0;
    let lastPaint = 0;
    let lastAudioReport = 0;
    const tick = (now: number) => {
      const anchor = timelineAnchorRef.current;
      const nextElapsed = clamp(
        anchor.offset + ((now - anchor.at) / 1000) * effectivePlaybackRate,
        0,
        INTRO_DURATION_SECONDS,
      );
      elapsedRef.current = nextElapsed;

      if (now - lastPaint >= 32 || nextElapsed === INTRO_DURATION_SECONDS) {
        lastPaint = now;
        setElapsedSeconds(nextElapsed);
      }

      if (now - lastAudioReport >= 500 && audioRef.current) {
        lastAudioReport = now;
        onAudioStatusChange(audioRef.current.getStatus());
      }

      if (nextElapsed < INTRO_DURATION_SECONDS) {
        animationFrame = window.requestAnimationFrame(tick);
      }
    };

    animationFrame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [activated, effectivePlaybackRate, onAudioStatusChange]);

  useEffect(() => {
    if (!activated || reducedMotion) return;

    const measure = () => {
      setCrawlMetrics({
        stageHeight: crawlStageRef.current?.clientHeight ?? 0,
        trackHeight: crawlTrackRef.current?.scrollHeight ?? 0,
      });
    };
    const resizeObserver = new ResizeObserver(measure);
    if (crawlStageRef.current) resizeObserver.observe(crawlStageRef.current);
    if (crawlTrackRef.current) resizeObserver.observe(crawlTrackRef.current);
    measure();
    return () => resizeObserver.disconnect();
  }, [activated, reducedMotion]);

  const start = async () => {
    if (activated || starting || startLockRef.current) return;
    startLockRef.current = true;
    setStarting(true);
    const generation = audioGenerationRef.current + 1;
    audioGenerationRef.current = generation;

    try {
      const controller = await createIntroSoundscape({
        muted,
        volume,
        onStatusChange: (status) => {
          if (audioGenerationRef.current === generation) onAudioStatusChange(status);
        },
      });
      if (audioGenerationRef.current !== generation) {
        controller.stop();
      } else {
        audioRef.current = controller;
      }
    } catch (error) {
      audioRef.current = null;
      onAudioStatusChange({
        ...createInitialIntroAudioStatus(muted, volume),
        engineState: "failed",
        error: error instanceof Error ? error.message : "Audio could not start.",
      });
    }

    elapsedRef.current = 0;
    timelineAnchorRef.current = { at: performance.now(), offset: 0 };
    lastPlaybackRateRef.current = effectivePlaybackRate;
    setElapsedSeconds(0);
    setActivated(true);
    setStarting(false);
  };

  const followConnection = async () => {
    if (leaving) return;
    setLeaving(true);
    await audioRef.current?.fadeOutAndStop(0.6);
    audioRef.current = null;
    onComplete();
  };

  const warningOneOpacity = getDissolveOpacity(
    elapsedSeconds,
    WARNING_ONE_FADE_IN_START,
    WARNING_ONE_FULL_START,
    WARNING_ONE_FULL_END,
    WARNING_ONE_FADE_OUT_END,
  );
  const warningTwoOpacity = getDissolveOpacity(
    elapsedSeconds,
    WARNING_TWO_FADE_IN_START,
    WARNING_TWO_FULL_START,
    WARNING_TWO_FULL_END,
    WARNING_TWO_FADE_OUT_END,
  );
  const crawlProgress = clamp(
    (elapsedSeconds - CRAWL_START_SECONDS) / (CRAWL_END_SECONDS - CRAWL_START_SECONDS),
    0,
    1,
  );
  const crawlY = useMemo(() => {
    const stageHeight = crawlMetrics.stageHeight || window.innerHeight;
    const trackHeight = crawlMetrics.trackHeight || stageHeight * 1.7;
    const startY = stageHeight * 0.76;
    const endY = -trackHeight - stageHeight * 0.12;
    return startY + (endY - startY) * crawlProgress;
  }, [crawlMetrics, crawlProgress]);
  const reducedChunkIndex = clamp(
    Math.floor((elapsedSeconds - CRAWL_START_SECONDS) / 10),
    0,
    3,
  );
  const decisionOpacity = getDissolveOpacity(
    elapsedSeconds,
    DECISION_START_SECONDS,
    DECISION_FULL_START,
    DECISION_FULL_END,
    DECISION_FADE_END,
  );
  const questionOneOpacity = elapsedSeconds < QUESTION_ONE_FADE_START
    ? 0
    : elapsedSeconds < QUESTION_ONE_FULL_START
      ? (elapsedSeconds - QUESTION_ONE_FADE_START) /
        (QUESTION_ONE_FULL_START - QUESTION_ONE_FADE_START)
      : elapsedSeconds <= QUESTION_ONE_FULL_END
        ? 1
        : 1 -
          clamp(
            (elapsedSeconds - QUESTION_ONE_FULL_END) /
              (QUESTION_ONE_DIM_END - QUESTION_ONE_FULL_END),
            0,
            1,
          ) * 0.62;
  const questionTwoOpacity = clamp(
    (elapsedSeconds - QUESTION_TWO_FADE_START) /
      (QUESTION_TWO_FULL_START - QUESTION_TWO_FADE_START),
    0,
    1,
  );
  const emphasisOpacity = clamp(
    (elapsedSeconds - 75.2) / 1.1,
    0,
    1,
  );
  const finalActionOpacity = clamp(
    (elapsedSeconds - BUTTON_FADE_START) /
      (BUTTON_FULL_START - BUTTON_FADE_START),
    0,
    1,
  );

  return (
    <main
      className={`intro-screen ${activated ? "is-activated" : "is-sealed"} intro-rate-${effectivePlaybackRate}`}
      aria-labelledby="intro-title"
      data-intro-phase={phase}
      data-intro-atmosphere={atmospherePhase}
    >
      <div className="intro-world" aria-hidden="true">
        <div className="intro-world__open-scene">
          <img
            src={publicAsset("mockup-assets/intro-awakened-landscape.webp")}
            alt=""
            className="intro-world__scene intro-world__scene--open"
            draggable="false"
          />
          <img
            src={publicAsset("mockup-assets/intro-sealed-landscape.webp")}
            alt=""
            className="intro-world__scene intro-world__scene--sealed"
            draggable="false"
          />
        </div>
        <div className="intro-world__cloud-shadow" />
        <div className="intro-world__fog intro-world__fog--far" />
        <div className="intro-world__fog intro-world__fog--near" />
        <div className="intro-world__golden-light" />
        <div className="intro-world__vignette" />
        <div className="intro-world__sealed-treatment" />
      </div>

      <header className="intro-topbar">
        <p>{ui.draftMarker}</p>
        {activated ? (
          <button
            type="button"
            className="intro-sound-control"
            onClick={() => onMutedChange(!muted)}
            aria-pressed={!muted}
          >
            {muted ? intro.sound : intro.mute}
          </button>
        ) : <span />}
      </header>

      <section className="intro-transcript sr-only">
        <h1 id="intro-title">{intro.sealed[0]}</h1>
        {intro.warnings.map((group) => (
          <p key={group.join(" ")}>{group.join(" ")}</p>
        ))}
        {intro.narrative.map((group) => (
          <p key={group.join(" ")}>{group.join(" ")}</p>
        ))}
      </section>

      <button
        type="button"
        className="intro-gate-hotspot"
        onClick={start}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            void start();
          }
        }}
        disabled={starting || activated}
        aria-label="Receive the record"
      >
        <span className="sr-only">{intro.startAction}</span>
      </button>

      {activated ? (
        <div className="intro-timeline" aria-hidden="true">
          <div className="intro-warning-sequence">
            <p
              className="intro-warning-message intro-warning-message--one"
              style={{ opacity: warningOneOpacity }}
            >
              <IntroLines lines={intro.warnings[0]} />
            </p>
            <p
              className="intro-warning-message intro-warning-message--two"
              style={{ opacity: warningTwoOpacity }}
            >
              <IntroLines lines={intro.warnings[1]} />
            </p>
          </div>
          {reducedMotion ? (
            <div className={`intro-stage intro-stage--reduced intro-stage--${phase}`}>
              {phase === "record" ? (
                <div className="intro-staged-group" key={`record-${reducedChunkIndex}`}>
                  {intro.narrative
                    .slice(reducedChunkIndex * 4, reducedChunkIndex * 4 + 4)
                    .map((group) => (
                      <p key={group.join(" ")}><IntroLines lines={group} /></p>
                    ))}
                </div>
              ) : null}
              {phase === "quiet" ? (
                <p className="intro-staged-copy" key="quiet">
                  <IntroLines lines={intro.narrative[16]} />
                </p>
              ) : null}
              {phase === "noticed" ? (
                <p className="intro-staged-copy intro-staged-copy--noticed" key="noticed">
                  <IntroLines lines={intro.narrative[17]} />
                </p>
              ) : null}
            </div>
          ) : (
            <>
              <div
                ref={crawlStageRef}
                className={`intro-crawl ${phase === "record" ? "is-visible" : ""}`}
              >
                <div className="intro-crawl__mist intro-crawl__mist--top" />
                <div
                  ref={crawlTrackRef}
                  className="intro-crawl__track"
                  style={{ transform: `translate3d(0, ${crawlY}px, 0)` }}
                >
                  {intro.narrative.slice(0, 16).map((group) => (
                    <p className="intro-crawl__group" key={group.join(" ")}>
                      <IntroLines lines={group} />
                    </p>
                  ))}
                </div>
                <div className="intro-crawl__mist intro-crawl__mist--bottom" />
              </div>

              <div className={`intro-stage intro-stage--quiet ${phase === "quiet" ? "is-visible" : ""}`}>
                <p className="intro-staged-copy"><IntroLines lines={intro.narrative[16]} /></p>
              </div>
              <div className={`intro-stage intro-stage--noticed ${phase === "noticed" ? "is-visible" : ""}`}>
                <p className="intro-staged-copy intro-staged-copy--noticed">
                  <IntroLines lines={intro.narrative[17]} />
                </p>
              </div>
            </>
          )}
          <div
            className={`intro-final-sequence ${elapsedSeconds >= DECISION_START_SECONDS ? "is-visible" : ""}`}
          >
            <div
              className="intro-final-sequence__warmth"
              style={{ opacity: emphasisOpacity * 0.72 }}
            />
            <p
              className="intro-final-sequence__decision"
              style={{ opacity: decisionOpacity }}
            >
              <IntroLines lines={intro.narrative[18]} />
            </p>
            <div className="intro-final-sequence__questions">
              <p
                className="intro-final-sequence__question intro-final-sequence__question--first"
                style={{ opacity: questionOneOpacity }}
              >
                <IntroLines lines={intro.narrative[19]} />
              </p>
              <span
                className="intro-final-sequence__rule"
                style={{ opacity: emphasisOpacity }}
              />
              <p
                className="intro-final-sequence__question intro-final-sequence__question--second"
                style={{ opacity: questionTwoOpacity }}
              >
                <IntroLines lines={intro.narrative[20]} />
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="intro-final-action" aria-live="polite">
        {elapsedSeconds >= BUTTON_FADE_START ? (
          <button
            type="button"
            className="button button--primary"
            onClick={followConnection}
            disabled={leaving || finalActionOpacity < 1}
            style={{ opacity: finalActionOpacity }}
          >
            {intro.finalAction}
          </button>
        ) : null}
      </div>
    </main>
  );
}
