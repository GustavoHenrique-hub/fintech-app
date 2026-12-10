import { create } from "zustand";
import { PREF_STORAGE_KEYS } from "../../core/constants/storageKeys";
import type { FirstStepId, ScreenGuideKey, TutorialPersistedState } from "../../domain/entities";
import { preferencesStorage } from "../../data/storage/preferencesStorage";

export const DEFAULT_TUTORIAL_STATE: TutorialPersistedState = {
  hasCompletedPostSignupTour: false,
  shouldShowTourOnNextHome: false,
  seenScreenGuides: {
    transactions: false,
    analytics: false,
    statements: false,
    buckets: false,
    goals: false,
    newEntry: false,
  },
  completedFirstSteps: {
    bank: false,
    transaction: false,
    budget_or_goal: false,
  },
  firstStepsDismissed: false,
};

interface TutorialStore extends TutorialPersistedState {
  hydrated: boolean;
  isTourModalVisible: boolean;
  hydrate: () => Promise<void>;
  schedulePostSignupTour: () => Promise<void>;
  openTourNow: () => void;
  closeTourModal: (markCompleted?: boolean) => Promise<void>;
  markScreenGuideSeen: (key: ScreenGuideKey) => Promise<void>;
  reopenScreenGuide: (key: ScreenGuideKey) => Promise<void>;
  completeFirstStep: (step: FirstStepId) => Promise<void>;
  dismissFirstSteps: () => Promise<void>;
  resetAllTutorials: () => Promise<void>;
}

function pickPersisted(s: TutorialStore): TutorialPersistedState {
  return {
    hasCompletedPostSignupTour: s.hasCompletedPostSignupTour,
    shouldShowTourOnNextHome: s.shouldShowTourOnNextHome,
    seenScreenGuides: s.seenScreenGuides,
    completedFirstSteps: s.completedFirstSteps,
    firstStepsDismissed: s.firstStepsDismissed,
  };
}

export const useTutorialStore = create<TutorialStore>((set, get) => ({
  ...DEFAULT_TUTORIAL_STATE,
  hydrated: false,
  isTourModalVisible: false,

  async hydrate() {
    if (get().hydrated) return;
    const saved = await preferencesStorage.getJson<Partial<TutorialPersistedState>>(
      PREF_STORAGE_KEYS.TUTORIAL_STATE,
    );
    if (saved) {
      set({
        hydrated: true,
        hasCompletedPostSignupTour: Boolean(saved.hasCompletedPostSignupTour),
        shouldShowTourOnNextHome: Boolean(saved.shouldShowTourOnNextHome),
        seenScreenGuides: {
          ...DEFAULT_TUTORIAL_STATE.seenScreenGuides,
          ...(saved.seenScreenGuides ?? {}),
        },
        completedFirstSteps: {
          ...DEFAULT_TUTORIAL_STATE.completedFirstSteps,
          ...(saved.completedFirstSteps ?? {}),
        },
        firstStepsDismissed: Boolean(saved.firstStepsDismissed),
      });
    } else {
      set({ hydrated: true });
    }
  },

  async schedulePostSignupTour() {
    set({
      hasCompletedPostSignupTour: false,
      shouldShowTourOnNextHome: true,
      firstStepsDismissed: false,
    });
    await preferencesStorage.setJson(PREF_STORAGE_KEYS.TUTORIAL_STATE, pickPersisted(get()));
  },

  openTourNow() {
    set({ isTourModalVisible: true, shouldShowTourOnNextHome: false });
  },

  async closeTourModal(markCompleted = true) {
    set({
      isTourModalVisible: false,
      shouldShowTourOnNextHome: false,
      hasCompletedPostSignupTour: markCompleted ? true : get().hasCompletedPostSignupTour,
    });
    await preferencesStorage.setJson(PREF_STORAGE_KEYS.TUTORIAL_STATE, pickPersisted(get()));
  },

  async markScreenGuideSeen(key) {
    const next = { ...get().seenScreenGuides, [key]: true };
    set({ seenScreenGuides: next });
    await preferencesStorage.setJson(PREF_STORAGE_KEYS.TUTORIAL_STATE, pickPersisted(get()));
  },

  async reopenScreenGuide(key) {
    const next = { ...get().seenScreenGuides, [key]: false };
    set({ seenScreenGuides: next });
    await preferencesStorage.setJson(PREF_STORAGE_KEYS.TUTORIAL_STATE, pickPersisted(get()));
  },

  async completeFirstStep(step) {
    if (get().completedFirstSteps[step]) return;
    const next = { ...get().completedFirstSteps, [step]: true };
    set({ completedFirstSteps: next });
    await preferencesStorage.setJson(PREF_STORAGE_KEYS.TUTORIAL_STATE, pickPersisted(get()));
  },

  async dismissFirstSteps() {
    set({ firstStepsDismissed: true });
    await preferencesStorage.setJson(PREF_STORAGE_KEYS.TUTORIAL_STATE, pickPersisted(get()));
  },

  async resetAllTutorials() {
    set({
      ...DEFAULT_TUTORIAL_STATE,
      seenScreenGuides: { ...DEFAULT_TUTORIAL_STATE.seenScreenGuides },
      completedFirstSteps: { ...DEFAULT_TUTORIAL_STATE.completedFirstSteps },
      shouldShowTourOnNextHome: true,
      isTourModalVisible: false,
    });
    await preferencesStorage.setJson(PREF_STORAGE_KEYS.TUTORIAL_STATE, pickPersisted(get()));
  },
}));
