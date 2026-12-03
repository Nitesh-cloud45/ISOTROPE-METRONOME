import { CANVAS, COLORS } from "./config.js";

export const PLATFORM_STATUS = Object.freeze({
  UNSYNCED: "UNSYNCED",
  ALIGNING: "ALIGNING",
  SYNCED: "SYNCED",
});

export const PLATFORM_DRIVE_REFERENCE_CADENCE = 22;

const SYNC_CONFIRMATION_SECONDS = 0.75;
const PLATFORM_COLORS = Object.freeze({
  [PLATFORM_STATUS.UNSYNCED]: COLORS.orange,
  [PLATFORM_STATUS.ALIGNING]: COLORS.cyan,
  [PLATFORM_STATUS.SYNCED]: COLORS.lime,
});

function roundedRect(context, x, y, width, height, radius) {
  const corner = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + corner, y);
  context.arcTo(x + width, y, x + width, y + height, corner);
  context.arcTo(x + width, y + height, x, y + height, corner);
  context.arcTo(x, y + height, x, y, corner);
  context.arcTo(x, y, x + width, y, corner);
  context.closePath();
}

export class PlatformManager {
  constructor(level) {
    this.setLevel(level);
  }

  setLevel(level) {
    if (
      !level ||
      !Array.isArray(level.targetCadences) ||
      level.targetCadences.length === 0 ||
      level.targetCadences.some(
        (cadence) => !Number.isFinite(cadence) || cadence <= 0,
      ) ||
      !Number.isFinite(level.tolerance) ||
      level.tolerance <= 0
    ) {
      throw new Error("A platform level requires positive cadence targets and tolerance.");
    }

    this.tolerance = level.tolerance;
    this.sequential = level.sequential === true;
    this.latchSync = level.latchSync === true || this.sequential;
    this.sequenceOrder = level.sequenceOrder ?? level.targetCadences.map((_, index) => index);
    this.sequenceIndex = 0;
    this.platforms = level.targetCadences.map((targetCadence, index) => ({
      id: index + 1,
      targetCadence,
      gearRatio: targetCadence / PLATFORM_DRIVE_REFERENCE_CADENCE,
      rigIndex: level.rigAssignments?.[index] ?? 0,
      currentCadence: 0,
      error: targetCadence,
      status: PLATFORM_STATUS.UNSYNCED,
      alignmentSeconds: 0,
      latched: false,
    }));
  }

  update(deltaSeconds, sourceCadence) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      throw new RangeError("Platform update delta must be a finite non-negative value.");
    }
    const sourceCadences = Array.isArray(sourceCadence) ? sourceCadence : [sourceCadence];
    if (
      sourceCadences.length === 0 ||
      sourceCadences.some((cadence) => !Number.isFinite(cadence) || cadence <= 0)
    ) {
      throw new RangeError("Platform drive cadence must be finite and positive.");
    }

    this.platforms.forEach((platform) => {
      const rigCadence = sourceCadences[platform.rigIndex];
      if (!Number.isFinite(rigCadence)) {
        throw new RangeError(`Platform ${platform.id} has no cadence source for Rig ${platform.rigIndex + 1}.`);
      }
      platform.currentCadence = rigCadence * platform.gearRatio;
      platform.error = Math.abs(platform.targetCadence - platform.currentCadence);

      if (this.latchSync && platform.latched) {
        platform.status = PLATFORM_STATUS.SYNCED;
        return;
      }
      if (
        this.sequential &&
        platform.id !== this.sequenceOrder[this.sequenceIndex] + 1
      ) {
        platform.status = PLATFORM_STATUS.UNSYNCED;
        return;
      }

      if (platform.error > this.tolerance) {
        platform.status = PLATFORM_STATUS.UNSYNCED;
        platform.alignmentSeconds = 0;
        return;
      }

      platform.alignmentSeconds += deltaSeconds;
      platform.status =
        platform.alignmentSeconds >= SYNC_CONFIRMATION_SECONDS
          ? PLATFORM_STATUS.SYNCED
          : PLATFORM_STATUS.ALIGNING;
      if (platform.status === PLATFORM_STATUS.SYNCED && this.latchSync) {
        platform.latched = true;
        if (this.sequential) this.sequenceIndex += 1;
      }
    });
  }

  get nextSequencePlatformId() {
    if (!this.sequential || this.sequenceIndex >= this.sequenceOrder.length) {
      return null;
    }
    return this.sequenceOrder[this.sequenceIndex] + 1;
  }

  get synchronizedCount() {
    return this.platforms.filter(
      (platform) => platform.status === PLATFORM_STATUS.SYNCED,
    ).length;
  }

  get routeOpen() {
    return (
      this.platforms.length > 0 &&
      this.synchronizedCount === this.platforms.length
    );
  }
}

