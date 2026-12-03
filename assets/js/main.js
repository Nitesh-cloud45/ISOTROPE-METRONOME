import { CANVAS, INITIAL_GAME_STATE, PHYSICS, TARGET_FPS } from "./config.js";
import { drawEnvironment } from "./environment.js";
import { attachInput } from "./input.js";
import { Metronome } from "./metronome.js";
import { GAME_STATES, GameStateManager } from "./gameState.js";
import { getLevel, getLevelStages, LEVELS } from "./levels.js";
import { drawPlatforms, PlatformManager } from "./platforms.js";
import { calculateStars, ProgressStore } from "./progress.js";
import { AudioManager } from "./audio.js";
import { RouteRunner } from "./route.js";
import { GameUI } from "./ui.js";
import { TemperatureSystem } from "./temperature.js";
import { HazardSystem } from "./particles.js";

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
  chamberIndex: 0,
  completedChambers: [],
  gameOverMessage: "",
  stars: 1,
  showSecondaryRig: false,
};
const metronome = new Metronome();
const secondaryMetronome = new Metronome({
  pivotX: 860,
  pivotY: 292,
  readoutX: 1038,
  rigLabel: "RIG 02",
});
const metronomes = [metronome, secondaryMetronome];
const platformManager = new PlatformManager(getLevel(gameSession.currentLevelId));
const routeRunner = new RouteRunner();
const temperatureSystem = new TemperatureSystem();
const hazardSystem = new HazardSystem(1);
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

function getCurrentLevel() {
  return getLevel(gameSession.currentLevelId);
}

function getCurrentStage() {
  const level = getCurrentLevel();
  return getLevelStages(level)[gameSession.chamberIndex] ?? level;
}

function configureRigLayout(stage) {
  gameSession.showSecondaryRig =
    stage.rigAssignments?.includes(1) === true;
  metronome.pivotX = gameSession.showSecondaryRig ? 420 : CANVAS.width / 2;
  metronome.readoutX = gameSession.showSecondaryRig ? 24 : 952;
  secondaryMetronome.pivotX = 860;
  secondaryMetronome.readoutX = 1038;
  metronome.isSelected = true;
  secondaryMetronome.isSelected = false;
  inputController?.setActiveMetronome(0);
}

function getRigCadences(stage = getCurrentStage()) {
  const temperatureModifier =
    stage.temperatureEnabled ? temperatureSystem.cadenceModifier : 0;
  return metronomes.map((rig) => rig.cadencePerMinute + temperatureModifier);
}

function drawFinalReactorSequence(context, timeSeconds) {
  const stages = getLevelStages(getCurrentLevel());
  const isReactorFinal =
    gameSession.currentLevelId === 2 && gameSession.chamberIndex === 3;
  const isSingularityFinal =
    gameSession.currentLevelId === 5 &&
    gameSession.chamberIndex === stages.length - 1;
  if ((!isReactorFinal && !isSingularityFinal) || !platformManager.routeOpen) {
    return;
  }
  context.save();
  context.globalCompositeOperation = "lighter";
  const ringCount = isSingularityFinal ? 7 : 4;
  const colors = isSingularityFinal
    ? ["#5df5ff", "#a78aff", "#ff73c8", "#ffae46"]
    : ["#b3ff68"];
  for (let ring = 0; ring < ringCount; ring += 1) {
    const color = colors[ring % colors.length];
    const progress = (timeSeconds * (0.35 + ring * 0.08) + ring * 0.18) % 1;
    context.globalAlpha = 1 - progress;
    context.strokeStyle = color;
    context.lineWidth = isSingularityFinal ? 2.5 : 3;
    context.shadowColor = color;
    context.shadowBlur = isSingularityFinal ? 28 : 24;
    context.beginPath();
    context.arc(
      CANVAS.width / 2,
      310,
      64 + progress * (isSingularityFinal ? 205 : 150),
      0,
      Math.PI * 2,
    );
    context.stroke();
  }
  if (isSingularityFinal) {
    context.globalAlpha = 0.92;
    context.font = "bold 12px 'DM Mono', monospace";
    context.textAlign = "center";
    context.fillStyle = "#f2f6ff";
    context.fillText("SINGULARITY STABILIZING", CANVAS.width / 2, 477);
  }
  context.restore();
}

