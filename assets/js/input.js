import { CANVAS, METRONOME } from "./config.js";

const KEYBOARD_CODES = new Set([
  "KeyA",
  "ArrowLeft",
  "KeyD",
  "ArrowRight",
  "KeyW",
  "ArrowUp",
  "KeyS",
  "ArrowDown",
  "Space",
  "KeyR",
  "Escape",
  "Tab",
]);
const EDITABLE_SELECTOR = "input, textarea, select, [contenteditable='true']";
const controllersByCanvas = new WeakMap();

export function attachInput(canvas, metronome, actions) {
  const existingController = controllersByCanvas.get(canvas);
  if (existingController) {
    return existingController;
  }

  const controller = new InputController(
    canvas,
    Array.isArray(metronome) ? metronome : [metronome],
    actions,
  );
  controllersByCanvas.set(canvas, controller);
  return controller;
}

class InputController {
  constructor(canvas, metronomes, actions) {
    this.canvas = canvas;
    this.metronomes = metronomes;
    this.metronome = metronomes[0];
    this.activeMetronomeIndex = 0;
    this.actions = actions;
    this.pressedKeys = new Set();
    this.dragPointerId = null;
    this.boundKeyDown = (event) => this.onKeyDown(event);
    this.boundKeyUp = (event) => this.onKeyUp(event);
    this.boundBlur = () => this.clearPressedKeys();
    this.boundVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        this.clearPressedKeys();
      }
    };
    this.boundPointerDown = (event) => this.onPointerDown(event);
    this.boundPointerMove = (event) => this.onPointerMove(event);
    this.boundPointerEnd = (event) => this.onPointerEnd(event);
    this.boundLostPointerCapture = (event) => this.onLostPointerCapture(event);

    window.addEventListener("keydown", this.boundKeyDown);
    window.addEventListener("keyup", this.boundKeyUp);
    window.addEventListener("blur", this.boundBlur);
    document.addEventListener("visibilitychange", this.boundVisibilityChange);
    canvas.addEventListener("pointerdown", this.boundPointerDown);
    canvas.addEventListener("pointermove", this.boundPointerMove);
    canvas.addEventListener("pointerup", this.boundPointerEnd);
    canvas.addEventListener("pointercancel", this.boundPointerEnd);
    canvas.addEventListener("lostpointercapture", this.boundLostPointerCapture);
  }

  getCanvasPosition(event) {
    const bounds = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * CANVAS.width,
      y: ((event.clientY - bounds.top) / bounds.height) * CANVAS.height,
    };
  }

  get availableMetronomes() {
    const count = this.actions.getRigCount?.() ?? this.metronomes.length;
    return this.metronomes.slice(0, count);
  }

  setActiveMetronome(index) {
    const rigs = this.availableMetronomes;
    if (rigs.length === 0) return;
    this.activeMetronomeIndex = Math.max(0, Math.min(index, rigs.length - 1));
    this.metronomes.forEach(
      (rig, rigIndex) => (rig.isSelected = rigIndex === this.activeMetronomeIndex),
    );
  }

  onKeyDown(event) {
    if (!KEYBOARD_CODES.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    const state = this.actions.getState();
    const isMovementKey = ["KeyA", "ArrowLeft", "KeyD", "ArrowRight"].includes(event.code);
    const isRouteKey = ["KeyW", "ArrowUp", "KeyS", "ArrowDown"].includes(event.code);
    const isPauseKey = event.code === "Space";
    const isRestartKey = event.code === "KeyR";
    const isEscapeKey = event.code === "Escape";
    const isRigSwitchKey = event.code === "Tab";
    const canEditGame = state === "PLAYING" || state === "PAUSED";

    if (
      (isMovementKey && state !== "PLAYING") ||
      (isRouteKey && state !== "PLAYING") ||
      (isPauseKey && !canEditGame) ||
      (isRestartKey && !canEditGame) ||
      (isRigSwitchKey && state !== "PLAYING") ||
      (!isMovementKey && !isRouteKey && !isPauseKey && !isRestartKey && !isEscapeKey && !isRigSwitchKey)
    ) {
      return;
    }

    if (
      event.target instanceof HTMLElement &&
      event.target.matches(EDITABLE_SELECTOR) &&
      !isEscapeKey
    ) {
      return;
    }
    if (isPauseKey && event.target instanceof HTMLButtonElement) {
      return;
    }

    event.preventDefault();
    const wasPressed = this.pressedKeys.has(event.code);
    this.pressedKeys.add(event.code);
    if (wasPressed || event.repeat) {
      return;
    }

    if (isPauseKey && state === "PLAYING") {
      this.actions.pause();
    } else if (isPauseKey && state === "PAUSED") {
      this.actions.resume();
    } else if (isEscapeKey) {
      this.actions.handleEscape();
    } else if (isRigSwitchKey && this.availableMetronomes.length > 1) {
      this.setActiveMetronome(
        (this.activeMetronomeIndex + 1) % this.availableMetronomes.length,
      );
    } else if (event.code === "KeyR") {
      this.clearPressedKeys();
      this.actions.restartCurrentLevel();
    }
  }

  onKeyUp(event) {
    this.pressedKeys.delete(event.code);
  }

  update(deltaSeconds) {
    if (
      this.actions.getState() !== "PLAYING" ||
      !Number.isFinite(deltaSeconds) ||
      deltaSeconds <= 0
    ) {
      return;
    }

    const moveTowardPivot =
      this.pressedKeys.has("KeyA") || this.pressedKeys.has("ArrowLeft");
    const moveAwayFromPivot =
      this.pressedKeys.has("KeyD") || this.pressedKeys.has("ArrowRight");
    const activeMetronome = this.availableMetronomes[this.activeMetronomeIndex];
    if (activeMetronome?.isSelected && moveTowardPivot !== moveAwayFromPivot) {
      const direction = moveTowardPivot ? -1 : 1;
      activeMetronome.setWeightDistance(
        activeMetronome.weightDistancePixels +
          direction * METRONOME.keyboardMovePixelsPerSecond * deltaSeconds,
      );
    }

    const moveTowardExit =
      this.pressedKeys.has("KeyW") || this.pressedKeys.has("ArrowUp");
    const moveAwayFromExit =
      this.pressedKeys.has("KeyS") || this.pressedKeys.has("ArrowDown");
    if (this.actions.moveRoute) {
      const direction =
        moveTowardExit === moveAwayFromExit ? 0 : moveTowardExit ? 1 : -1;
      this.actions.moveRoute(deltaSeconds, direction);
    }
  }

  onPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    if (this.actions.getState() !== "PLAYING") {
      return;
    }

    const position = this.getCanvasPosition(event);
    this.canvas.focus({ preventScroll: true });

    const rigs = this.availableMetronomes;
    const weightRigIndex = rigs.findIndex((rig) =>
      rig.isWeightHit(position.x, position.y),
    );
    if (weightRigIndex >= 0) {
      this.activeMetronomeIndex = weightRigIndex;
      rigs.forEach(
        (rig, index) => (rig.isSelected = index === weightRigIndex),
      );
      const rig = rigs[weightRigIndex];
      rig.beginWeightDrag(position.x, position.y);
      event.preventDefault();
      this.dragPointerId = event.pointerId;
      this.canvas.setPointerCapture(event.pointerId);
      this.canvas.classList.add("is-dragging-weight");
      this.canvas.classList.remove("is-weight-hover");
      return;
    }

    this.activeMetronomeIndex = rigs.findIndex((rig) =>
      rig.containsRigPoint(position.x, position.y),
    );
    rigs.forEach(
      (rig, index) => (rig.isSelected = index === this.activeMetronomeIndex),
    );
    if (this.activeMetronomeIndex >= 0) {
      event.preventDefault();
    }
  }

  onPointerMove(event) {
    const position = this.getCanvasPosition(event);
    const draggingMetronome = this.metronomes.find((rig) => rig.isDraggingWeight);
    if (this.dragPointerId === event.pointerId && draggingMetronome) {
      draggingMetronome.dragWeightTo(position.x, position.y);
      return;
    }

    const activeMetronome = this.availableMetronomes[this.activeMetronomeIndex];
    if (activeMetronome) {
      activeMetronome.isWeightHovered = activeMetronome.isWeightHit(position.x, position.y);
    }
    this.canvas.classList.toggle(
      "is-weight-hover",
      Boolean(activeMetronome?.isWeightHovered),
    );
  }

  onPointerEnd(event) {
    if (this.dragPointerId !== event.pointerId) {
      return;
    }

    this.finishWeightDrag();
    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }
  }

  onLostPointerCapture(event) {
    if (this.dragPointerId === event.pointerId) {
      this.finishWeightDrag();
    }
  }

  finishWeightDrag() {
    this.metronomes.forEach((rig) => rig.endWeightDrag());
    this.dragPointerId = null;
    this.canvas.classList.remove("is-dragging-weight");
  }

  clearPressedKeys() {
    this.pressedKeys.clear();
    if (this.dragPointerId !== null) {
      const pointerId = this.dragPointerId;
      this.finishWeightDrag();
      if (this.canvas.hasPointerCapture(pointerId)) {
        this.canvas.releasePointerCapture(pointerId);
      }
    }
  }
}