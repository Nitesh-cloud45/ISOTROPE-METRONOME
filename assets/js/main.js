import { CANVAS, INITIAL_GAME_STATE, PHYSICS, TARGET_FPS } from "./config.js";
import { drawEnvironment } from "./environment.js";
import { attachInput } from "./input.js";
import { Metronome } from "./metronome.js";
import { drawPauseOverlay } from "./ui.js";

const canvas = document.getElementById("gameCanvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Unable to initialize the game: canvas element "#gameCanvas" was not found.');
}

const context = canvas.getContext("2d", { alpha: false });

if (!context) {
  throw new Error("Unable to initialize the game: a 2D canvas context is unavailable.");
}

canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
context.imageSmoothingEnabled = true;
context.imageSmoothingQuality = "high";

const gameState = { ...INITIAL_GAME_STATE };
const metronome = new Metronome();
const statusElement = document.getElementById("gameStatus");
const statusTextElement = document.getElementById("gameStatusText");
const frameInterval = 1 / TARGET_FPS;
let previousFrameTime = null;
let accumulatedTime = 0;
let animationFrameId = null;
let inputController = null;

function render() {
  drawEnvironment(context, gameState.elapsedSeconds);
  metronome.draw(context);
  if (gameState.isPaused) {
    drawPauseOverlay(context);
  }

  const selectionStatus = metronome.isSelected ? "selected" : "not selected";
  const pauseStatus = gameState.isPaused ? "Experiment paused." : "Experiment active.";
  canvas.setAttribute(
    "aria-label",
    `Cyclotron laboratory. Metronome rig ${selectionStatus}. Weight position ${metronome.weightPositionPercent.toFixed(0)} percent. Oscillation period ${metronome.periodSeconds.toFixed(2)} seconds. Cadence ${metronome.cadencePerMinute.toFixed(1)} cycles per minute. ${pauseStatus}`,
  );
}

function updateStatusIndicator() {
  if (!statusElement || !statusTextElement) {
    throw new Error("Unable to update the game status: status elements are missing.");
  }

  statusElement.classList.toggle("is-paused", gameState.isPaused);
  statusTextElement.textContent = gameState.isPaused ? "EXPERIMENT PAUSED" : "EXPERIMENT ACTIVE";
}

function setPaused(isPaused) {
  gameState.isPaused = isPaused;
  accumulatedTime = 0;
  updateStatusIndicator();
  if (inputController) {
    inputController.clearPressedKeys();
  }
}

function togglePause() {
  setPaused(!gameState.isPaused);
}

function restartExperiment() {
  gameState.elapsedSeconds = 0;
  metronome.reset();
  setPaused(false);
  render();
}

inputController = attachInput(canvas, metronome, {
  isPaused: () => gameState.isPaused,
  togglePause,
  restart: restartExperiment,
});
updateStatusIndicator();

function simulate(deltaSeconds) {
  inputController.update(deltaSeconds);
  metronome.update(deltaSeconds);
}

function gameLoop(timestampMilliseconds) {
  const timestampSeconds = timestampMilliseconds / 1000;
  const deltaSeconds =
    previousFrameTime === null
      ? 0
      : Math.min(timestampSeconds - previousFrameTime, PHYSICS.maximumDeltaSeconds);
  previousFrameTime = timestampSeconds;

  if (gameState.isPaused) {
    render();
  } else {
    accumulatedTime += deltaSeconds;
    if (accumulatedTime >= frameInterval) {
      gameState.elapsedSeconds += accumulatedTime;
      simulate(accumulatedTime);
      accumulatedTime %= frameInterval;
      render();
    }
  }

  animationFrameId = window.requestAnimationFrame(gameLoop);
}

function startGameLoop() {
  if (animationFrameId !== null) {
    return;
  }

  render();
  animationFrameId = window.requestAnimationFrame(gameLoop);
}

startGameLoop();