import { CANVAS, INITIAL_GAME_STATE, PHYSICS, TARGET_FPS } from "./config.js";
import { drawEnvironment } from "./environment.js";
import { attachInput } from "./input.js";
import { Metronome } from "./metronome.js";
import { GAME_STATES, GameStateManager } from "./gameState.js";
import { getLevel } from "./levels.js";
import { drawPlatforms, PlatformManager } from "./platforms.js";
import { ProgressStore } from "./progress.js";
import { AudioManager } from "./audio.js";
import { RouteRunner } from "./route.js";
import { GameUI } from "./ui.js";

const canvas = document.getElementById("gameCanvas");
const screenHost = document.getElementById("screenHost");
const gameInterface = document.getElementById("gameInterface");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Unable to initialize the game: canvas element "#gameCanvas" was not found.');
}
if (!screenHost || !gameInterface) {
  throw new Error("Unable to initialize the game: menu or game interface container is missing.");
}

const context = canvas.getContext("2d", { alpha: false });

if (!context) {
  throw new Error("Unable to initialize the game: a 2D canvas context is unavailable.");
}

canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
context.imageSmoothingEnabled = true;
context.imageSmoothingQuality = "high";

const gameSession = {
  ...INITIAL_GAME_STATE,
  currentLevelId: 1,
  tutorialMode: "briefing",
  tutorialStep: -1,
  completionTime: 0,
  accuracy: 100,
};
const metronome = new Metronome();
const platformManager = new PlatformManager(getLevel(gameSession.currentLevelId));
const routeRunner = new RouteRunner();
const statusElement = document.getElementById("gameStatus");
const statusTextElement = document.getElementById("gameStatusText");
const titleElement = document.getElementById("levelTitle");
const kickerElement = document.getElementById("levelKicker");
const objectiveElement = document.getElementById("levelObjective");
const footerElement = document.getElementById("levelFooter");
const stateManager = new GameStateManager();
const progressStore = new ProgressStore();
const audioManager = new AudioManager();
const frameInterval = 1 / TARGET_FPS;
let previousFrameTime = null;
let accumulatedTime = 0;
let animationFrameId = null;
let inputController = null;
let gameUI = null;

function renderGameScene() {
  drawEnvironment(context, gameSession.elapsedSeconds);
  drawPlatforms(context, platformManager, gameSession.elapsedSeconds);
  routeRunner.draw(context, gameSession.elapsedSeconds, platformManager.routeOpen);
  metronome.draw(context);
  const platformCount = platformManager.platforms.length;
  const synchronizedCount = platformManager.synchronizedCount;
  const routeStatus = platformManager.routeOpen
    ? "The exit route is active."
    : "The exit route is locked.";
  const platformReadout = platformManager.platforms
    .map(
      (platform) =>
        `Platform ${platform.id} ${platform.status.toLowerCase()}, ${platform.currentCadence.toFixed(1)} of ${platform.targetCadence.toFixed(1)} cycles per minute`,
    )
    .join(". ");
  if (objectiveElement) {
    objectiveElement.textContent = platformManager.routeOpen
      ? `All ${platformCount} platform cadences are synchronized. The route is open.`
      : `Synchronize the platform cadences to open the route (${synchronizedCount}/${platformCount} confirmed).`;
  }
  if (stateManager.state === GAME_STATES.PLAYING && statusTextElement) {
    statusTextElement.textContent = platformManager.routeOpen
      ? "ROUTE OPEN"
      : `PLATFORMS ${synchronizedCount}/${platformCount}`;
  }
  const selectionStatus = metronome.isSelected ? "selected" : "not selected";
  const pauseStatus =
    stateManager.state === GAME_STATES.PAUSED ? "Experiment paused." : "Experiment active.";
  canvas.setAttribute(
    "aria-label",
    `Cyclotron laboratory. Metronome rig ${selectionStatus}. Weight position ${metronome.weightPositionPercent.toFixed(0)} percent. Oscillation period ${metronome.periodSeconds.toFixed(2)} seconds. Cadence ${metronome.cadencePerMinute.toFixed(1)} cycles per minute. ${platformReadout}. ${routeStatus} ${pauseStatus}`,
  );
}

function updateGameLabels() {
  const level = getLevel(gameSession.currentLevelId);
  if (titleElement && level) {
    titleElement.textContent = level.name;
  }
  if (kickerElement && level) {
    kickerElement.textContent = `SECTOR 0${level.id} · ${level.difficulty}`;
  }
  if (objectiveElement && level) {
    objectiveElement.textContent =
      "Tune the rig and synchronize the platforms to open the route.";
  }
  if (footerElement && level) {
    footerElement.textContent = `SECTOR 0${level.id} · ${level.name.toUpperCase()}`;
  }
}

