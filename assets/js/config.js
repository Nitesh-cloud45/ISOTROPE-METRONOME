export const CANVAS = Object.freeze({
  width: 1280,
  height: 720,
});

export const TARGET_FPS = 60;

export const COLORS = Object.freeze({
  background: "#0b1640",
  backgroundDeep: "#080f2b",
  panel: "#192b65",
  panelLight: "#263c7b",
  metal: "#415b85",
  metalEdge: "#84a1cd",
  grid: "rgba(111, 183, 255, 0.16)",
  cyan: "#5df5ff",
  blue: "#4f80ff",
  violet: "#a78aff",
  magenta: "#ff73c8",
  orange: "#ffae46",
  gold: "#ffd76f",
  lime: "#b3ff68",
  text: "#f2f6ff",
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