function renderGameScene() {
  const level = getCurrentLevel();
  const stage = getCurrentStage();
  drawEnvironment(
    context,
    gameSession.elapsedSeconds,
    stage.id ?? gameSession.chamberIndex + 1,
    level.id,
  );
  drawPlatforms(context, platformManager, gameSession.elapsedSeconds);
  routeRunner.draw(context, gameSession.elapsedSeconds, platformManager.routeOpen);
  if (stage.temperatureEnabled) temperatureSystem.draw(context);
  if (hazardSystem.hasHazards) hazardSystem.draw(context);
  metronome.draw(context);
  if (gameSession.showSecondaryRig) secondaryMetronome.draw(context);
  drawFinalReactorSequence(context, gameSession.elapsedSeconds);
  const platformCount = platformManager.platforms.length;
  const synchronizedCount = platformManager.synchronizedCount;
  const routeStatus = platformManager.routeOpen
    ? "The exit route is active."
    : "The exit route is locked.";
  const platformReadout = platformManager.platforms
    .map(
      (platform) =>
        `Platform ${platform.id} ${platform.status.toLowerCase()} on Rig ${platform.rigIndex + 1}, ${platform.currentCadence.toFixed(1)} of ${platform.targetCadence.toFixed(1)} cycles per minute`,
    )
    .join(". ");
  if (objectiveElement) {
    if (stage !== level) {
      const sequenceHint = platformManager.nextSequencePlatformId
        ? `Next: Platform ${platformManager.nextSequencePlatformId}.`
        : "";
      objectiveElement.textContent =
        `${stage.name}: ${stage.description} ` +
        (platformManager.routeOpen
          ? "Route open."
          : `Synchronize platforms (${synchronizedCount}/${platformCount}). ${sequenceHint}`);
    } else {
      objectiveElement.textContent = platformManager.routeOpen
        ? `All ${platformCount} platform cadences are synchronized. The route is open.`
        : `Synchronize the platform cadences to open the route (${synchronizedCount}/${platformCount} confirmed).`;
    }
  }
  if (stateManager.state === GAME_STATES.PLAYING && statusTextElement) {
    statusTextElement.textContent = platformManager.routeOpen
      ? "ROUTE OPEN"
      : `PLATFORMS ${synchronizedCount}/${platformCount}`;
  }
  const selectedRig = metronome.isSelected ? 1 : secondaryMetronome.isSelected ? 2 : 0;
  const rigReadout = gameSession.showSecondaryRig
    ? ` Rig 1 cadence ${metronome.cadencePerMinute.toFixed(1)}; Rig 2 cadence ${secondaryMetronome.cadencePerMinute.toFixed(1)}.`
    : "";
  const pauseStatus =
    stateManager.state === GAME_STATES.PAUSED ? "Experiment paused." : "Experiment active.";
  const temperatureReadout = stage.temperatureEnabled
    ? `Core temperature phase ${temperatureSystem.phase.toLowerCase()}, ${temperatureSystem.nextPhaseSeconds.toFixed(1)} seconds until the next phase.`
    : "";
  const activeHazardCount = hazardSystem.getHazardZones().length;
  const hazardReadout = hazardSystem.hasDangerousHazards
    ? `Hazards ${activeHazardCount > 0 ? "active" : "in a clear window"}, next active window in ${hazardSystem.getWarningSeconds().toFixed(1)} seconds.`
    : "";
  canvas.setAttribute(
    "aria-label",
    `${level.name} laboratory. Selected rig ${selectedRig}. Weight position ${selectedRig === 2 ? secondaryMetronome.weightPositionPercent : metronome.weightPositionPercent}% . Oscillation period ${selectedRig === 2 ? secondaryMetronome.periodSeconds : metronome.periodSeconds} seconds. Cadence ${metronome.cadencePerMinute.toFixed(1)} cycles per minute.${rigReadout} ${platformReadout}. ${temperatureReadout} ${hazardReadout} ${routeStatus} ${pauseStatus}`,
  );
}

