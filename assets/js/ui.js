import { CANVAS } from "./config.js";

export function drawPauseOverlay(context) {
  context.save();
  context.fillStyle = "rgba(3, 8, 14, 0.72)";
  context.fillRect(0, 0, CANVAS.width, CANVAS.height);

  const panelWidth = 350;
  const panelHeight = 154;
  const x = (CANVAS.width - panelWidth) / 2;
  const y = (CANVAS.height - panelHeight) / 2;
  context.fillStyle = "rgba(8, 19, 29, 0.97)";
  context.fillRect(x, y, panelWidth, panelHeight);
  context.strokeStyle = "rgba(98, 229, 238, 0.7)";
  context.lineWidth = 1;
  context.strokeRect(x, y, panelWidth, panelHeight);

  context.textAlign = "center";
  context.font = "500 18px 'DM Mono', monospace";
  context.fillStyle = "#d9edf0";
  context.fillText("EXPERIMENT PAUSED", CANVAS.width / 2, y + 49);
  context.font = "10px 'DM Mono', monospace";
  context.fillStyle = "rgba(164, 191, 201, 0.9)";
  context.fillText("SPACE OR ESCAPE TO RESUME", CANVAS.width / 2, y + 84);
  context.fillStyle = "rgba(117, 153, 169, 0.82)";
  context.fillText("PRESS R TO RESTART", CANVAS.width / 2, y + 109);

  context.fillStyle = "rgba(98, 229, 238, 0.8)";
  context.fillRect(CANVAS.width / 2 - 36, y + 129, 72, 2);
  context.restore();
}