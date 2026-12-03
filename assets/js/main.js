import { CANVAS, INITIAL_GAME_STATE, PHYSICS, TARGET_FPS } from "./config.js";
import { drawEnvironment } from "./environment.js";
import { Metronome } from "./metronome.js";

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
const frameInterval = 1 / TARGET_FPS;
let previousFrameTime = null;
let accumulatedTime = 0;
let animationFrameId = null;

function render() {
  drawEnvironment(context, gameState.elapsedSeconds);
  metronome.draw(context);
}

function getCanvasPosition(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) / bounds.width) * CANVAS.width,
    y: ((event.clientY - bounds.top) / bounds.height) * CANVAS.height,
  };
}

canvas.addEventListener("pointerdown", (event) => {
  const position = getCanvasPosition(event);
  if (metronome.beginWeightDrag(position.x, position.y)) {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("is-dragging-weight");
  }
});

canvas.addEventListener("pointermove", (event) => {
  if (!metronome.isDraggingWeight) {
    return;
  }

  const position = getCanvasPosition(event);
  metronome.dragWeightTo(position.x, position.y);
});

function endWeightDrag(event) {
  if (!metronome.isDraggingWeight) {
    return;
  }

  metronome.endWeightDrag();
  canvas.classList.remove("is-dragging-weight");
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

canvas.addEventListener("pointerup", endWeightDrag);
canvas.addEventListener("pointercancel", endWeightDrag);

function simulate(deltaSeconds) {
  metronome.update(deltaSeconds);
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
    simulate(accumulatedTime);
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