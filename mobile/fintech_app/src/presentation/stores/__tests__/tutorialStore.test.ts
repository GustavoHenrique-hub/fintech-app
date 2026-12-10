jest.mock("../../../data/storage/preferencesStorage", () => ({
  preferencesStorage: {
    getJson: jest.fn().mockResolvedValue(null),
    setJson: jest.fn().mockResolvedValue(undefined),
    getString: jest.fn().mockResolvedValue(null),
    setString: jest.fn().mockResolvedValue(undefined),
    remove: jest.fn().mockResolvedValue(undefined),
  },
}));

import { POST_SIGNUP_TOUR_STEPS, SCREEN_GUIDES } from "../tutorialContent";
import { useTutorialStore } from "../tutorialStore";

describe("presentation/stores/tutorialStore (3-Layer Tutorial System)", () => {
  beforeEach(async () => {
    await useTutorialStore.getState().resetAllTutorials();
  });

  it("define todos os 5 passos do tour pos-cadastro com O que e, Para que serve e Como usar", () => {
    expect(POST_SIGNUP_TOUR_STEPS).toHaveLength(5);
    for (const step of POST_SIGNUP_TOUR_STEPS) {
      expect(step.what.length).toBeGreaterThan(10);
      expect(step.why.length).toBeGreaterThan(10);
      expect(step.how.length).toBeGreaterThan(10);
    }
    expect(Object.keys(SCREEN_GUIDES)).toHaveLength(6);
  });

  it("agenda tour pos-cadastro, conclui e permite reabrir guias contextuais", async () => {
    await useTutorialStore.getState().schedulePostSignupTour();
    expect(useTutorialStore.getState().shouldShowTourOnNextHome).toBe(true);

    useTutorialStore.getState().openTourNow();
    expect(useTutorialStore.getState().isTourModalVisible).toBe(true);

    await useTutorialStore.getState().closeTourModal(true);
    expect(useTutorialStore.getState().isTourModalVisible).toBe(false);
    expect(useTutorialStore.getState().hasCompletedPostSignupTour).toBe(true);

    await useTutorialStore.getState().markScreenGuideSeen("transactions");
    expect(useTutorialStore.getState().seenScreenGuides.transactions).toBe(true);

    await useTutorialStore.getState().reopenScreenGuide("transactions");
    expect(useTutorialStore.getState().seenScreenGuides.transactions).toBe(false);
  });

  it("acompanha marcos de Primeiros Passos e reseta tudo corretamente", async () => {
    await useTutorialStore.getState().completeFirstStep("bank");
    await useTutorialStore.getState().completeFirstStep("transaction");
    expect(useTutorialStore.getState().completedFirstSteps.bank).toBe(true);
    expect(useTutorialStore.getState().completedFirstSteps.transaction).toBe(true);
    expect(useTutorialStore.getState().completedFirstSteps.budget_or_goal).toBe(false);

    await useTutorialStore.getState().resetAllTutorials();
    expect(useTutorialStore.getState().completedFirstSteps.bank).toBe(false);
    expect(useTutorialStore.getState().shouldShowTourOnNextHome).toBe(true);
  });
});
