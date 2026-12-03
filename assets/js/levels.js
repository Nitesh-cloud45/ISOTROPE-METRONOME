export const LEVELS = Object.freeze([
  Object.freeze({
    id: 1,
    name: "The Initiation Chamber",
    difficulty: "EASY",
    description: "Learn the rig and align two containment platforms.",
    targetCadences: Object.freeze([20.2, 22.4]),
    tolerance: 0.65,
  }),
  Object.freeze({
    id: 2,
    name: "The Decay Reactor",
    difficulty: "STANDARD",
    description: "A denser reactor route with three cadence targets.",
    targetCadences: Object.freeze([18.4, 22.8, 20.8]),
    tolerance: 0.55,
  }),
]);

export function getLevel(levelId) {
  return LEVELS.find((level) => level.id === levelId) ?? null;
}