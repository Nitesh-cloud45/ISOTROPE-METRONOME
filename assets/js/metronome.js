import { COLORS, METRONOME, PHYSICS } from "./config.js";

const TRAIL_SEGMENTS = 36;

function roundedRect(context, x, y, width, height, radius) {
  const corner = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + corner, y);
  context.arcTo(x + width, y, x + width, y + height, corner);
  context.arcTo(x + width, y + height, x, y + height, corner);
  context.arcTo(x, y + height, x, y + height, corner);
  context.arcTo(x, y, x + width, y, corner);
  context.closePath();
}

export class Metronome {
  constructor(options = {}) {
    this.pivotX = options.pivotX ?? METRONOME.pivotX;
    this.pivotY = options.pivotY ?? METRONOME.pivotY;
    this.readoutX = options.readoutX ?? 952;
    this.rigLabel = options.rigLabel ?? "RIG 01";
    this.armLengthPixels = options.armLengthPixels ?? METRONOME.armLengthPixels;
    this.minimumWeightDistancePixels =
      options.minimumWeightDistancePixels ?? METRONOME.minimumWeightDistancePixels;
    this.maximumWeightDistancePixels =
      options.maximumWeightDistancePixels ?? METRONOME.maximumWeightDistancePixels;
    this.weightRadiusPixels = options.weightRadiusPixels ?? METRONOME.weightRadiusPixels;
    this.maximumAngleRadians = options.maximumAngleRadians ?? METRONOME.maximumAngleRadians;
    this.weightDistancePixels = this.clampWeightDistance(
      options.weightDistancePixels ?? METRONOME.initialWeightDistancePixels,
    );
    this.initialAngleRadians = options.initialAngleRadians ?? 0.27;
    this.angleRadians = this.initialAngleRadians;
    this.angularVelocity = 0;
    this.accumulatedTime = 0;
    this.isDraggingWeight = false;
    this.isSelected = options.isSelected ?? true;
    this.isWeightHovered = false;
    this.trailAlpha = 0.22;
    this.mechanicalPulse = 0;
  }

  get effectiveLengthMeters() {
    return this.weightDistancePixels / PHYSICS.pixelsPerMeter;
  }

  get periodSeconds() {
    return 2 * Math.PI * Math.sqrt(this.effectiveLengthMeters / PHYSICS.gravity);
  }

  get cadencePerMinute() {
    return 60 / this.periodSeconds;
  }

  get weightPositionPercent() {
    const travel =
      this.maximumWeightDistancePixels - this.minimumWeightDistancePixels;
    return ((this.weightDistancePixels - this.minimumWeightDistancePixels) / travel) * 100;
  }

  get weightPosition() {
    return {
      x: this.pivotX + Math.sin(this.angleRadians) * this.weightDistancePixels,
      y: this.pivotY + Math.cos(this.angleRadians) * this.weightDistancePixels,
    };
  }

  clampWeightDistance(distancePixels) {
    return Math.max(
      this.minimumWeightDistancePixels,
      Math.min(this.maximumWeightDistancePixels, distancePixels),
    );
  }

  isWeightHit(pointerX, pointerY) {
    const weight = this.weightPosition;
    const hitRadius = this.weightRadiusPixels + 12;
    const dx = pointerX - weight.x;
    const dy = pointerY - weight.y;
    return dx * dx + dy * dy <= hitRadius * hitRadius;
  }

  containsRigPoint(pointerX, pointerY) {
    return (
      pointerX >= this.pivotX - 100 &&
      pointerX <= this.pivotX + 100 &&
      pointerY >= this.pivotY - 55 &&
      pointerY <= 520
    );
  }

  reset() {
    this.weightDistancePixels = this.clampWeightDistance(METRONOME.initialWeightDistancePixels);
    this.angleRadians = this.initialAngleRadians;
    this.angularVelocity = 0;
    this.accumulatedTime = 0;
    this.isDraggingWeight = false;
    this.isSelected = true;
    this.isWeightHovered = false;
    this.mechanicalPulse = 0;
    this.trailAlpha = 0.22;
  }

  setWeightDistance(distancePixels) {
    if (!Number.isFinite(distancePixels)) {
      return;
    }

    this.weightDistancePixels = this.clampWeightDistance(distancePixels);
    this.mechanicalPulse = 1;
  }

  beginWeightDrag(pointerX, pointerY) {
    if (!this.isWeightHit(pointerX, pointerY)) {
      return false;
    }

    this.isSelected = true;
    this.isDraggingWeight = true;
    this.dragWeightTo(pointerX, pointerY);
    return true;
  }

