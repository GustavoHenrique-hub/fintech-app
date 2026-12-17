export type ScreenGuideKey =
  | "transactions"
  | "analytics"
  | "statements"
  | "buckets"
  | "goals"
  | "newEntry";

export type FirstStepId = "bank" | "transaction" | "budget_or_goal";

export interface TourStepContent {
  id: string;
  stepNumber: number;
  totalSteps: number;
  title: string;
  icon: "wallet" | "plus" | "package" | "target" | "sparkles";
  what: string;
  why: string;
  how: string;
}

export interface ScreenGuideContent {
  key: ScreenGuideKey;
  title: string;
  what: string;
  why: string;
  how: string;
}

export interface TutorialPersistedState {
  hasCompletedPostSignupTour: boolean;
  shouldShowTourOnNextHome: boolean;
  seenScreenGuides: Record<ScreenGuideKey, boolean>;
  completedFirstSteps: Record<FirstStepId, boolean>;
  firstStepsDismissed: boolean;
}
