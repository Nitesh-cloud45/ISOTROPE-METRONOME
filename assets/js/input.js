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
]);
const EDITABLE_SELECTOR = "input, textarea, select, [contenteditable='true']";
const controllersByCanvas = new WeakMap();

export function attachInput(canvas, metronome, actions) {
  const existingController = controllersByCanvas.get(canvas);
  if (existingController) {
    return existingController;
  }

  const controller = new InputController(canvas, metronome, actions);
  controllersByCanvas.set(canvas, controller);
  return controller;
}

class InputController {
  constructor(canvas, metronome, actions) {
    this.canvas = canvas;
    this.metronome = metronome;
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
    const canEditGame = state === "PLAYING" || state === "PAUSED";

    if (
      (isMovementKey && state !== "PLAYING") ||
      (isRouteKey && state !== "PLAYING") ||
      (isPauseKey && !canEditGame) ||
      (isRestartKey && !canEditGame) ||
      (!isMovementKey && !isRouteKey && !isPauseKey && !isRestartKey && !isEscapeKey)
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
    if (this.metronome.isSelected && moveTowardPivot !== moveAwayFromPivot) {
      const direction = moveTowardPivot ? -1 : 1;
      this.metronome.setWeightDistance(
        this.metronome.weightDistancePixels +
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

    if (this.metronome.beginWeightDrag(position.x, position.y)) {
      event.preventDefault();
      this.dragPointerId = event.pointerId;
      this.canvas.setPointerCapture(event.pointerId);
      this.canvas.classList.add("is-dragging-weight");
      this.canvas.classList.remove("is-weight-hover");
      return;
    }

    this.metronome.isSelected = this.metronome.containsRigPoint(position.x, position.y);
    if (this.metronome.isSelected) {
      event.preventDefault();
    }
  }

  onPointerMove(event) {
    const position = this.getCanvasPosition(event);
    if (this.dragPointerId === event.pointerId && this.metronome.isDraggingWeight) {
      this.metronome.dragWeightTo(position.x, position.y);
      return;
    }

    this.metronome.isWeightHovered = this.metronome.isWeightHit(position.x, position.y);
    this.canvas.classList.toggle("is-weight-hover", this.metronome.isWeightHovered);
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
    this.metronome.endWeightDrag();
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