  dragWeightTo(pointerX, pointerY) {
    if (!this.isDraggingWeight || !Number.isFinite(pointerX) || !Number.isFinite(pointerY)) {
      return;
    }

    const axisX = Math.sin(this.angleRadians);
    const axisY = Math.cos(this.angleRadians);
    const projectedDistance =
      (pointerX - this.pivotX) * axisX + (pointerY - this.pivotY) * axisY;
    this.setWeightDistance(projectedDistance);
  }

  endWeightDrag() {
    this.isDraggingWeight = false;
  }

  update(deltaSeconds) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
      return;
    }

    this.accumulatedTime += Math.min(deltaSeconds, PHYSICS.maximumDeltaSeconds);
    while (this.accumulatedTime >= PHYSICS.fixedStepSeconds) {
      const step = PHYSICS.fixedStepSeconds;
      const acceleration =
        (-PHYSICS.gravity / this.effectiveLengthMeters) * Math.sin(this.angleRadians);
      this.angularVelocity += acceleration * step;
      this.angularVelocity *= Math.exp(-PHYSICS.angularDampingPerSecond * step);
      this.angleRadians += this.angularVelocity * step;

      if (Math.abs(this.angleRadians) > this.maximumAngleRadians) {
        this.angleRadians = Math.sign(this.angleRadians) * this.maximumAngleRadians;
        this.angularVelocity *= -0.82;
      }

      this.accumulatedTime -= step;
    }

    this.mechanicalPulse = Math.max(0, this.mechanicalPulse - deltaSeconds * 2.4);
    this.trailAlpha = 0.14 + Math.min(Math.abs(this.angularVelocity) * 0.24, 0.2);
  }

  drawTrail(context) {
    const swingExtent = this.maximumAngleRadians;
    const centerRadius =
      (this.minimumWeightDistancePixels + this.maximumWeightDistancePixels) / 2;
    const angularSpan = swingExtent * 2;

    context.save();
    context.lineCap = "round";
    for (let segment = 0; segment < TRAIL_SEGMENTS; segment += 1) {
      const startAngle = -swingExtent + (angularSpan * segment) / TRAIL_SEGMENTS;
      const endAngle = -swingExtent + (angularSpan * (segment + 1)) / TRAIL_SEGMENTS;
      const intensity = Math.sin((segment / TRAIL_SEGMENTS) * Math.PI);
      context.beginPath();
      context.arc(this.pivotX, this.pivotY, centerRadius, startAngle, endAngle);
      context.strokeStyle = `rgba(93, 245, 255, ${this.trailAlpha * (0.25 + intensity * 0.75)})`;
      context.lineWidth = segment % 6 === 0 ? 2 : 1;
      context.stroke();
    }

    context.strokeStyle = "rgba(172, 195, 245, 0.45)";
    context.lineWidth = 1;
    [-1, 1].forEach((side) => {
      const angle = side * swingExtent;
      context.beginPath();
      context.moveTo(
        this.pivotX + Math.sin(angle) * (this.minimumWeightDistancePixels - 7),
        this.pivotY + Math.cos(angle) * (this.minimumWeightDistancePixels - 7),
      );
      context.lineTo(
        this.pivotX + Math.sin(angle) * (this.maximumWeightDistancePixels + 10),
        this.pivotY + Math.cos(angle) * (this.maximumWeightDistancePixels + 10),
      );
      context.stroke();
    });
    context.restore();
  }

  drawSelection(context) {
    const left = this.pivotX - 88;
    const right = this.pivotX + 88;
    const top = this.pivotY - 58;
    const bottom = 514;
    const cornerSize = 12;

    context.save();
    context.strokeStyle = this.isSelected
      ? "rgba(255, 174, 70, 0.92)"
      : "rgba(164, 190, 239, 0.4)";
    context.lineWidth = this.isSelected ? 1.5 : 1;
    context.shadowColor = this.isSelected ? COLORS.orange : "transparent";
    context.shadowBlur = this.isSelected ? 8 : 0;

    context.beginPath();
    context.moveTo(left + cornerSize, top);
    context.lineTo(left, top);
    context.lineTo(left, top + cornerSize);
    context.moveTo(right - cornerSize, top);
    context.lineTo(right, top);
    context.lineTo(right, top + cornerSize);
    context.moveTo(left, bottom - cornerSize);
    context.lineTo(left, bottom);
    context.lineTo(left + cornerSize, bottom);
    context.moveTo(right - cornerSize, bottom);
    context.lineTo(right, bottom);
    context.lineTo(right, bottom - cornerSize);
    context.stroke();
    context.restore();
  }

  drawSupport(context) {
    const baseY = 500;

    context.save();
    const supportGradient = context.createLinearGradient(this.pivotX - 28, 0, this.pivotX + 28, 0);
    supportGradient.addColorStop(0, "#374a7b");
    supportGradient.addColorStop(0.5, "#7b7193");
    supportGradient.addColorStop(1, "#2c3d70");
    context.fillStyle = supportGradient;
    roundedRect(context, this.pivotX - 27, this.pivotY - 43, 54, 53, 6);
    context.fill();
    context.strokeStyle = "rgba(161, 197, 208, 0.52)";
    context.lineWidth = 1;
    context.stroke();

    context.fillStyle = "#324778";
    roundedRect(context, this.pivotX - 12, this.pivotY + 10, 24, baseY - this.pivotY - 20, 5);
    context.fill();
    context.strokeStyle = "rgba(133, 171, 188, 0.36)";
    context.stroke();

    context.fillStyle = "#405c95";
    roundedRect(context, this.pivotX - 62, baseY - 15, 124, 26, 5);
    context.fill();
    context.strokeStyle = "rgba(133, 171, 188, 0.5)";
    context.stroke();

    context.fillStyle = "rgba(255, 194, 93, 0.92)";
    context.fillRect(this.pivotX - 39, baseY - 5, 78, 2);
    context.fillStyle = "rgba(151, 185, 198, 0.45)";
    [-1, 1].forEach((side) => {
      context.beginPath();
      context.arc(this.pivotX + side * 48, baseY - 2, 2, 0, Math.PI * 2);
      context.fill();
    });
    context.restore();
  }

  drawArm(context) {
    const endpoint = {
      x: this.pivotX + Math.sin(this.angleRadians) * this.armLengthPixels,
      y: this.pivotY + Math.cos(this.angleRadians) * this.armLengthPixels,
    };
    const gradient = context.createLinearGradient(
      this.pivotX - 5,
      this.pivotY,
      endpoint.x + 5,
      endpoint.y,
    );
    gradient.addColorStop(0, "#744a42");
    gradient.addColorStop(0.34, "#ffe09a");
    gradient.addColorStop(0.5, "#c37548");
    gradient.addColorStop(0.72, "#fff0bc");
    gradient.addColorStop(1, "#8f5347");

    context.save();
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(this.pivotX, this.pivotY);
    context.lineTo(endpoint.x, endpoint.y);
    context.strokeStyle = "rgba(4, 10, 16, 0.8)";
    context.lineWidth = 11;
    context.stroke();

    context.beginPath();
    context.moveTo(this.pivotX, this.pivotY);
    context.lineTo(endpoint.x, endpoint.y);
    context.strokeStyle = gradient;
    context.lineWidth = 6;
    context.shadowColor = "rgba(255, 174, 70, 0.68)";
    context.shadowBlur = 7;
    context.stroke();
    context.shadowBlur = 0;

    const axisX = Math.sin(this.angleRadians);
    const axisY = Math.cos(this.angleRadians);
    for (
      let distance = this.minimumWeightDistancePixels;
      distance <= this.maximumWeightDistancePixels;
      distance += 11
    ) {
      const tickLength = Math.round(distance / 11) % 2 === 0 ? 8 : 5;
      const x = this.pivotX + axisX * distance;
      const y = this.pivotY + axisY * distance;
      context.beginPath();
      context.moveTo(x - (axisY * tickLength) / 2, y + (axisX * tickLength) / 2);
      context.lineTo(x + (axisY * tickLength) / 2, y - (axisX * tickLength) / 2);
      context.strokeStyle = "rgba(202, 229, 232, 0.72)";
      context.lineWidth = 1;
      context.stroke();
    }
    context.restore();
  }

  drawWeight(context) {
    const { x, y } = this.weightPosition;
    const radius = this.weightRadiusPixels;
    const pulse = this.mechanicalPulse * 4;

    context.save();
    context.globalCompositeOperation = "lighter";
    const glow = context.createRadialGradient(x, y, radius * 0.25, x, y, radius * 2.4 + pulse);
    glow.addColorStop(0, "rgba(255, 184, 70, 0.52)");
    glow.addColorStop(1, "rgba(255, 115, 82, 0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, radius * 2.4 + pulse, 0, Math.PI * 2);
    context.fill();
    context.restore();

    const weightGradient = context.createRadialGradient(x - 6, y - 7, 2, x, y, radius);
    weightGradient.addColorStop(0, "#fff8d8");
    weightGradient.addColorStop(0.22, "#ffe087");
    weightGradient.addColorStop(0.62, "#f18d45");
    weightGradient.addColorStop(1, "#883c57");
    context.fillStyle = weightGradient;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle =
      this.isDraggingWeight || this.isWeightHovered
        ? COLORS.gold
        : "rgba(255, 224, 172, 0.92)";
    context.lineWidth = this.isDraggingWeight || this.isWeightHovered ? 2.5 : 1.5;
    context.stroke();

    context.fillStyle = "rgba(235, 255, 255, 0.85)";
    context.beginPath();
    context.arc(x, y, 3.2, 0, Math.PI * 2);
    context.fill();
  }

  drawPivot(context) {
    context.save();
    const pulseRadius = 19 + this.mechanicalPulse * 5;
    context.beginPath();
    context.arc(this.pivotX, this.pivotY, pulseRadius, 0, Math.PI * 2);
    context.strokeStyle = `rgba(255, 174, 70, ${0.14 + this.mechanicalPulse * 0.25})`;
    context.lineWidth = 2;
    context.stroke();

    const pivotGradient = context.createRadialGradient(
      this.pivotX - 4,
      this.pivotY - 5,
      1,
      this.pivotX,
      this.pivotY,
      15,
    );
    pivotGradient.addColorStop(0, "#fff3d4");
    pivotGradient.addColorStop(0.2, "#e2ad62");
    pivotGradient.addColorStop(0.55, "#7b4e56");
    pivotGradient.addColorStop(1, "#302d67");
    context.fillStyle = pivotGradient;
    context.beginPath();
    context.arc(this.pivotX, this.pivotY, 15, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(255, 218, 147, 0.9)";
    context.lineWidth = 1.5;
    context.stroke();
    context.fillStyle = COLORS.orange;
    context.beginPath();
    context.arc(this.pivotX, this.pivotY, 4, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  drawReadout(context) {
    const x = this.readoutX;
    const y = 247;
    const width = 218;
    const height = 152;

    context.save();
    context.fillStyle = "rgba(24, 37, 91, 0.94)";
    roundedRect(context, x, y, width, height, 5);
    context.fill();
    context.strokeStyle = "rgba(139, 179, 255, 0.62)";
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = "rgba(255, 174, 70, 0.9)";
    context.fillRect(x + 13, y + 13, 3, 14);

    context.textAlign = "left";
    context.font = "9px 'DM Mono', monospace";
    context.fillStyle = "rgba(223, 231, 255, 0.94)";
    context.fillText(
      this.isSelected ? `${this.rigLabel} // SELECTED` : `${this.rigLabel} // CLICK TO SELECT`,
      x + 24,
      y + 23,
    );
    context.strokeStyle = "rgba(146, 174, 255, 0.4)";
    context.beginPath();
    context.moveTo(x + 14, y + 37);
    context.lineTo(x + width - 14, y + 37);
    context.stroke();

    const rows = [
      { label: "WEIGHT POSITION", value: `${this.weightPositionPercent.toFixed(0)}%`, y: y + 61 },
      { label: "OSCILLATION PERIOD", value: `${this.periodSeconds.toFixed(2)} s`, y: y + 90 },
      { label: "CADENCE", value: `${this.cadencePerMinute.toFixed(1)} /min`, y: y + 119 },
    ];

    rows.forEach(({ label, value, y: rowY }) => {
      context.font = "8px 'DM Mono', monospace";
      context.fillStyle = "rgba(182, 197, 238, 0.96)";
      context.textAlign = "left";
      context.fillText(label, x + 15, rowY);
      context.fillStyle = label === "WEIGHT POSITION" ? COLORS.cyan : COLORS.text;
      context.textAlign = "right";
      context.fillText(value, x + width - 15, rowY);
    });

    const meterX = x + 15;
    const meterY = y + height - 14;
    const meterWidth = width - 30;
    context.fillStyle = "rgba(120, 147, 211, 0.48)";
    context.fillRect(meterX, meterY, meterWidth, 2);
    context.fillStyle = COLORS.orange;
    context.shadowColor = COLORS.orange;
    context.shadowBlur = 6;
    context.fillRect(meterX, meterY, meterWidth * (this.weightPositionPercent / 100), 2);
    context.shadowBlur = 0;
    context.restore();
  }

  draw(context) {
    this.drawSelection(context);
    this.drawTrail(context);
    this.drawSupport(context);
    this.drawArm(context);
    this.drawWeight(context);
    this.drawPivot(context);
    this.drawReadout(context);
  }
}