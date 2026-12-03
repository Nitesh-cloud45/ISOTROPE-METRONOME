export const TEMPERATURE_PHASE = Object.freeze({
  EXPANDING: "EXPANSION",
  CONTRACTING: "CONTRACTION",
  STABLE: "STABLE",
});

export class TemperatureSystem {
  constructor(cycleSeconds = 12) {
    this.cycleSeconds = cycleSeconds;
    this.elapsedSeconds = 0;
  }

  reset() {
    this.elapsedSeconds = 0;
  }

  update(deltaSeconds) {
    this.elapsedSeconds += Math.max(0, deltaSeconds);
  }

  get phase() {
    const cycleTime = this.elapsedSeconds % this.cycleSeconds;
    if (cycleTime < this.cycleSeconds * 0.42) return TEMPERATURE_PHASE.EXPANDING;
    if (cycleTime < this.cycleSeconds * 0.82) return TEMPERATURE_PHASE.CONTRACTING;
    return TEMPERATURE_PHASE.STABLE;
  }

  get normalizedTemperature() {
    const progress = (this.elapsedSeconds % this.cycleSeconds) / this.cycleSeconds;
    if (this.phase === TEMPERATURE_PHASE.EXPANDING) return progress / 0.42;
    if (this.phase === TEMPERATURE_PHASE.CONTRACTING) return 1 - ((progress - 0.42) / 0.40);
    return 1 - ((progress - 0.82) / 0.18);
  }

  get celsius() {
    return -196.4 + this.normalizedTemperature * 124;
  }

  get cadenceModifier() {
    if (this.phase === TEMPERATURE_PHASE.EXPANDING) return 0.35;
    if (this.phase === TEMPERATURE_PHASE.CONTRACTING) return -0.35;
    return 0;
  }

  get nextPhaseSeconds() {
    const cycleTime = this.elapsedSeconds % this.cycleSeconds;
    const limit =
      this.phase === TEMPERATURE_PHASE.EXPANDING ? this.cycleSeconds * 0.42 :
      this.phase === TEMPERATURE_PHASE.CONTRACTING ? this.cycleSeconds * 0.82 :
      this.cycleSeconds;
    return Math.max(0, limit - cycleTime);
  }

  draw(context) {
    const x = 1068;
    const y = 82;
    context.save();
    context.fillStyle = "rgba(12, 25, 69, 0.92)";
    context.fillRect(x, y, 158, 52);
    context.strokeStyle = "rgba(93, 245, 255, 0.5)";
    context.strokeRect(x, y, 158, 52);
    context.font = "8px 'DM Mono', monospace";
    context.fillStyle = "#dce8ff";
    context.fillText(`CORE TEMP  ${this.celsius.toFixed(1)} C`, x + 10, y + 14);
    context.fillStyle = "rgba(113, 139, 204, 0.65)";
    context.fillRect(x + 10, y + 26, 138, 5);
    context.fillStyle =
      this.phase === TEMPERATURE_PHASE.EXPANDING ? "#ffae46" :
      this.phase === TEMPERATURE_PHASE.CONTRACTING ? "#5df5ff" : "#b3ff68";
    context.fillRect(x + 10, y + 26, 138 * this.normalizedTemperature, 5);
    context.fillStyle = "#b9c9ef";
    context.fillText(`${this.phase}  ${this.nextPhaseSeconds.toFixed(1)}s`, x + 10, y + 44);
    context.restore();
  }
}