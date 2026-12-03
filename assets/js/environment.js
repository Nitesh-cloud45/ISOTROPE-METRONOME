import { CANVAS, COLORS } from "./config.js";

const CENTER_X = CANVAS.width * 0.5;
const CENTER_Y = 310;
const RING_RADII = [118, 166, 216, 267];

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

function drawBackground(context) {
  const gradient = context.createLinearGradient(0, 0, 0, CANVAS.height);
  gradient.addColorStop(0, "#172a69");
  gradient.addColorStop(0.55, "#101c4b");
  gradient.addColorStop(1, "#14204b");
  context.fillStyle = gradient;
  context.fillRect(0, 0, CANVAS.width, CANVAS.height);

  const ambient = context.createRadialGradient(CENTER_X, 270, 20, CENTER_X, 310, 540);
  ambient.addColorStop(0, "rgba(56, 154, 255, 0.32)");
  ambient.addColorStop(0.55, "rgba(97, 81, 225, 0.14)");
  ambient.addColorStop(1, "rgba(22, 38, 103, 0)");
  context.fillStyle = ambient;
  context.fillRect(0, 0, CANVAS.width, CANVAS.height);

  context.strokeStyle = COLORS.grid;
  context.lineWidth = 1;
  for (let x = 26; x < CANVAS.width; x += 48) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, CANVAS.height);
    context.stroke();
  }
  for (let y = 24; y < CANVAS.height; y += 48) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(CANVAS.width, y);
    context.stroke();
  }

  const vignette = context.createRadialGradient(CENTER_X, 320, 220, CENTER_X, 320, 720);
  vignette.addColorStop(0, "rgba(2, 6, 25, 0)");
  vignette.addColorStop(1, "rgba(4, 8, 38, 0.34)");
  context.fillStyle = vignette;
  context.fillRect(0, 0, CANVAS.width, CANVAS.height);
}

function drawFloor(context) {
  const horizon = 505;
  const floor = context.createLinearGradient(0, horizon, 0, CANVAS.height);
  floor.addColorStop(0, "rgba(38, 63, 119, 0.9)");
  floor.addColorStop(1, "#17234b");
  context.fillStyle = floor;
  context.fillRect(0, horizon, CANVAS.width, CANVAS.height - horizon);

  context.strokeStyle = "rgba(131, 183, 255, 0.24)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, horizon);
  context.lineTo(CANVAS.width, horizon);
  context.stroke();

  for (let x = -300; x <= CANVAS.width + 300; x += 100) {
    context.beginPath();
    context.moveTo(CENTER_X + (x - CENTER_X) * 0.18, horizon);
    context.lineTo(x, CANVAS.height);
    context.stroke();
  }
  for (let y = 535; y < CANVAS.height; y += 38) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(CANVAS.width, y);
    context.stroke();
  }

  for (let index = 0; index < 7; index += 1) {
    const x = 56 + index * 190;
    context.fillStyle = "rgba(67, 102, 120, 0.18)";
    context.fillRect(x, 537, 82, 3);
    context.fillStyle = "rgba(123, 165, 181, 0.32)";
    context.fillRect(x + 7, 536, 3, 5);
    context.fillRect(x + 72, 536, 3, 5);
  }
}

