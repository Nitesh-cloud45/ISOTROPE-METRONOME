export const CANVAS = Object.freeze({
  width: 1280,
  height: 720,
});

export const TARGET_FPS = 60;

export const COLORS = Object.freeze({
  background: "#070d18",
  backgroundDeep: "#050a12",
  panel: "#111d29",
  panelLight: "#1a2a37",
  metal: "#283b49",
  metalEdge: "#526b78",
  grid: "rgba(101, 151, 174, 0.11)",
  cyan: "#62e5ee",
  blue: "#428bff",
  violet: "#9c7aff",
  magenta: "#d678df",
  text: "#c8dce2",
});

export const PHYSICS = Object.freeze({
  gravity: 9.81,
  pixelsPerMeter: 64,
  maximumDeltaSeconds: 0.05,
  fixedStepSeconds: 1 / 120,
  angularDampingPerSecond: 0.035,
});

export const INITIAL_GAME_STATE = Object.freeze({
  isPaused: false,
  elapsedSeconds: 0,
  temperatureCelsius: -196.4,
});

export const METRONOME = Object.freeze({
  pivotX: CANVAS.width / 2,
  pivotY: 292,
  armLengthPixels: 206,
  minimumWeightDistancePixels: 96,
  maximumWeightDistancePixels: 184,
  initialWeightDistancePixels: 140,
  maximumAngleRadians: 0.38,
  weightRadiusPixels: 17,
  keyboardMovePixelsPerSecond: 100,
});