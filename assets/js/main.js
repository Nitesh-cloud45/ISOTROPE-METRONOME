import { CANVAS, COLORS, INITIAL_GAME_STATE, PHYSICS, TARGET_FPS } from "./config.js";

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

function renderBackground() {
  context.fillStyle = COLORS.background;
  context.fillRect(0, 0, CANVAS.width, CANVAS.height);

  context.strokeStyle = COLORS.grid;
  context.lineWidth = 1;
  for (let x = 0; x <= CANVAS.width; x += 48) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, CANVAS.height);
    context.stroke();
  }
  for (let y = 0; y <= CANVAS.height; y += 48) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(CANVAS.width, y);
    context.stroke();
  }

  const centerX = CANVAS.width / 2;
  const centerY = CANVAS.height / 2;
  [88, 132, 176].forEach((radius, index) => {
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.strokeStyle = index === 1 ? "rgba(98, 229, 238, 0.42)" : "rgba(66, 139, 255, 0.24)";
    context.lineWidth = index === 1 ? 2 : 1;
    context.shadowColor = COLORS.cyan;
    context.shadowBlur = index === 1 ? 14 : 5;
    context.stroke();
    context.shadowBlur = 0;
  });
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
    renderBackground();
  }

  animationFrameId = window.requestAnimationFrame(gameLoop);
}

function startGameLoop() {
  if (animationFrameId !== null) {
    return;
  }

  renderBackground();
  animationFrameId = window.requestAnimationFrame(gameLoop);
}

startGameLoop();