function drawPerimeterMachinery(context) {
  const sides = [
    { x: 28, side: 1 },
    { x: CANVAS.width - 92, side: -1 },
  ];

  sides.forEach(({ x, side }) => {
    const gradient = context.createLinearGradient(x, 0, x + 64, 0);
    gradient.addColorStop(0, "#243b87");
    gradient.addColorStop(0.5, "#4260a4");
    gradient.addColorStop(1, "#1c2f71");
    context.fillStyle = gradient;
    roundedRect(context, x, 101, 64, 390, 8);
    context.fill();
    context.strokeStyle = "rgba(127, 165, 184, 0.25)";
    context.lineWidth = 1;
    context.stroke();

    for (let index = 0; index < 5; index += 1) {
      const y = 132 + index * 72;
      context.fillStyle = "#172653";
      roundedRect(context, x + 12, y, 40, 48, 4);
      context.fill();
      context.strokeStyle = "rgba(155, 190, 255, 0.38)";
      context.stroke();

      context.fillStyle = index === 1 || index === 3 ? "rgba(93, 245, 255, 0.92)" : "rgba(186, 203, 255, 0.68)";
      context.fillRect(x + 20, y + 10, 24, 2);
      context.fillStyle = "rgba(171, 194, 255, 0.48)";
      context.fillRect(x + 20, y + 19, 17, 2);
      context.fillRect(x + 20, y + 27, 21, 2);
      context.beginPath();
      context.arc(x + 20 + (side < 0 ? 24 : 0), y + 39, 2, 0, Math.PI * 2);
      context.fillStyle = index === 2 ? COLORS.magenta : index === 4 ? COLORS.orange : COLORS.cyan;
      context.fill();
    }

    context.fillStyle = "rgba(55, 80, 94, 0.45)";
    context.fillRect(x + 6, 493, 52, 9);
    context.fillStyle = "rgba(122, 166, 184, 0.27)";
    for (let bolt = 0; bolt < 3; bolt += 1) {
      context.beginPath();
      context.arc(x + 13 + bolt * 19, 497.5, 1.5, 0, Math.PI * 2);
      context.fill();
    }
  });

  for (let index = 0; index < 6; index += 1) {
    const x = 185 + index * 182;
    context.fillStyle = index % 2 === 0 ? "#2a4387" : "#26376f";
    roundedRect(context, x, 64, 95, 18, 4);
    context.fill();
    context.fillStyle = "rgba(175, 203, 255, 0.5)";
    context.fillRect(x + 9, 70, 29, 2);
    context.fillStyle = index % 2 === 0 ? "rgba(93, 245, 255, 0.8)" : "rgba(255, 115, 200, 0.72)";
    context.fillRect(x + 72, 69, 8, 4);
  }
}

function drawContainmentRings(context, timeSeconds) {
  context.save();
  context.translate(CENTER_X, CENTER_Y);

  RING_RADII.forEach((radius, index) => {
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.strokeStyle = index % 2 === 0 ? "rgba(81, 215, 255, 0.64)" : "rgba(177, 135, 255, 0.48)";
    context.lineWidth = index === 3 ? 10 : 8;
    context.stroke();

    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.strokeStyle = "rgba(179, 218, 255, 0.58)";
    context.lineWidth = 1;
    context.stroke();

    context.beginPath();
    context.arc(0, 0, radius - 5, 0, Math.PI * 2);
    context.strokeStyle = "rgba(21, 37, 86, 0.78)";
    context.lineWidth = 2;
    context.stroke();

    const count = index === 3 ? 52 : 42;
    for (let mark = 0; mark < count; mark += 1) {
      const angle = (mark / count) * Math.PI * 2;
      const inner = radius - (mark % 5 === 0 ? 13 : 7);
      const outer = radius + (mark % 5 === 0 ? 13 : 7);
      context.beginPath();
      context.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      context.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      context.strokeStyle = mark % 5 === 0 ? "rgba(137, 183, 200, 0.52)" : "rgba(113, 153, 170, 0.25)";
      context.lineWidth = mark % 5 === 0 ? 1.5 : 1;
      context.stroke();
    }
  });

  context.globalCompositeOperation = "lighter";
  RING_RADII.forEach((radius, index) => {
    const angle = timeSeconds * (0.32 + index * 0.055) * (index % 2 === 0 ? 1 : -1) + index * 0.8;
    const glowColor = index % 3 === 0 ? COLORS.violet : index % 2 === 0 ? COLORS.cyan : COLORS.blue;
    const trailLength = index === 3 ? 0.48 : 0.67;
    const halo = context.createRadialGradient(0, 0, radius - 9, 0, 0, radius + 10);
    halo.addColorStop(0, "rgba(45, 136, 177, 0)");
    halo.addColorStop(0.45, index % 2 === 0 ? "rgba(42, 218, 255, 0.22)" : "rgba(164, 95, 255, 0.18)");
    halo.addColorStop(1, "rgba(45, 136, 177, 0)");
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.strokeStyle = halo;
    context.lineWidth = 23;
    context.stroke();

    context.beginPath();
    context.arc(0, 0, radius, angle, angle + trailLength);
    context.strokeStyle = glowColor;
    context.lineWidth = index === 3 ? 2 : 2.5;
    context.shadowColor = glowColor;
    context.shadowBlur = 17;
    context.stroke();
    context.shadowBlur = 0;

    const pulseAngle = angle + trailLength;
    const pulseX = Math.cos(pulseAngle) * radius;
    const pulseY = Math.sin(pulseAngle) * radius;
    const pulse = context.createRadialGradient(pulseX, pulseY, 0, pulseX, pulseY, 12);
    pulse.addColorStop(0, "rgba(238, 255, 255, 0.95)");
    pulse.addColorStop(0.28, glowColor);
    pulse.addColorStop(1, "rgba(98, 229, 238, 0)");
    context.fillStyle = pulse;
    context.beginPath();
    context.arc(pulseX, pulseY, 12, 0, Math.PI * 2);
    context.fill();
  });
  context.restore();

  context.globalCompositeOperation = "source-over";
}

