import { COLORS } from "./config.js";
import { circlesIntersect } from "./collision.js";

export class HazardSystem {
  constructor(chamberId = 1) {
    this.setChamber(chamberId);
  }

  setChamber(chamberId) {
    const profiles = {
      0: [],
      1: ["decay-trails"],
      2: ["decay-trails", "moving-clusters"],
      3: ["decay-trails", "energy-streams"],
      4: ["decay-trails", "moving-clusters", "energy-streams", "reactor-pulses"],
    };
    this.setConfiguration(profiles[chamberId] ?? profiles[1], chamberId);
  }

  setConfiguration(hazards = [], chamberId = 0) {
    this.chamberId = chamberId;
    this.elapsedSeconds = 0;
    this.trails = [];
    this.streams = [];
    this.pulses = [];
    this.clusters = [];
    const hasDangerousTrail = hazards.includes("decay-trails");
    if (hasDangerousTrail || hazards.includes("decorative-trails")) this.trails = [
      {
        x: 480,
        y: 650,
        radius: 12,
        speed: 50,
        direction: 1,
        dangerous: hasDangerousTrail,
        cycle: 10,
      },
    ];
    if (hazards.includes("moving-clusters")) this.clusters = [
      { x: 360, y: 650, radius: 16, speed: 42 },
    ];
    if (hazards.includes("energy-streams")) this.streams = [
      { x: 505, y: 620, width: 22, height: 68, cycle: 7, offset: 0 },
    ];
    if (hazards.includes("reactor-pulses")) this.pulses = [
      { x: 640, y: 650, radius: 0, maxRadius: 105, cycle: 8 },
    ];
  }

  get hasHazards() {
    return this.trails.length + this.streams.length + this.pulses.length + this.clusters.length > 0;
  }

  get hasDangerousHazards() {
    return (
      this.trails.some((trail) => trail.dangerous) ||
      this.streams.length > 0 ||
      this.pulses.length > 0 ||
      this.clusters.length > 0
    );
  }

  update(deltaSeconds) {
    this.elapsedSeconds += Math.max(0, deltaSeconds);
    this.trails.forEach((trail) => {
      trail.x += trail.speed * trail.direction * deltaSeconds;
      if (trail.x > 1120) trail.x = 210;
      if (trail.x < 210) trail.x = 1120;
    });
    this.clusters.forEach((cluster) => {
      cluster.x += cluster.speed * deltaSeconds;
      if (cluster.x > 1120) cluster.x = 210;
    });
  }

  isStreamActive(stream) {
    const time = (this.elapsedSeconds + stream.offset) % stream.cycle;
    return time >= stream.cycle * 0.58;
  }

  isPulseDangerous(pulse) {
    const time = (this.elapsedSeconds % pulse.cycle) / pulse.cycle;
    pulse.radius = time > 0.45 ? pulse.maxRadius * ((time - 0.45) / 0.55) : 0;
    return time > 0.45 && time < 0.82;
  }

  isTrailDangerous(trail) {
    const cycleTime = this.elapsedSeconds % trail.cycle;
    return trail.dangerous && cycleTime >= trail.cycle * 0.45 && cycleTime < trail.cycle * 0.65;
  }

  getWarningSeconds() {
    const activations = [
      ...this.streams.map(({ cycle, offset }) => ({
        cycle,
        phase: (this.elapsedSeconds + offset) % cycle,
        start: cycle * 0.58,
      })),
      ...this.trails
        .filter((trail) => trail.dangerous)
        .map(({ cycle }) => ({
          cycle,
          phase: this.elapsedSeconds % cycle,
          start: cycle * 0.45,
        })),
      ...this.pulses.map(({ cycle }) => ({
        cycle,
        phase: this.elapsedSeconds % cycle,
        start: cycle * 0.45,
      })),
    ];
    if (activations.length === 0) {
      return 1.5 - (this.elapsedSeconds % 1.5);
    }

    return activations.reduce((soonest, hazard) => {
      const timeUntilActive =
        hazard.phase < hazard.start
          ? hazard.start - hazard.phase
          : hazard.cycle - hazard.phase + hazard.start;
      return Math.min(soonest, timeUntilActive);
    }, Number.POSITIVE_INFINITY);
  }