function updateStatusIndicator() {
  if (!statusElement || !statusTextElement) {
    throw new Error("Unable to update the game status: status elements are missing.");
  }

  const labels = {
    [GAME_STATES.MAIN_MENU]: "SYSTEMS READY",
    [GAME_STATES.LEVEL_SELECT]: "SECTOR SELECT",
    [GAME_STATES.TUTORIAL]: "MISSION BRIEFING",
    [GAME_STATES.PLAYING]: "EXPERIMENT ACTIVE",
    [GAME_STATES.PAUSED]: "EXPERIMENT PAUSED",
    [GAME_STATES.SETTINGS]: "SETTINGS",
    [GAME_STATES.CREDITS]: "CREDITS",
    [GAME_STATES.LEVEL_COMPLETE]: "SECTOR COMPLETE",
    [GAME_STATES.GAME_OVER]: "EXPERIMENT RESET",
  };
  const isPaused = stateManager.state === GAME_STATES.PAUSED;
  statusElement.classList.toggle("is-paused", isPaused);
  statusTextElement.textContent = labels[stateManager.state];
}

function renderState() {
  updateGameLabels();
  updateStatusIndicator();
  gameUI.render(stateManager.state, {
    currentLevelId: gameSession.currentLevelId,
    progress: progressStore.progress,
    settings: audioManager.settings,
    fullscreen: Boolean(document.fullscreenElement),
    tutorialMode: gameSession.tutorialMode,
    tutorialStep: gameSession.tutorialStep,
    levelId: gameSession.currentLevelId,
    completionTime: gameSession.completionTime,
    accuracy: gameSession.accuracy,
    showGameBackdrop:
      stateManager.state === GAME_STATES.SETTINGS &&
      stateManager.previousState === GAME_STATES.PAUSED,
  });
  if (
    stateManager.state === GAME_STATES.PLAYING ||
    stateManager.state === GAME_STATES.PAUSED ||
    (stateManager.state === GAME_STATES.SETTINGS &&
      stateManager.previousState === GAME_STATES.PAUSED)
  ) {
    renderGameScene();
  }
}

function transition(nextState) {
  stateManager.transition(nextState);
  accumulatedTime = 0;
  if (inputController) {
    inputController.clearPressedKeys();
  }
  renderState();
}

function startLevel(levelId) {
  const canUseDevAccess =
    gameUI.devMode && gameUI.devTestingEnabled && levelId === 2;
  if (!progressStore.isUnlocked(levelId) && !canUseDevAccess) {
    gameUI.showToast("This sector is locked. Clear Level 1 to unlock it.");
    return;
  }
  const level = getLevel(levelId);
  if (!level) {
    throw new Error(`Cannot start unknown level ${levelId}.`);
  }

  gameSession.currentLevelId = levelId;
  gameSession.elapsedSeconds = 0;
  gameSession.tutorialMode = "briefing";
  const shouldShowTutorial =
    levelId === 1 &&
    !progressStore.progress.completedLevels.includes(1) &&
    !progressStore.progress.tutorialDismissed;
  gameSession.tutorialStep = shouldShowTutorial ? 0 : -1;
  metronome.reset();
  platformManager.setLevel(level);
  platformManager.update(0, metronome.cadencePerMinute);
  routeRunner.reset();
  audioManager.startMusic();
  audioManager.playEffect("confirm");
  transition(GAME_STATES.TUTORIAL);
}

function restartLevel() {
  gameSession.elapsedSeconds = 0;
  metronome.reset();
  platformManager.setLevel(getLevel(gameSession.currentLevelId));
  platformManager.update(0, metronome.cadencePerMinute);
  routeRunner.reset();
  transition(GAME_STATES.PLAYING);
}

function dismissTutorial() {
  gameSession.tutorialStep = -1;
  progressStore.dismissTutorial();
  renderState();
}

function completeLevel() {
  if (
    stateManager.state !== GAME_STATES.PLAYING ||
    !platformManager.routeOpen ||
    !routeRunner.reachedExit
  ) {
    return;
  }

  const averageRelativeError =
    platformManager.platforms.reduce(
      (total, platform) => total + platform.error / platform.targetCadence,
      0,
    ) / platformManager.platforms.length;
  gameSession.completionTime = gameSession.elapsedSeconds;
  gameSession.accuracy = Math.max(0, (1 - averageRelativeError) * 100);
  progressStore.completeLevel(
    gameSession.currentLevelId,
    gameSession.completionTime,
  );
  audioManager.playEffect("confirm");
  transition(GAME_STATES.LEVEL_COMPLETE);
}

