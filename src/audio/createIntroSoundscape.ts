import { publicAsset } from "../lib/publicAsset";

export const INTRO_SOUNDTRACK_PATH = publicAsset("mockup-assets/intro-soundscape.wav");

export type IntroAudioEngineState =
  | "not-started"
  | "starting"
  | "running"
  | "suspended"
  | "closed"
  | "failed";

export type IntroAudioPlaybackState = "stopped" | "playing" | "muted";

export interface IntroAudioStatus {
  engineState: IntroAudioEngineState;
  playbackState: IntroAudioPlaybackState;
  muted: boolean;
  volume: number;
  effectiveVolume: number;
  source: string;
  readyState: number;
  currentTime: number;
  duration: number | null;
  error: string | null;
}

export interface IntroSoundscapeOptions {
  muted: boolean;
  volume: number;
  timelineOffsetSeconds?: number;
  onStatusChange?: (status: IntroAudioStatus) => void;
}

export interface IntroSoundscapeController {
  setMuted: (muted: boolean) => void;
  setVolume: (volume: number) => void;
  getStatus: () => IntroAudioStatus;
  fadeOutAndStop: (durationSeconds?: number) => Promise<void>;
  stop: () => void;
}

export interface IntroTestToneResult {
  ok: boolean;
  message: string;
}

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));

export const createInitialIntroAudioStatus = (
  muted = false,
  volume = 1,
): IntroAudioStatus => ({
  engineState: "not-started",
  playbackState: "stopped",
  muted,
  volume: clamp(volume, 0, 1),
  effectiveVolume: muted ? 0 : Math.round(clamp(volume, 0, 1) * 100),
  source: INTRO_SOUNDTRACK_PATH,
  readyState: 0,
  currentTime: 0,
  duration: null,
  error: null,
});

const describeMediaError = (error: MediaError | null) => {
  if (!error) return "The local soundtrack could not be loaded.";
  const labels: Record<number, string> = {
    1: "Soundtrack loading was aborted.",
    2: "A network error interrupted the local soundtrack.",
    3: "The local soundtrack could not be decoded.",
    4: "The local soundtrack format is not supported.",
  };
  return labels[error.code] ?? `Local soundtrack error ${error.code}.`;
};

