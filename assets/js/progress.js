const PROGRESS_KEY = "isotope-metronome-progress";
const DEFAULT_PROGRESS = Object.freeze({
  unlockedLevel: 1,
  completedLevels: [],
  bestTimes: {},
  tutorialDismissed: false,
});

function createDefaultProgress() {
  return {
    unlockedLevel: DEFAULT_PROGRESS.unlockedLevel,
    completedLevels: [],
    bestTimes: {},
    tutorialDismissed: DEFAULT_PROGRESS.tutorialDismissed,
  };
}

export class ProgressStore {
  constructor() {
    this.progress = this.load();
  }

  load() {
    try {
      const saved = localStorage.getItem(PROGRESS_KEY);
      if (!saved) {
        return createDefaultProgress();
      }

      const parsed = JSON.parse(saved);
      return {
        unlockedLevel: parsed.unlockedLevel >= 2 ? 2 : 1,
        completedLevels: Array.isArray(parsed.completedLevels)
          ? parsed.completedLevels.filter((levelId) => levelId === 1 || levelId === 2)
          : [],
        bestTimes:
          parsed.bestTimes && typeof parsed.bestTimes === "object" ? parsed.bestTimes : {},
        tutorialDismissed: parsed.tutorialDismissed === true,
      };
    } catch (error) {
      console.warn("Could not load saved level progress; starting with Level 1.", error);
      return createDefaultProgress();
    }
  }

  save() {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(this.progress));
    } catch (error) {
      console.error("Could not save level progress.", error);
    }
  }

  isUnlocked(levelId) {
    return levelId <= this.progress.unlockedLevel;
  }

  dismissTutorial() {
    this.progress.tutorialDismissed = true;
    this.save();
  }

  completeLevel(levelId, completionTimeSeconds) {
    if (!this.progress.completedLevels.includes(levelId)) {
      this.progress.completedLevels.push(levelId);
    }

    const currentBest = this.progress.bestTimes[levelId];
    if (!Number.isFinite(currentBest) || completionTimeSeconds < currentBest) {
      this.progress.bestTimes[levelId] = completionTimeSeconds;
    }

    if (levelId === 1) {
      this.progress.unlockedLevel = Math.max(this.progress.unlockedLevel, 2);
      this.progress.tutorialDismissed = true;
    }
    this.save();
  }
}