  getHazardZones() {
    const zones = [];
    this.trails.forEach((trail) => {
      if (this.isTrailDangerous(trail)) {
        zones.push({ ...trail, type: "decay-trail", active: true });
      }
    });
    this.clusters.forEach((cluster) => zones.push({ ...cluster, type: "moving-cluster", active: true }));
    this.streams.forEach((stream) => {
      if (this.isStreamActive(stream)) zones.push({
        type: "energy-stream",
        x: stream.x,
        y: stream.y,
        width: stream.width,
        height: stream.height,
        active: true,
      });
    });
    this.pulses.forEach((pulse) => {
      if (this.isPulseDangerous(pulse) && pulse.radius > 0) zones.push({
        type: "reactor-pulse",
        x: pulse.x,
        y: pulse.y,
        radius: pulse.radius,
        active: true,
      });
    });
    return zones;
  }

  collidesWith(point) {
    return this.getHazardZones().some((zone) => {
      if (zone.type !== "energy-stream") {
        return circlesIntersect(point, zone);
      }

      return (
        point.x + point.radius >= zone.x - zone.width / 2 &&
        point.x - point.radius <= zone.x + zone.width / 2 &&
        point.y + point.radius >= zone.y - zone.height / 2 &&
        point.y - point.radius <= zone.y + zone.height / 2
      );
    });
  }

  draw(context) {
    context.save();
    context.globalCompositeOperation = "lighter";
    this.streams.forEach((stream) => {
      const active = this.isStreamActive(stream);
      const warning = (this.elapsedSeconds + stream.offset) % stream.cycle > stream.cycle * 0.42;
      context.fillStyle = active ? "rgba(255,115,200,0.72)" : warning ? "rgba(255,174,70,0.24)" : "rgba(93,245,255,0.08)";
      context.shadowColor = active ? COLORS.magenta : COLORS.orange;
      context.shadowBlur = active ? 18 : 6;
      context.fillRect(stream.x - stream.width / 2, stream.y - stream.height / 2, stream.width, stream.height);
    });

    this.trails.forEach((trail, index) => {
      const active = this.isTrailDangerous(trail);
      const trailColor = active ? COLORS.magenta : trail.dangerous ? COLORS.orange : COLORS.magenta;
      context.fillStyle = trailColor;
      context.shadowColor = trailColor;
      context.shadowBlur = active ? 12 : 5;
      for (let particle = 0; particle < 5; particle += 1) {
        const offset = particle * 18 * trail.direction;
        context.globalAlpha = (active ? 0.45 : 0.2) + particle * 0.08;
        context.beginPath();
        context.arc(trail.x - offset, trail.y + Math.sin(this.elapsedSeconds * 3 + particle + index) * 9, trail.radius * (1 - particle * 0.12), 0, Math.PI * 2);
        context.fill();
      }
    });

    this.clusters.forEach((cluster, index) => {
      for (let particle = 0; particle < 4; particle += 1) {
        const angle = this.elapsedSeconds * (1 + index * 0.1) + particle * Math.PI / 2;
        context.globalAlpha = 0.72;
        context.fillStyle = COLORS.orange;
        context.beginPath();
        context.arc(cluster.x + Math.cos(angle) * 24, cluster.y + Math.sin(angle) * 12, 7, 0, Math.PI * 2);
        context.fill();
      }
    });

    this.pulses.forEach((pulse) => {
      if (this.isPulseDangerous(pulse)) {
        context.globalAlpha = 0.48;
        context.strokeStyle = COLORS.violet;
        context.lineWidth = 8;
        context.shadowColor = COLORS.magenta;
        context.shadowBlur = 18;
        context.beginPath();
        context.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
        context.stroke();
      }
    });
    context.restore();

    context.save();
    context.font = "8px 'DM Mono', monospace";
    context.textAlign = "right";
    const activeHazards = this.getHazardZones().length > 0;
    context.fillStyle = activeHazards ? COLORS.magenta : "#ffd9a0";
    if (this.hasDangerousHazards) {
      const label = activeHazards
        ? "HAZARD WINDOW ACTIVE"
        : `CLEAR WINDOW · NEXT IN ${this.getWarningSeconds().toFixed(1)}s`;
      context.fillText(label, 1240, 147);
    }
    context.restore();
  }
}