function drawPlatform(context, platform, tolerance, index, count, timeSeconds) {
  const spread = count > 1 ? 650 / (count - 1) : 0;
  const centerX = count > 1 ? 280 + index * spread : CANVAS.width / 2;
  const panelX = centerX - 84;
  const panelY = 566;
  const accent = PLATFORM_COLORS[platform.status];
  const pulse = 0.7 + (Math.sin(timeSeconds * 3.2 + index) + 1) * 0.15;

  context.save();
  context.shadowColor = accent;
  context.shadowBlur = platform.status === PLATFORM_STATUS.SYNCED ? 12 : 4;
  context.fillStyle = "rgba(20, 35, 91, 0.96)";
  roundedRect(context, panelX, panelY, 168, 54, 6);
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = `${accent}${platform.status === PLATFORM_STATUS.UNSYNCED ? "aa" : "dd"}`;
  context.lineWidth = 1.5;
  context.stroke();

  context.fillStyle = accent;
  context.globalAlpha = pulse;
  context.fillRect(panelX + 10, panelY + 10, 4, 12);
  context.globalAlpha = 1;
  context.font = "8px 'DM Mono', monospace";
  context.textAlign = "left";
  context.fillStyle = COLORS.text;
  context.fillText(`PLATFORM 0${platform.id}`, panelX + 20, panelY + 18);
  context.textAlign = "right";
  context.fillStyle = accent;
  context.fillText(platform.status, panelX + 157, panelY + 18);

  context.textAlign = "left";
  context.font = "8px 'DM Mono', monospace";
  context.fillStyle = "rgba(217, 229, 255, 0.88)";
  context.fillText(
    `${platform.currentCadence.toFixed(1)}  /  ${platform.targetCadence.toFixed(1)} /min`,
    panelX + 11,
    panelY + 37,
  );
  context.fillStyle = "rgba(114, 139, 204, 0.58)";
  context.fillRect(panelX + 11, panelY + 44, 146, 2);
  const alignment = Math.max(
    0,
    Math.min(1, 1 - platform.error / (tolerance * 4)),
  );
  context.fillStyle = accent;
  context.fillRect(panelX + 11, panelY + 44, 146 * alignment, 2);

  const baseX = centerX - 59;
  context.fillStyle = "rgba(35, 52, 103, 0.96)";
  roundedRect(context, baseX, 622, 118, 27, 4);
  context.fill();
  context.strokeStyle = "rgba(146, 181, 232, 0.52)";
  context.lineWidth = 1;
  context.stroke();
  context.fillStyle = accent;
  context.globalAlpha = pulse;
  for (let pad = 0; pad < 5; pad += 1) {
    context.fillRect(baseX + 11 + pad * 22, 630, 13, 3);
  }
  context.globalAlpha = 1;
  context.fillStyle = "rgba(15, 25, 68, 0.95)";
  context.fillRect(baseX + 9, 639, 100, 4);
  context.restore();
}

function drawRoute(context, platformManager, timeSeconds) {
  const routeY = 682;
  const routeColor = platformManager.routeOpen ? COLORS.lime : "#61759f";
  const gateX = 1135;
  const glow = platformManager.routeOpen
    ? 10 + (Math.sin(timeSeconds * 4) + 1) * 4
    : 0;

  context.save();
  context.strokeStyle = routeColor;
  context.lineWidth = 3;
  context.shadowColor = routeColor;
  context.shadowBlur = glow;
  context.beginPath();
  context.moveTo(196, routeY);
  context.lineTo(gateX, routeY);
  context.stroke();
  context.shadowBlur = 0;

  for (let light = 0; light < 18; light += 1) {
    const x = 214 + light * 49;
    context.fillStyle =
      platformManager.routeOpen && (light + Math.floor(timeSeconds * 8)) % 6 === 0
        ? COLORS.text
        : routeColor;
    context.globalAlpha = platformManager.routeOpen ? 0.95 : 0.38;
    context.fillRect(x, routeY - 2, 8, 4);
  }
  context.globalAlpha = 1;

  context.strokeStyle = platformManager.routeOpen ? COLORS.lime : "#8998bb";
  context.lineWidth = 3;
  context.shadowColor = platformManager.routeOpen ? COLORS.lime : "transparent";
  context.shadowBlur = glow;
  context.beginPath();
  context.moveTo(gateX - 22, 625);
  context.lineTo(gateX - 22, 675);
  context.lineTo(gateX + 22, 675);
  context.lineTo(gateX + 22, 625);
  context.stroke();
  context.shadowBlur = 0;
  context.fillStyle = platformManager.routeOpen
    ? "rgba(179, 255, 104, 0.2)"
    : "rgba(67, 83, 125, 0.28)";
  context.fillRect(gateX - 16, 634, 32, 38);
  context.font = "7px 'DM Mono', monospace";
  context.textAlign = "center";
  context.fillStyle = platformManager.routeOpen ? COLORS.lime : "#b5c3e3";
  context.fillText(platformManager.routeOpen ? "EXIT OPEN" : "EXIT LOCKED", gateX, 618);
  context.restore();
}

export function drawPlatforms(context, platformManager, timeSeconds) {
  drawRoute(context, platformManager, timeSeconds);
  platformManager.platforms.forEach((platform, index) => {
    drawPlatform(
      context,
      platform,
      platformManager.tolerance,
      index,
      platformManager.platforms.length,
      timeSeconds,
    );
  });
}