function drawChamber(context) {
  const chamberGlow = context.createRadialGradient(CENTER_X, CENTER_Y, 12, CENTER_X, CENTER_Y, 150);
  chamberGlow.addColorStop(0, "rgba(53, 172, 190, 0.2)");
  chamberGlow.addColorStop(0.45, "rgba(47, 106, 148, 0.1)");
  chamberGlow.addColorStop(1, "rgba(25, 55, 80, 0)");
  context.fillStyle = chamberGlow;
  context.beginPath();
  context.arc(CENTER_X, CENTER_Y, 150, 0, Math.PI * 2);
  context.fill();

  const core = context.createRadialGradient(CENTER_X - 20, CENTER_Y - 25, 5, CENTER_X, CENTER_Y, 79);
  core.addColorStop(0, "#3d6991");
  core.addColorStop(0.45, "#244477");
  core.addColorStop(1, "#172a59");
  context.fillStyle = core;
  context.beginPath();
  context.arc(CENTER_X, CENTER_Y, 79, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "rgba(111, 240, 255, 0.78)";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(CENTER_X, CENTER_Y, 80, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = "rgba(163, 130, 255, 0.64)";
  context.lineWidth = 1;
  context.beginPath();
  context.arc(CENTER_X, CENTER_Y, 69, 0, Math.PI * 2);
  context.stroke();

  context.save();
  context.translate(CENTER_X, CENTER_Y);
  context.rotate(-0.3);
  context.strokeStyle = "rgba(125, 176, 190, 0.35)";
  context.lineWidth = 1;
  context.beginPath();
  context.ellipse(0, 0, 52, 20, 0, 0, Math.PI * 2);
  context.stroke();
  context.rotate(0.6);
  context.beginPath();
  context.ellipse(0, 0, 52, 20, 0, 0, Math.PI * 2);
  context.stroke();
  context.restore();

  const isotope = context.createRadialGradient(CENTER_X - 4, CENTER_Y - 8, 1, CENTER_X, CENTER_Y, 22);
  isotope.addColorStop(0, "#e5ffff");
  isotope.addColorStop(0.16, COLORS.cyan);
  isotope.addColorStop(0.48, "#398fa9");
  isotope.addColorStop(1, "rgba(35, 101, 128, 0)");
  context.fillStyle = isotope;
  context.beginPath();
  context.arc(CENTER_X, CENTER_Y, 22, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "rgba(172, 219, 225, 0.72)";
  context.font = "9px 'DM Mono', monospace";
  context.textAlign = "center";
  context.fillText("ISOTOPE CORE", CENTER_X, CENTER_Y + 105);
}

function drawContainmentBarriers(context) {
  const barrierY = 536;
  const barrierWidth = 288;
  const barrierHeight = 12;

  [-1, 1].forEach((side) => {
    const x = CENTER_X + side * 335 - (side < 0 ? barrierWidth : 0);
    const gradient = context.createLinearGradient(x, barrierY, x + barrierWidth, barrierY);
    gradient.addColorStop(0, "rgba(61, 93, 110, 0.82)");
    gradient.addColorStop(0.5, "rgba(113, 150, 164, 0.74)");
    gradient.addColorStop(1, "rgba(46, 77, 94, 0.82)");
    context.fillStyle = gradient;
    roundedRect(context, x, barrierY, barrierWidth, barrierHeight, 3);
    context.fill();
    context.strokeStyle = "rgba(155, 198, 211, 0.34)";
    context.lineWidth = 1;
    context.stroke();

    context.fillStyle = "rgba(15, 27, 37, 0.92)";
    context.fillRect(x + 12, barrierY + 3, barrierWidth - 24, 2);
    context.fillStyle = "rgba(98, 229, 238, 0.78)";
    for (let marker = 0; marker < 8; marker += 1) {
      context.fillRect(x + 18 + marker * 35, barrierY + 4, 13, 1);
    }
  });

  context.fillStyle = "#142330";
  roundedRect(context, CENTER_X - 198, 554, 396, 36, 5);
  context.fill();
  context.strokeStyle = "rgba(117, 157, 176, 0.28)";
  context.lineWidth = 1;
  context.stroke();
  context.fillStyle = "rgba(110, 150, 168, 0.35)";
  context.fillRect(CENTER_X - 165, 568, 330, 2);
  context.fillStyle = "rgba(98, 229, 238, 0.66)";
  context.fillRect(CENTER_X - 46, 567, 92, 3);
}

function drawAtmosphere(context, timeSeconds) {
  context.save();
  context.globalCompositeOperation = "lighter";
  for (let index = 0; index < 28; index += 1) {
    const seed = index * 91.73;
    const x = (Math.sin(seed * 1.71) * 0.5 + 0.5) * CANVAS.width;
    const travel = (timeSeconds * (8 + (index % 7) * 2) + seed * 17) % 440;
    const y = 70 + travel;
    const flicker = 0.25 + (Math.sin(timeSeconds * 2.4 + seed) * 0.5 + 0.5) * 0.55;
    const size = index % 9 === 0 ? 2 : 1;
    context.globalAlpha = flicker;
    context.fillStyle = index % 6 === 0 ? COLORS.violet : COLORS.cyan;
    context.shadowColor = context.fillStyle;
    context.shadowBlur = index % 9 === 0 ? 9 : 4;
    context.beginPath();
    context.arc(x, y, size, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  const beams = [
    { x: 240, color: "rgba(59, 169, 198, 0.05)" },
    { x: 1015, color: "rgba(103, 106, 201, 0.045)" },
  ];
  beams.forEach(({ x, color }) => {
    const shift = Math.sin(timeSeconds * 0.22 + x) * 24;
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x + shift, 82);
    context.lineTo(x + 104 + shift, 82);
    context.lineTo(x + 240 + shift, 530);
    context.lineTo(x - 70 + shift, 530);
    context.closePath();
    context.fill();
  });
}

function drawDecorativeLabels(context) {
  context.font = "8px 'DM Mono', monospace";
  context.fillStyle = "rgba(139, 170, 184, 0.62)";
  context.textAlign = "left";
  context.fillText("MAGNETIC CONTAINMENT ARRAY", 114, 132);
  context.fillText("CRYOGENIC COIL // 04", 114, 145);
  context.textAlign = "right";
  context.fillText("PARTICLE TRACKING", 1166, 132);
  context.fillText("SENSOR BANK // 12", 1166, 145);

  context.strokeStyle = "rgba(98, 229, 238, 0.28)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(114, 154);
  context.lineTo(185, 154);
  context.moveTo(1166, 154);
  context.lineTo(1095, 154);
  context.stroke();

  context.fillStyle = "rgba(110, 145, 161, 0.6)";
  context.textAlign = "center";
  context.fillText("CYCLOTRON CHAMBER  /  VIEW 01", CENTER_X, 37);
}

function drawQuantumField(context, timeSeconds) {
  const colors = [COLORS.cyan, COLORS.violet, COLORS.magenta];
  context.save();
  context.globalCompositeOperation = "lighter";
  context.lineWidth = 2;
  for (let band = 0; band < 3; band += 1) {
    const pulse = Math.sin(timeSeconds * 0.8 + band) * 0.035;
    context.globalAlpha = 0.28 + pulse;
    context.strokeStyle = colors[band];
    context.shadowColor = colors[band];
    context.shadowBlur = 12;
    context.beginPath();
    context.ellipse(
      CENTER_X,
      315,
      425 + band * 34,
      132 + band * 18,
      timeSeconds * (band % 2 === 0 ? 0.08 : -0.07),
      0,
      Math.PI * 2,
    );
    context.stroke();
  }
  for (let node = 0; node < 7; node += 1) {
    const x = 170 + node * 157;
    const y = 250 + Math.sin(timeSeconds * 1.4 + node * 0.9) * 34;
    const radius = 4 + (Math.sin(timeSeconds * 2 + node) + 1) * 2;
    context.globalAlpha = 0.82;
    context.fillStyle = colors[node % colors.length];
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 0.22;
    context.beginPath();
    context.arc(x, y, radius * 2.8, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
  context.shadowBlur = 0;
  context.font = "8px 'DM Mono', monospace";
  context.textAlign = "center";
  context.fillStyle = "rgba(222, 219, 255, 0.86)";
  context.fillText("QUANTUM DRIFT // PHASE LATTICE", CENTER_X, 37);
  context.restore();
}

function drawThermalReactor(context, timeSeconds) {
  const pulse = 0.5 + (Math.sin(timeSeconds * 1.3) + 1) * 0.18;
  const colors = ["#ffae46", "#ff73c8", "#ffd76f"];
  context.save();
  context.globalCompositeOperation = "lighter";
  context.translate(CENTER_X, CENTER_Y);
  for (let ring = 0; ring < 3; ring += 1) {
    const radiusX = 162 + ring * 38;
    const radiusY = 44 + ring * 16;
    context.save();
    context.rotate(timeSeconds * (ring % 2 === 0 ? 0.12 : -0.1) + ring * 0.7);
    context.globalAlpha = 0.44 + pulse * 0.24;
    context.strokeStyle = colors[ring];
    context.shadowColor = colors[ring];
    context.shadowBlur = 18;
    context.lineWidth = ring === 1 ? 5 : 2;
    context.beginPath();
    context.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }
  for (let stream = 0; stream < 6; stream += 1) {
    const x = -340 + stream * 136;
    const wave = Math.sin(timeSeconds * 1.8 + stream * 0.9) * 18;
    context.globalAlpha = 0.22 + pulse * 0.16;
    context.fillStyle = colors[stream % colors.length];
    context.shadowColor = context.fillStyle;
    context.shadowBlur = 14;
    context.fillRect(x + wave, -208, 3, 416);
  }
  context.restore();

  context.save();
  context.font = "8px 'DM Mono', monospace";
  context.textAlign = "center";
  context.fillStyle = "rgba(255, 222, 185, 0.9)";
  context.fillText("THERMAL COLLAPSE // EXPANSION CYCLE", CENTER_X, 37);
  context.restore();
}

function drawSingularity(context, timeSeconds) {
  const colors = [COLORS.cyan, COLORS.violet, COLORS.magenta, COLORS.orange];
  const pulse = 0.5 + (Math.sin(timeSeconds * 1.7) + 1) * 0.2;
  context.save();
  context.globalCompositeOperation = "lighter";
  context.translate(CENTER_X, CENTER_Y);
  for (let ring = 0; ring < 5; ring += 1) {
    context.save();
    context.rotate(timeSeconds * (ring % 2 === 0 ? 0.16 : -0.13) + ring * 0.52);
    context.globalAlpha = 0.38 + pulse * 0.2;
    context.strokeStyle = colors[ring % colors.length];
    context.shadowColor = colors[ring % colors.length];
    context.shadowBlur = 20;
    context.lineWidth = ring === 2 ? 5 : 2;
    context.beginPath();
    context.ellipse(
      0,
      0,
      96 + ring * 49,
      35 + ring * 19,
      ring * 0.12,
      0,
      Math.PI * 2,
    );
    context.stroke();
    context.restore();
  }
  for (let particle = 0; particle < 16; particle += 1) {
    const angle = timeSeconds * (0.25 + (particle % 4) * 0.08) + particle * 0.91;
    const radius = 138 + (particle % 5) * 31;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius * 0.48;
    context.globalAlpha = 0.48 + pulse * 0.35;
    context.fillStyle = colors[particle % colors.length];
    context.beginPath();
    context.arc(x, y, particle % 4 === 0 ? 3.5 : 2, 0, Math.PI * 2);
    context.fill();
  }
  const core = context.createRadialGradient(0, 0, 4, 0, 0, 72);
  core.addColorStop(0, "rgba(244, 251, 255, 0.96)");
  core.addColorStop(0.12, "rgba(167, 138, 255, 0.82)");
  core.addColorStop(0.45, "rgba(255, 115, 200, 0.26)");
  core.addColorStop(1, "rgba(93, 245, 255, 0)");
  context.fillStyle = core;
  context.beginPath();
  context.arc(0, 0, 72, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.save();
  context.font = "8px 'DM Mono', monospace";
  context.textAlign = "center";
  context.fillStyle = "rgba(236, 224, 255, 0.94)";
  context.fillText("THE FINAL SINGULARITY // REACTOR CORE", CENTER_X, 37);
  context.restore();
}

export function drawEnvironment(context, timeSeconds, chamberId = 1, levelId = 1) {
  context.save();
  drawBackground(context);
  if (chamberId > 1) {
    context.globalAlpha = 0.35;
    context.fillStyle = chamberId === 2 ? COLORS.magenta : chamberId === 3 ? COLORS.violet : COLORS.orange;
    context.fillRect(0, 88, CANVAS.width, 7);
    context.globalAlpha = 1;
  }
  drawFloor(context);
  drawPerimeterMachinery(context);
  drawContainmentRings(context, timeSeconds);
  drawChamber(context);
  drawContainmentBarriers(context);
  drawAtmosphere(context, timeSeconds);
  drawDecorativeLabels(context);
  if (levelId === 3) drawQuantumField(context, timeSeconds);
  if (levelId === 4) drawThermalReactor(context, timeSeconds);
  if (levelId === 5) drawSingularity(context, timeSeconds);
  context.restore();
}
