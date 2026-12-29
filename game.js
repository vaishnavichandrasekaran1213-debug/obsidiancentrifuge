/**
 * Obsidian Centrifuge
 * Phase 1: canvas, responsive rendering, quarry scene, and player foundation.
 */

const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const depthReadout = document.querySelector("#depth-readout");
const oreReadout = document.querySelector("#ore-readout");

const state = {
  width: 0,
  height: 0,
  pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
  elapsed: 0,
  lastFrame: 0,
  keys: new Set(),
  player: { x: 0, y: 0, radius: 18, speed: 180 },
  ore: 0,
};

const random = (seed) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  state.width = bounds.width;
  state.height = bounds.height;
  state.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(state.width * state.pixelRatio);
  canvas.height = Math.floor(state.height * state.pixelRatio);
  context.setTransform(state.pixelRatio, 0, 0, state.pixelRatio, 0, 0);

  if (!state.player.x) {
    state.player.x = state.width * 0.5;
    state.player.y = state.height * 0.53;
  }
}

function drawQuarry() {
  const { width, height } = state;
  const background = context.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, "#252728");
  background.addColorStop(0.55, "#17191a");
  background.addColorStop(1, "#090a0b");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  // Stratified quarry walls.
  for (let layer = 0; layer < 8; layer += 1) {
    const y = height * 0.16 + layer * height * 0.105;
    context.beginPath();
    context.moveTo(0, y);
    for (let x = 0; x <= width; x += 48) {
      context.lineTo(x, y + Math.sin(x * 0.012 + layer) * 14 + random(layer * 8 + x) * 10);
    }
    context.lineTo(width, y + height * 0.1);
    context.lineTo(0, y + height * 0.1);
    context.closePath();
    context.fillStyle = `rgba(${31 - layer}, ${34 - layer}, ${34 - layer}, 0.8)`;
    context.fill();
    context.strokeStyle = "rgba(176, 165, 139, 0.08)";
    context.stroke();
  }

  // Subtle quarry grid.
  context.strokeStyle = "rgba(231, 226, 215, 0.045)";
  context.lineWidth = 1;
  for (let x = 0; x < width; x += 48) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }
  for (let y = 0; y < height; y += 48) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  // Centrifuge arena.
  const centerX = width * 0.5;
  const centerY = height * 0.53;
  const arenaRadius = Math.min(width, height) * 0.31;
  context.save();
  context.translate(centerX, centerY);
  context.rotate(state.elapsed * 0.12);
  for (let ring = 0; ring < 3; ring += 1) {
    context.beginPath();
    context.arc(0, 0, arenaRadius * (0.55 + ring * 0.22), 0, Math.PI * 2);
    context.strokeStyle = `rgba(215, 163, 61, ${0.18 - ring * 0.035})`;
    context.stroke();
  }
  context.restore();

  const vignette = context.createRadialGradient(centerX, centerY, arenaRadius * 0.3, centerX, centerY, Math.max(width, height) * 0.72);
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(0, 0, 0, 0.72)");
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);
}

function drawPlayer() {
  const { x, y, radius } = state.player;
  context.save();
  context.translate(x, y);
  context.rotate(state.elapsed * 0.8);
  context.shadowColor = "rgba(240, 195, 90, 0.7)";
  context.shadowBlur = 18;
  context.fillStyle = "#d7a33d";
  context.beginPath();
  context.moveTo(0, -radius);
  context.lineTo(radius * 0.72, 0);
  context.lineTo(0, radius);
  context.lineTo(-radius * 0.72, 0);
  context.closePath();
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = "#ffe2a0";
  context.stroke();
  context.restore();
}

function update(delta) {
  const direction = { x: 0, y: 0 };
  if (state.keys.has("ArrowLeft") || state.keys.has("a")) direction.x -= 1;
  if (state.keys.has("ArrowRight") || state.keys.has("d")) direction.x += 1;
  if (state.keys.has("ArrowUp") || state.keys.has("w")) direction.y -= 1;
  if (state.keys.has("ArrowDown") || state.keys.has("s")) direction.y += 1;

  const length = Math.hypot(direction.x, direction.y) || 1;
  state.player.x += (direction.x / length) * state.player.speed * delta;
  state.player.y += (direction.y / length) * state.player.speed * delta;
  state.player.x = Math.max(30, Math.min(state.width - 30, state.player.x));
  state.player.y = Math.max(70, Math.min(state.height - 45, state.player.y));
  state.ore = Math.floor(state.elapsed * 2.4);

  depthReadout.textContent = `${(state.elapsed * 0.7).toFixed(1).padStart(4, "0")}m`;
  oreReadout.textContent = String(state.ore).padStart(3, "0");
}

function frame(timestamp) {
  const delta = Math.min((timestamp - state.lastFrame) / 1000 || 0, 0.05);
  state.lastFrame = timestamp;
  state.elapsed += delta;
  update(delta);
  drawQuarry();
  drawPlayer();
  window.requestAnimationFrame(frame);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  state.keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
});
window.addEventListener("keyup", (event) => {
  state.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
});

resizeCanvas();
window.requestAnimationFrame(frame);