export async function createIntroSoundscape({
  muted,
  volume,
  timelineOffsetSeconds = 0,
  onStatusChange,
}: IntroSoundscapeOptions): Promise<IntroSoundscapeController> {
  const audio = new Audio(INTRO_SOUNDTRACK_PATH);
  audio.preload = "auto";
  audio.loop = false;
  audio.muted = muted;
  audio.volume = clamp(volume, 0, 1);
  audio.playbackRate = 1;
  audio.preservesPitch = true;

  let disposed = false;
  let engineState: IntroAudioEngineState = "starting";
  let lastError: string | null = null;
  let intendedVolume = audio.volume;

  const getPlaybackState = (): IntroAudioPlaybackState => {
    if (audio.paused || audio.ended) return "stopped";
    if (audio.muted || audio.volume === 0) return "muted";
    return "playing";
  };

  const getStatus = (): IntroAudioStatus => ({
    engineState,
    playbackState: getPlaybackState(),
    muted: audio.muted,
    volume: intendedVolume,
    effectiveVolume: audio.muted ? 0 : Math.round(audio.volume * 100),
    source: INTRO_SOUNDTRACK_PATH,
    readyState: audio.readyState,
    currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
    duration: Number.isFinite(audio.duration) ? audio.duration : null,
    error: lastError,
  });

  const notifyStatus = () => onStatusChange?.(getStatus());
  const listeners: Array<[keyof HTMLMediaElementEventMap, EventListener]> = [];
  const listen = (eventName: keyof HTMLMediaElementEventMap, listener: EventListener) => {
    audio.addEventListener(eventName, listener);
    listeners.push([eventName, listener]);
  };
  const removeListeners = () => {
    listeners.forEach(([eventName, listener]) => audio.removeEventListener(eventName, listener));
    listeners.length = 0;
  };

  listen("playing", () => {
    engineState = "running";
    notifyStatus();
  });
  listen("waiting", () => {
    if (!disposed) engineState = "suspended";
    notifyStatus();
  });
  listen("stalled", () => {
    if (!disposed) engineState = "suspended";
    notifyStatus();
  });
  listen("pause", () => {
    if (!disposed && !audio.ended) engineState = "suspended";
    notifyStatus();
  });
  listen("ended", () => {
    engineState = "closed";
    notifyStatus();
  });
  listen("error", () => {
    lastError = describeMediaError(audio.error);
    engineState = "failed";
    notifyStatus();
  });
  listen("loadedmetadata", () => notifyStatus());
  listen("durationchange", () => notifyStatus());
  listen("volumechange", () => notifyStatus());

  const release = () => {
    if (disposed) return;
    disposed = true;
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      // Metadata may not have arrived after an early playback failure.
    }
    engineState = "closed";
    notifyStatus();
    removeListeners();
    audio.removeAttribute("src");
    audio.load();
  };

  notifyStatus();

  try {
    if (timelineOffsetSeconds > 0) {
      audio.currentTime = clamp(timelineOffsetSeconds, 0, 72);
    }
    const playbackPromise = audio.play();
    await playbackPromise;
    if (audio.paused) {
      throw new Error("The local soundtrack play() promise resolved while playback remained paused.");
    }
    engineState = "running";
    notifyStatus();
  } catch (error) {
    lastError = error instanceof Error ? error.message : "The local soundtrack could not start.";
    engineState = "failed";
    notifyStatus();
    removeListeners();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    disposed = true;
    throw new Error(lastError);
  }

  return {
    setMuted(nextMuted) {
      if (disposed) return;
      audio.muted = nextMuted;
      notifyStatus();
    },
    setVolume(nextVolume) {
      if (disposed) return;
      intendedVolume = clamp(nextVolume, 0, 1);
      audio.volume = intendedVolume;
      notifyStatus();
    },
    getStatus,
    async fadeOutAndStop(durationSeconds = 0.6) {
      if (disposed) return;
      const duration = clamp(durationSeconds, 0.05, 2);
      const startingVolume = audio.volume;
      const startedAt = performance.now();
      await new Promise<void>((resolve) => {
        const fade = (now: number) => {
          if (disposed) {
            resolve();
            return;
          }
          const progress = clamp((now - startedAt) / (duration * 1000), 0, 1);
          audio.volume = startingVolume * (1 - progress);
          if (progress < 1) {
            window.requestAnimationFrame(fade);
          } else {
            resolve();
          }
        };
        window.requestAnimationFrame(fade);
      });
      release();
    },
    stop: release,
  };
}

export async function playIntroTestTone(): Promise<IntroTestToneResult> {
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) {
    return { ok: false, message: "TEST SOUND failed: Web Audio API is unavailable." };
  }

  const context = new AudioContextConstructor();
  let oscillator: OscillatorNode | null = null;
  let gain: GainNode | null = null;

  try {
    await context.resume();
    if (context.state !== "running") {
      throw new Error(`AudioContext remained ${context.state} after resume().`);
    }

    oscillator = context.createOscillator();
    gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 528;
    const now = context.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.1, now + 0.04);
    gain.gain.setValueAtTime(0.1, now + 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);
    oscillator.connect(gain);
    gain.connect(context.destination);

    await new Promise<void>((resolve) => {
      oscillator!.addEventListener("ended", () => resolve(), { once: true });
      oscillator!.start(now);
      oscillator!.stop(now + 0.84);
    });

    return { ok: true, message: "TEST SOUND played: 528 Hz / 840 ms." };
  } catch (error) {
    return {
      ok: false,
      message: `TEST SOUND failed: ${error instanceof Error ? error.message : "unknown error"}`,
    };
  } finally {
    oscillator?.disconnect();
    gain?.disconnect();
    if (context.state !== "closed") {
      await context.close().catch(() => undefined);
    }
  }
}