function handleEscape() {
  switch (stateManager.state) {
    case GAME_STATES.PLAYING:
      transition(GAME_STATES.PAUSED);
      break;
    case GAME_STATES.PAUSED:
      transition(GAME_STATES.PLAYING);
      break;
    case GAME_STATES.TUTORIAL:
    case GAME_STATES.CREDITS:
    case GAME_STATES.SETTINGS:
      transition(stateManager.returnToPrevious());
      break;
    case GAME_STATES.LEVEL_SELECT:
    case GAME_STATES.GAME_OVER:
    case GAME_STATES.LEVEL_COMPLETE:
      transition(GAME_STATES.MAIN_MENU);
      break;
    default:
      break;
  }
}

function handleUiAction(action, data = {}) {
  if (action !== "setting-change") {
    audioManager.playEffect("tap");
  }
  switch (action) {
    case "play":
      startLevel(1);
      break;
    case "level-select":
      transition(GAME_STATES.LEVEL_SELECT);
      break;
    case "start-level":
      startLevel(data.levelId);
      break;
    case "how-to-play":
      gameSession.tutorialMode = "help";
      transition(GAME_STATES.TUTORIAL);
      break;
    case "begin-level":
      gameSession.elapsedSeconds = 0;
      transition(GAME_STATES.PLAYING);
      break;
    case "tutorial-next":
      if (gameSession.tutorialStep >= 2) {
        dismissTutorial();
      } else {
        gameSession.tutorialStep += 1;
        renderState();
      }
      break;
    case "tutorial-dismiss":
      dismissTutorial();
      break;
    case "settings":
      transition(GAME_STATES.SETTINGS);
      break;
    case "credits":
      transition(GAME_STATES.CREDITS);
      break;
    case "main-menu":
      transition(GAME_STATES.MAIN_MENU);
      break;
    case "back":
      transition(stateManager.returnToPrevious());
      break;
    case "pause":
      transition(GAME_STATES.PAUSED);
      break;
    case "resume":
      transition(GAME_STATES.PLAYING);
      break;
    case "restart-level":
      restartLevel();
      break;
    case "continue":
      transition(GAME_STATES.LEVEL_SELECT);
      break;
    case "setting-change":
      if (data.key === "musicVolume") {
        audioManager.setMusicVolume(data.value);
      } else if (data.key === "soundVolume") {
        audioManager.setSoundVolume(data.value);
      }
      break;
    case "developer-access":
      renderState();
      break;
    case "reset-settings":
      audioManager.resetSettings();
      renderState();
      gameUI.showToast("Audio settings restored to defaults.");
      break;
    case "fullscreen":
      void toggleFullscreen();
      break;
    default:
      break;
  }
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else {
      gameUI.showToast("Fullscreen is not supported by this browser.");
    }
    renderState();
  } catch (error) {
    console.error("Could not change fullscreen mode.", error);
    gameUI.showToast("Fullscreen could not be changed.");
  }
}

gameUI = new GameUI(
  screenHost,
  gameInterface,
  handleUiAction,
  { devMode: new URLSearchParams(window.location.search).get("dev") === "1" },
);
inputController = attachInput(canvas, metronome, {
  getState: () => stateManager.state,
  pause: () => transition(GAME_STATES.PAUSED),
  resume: () => transition(GAME_STATES.PLAYING),
  restartCurrentLevel: restartLevel,
  handleEscape,
  moveRoute: (deltaSeconds, direction) =>
    routeRunner.update(deltaSeconds, direction, platformManager.routeOpen),
});
document.addEventListener("fullscreenchange", () => {
  if (stateManager.state === GAME_STATES.SETTINGS) {
    renderState();
  }
});

function simulate(deltaSeconds) {
  inputController.update(deltaSeconds);
  metronome.update(deltaSeconds);
  platformManager.update(deltaSeconds, metronome.cadencePerMinute);
}

function advanceGame(deltaSeconds) {
  gameSession.elapsedSeconds += deltaSeconds;
  simulate(deltaSeconds);
  completeLevel();
}

function gameLoop(timestampMilliseconds) {
  const timestampSeconds = timestampMilliseconds / 1000;
  const deltaSeconds =
    previousFrameTime === null
      ? 0
      : Math.min(timestampSeconds - previousFrameTime, PHYSICS.maximumDeltaSeconds);
  previousFrameTime = timestampSeconds;

  if (stateManager.state === GAME_STATES.PLAYING) {
    accumulatedTime += deltaSeconds;
    if (accumulatedTime >= frameInterval) {
      advanceGame(accumulatedTime);
      accumulatedTime %= frameInterval;
      renderGameScene();
    }
  } else if (
    stateManager.state === GAME_STATES.PAUSED ||
    (stateManager.state === GAME_STATES.SETTINGS &&
      stateManager.previousState === GAME_STATES.PAUSED)
  ) {
    renderGameScene();
  }

  animationFrameId = window.requestAnimationFrame(gameLoop);
}

function startGameLoop() {
  if (animationFrameId !== null) {
    return;
  }

  renderState();
  animationFrameId = window.requestAnimationFrame(gameLoop);
}

startGameLoop();