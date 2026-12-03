import { CANVAS, INITIAL_GAME_STATE, PHYSICS, TARGET_FPS } from "./config.js";
import { drawEnvironment } from "./environment.js";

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
const frameInterval = 1 / TARGET_FPS;
let previousFrameTime = null;
let accumulatedTime = 0;
let animationFrameId = null;

function render() {
  drawEnvironment(context, gameState.elapsedSeconds);
}

function gameLoop(timestampMilliseconds) {
  const timestampSeconds = timestampMilliseconds / 1000;
  const deltaSeconds =
    previousFrameTime === null
      ? 0
      : Math.min(timestampSeconds - previousFrameTime, PHYSICS.maximumDeltaSeconds);
  previousFrameTime = timestampSeconds;
  accumulatedTime += deltaSeconds;

  if (accumulatedTime >= frameInterval) {
    gameState.elapsedSeconds += accumulatedTime;
    accumulatedTime %= frameInterval;
    render();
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