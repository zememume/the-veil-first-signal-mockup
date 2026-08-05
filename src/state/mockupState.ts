export const STORAGE_KEY = "the-veil-first-signal-mockup-v1";

export const screenIds = [
  "intro",
  "wq01",
  "wq02",
  "wq03",
  "wq04",
  "wq05",
  "email",
  "completion",
] as const;

export const questIds = ["WQ-01", "WQ-02", "WQ-03", "WQ-04", "WQ-05"] as const;

export type ScreenId = (typeof screenIds)[number];
export type QuestId = (typeof questIds)[number];
export type Wq01Pair = "primary" | "alternative";
export type Wq05Choice = "open" | "close";
export type EmailMockStatus = "not-started" | "submitted" | "skipped";

export interface MockupState {
  currentScreen: ScreenId;
  introCompleted: boolean;
  completedQuestIds: QuestId[];
  selectedWq01Pair: Wq01Pair;
  wq02Interpretation: string | null;
  wq05ConnectionChoice: Wq05Choice | null;
  emailMockStatus: EmailMockStatus;
}

export const defaultMockupState: MockupState = {
  currentScreen: "intro",
  introCompleted: false,
  completedQuestIds: [],
  selectedWq01Pair: "primary",
  wq02Interpretation: null,
  wq05ConnectionChoice: null,
  emailMockStatus: "not-started",
};

const isScreenId = (value: unknown): value is ScreenId =>
  typeof value === "string" && screenIds.includes(value as ScreenId);

const isQuestId = (value: unknown): value is QuestId =>
  typeof value === "string" && questIds.includes(value as QuestId);

export function readMockupState(): MockupState {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return defaultMockupState;

    const parsed = JSON.parse(stored) as Partial<MockupState>;
    const introCompleted = parsed.introCompleted === true;
    const storedScreen = (parsed as Record<string, unknown>).currentScreen;
    const validStoredScreen = isScreenId(storedScreen) ? storedScreen : "intro";
    const currentScreen = introCompleted
      ? validStoredScreen === "intro" ? "wq01" : validStoredScreen
      : "intro";

    return {
      currentScreen,
      introCompleted,
      completedQuestIds: Array.isArray(parsed.completedQuestIds)
        ? parsed.completedQuestIds.filter(isQuestId)
        : [],
      selectedWq01Pair:
        parsed.selectedWq01Pair === "alternative" ? "alternative" : "primary",
      wq02Interpretation:
        typeof parsed.wq02Interpretation === "string"
          ? parsed.wq02Interpretation
          : null,
      wq05ConnectionChoice:
        parsed.wq05ConnectionChoice === "open" ||
        parsed.wq05ConnectionChoice === "close"
          ? parsed.wq05ConnectionChoice
          : null,
      emailMockStatus:
        parsed.emailMockStatus === "submitted" ||
        parsed.emailMockStatus === "skipped"
          ? parsed.emailMockStatus
          : "not-started",
    };
  } catch {
    return defaultMockupState;
  }
}

export function persistMockupState(state: MockupState): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearMockupState(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
