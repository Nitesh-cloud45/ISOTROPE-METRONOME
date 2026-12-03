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
    description: "Cross four reactor chambers, combine temperature and synchronization, and stabilize the core.",
    targetCadences: Object.freeze([20.2, 22.4]),
    tolerance: 0.55,
    chambers: Object.freeze([
      Object.freeze({
        id: 1,
        name: "Reactor Entry",
        description: "Learn expansion and contraction cycles.",
        targetCadences: Object.freeze([22]),
        tolerance: 0.65,
        temperatureEnabled: true,
        hazards: Object.freeze(["decay-trails"]),
      }),
      Object.freeze({
        id: 2,
        name: "Particle Corridor",
        description: "Cross predictable radioactive particle trails.",
        targetCadences: Object.freeze([20.2]),
        tolerance: 0.55,
        temperatureEnabled: true,
        hazards: Object.freeze(["decay-trails", "moving-clusters"]),
      }),
      Object.freeze({
        id: 3,
        name: "Dual Frequency Chamber",
        description: "Synchronize two rigs and platforms in sequence.",
        targetCadences: Object.freeze([18.8, 22.4]),
        tolerance: 0.48,
        temperatureEnabled: true,
        hazards: Object.freeze(["energy-streams"]),
      }),
      Object.freeze({
        id: 4,
        name: "Reactor Core",
        description: "Combine temperature, synchronization and moving hazards.",
        targetCadences: Object.freeze([18.4, 20.8, 22.8]),
        tolerance: 0.42,
        temperatureEnabled: true,
        hazards: Object.freeze(["decay-trails", "energy-streams", "reactor-pulses", "moving-clusters"]),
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