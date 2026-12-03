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
    difficulty: "MEDIUM - HARD",
    description: "Read the reactor cadence, tune with precision, and stabilize four synchronization chambers.",
    targetCadences: Object.freeze([20.2, 22.4]),
    tolerance: 0.55,
    chambers: Object.freeze([
      Object.freeze({
        id: 1,
        name: "Reactor Entry",
        description: "Learn how the reactor's gentle temperature cycle shifts platform cadence.",
        targetCadences: Object.freeze([22]),
        tolerance: 0.46,
        temperatureEnabled: true,
        latchSync: true,
        hazards: Object.freeze([]),
      }),
      Object.freeze({
        id: 2,
        name: "Particle Corridor",
        description: "Hold a narrow cadence window, then cross one clearly marked decay trail.",
        targetCadences: Object.freeze([20.2]),
        tolerance: 0.4,
        temperatureEnabled: true,
        latchSync: true,
        hazards: Object.freeze(["decorative-trails"]),
      }),
      Object.freeze({
        id: 3,
        name: "Dual Frequency Chamber",
        description: "Tune two cadence targets in a stable chamber with room to recover.",
        targetCadences: Object.freeze([18.8, 22.4]),
        tolerance: 0.36,
        temperatureEnabled: true,
        latchSync: true,
        hazards: Object.freeze([]),
      }),
      Object.freeze({
        id: 4,
        name: "Reactor Core",
        description: "Maintain precise synchronization through a warned, timed energy stream.",
        targetCadences: Object.freeze([18.4, 20.8, 22.8]),
        tolerance: 0.32,
        temperatureEnabled: true,
        latchSync: true,
        hazards: Object.freeze(["energy-streams"]),
      }),
    ]),
  }),
]);

export function getLevel(levelId) {
  return LEVELS.find((level) => level.id === levelId) ?? null;
}

export function createPuzzleConfiguration(chamber) {
  return Object.freeze({
    targetCadences: [...(chamber.targetCadences ?? [])],
    currentCadence: 0,
    tolerance: chamber.tolerance,
    requiredPlatforms: chamber.targetCadences?.length ?? 0,
    temperatureModifiers: chamber.temperatureEnabled ? ["expansion", "contraction"] : [],
    hazards: [...(chamber.hazards ?? [])],
    completionConditions: Object.freeze(["all-platforms-synchronized", "exit-reached"]),
  });
}