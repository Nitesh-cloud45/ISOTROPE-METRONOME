import { LEVELS } from "./levels.js";

const PROGRESS_KEY = "isotope-metronome-progress";
const LEVEL_IDS = new Set(LEVELS.map((level) => level.id));
const DEFAULT_PROGRESS = Object.freeze({
  unlockedLevel: 1,
  completedLevels: [],
  bestTimes: {},
  tutorialDismissed: false,
  campaignScore: 0,
  totalStars: 0,
  bestAccuracy: 0,
  chamberProgress: {},
});

function createDefaultProgress() {
  return {
    unlockedLevel: DEFAULT_PROGRESS.unlockedLevel,
    completedLevels: [],
    bestTimes: {},
    tutorialDismissed: DEFAULT_PROGRESS.tutorialDismissed,
    campaignScore: 0,
    totalStars: 0,
    bestAccuracy: 0,
    chamberProgress: {},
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
        unlockedLevel: Number.isInteger(parsed.unlockedLevel)
          ? Math.max(1, Math.min(LEVELS.length, parsed.unlockedLevel))
          : 1,
        completedLevels: Array.isArray(parsed.completedLevels)
          ? parsed.completedLevels.filter((levelId) => LEVEL_IDS.has(levelId))
          : [],
        bestTimes:
          parsed.bestTimes && typeof parsed.bestTimes === "object" ? parsed.bestTimes : {},
        tutorialDismissed: parsed.tutorialDismissed === true,
        campaignScore: Number.isFinite(parsed.campaignScore) ? parsed.campaignScore : 0,
        totalStars: Number.isInteger(parsed.totalStars) ? parsed.totalStars : 0,
        bestAccuracy: Number.isFinite(parsed.bestAccuracy) ? parsed.bestAccuracy : 0,
        chamberProgress:
          parsed.chamberProgress && typeof parsed.chamberProgress === "object"
            ? parsed.chamberProgress
            : {},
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

  completeLevel(levelId, completionTimeSeconds, accuracy = 100) {
    if (!this.progress.completedLevels.includes(levelId)) {
      this.progress.completedLevels.push(levelId);
    }

    const currentBest = this.progress.bestTimes[levelId];
    if (!Number.isFinite(currentBest) || completionTimeSeconds < currentBest) {
      this.progress.bestTimes[levelId] = completionTimeSeconds;
    }

    if (levelId < LEVELS.length) {
      this.progress.unlockedLevel = Math.max(this.progress.unlockedLevel, levelId + 1);
    }
    if (levelId === 1) {
      this.progress.tutorialDismissed = true;
    }
    const safeAccuracy = Math.max(0, Math.min(100, accuracy));
    this.progress.bestAccuracy = Math.max(this.progress.bestAccuracy, safeAccuracy);
    const stars = calculateStars(safeAccuracy, completionTimeSeconds, levelId);
    this.progress.totalStars = Math.max(this.progress.totalStars, stars);
    this.progress.campaignScore += Math.round(safeAccuracy * 10 + 300 - Math.min(completionTimeSeconds, 300));
    this.save();
  }
}

export function calculateStars(accuracy, completionTimeSeconds, levelId = 1) {
  const timeLimit = levelId === 1 ? 180 : 420;
  if (accuracy >= 92 && completionTimeSeconds <= timeLimit) return 3;
  if (accuracy >= 78) return 2;
  return 1;
}