function updateGameLabels() {
  const level = getLevel(gameSession.currentLevelId);
  const stages = getLevelStages(level);
  const stage = stages[gameSession.chamberIndex] ?? level;
  if (titleElement && level) {
    titleElement.textContent = level.id === 2 ? stage.name : level.name;
  }
  if (kickerElement && level) {
    if (stages.length > 1) {
      const segment = level.id === 2 ? "CHAMBER" : "STAGE";
      kickerElement.textContent =
        `SECTOR 0${level.id} · ${segment} ${gameSession.chamberIndex + 1}/${stages.length} · ${stage.name.toUpperCase()}`;
    } else {
      kickerElement.textContent = `SECTOR 0${level.id} · ${level.difficulty}`;
    }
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
    chamberIndex: gameSession.chamberIndex,
    completedChambers: gameSession.completedChambers,
    message: gameSession.gameOverMessage,
    stars: gameSession.stars,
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
    gameUI.devMode && gameUI.devTestingEnabled && levelId <= LEVELS.length;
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
  gameSession.chamberIndex = 0;
  gameSession.completedChambers = [];
  gameSession.gameOverMessage = "";
  const shouldShowTutorial =
    levelId === 1 &&
    !progressStore.progress.completedLevels.includes(1) &&
    !progressStore.progress.tutorialDismissed;
  gameSession.tutorialStep = shouldShowTutorial ? 0 : -1;
  metronome.reset();
  secondaryMetronome.reset();
  configureCurrentChamber();
  platformManager.update(0, getRigCadences());
  routeRunner.reset();
  temperatureSystem.reset();
  audioManager.startMusic();
  audioManager.playEffect("confirm");
  transition(GAME_STATES.TUTORIAL);
}

function configureCurrentChamber() {
  const level = getLevel(gameSession.currentLevelId);
  const chamber = getLevelStages(level)[gameSession.chamberIndex] ?? level;
  platformManager.setLevel(chamber);
  temperatureSystem.reset();
  hazardSystem.setConfiguration(chamber.hazards ?? [], chamber.id ?? 0);
  configureRigLayout(chamber);
  routeRunner.reset();
}

function restartLevel() {
  gameSession.elapsedSeconds = 0;
  gameSession.chamberIndex = 0;
  gameSession.completedChambers = [];
  gameSession.gameOverMessage = "";
  metronome.reset();
  secondaryMetronome.reset();
  configureCurrentChamber();
  platformManager.update(0, getRigCadences());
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

  const stages = getLevelStages(getLevel(gameSession.currentLevelId));
  if (gameSession.chamberIndex < stages.length - 1) {
    const completedId = stages[gameSession.chamberIndex].id;
    if (!gameSession.completedChambers.includes(completedId)) {
      gameSession.completedChambers.push(completedId);
    }
    gameSession.chamberIndex += 1;
    metronome.reset();
    secondaryMetronome.reset();
    configureCurrentChamber();
    platformManager.update(0, getRigCadences());
    updateGameLabels();
    audioManager.playEffect("confirm");
    return;
  }

  progressStore.completeLevel(
    gameSession.currentLevelId,
    gameSession.completionTime,
    gameSession.accuracy,
  );
  gameSession.stars = calculateStars(
    gameSession.accuracy,
    gameSession.completionTime,
    gameSession.currentLevelId,
  );
  audioManager.playEffect("confirm");
  transition(GAME_STATES.LEVEL_COMPLETE);
  if (gameSession.currentLevelId === 5) {
    window.setTimeout(() => {
      if (
        stateManager.state === GAME_STATES.LEVEL_COMPLETE &&
        gameSession.currentLevelId === 5
      ) {
        transition(GAME_STATES.MAIN_MENU);
      }
    }, 5000);
  }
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
inputController = attachInput(canvas, metronomes, {
  getState: () => stateManager.state,
  getRigCount: () => (gameSession.showSecondaryRig ? 2 : 1),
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
  secondaryMetronome.update(deltaSeconds);
  const stage = getCurrentStage();
  if (stage.temperatureEnabled) {
    temperatureSystem.update(deltaSeconds);
  }
  if (hazardSystem.hasHazards) {
    hazardSystem.update(deltaSeconds);
    if (routeRunner.isMoving && hazardSystem.collidesWith({ x: routeRunner.x, y: 650, radius: 10 })) {
      gameSession.gameOverMessage =
        "Hazard contact interrupted the synchronization run. Restart and try a different timing window.";
      transition(GAME_STATES.GAME_OVER);
      return;
    }
  }
  const previousStatuses = platformManager.platforms.map((platform) => platform.status);
  platformManager.update(
    deltaSeconds,
    getRigCadences(stage).map((cadence) => Math.max(1, cadence)),
  );
  platformManager.platforms.forEach((platform, index) => {
    const previousStatus = previousStatuses[index];
    if (platform.status === "ALIGNING" && previousStatus !== "ALIGNING") {
      audioManager.playEffect("near");
    } else if (platform.status === "SYNCED" && previousStatus !== "SYNCED") {
      audioManager.playEffect("confirm");
    } else if (platform.status === "UNSYNCED" && previousStatus !== "UNSYNCED") {
      audioManager.playEffect("miss");
    }
  });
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