import { COLORS } from "./config.js";

const START_X = 156;
const EXIT_X = 1135;
const WALK_SPEED = 190;
const FEET_Y = 677;

function roundedRect(context, x, y, width, height, radius) {
  const corner = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + corner, y);
  context.arcTo(x + width, y, x + width, y + height, corner);
  context.arcTo(x + width, y + height, x + width, y + height, corner);
  context.arcTo(x, y + height, x, y, corner);
  context.arcTo(x, y, x + width, y, corner);
  context.closePath();
}

export class RouteRunner {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = START_X;
    this.walkTime = 0;
    this.isMoving = false;
  }

  update(deltaSeconds, direction, routeOpen) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      throw new RangeError("Route movement delta must be a finite non-negative value.");
    }
    if (direction !== -1 && direction !== 0 && direction !== 1) {
      throw new RangeError("Route movement direction must be -1, 0, or 1.");
    }

    this.isMoving = routeOpen && direction !== 0;
    if (!this.isMoving) {
      return;
    }

    this.x = Math.max(
      START_X,
      Math.min(EXIT_X, this.x + direction * WALK_SPEED * deltaSeconds),
    );
    this.walkTime += deltaSeconds;
  }

  get reachedExit() {
    return this.x >= EXIT_X;
  }

  draw(context, timeSeconds, routeOpen) {
    const accent = routeOpen ? COLORS.cyan : "#8a9abf";
    const stride = this.isMoving ? Math.sin(this.walkTime * 14) * 3 : 0;
    const bodyTop = FEET_Y - 36;

    context.save();
    context.fillStyle = "rgba(8, 15, 44, 0.6)";
    context.beginPath();
    context.ellipse(this.x, FEET_Y - 1, 18, 4, 0, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = accent;
    context.lineWidth = 3;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(this.x - 5, FEET_Y - 9);
    context.lineTo(this.x - 6 - stride, FEET_Y - 2);
    context.moveTo(this.x + 5, FEET_Y - 9);
    context.lineTo(this.x + 6 + stride, FEET_Y - 2);
    context.stroke();

    context.shadowColor = accent;
    context.shadowBlur = routeOpen ? 9 : 2;
    context.fillStyle = "rgba(50, 81, 135, 0.98)";
    roundedRect(context, this.x - 11, bodyTop + 10, 22, 18, 5);
    context.fill();
    context.strokeStyle = accent;
    context.lineWidth = 1.5;
    context.stroke();
    context.shadowBlur = 0;

    context.fillStyle = "#b8d7e8";
    context.beginPath();
    context.arc(this.x, bodyTop + 4, 9, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = accent;
    context.stroke();
    context.fillStyle = "#17305d";
    roundedRect(context, this.x - 6, bodyTop + 1, 12, 4, 2);
    context.fill();

    context.fillStyle = routeOpen ? COLORS.lime : COLORS.orange;
    context.beginPath();
    context.arc(this.x, bodyTop + 18, 2.5, 0, Math.PI * 2);
    context.fill();

    const beaconPulse = 0.45 + (Math.sin(timeSeconds * 3) + 1) * 0.2;
    context.globalAlpha = beaconPulse;
    context.fillStyle = accent;
    context.beginPath();
    context.arc(this.x, bodyTop - 8, 2, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.restore();
  }
}
