/**
 * Obsidian Centrifuge
 * Phase 1: canvas, responsive rendering, quarry scene, and player foundation.
 */

const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const depthReadout = document.querySelector("#depth-readout");
const oreReadout = document.querySelector("#ore-readout");
const collectedReadout = document.querySelector("#collected-readout");
const healthValue = document.querySelector("#health-value");
const healthFill = document.querySelector("#health-fill");
const separationProgressValue = document.querySelector("#separation-progress-value");
const separationProgressFill = document.querySelector("#separation-progress-fill");
const rotationReadout = document.querySelector("#rotation-readout");
const objectiveFeed = document.querySelector("#objective-feed");
const objectiveSpin = document.querySelector("#objective-spin");
const objectiveCollect = document.querySelector("#objective-collect");
const tutorialStepLabel = document.querySelector("#tutorial-step-label");
const tutorialStepText = document.querySelector("#tutorial-step-text");
const level2Button = document.querySelector("#level2-button");
const objectiveKicker = document.querySelector("#objective-kicker");
const objectiveTitle = document.querySelector("#objective-title");
const level1Select = document.querySelector("#level1-select");
const level2Select = document.querySelector("#level2-select");
const level2Lock = document.querySelector("#level2-lock");

const progressionKey = "obsidian-centrifuge-level1-complete";
const savedLevel1Complete = localStorage.getItem(progressionKey) === "true";

const audio = {
  context: null,
  master: null,
  machineOscillator: null,
  machineGain: null,
  started: false,
  lastSeparated: 0,
  muted: false,
};

function triggerScreenShake(amount = 5) {
  state.screenShake = Math.max(state.screenShake, amount);
}

function ensureAudio() {
  if (!audio.context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audio.context = new AudioContext();
    audio.master = audio.context.createGain();
    audio.master.gain.value = 0.22;
    audio.master.connect(audio.context.destination);

    const ambienceBuffer = audio.context.createBuffer(1, audio.context.sampleRate * 2, audio.context.sampleRate);
    const ambienceData = ambienceBuffer.getChannelData(0);
    for (let index = 0; index < ambienceData.length; index += 1) {
      ambienceData[index] = (Math.random() * 2 - 1) * 0.25;
    }
    const ambience = audio.context.createBufferSource();
    const ambienceFilter = audio.context.createBiquadFilter();
    const ambienceGain = audio.context.createGain();
    ambience.buffer = ambienceBuffer;
    ambience.loop = true;
    ambienceFilter.type = "lowpass";
    ambienceFilter.frequency.value = 420;
    ambienceGain.gain.value = 0.12;
    ambience.connect(ambienceFilter).connect(ambienceGain).connect(audio.master);
    ambience.start();

    const rumble = audio.context.createOscillator();
    const rumbleGain = audio.context.createGain();
    rumble.type = "sine";
    rumble.frequency.value = 43;
    rumbleGain.gain.value = 0.045;
    rumble.connect(rumbleGain).connect(audio.master);
    rumble.start();

    audio.machineOscillator = audio.context.createOscillator();
    audio.machineGain = audio.context.createGain();
    audio.machineOscillator.type = "sawtooth";
    audio.machineOscillator.frequency.value = 90;
    audio.machineGain.gain.value = 0;
    audio.machineOscillator.connect(audio.machineGain).connect(audio.master);
    audio.machineOscillator.start();
  }
  if (audio.context.state === "suspended") audio.context.resume();
  audio.started = true;
}

function playTone(frequency, duration, type = "sine", volume = 0.08, delay = 0) {
  if (!audio.started || !audio.context || audio.muted) return;
  const start = audio.context.currentTime + delay;
  const oscillator = audio.context.createOscillator();
  const gain = audio.context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain).connect(audio.master);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function playCollectionSound() {
  playTone(520, 0.12, "triangle", 0.08);
  playTone(780, 0.18, "triangle", 0.06, 0.08);
}

function updateMachineAudio() {
  if (!audio.started || !audio.machineOscillator) return;
  const speed = Math.abs(state.drumVelocity);
  audio.machineOscillator.frequency.setTargetAtTime(90 + speed * 22, audio.context.currentTime, 0.04);
  audio.machineGain.gain.setTargetAtTime(Math.min(0.075, speed * 0.009), audio.context.currentTime, 0.06);
}

function hideMenu() {
  ensureAudio();
  if (!state.hasStarted) state.elapsed = 0;
  if (state.hasStarted && state.menuTimeSnapshot !== null) state.elapsed = state.menuTimeSnapshot;
  state.menuTimeSnapshot = null;
  state.hasStarted = true;
  state.inMenu = false;
  mainMenu.hidden = true;
  state.transition = 1;
}

function showMenuPanel(panel) {
  [menuLevels, menuControls, menuSettings].forEach((item) => { item.hidden = item !== panel; });
}

function showMainMenu() {
  if (!state.inMenu) state.menuTimeSnapshot = state.elapsed;
  state.inMenu = true;
  mainMenu.hidden = false;
  showMenuPanel(null);
}

function syncMenuLevelState() {
  menuLevel2.disabled = !state.level1Complete;
  menuLevel2.querySelector("span").textContent = state.level1Complete ? "UNLOCKED" : "LOCKED";
}
const gameOverPanel = document.querySelector("#game-over");
const restartButton = document.querySelector("#restart-button");
const gameOverEyebrow = document.querySelector("#game-over-eyebrow");
const gameOverTitle = document.querySelector("#game-over-title");
const gameOverMessage = document.querySelector("#game-over-message");
const victoryPanel = document.querySelector("#victory-panel");
const continueButton = document.querySelector("#continue-button");
const mainMenu = document.querySelector("#main-menu");
const menuPlay = document.querySelector("#menu-play");
const menuLevelsButton = document.querySelector("#menu-levels-button");
const menuControlsButton = document.querySelector("#menu-controls-button");
const menuSettingsButton = document.querySelector("#menu-settings-button");
const menuLevels = document.querySelector("#menu-levels");
const menuControls = document.querySelector("#menu-controls");
const menuSettings = document.querySelector("#menu-settings");
const menuLevel1 = document.querySelector("#menu-level1");
const menuLevel2 = document.querySelector("#menu-level2");
const menuAudioToggle = document.querySelector("#menu-audio-toggle");
const interactionReadout = document.querySelector("#interaction-readout");
const separationReadout = document.querySelector("#separation-readout");

const random = (seed) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

const ORE_TYPES = [
  { name: "Emberglass", color: "#ff7628", highlight: "#ffd16a", density: 1.2, size: 4, collector: 0 },
  { name: "Cobalt Shard", color: "#4c9dff", highlight: "#b8ddff", density: 2.4, size: 3.5, collector: 1 },
  { name: "Verdigris Crystal", color: "#55d6b5", highlight: "#c1fff0", density: 0.8, size: 3, collector: 0 },
  { name: "Voidstone", color: "#a37cff", highlight: "#e1d6ff", density: 3.7, size: 4.5, collector: 1 },
];

const state = {
  width: 0,
  height: 0,
  pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
  elapsed: 0,
  lastFrame: 0,
  keys: new Set(),
  jumpQueued: false,
  interactionPulse: 0,
  interactionMessage: "Approach the centrifuge",
  oreBonus: 0,
  health: 100,
  gameOver: false,
  victory: false,
  inMenu: true,
  hasStarted: false,
  menuTimeSnapshot: null,
  level: 1,
  level1Complete: savedLevel1Complete,
  tutorialStep: 0,
  jumped: false,
  levelTarget: 0,
  pathHistory: [],
  shadow: { x: 0, y: 0, visible: false },
  shadowParticles: Array.from({ length: 24 }, (_, index) => ({
    angle: random(index + 1200) * Math.PI * 2,
    radius: 12 + random(index + 1300) * 24,
    speed: 0.7 + random(index + 1400) * 1.2,
    size: 1 + random(index + 1500) * 3,
  })),
  drumRotation: 0,
  drumVelocity: 0,
  separatedOre: 0,
  separationEffects: [],
  screenShake: 0,
  transition: 0,
  renderShake: { x: 0, y: 0 },
  fragilePlatforms: {
    left: { cracking: false, broken: false, timer: 0 },
    right: { cracking: false, broken: false, timer: 0 },
  },
  debris: [],
  oreParticles: Array.from({ length: 22 }, (_, index) => ({
    typeIndex: index % ORE_TYPES.length,
    side: index % 2 === 0 ? -1 : 1,
    progress: random(index + 800),
    orbitAngle: random(index + 900) * Math.PI * 2,
    lifetime: random(index + 1000) * 3,
    separation: 0,
    separated: false,
    orbitRadius: 0,
    targetIndex: index % 2,
    x: 0,
    y: 0,
  })),
  falls: 0,
  camera: {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    limitX: 46,
    limitY: 26,
  },
  player: {
    x: 0,
    y: 0,
    width: 24,
    height: 42,
    vx: 0,
    vy: 0,
    acceleration: 1800,
    maxSpeed: 270,
    jumpForce: 610,
    gravity: 1550,
    onGround: false,
    facing: 1,
    animationTime: 0,
    motion: "idle",
  },
  ore: 0,
  particles: Array.from({ length: 90 }, (_, index) => ({
    x: random(index + 20),
    y: random(index + 120),
    size: 0.7 + random(index + 220) * 2.2,
    speed: 0.08 + random(index + 320) * 0.22,
    drift: (random(index + 420) - 0.5) * 0.3,
  })),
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
    state.player.y = state.height * 0.82 - 49;
  }
}

function getPlatforms() {
  const { width, height } = state;
  return [
    { id: "left", x: width * 0.22 - Math.min(260, width * 0.3) / 2, y: height * 0.63 - 7, width: Math.min(260, width * 0.3), fragile: true },
    { id: "right", x: width * 0.76 - Math.min(300, width * 0.34) / 2, y: height * 0.7 - 7, width: Math.min(300, width * 0.34), fragile: true },
    { id: "main", x: width * 0.5 - Math.min(460, width * 0.55) / 2, y: height * 0.82 - 7, width: Math.min(460, width * 0.55), fragile: false },
  ];
}

function getCentrifuge() {
  return getCentrifuges()[0];
}

function getCentrifuges() {
  if (state.level === 2) {
    return [
      { x: state.width * 0.3, y: state.height * 0.5, radius: Math.min(state.width, state.height) * 0.135 },
      { x: state.width * 0.7, y: state.height * 0.5, radius: Math.min(state.width, state.height) * 0.135 },
    ];
  }
  return [{
    x: state.width * 0.5,
    y: state.height * 0.53,
    radius: Math.min(state.width, state.height) * 0.18,
  }];
}

function getNearestCentrifuge(x, y) {
  return getCentrifuges().reduce((nearest, centrifuge) => {
    const distance = Math.hypot(x - centrifuge.x, y - centrifuge.y);
    return distance < nearest.distance ? { centrifuge, distance } : nearest;
  }, { centrifuge: getCentrifuges()[0], distance: Infinity }).centrifuge;
}

function resetOreParticle(particle, index = 0) {
  particle.typeIndex = (particle.typeIndex + 1 + index) % ORE_TYPES.length;
  particle.side = index % 2 === 0 ? -1 : 1;
  particle.progress = 0;
  particle.orbitAngle = random(index + state.elapsed * 10) * Math.PI * 2;
  particle.lifetime = 0;
  particle.separation = 0;
  particle.separated = false;
  particle.orbitRadius = 0;
  particle.targetIndex = index % getCentrifuges().length;
}

function updateOreParticles(delta) {
  const centrifuges = getCentrifuges();
  const particleTarget = (particle) => centrifuges[particle.targetIndex % centrifuges.length];
  const centrifuge = centrifuges[0];
  const inputX = centrifuge.radius * 0.82;
  const inputY = -centrifuge.radius * 0.05;

  state.oreParticles.forEach((particle, index) => {
    const ore = ORE_TYPES[particle.typeIndex];
    const target = particleTarget(particle);
    const spin = state.drumVelocity || Math.sin(state.elapsed * 0.45) * 0.8;
    particle.lifetime += delta;
    if (particle.progress < 1) {
      // Dense ore feeds more slowly into the drum; light ore enters quickly.
      const feedMultiplier = state.level === 2 ? 1.8 : 1;
      particle.progress += delta * feedMultiplier * (0.3 + 0.22 / ore.density);
      const eased = particle.progress * particle.progress * (3 - 2 * particle.progress);
      const sourceY = target.y - target.radius * 0.05;
      particle.x = target.x + particle.side * target.radius * 0.82 * (1 - eased);
      particle.y = target.y + (sourceY - target.y) * (1 - eased);
    } else {
      const targetRadius = target.radius * (ore.collector === 0 ? 0.68 : 0.9);
      const separationPower = Math.min(1, Math.abs(spin) / 3.2);
      const wasSeparated = particle.separated;
      particle.separation = Math.min(1, particle.separation + separationPower * delta * 0.7);
      particle.separated = particle.separation > 0.92;
      particle.orbitRadius += (targetRadius - particle.orbitRadius) * Math.min(1, delta * (1.5 + separationPower * 4));
      particle.orbitAngle += (0.7 + spin * 0.46) * delta;
      particle.x = target.x + Math.cos(particle.orbitAngle) * particle.orbitRadius;
      particle.y = target.y + Math.sin(particle.orbitAngle) * particle.orbitRadius;
      if (particle.separated && !wasSeparated) {
        state.separationEffects.push({ x: particle.x, y: particle.y, color: ore.highlight, life: 0, maxLife: 0.55 });
      }
    }
    if (particle.lifetime > 4.6) {
      if (particle.separated) {
        state.separatedOre += 1;
        triggerScreenShake(2.5);
      }
      resetOreParticle(particle, index);
    }
  });

  state.separationEffects = state.separationEffects.filter((effect) => {
    effect.life += delta;
    return effect.life < effect.maxLife;
  });
}

function shatterPlatform(platform) {
  if (state.level === 1) return;
  if (!platform.fragile) return;
  const platformState = state.fragilePlatforms[platform.id];
  if (!platformState || platformState.cracking || platformState.broken) return;
  platformState.cracking = true;
  platformState.timer = 0.75;
  triggerScreenShake(8);
  playTone(110, 0.35, "sawtooth", 0.12);
  playTone(62, 0.5, "triangle", 0.08, 0.04);
  for (let index = 0; index < 14; index += 1) {
    state.debris.push({
      x: platform.x + (index / 13) * platform.width,
      y: platform.y + 4,
      vx: (random(index + state.elapsed * 3) - 0.5) * 180,
      vy: -40 - random(index + 40) * 190,
      rotation: random(index + 60) * Math.PI,
      spin: (random(index + 80) - 0.5) * 8,
      size: 5 + random(index + 100) * 12,
      life: 1.8 + random(index + 120) * 0.8,
    });
  }
}

function updateShatteringPlatforms(delta) {
  Object.values(state.fragilePlatforms).forEach((platform) => {
    if (!platform.cracking || platform.broken) return;
    platform.timer -= delta;
    if (platform.timer <= 0) platform.broken = true;
  });
  state.debris = state.debris.filter((piece) => {
    piece.life -= delta;
    piece.vy += 720 * delta;
    piece.x += piece.vx * delta;
    piece.y += piece.vy * delta;
    piece.rotation += piece.spin * delta;
    return piece.life > 0 && piece.y < state.height + 100;
  });
}

function drawShatteringDebris() {
  if (!state.debris.length) return;
  context.save();
  context.translate(-state.camera.x + state.renderShake.x, -state.camera.y + state.renderShake.y);
  state.debris.forEach((piece) => {
    context.save();
    context.translate(piece.x, piece.y);
    context.rotate(piece.rotation);
    context.globalAlpha = Math.min(1, piece.life);
    context.shadowColor = "#8de6df";
    context.shadowBlur = 8;
    context.fillStyle = "#334b52";
    context.strokeStyle = "#a8ebe0";
    context.beginPath();
    context.moveTo(-piece.size, 0);
    context.lineTo(piece.size * 0.25, -piece.size * 0.65);
    context.lineTo(piece.size, piece.size * 0.35);
    context.lineTo(-piece.size * 0.3, piece.size * 0.8);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
  });
  context.restore();
}

function drawOreParticles() {
  context.save();
  context.translate(-state.camera.x + state.renderShake.x, -state.camera.y + state.renderShake.y);
  state.oreParticles.forEach((particle) => {
    const ore = ORE_TYPES[particle.typeIndex];
    const twinkle = 0.82 + Math.sin(state.elapsed * 8 + particle.orbitAngle) * 0.18;
    context.save();
    context.globalAlpha = twinkle;
    context.shadowColor = ore.color;
    context.shadowBlur = 12;
    context.fillStyle = ore.color;
    context.beginPath();
    context.arc(particle.x, particle.y, ore.size, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = ore.highlight;
    context.beginPath();
    context.arc(particle.x - ore.size * 0.28, particle.y - ore.size * 0.28, ore.size * 0.32, 0, Math.PI * 2);
    context.fill();
    if (particle.separated) {
      context.strokeStyle = ore.highlight;
      context.lineWidth = 1;
      context.beginPath();
      context.arc(particle.x, particle.y, ore.size + 4, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  });
  state.separationEffects.forEach((effect) => {
    const progress = effect.life / effect.maxLife;
    context.save();
    context.globalAlpha = 1 - progress;
    context.strokeStyle = effect.color;
    context.shadowColor = effect.color;
    context.shadowBlur = 14;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(effect.x, effect.y, 5 + progress * 24, 0, Math.PI * 2);
    context.stroke();
    for (let ray = 0; ray < 6; ray += 1) {
      const angle = (Math.PI * 2 * ray) / 6;
      context.beginPath();
      context.moveTo(effect.x + Math.cos(angle) * 6, effect.y + Math.sin(angle) * 6);
      context.lineTo(effect.x + Math.cos(angle) * (13 + progress * 14), effect.y + Math.sin(angle) * (13 + progress * 14));
      context.stroke();
    }
    context.restore();
  });
  context.restore();
}

function drawShadowHazard() {
  if (!state.shadow.visible) return;
  context.save();
  context.translate(-state.camera.x + state.renderShake.x, -state.camera.y + state.renderShake.y);
  const pulse = 1 + Math.sin(state.elapsed * 5) * 0.08;
  context.translate(state.shadow.x, state.shadow.y);
  context.scale(pulse, pulse);
  context.shadowColor = "rgba(112, 34, 104, 0.9)";
  context.shadowBlur = 22;
  context.fillStyle = "#100b18";
  context.strokeStyle = "#6b2f70";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, -25);
  context.lineTo(15, -5);
  context.lineTo(11, 21);
  context.lineTo(0, 28);
  context.lineTo(-11, 21);
  context.lineTo(-15, -5);
  context.closePath();
  context.fill();
  context.stroke();
  context.shadowBlur = 0;
  context.fillStyle = "#d35ac5";
  context.fillRect(-8, -9, 5, 3);
  context.fillRect(3, -9, 5, 3);
  state.shadowParticles.forEach((particle, index) => {
    const angle = particle.angle + state.elapsed * particle.speed * (index % 2 ? -1 : 1);
    const radius = particle.radius + Math.sin(state.elapsed * 3 + index) * 4;
    context.globalAlpha = 0.2 + (index % 4) * 0.12;
    context.fillStyle = index % 3 === 0 ? "#a2469a" : "#24152c";
    context.beginPath();
    context.arc(Math.cos(angle) * radius, Math.sin(angle) * radius, particle.size, 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}

function updateShadowHazard() {
  if (state.level === 1) return;
  const targetTime = state.elapsed - 3;
  if (state.pathHistory.length < 2 || targetTime < state.pathHistory[0].time) return;
  while (state.pathHistory.length > 2 && state.pathHistory[1].time <= targetTime) state.pathHistory.shift();
  const first = state.pathHistory[0];
  const second = state.pathHistory[1];
  const amount = Math.max(0, Math.min(1, (targetTime - first.time) / Math.max(0.001, second.time - first.time)));
  state.shadow.x = first.x + (second.x - first.x) * amount;
  state.shadow.y = first.y + (second.y - first.y) * amount;
  state.shadow.visible = true;
  const player = state.player;
  const distance = Math.hypot(state.shadow.x - (player.x + player.width / 2), state.shadow.y - (player.y + player.height / 2));
  if (distance < 30) triggerLoseCondition();
}

function triggerLoseCondition() {
  if (state.gameOver || state.victory) return;
  state.gameOver = true;
  state.health = 0;
  gameOverEyebrow.textContent = state.level === 2 && state.elapsed >= 75 ? "CRITICAL OBJECTIVE FAILED" : "QUARRY SIGNAL LOST";
  gameOverTitle.textContent = state.level === 2 && state.elapsed >= 75 ? "Calibration expired" : "Shadow contact";
  gameOverMessage.textContent = state.level === 2 && state.elapsed >= 75
    ? "The split-feed trial timed out before all required ore batches were separated."
    : "The replay hazard reached your path.";
  gameOverPanel.hidden = false;
  triggerScreenShake(12);
  playTone(120, 0.5, "sawtooth", 0.12);
  playTone(58, 0.8, "sine", 0.1, 0.08);
}

function requiredOreCount() {
  return state.level === 2 ? 3 : 1;
}

function triggerVictory() {
  if (state.gameOver || state.victory || state.separatedOre < requiredOreCount()) return;
  state.victory = true;
  if (state.level === 1) {
    state.level1Complete = true;
    localStorage.setItem(progressionKey, "true");
  }
  victoryPanel.hidden = false;
  triggerScreenShake(5);
  playTone(440, 0.14, "triangle", 0.08);
  playTone(660, 0.18, "triangle", 0.08, 0.12);
  playTone(880, 0.3, "triangle", 0.07, 0.26);
}

function restartRun() {
  state.gameOver = false;
  state.victory = false;
  state.health = 100;
  state.separatedOre = 0;
  audio.lastSeparated = 0;
  state.tutorialStep = 0;
  state.jumped = false;
  state.elapsed = 0;
  state.pathHistory.length = 0;
  state.shadow.visible = false;
  state.debris.length = 0;
  Object.values(state.fragilePlatforms).forEach((platform) => {
    platform.cracking = false;
    platform.broken = false;
    platform.timer = 0;
  });
  state.player.x = state.width * 0.5 - state.player.width / 2;
  state.player.y = state.height * 0.82 - 7 - state.player.height;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.onGround = true;
  gameOverPanel.hidden = true;
  victoryPanel.hidden = true;
}

function startLevelTwo() {
  if (!state.level1Complete) return;
  hideMenu();
  state.level = 2;
  state.transition = 1;
  state.victory = false;
  state.tutorialStep = 0;
  state.jumped = false;
  state.health = 100;
  state.separatedOre = 0;
  audio.lastSeparated = 0;
  state.separatedOre = 0;
  state.elapsed = 0;
  state.pathHistory.length = 0;
  state.shadow.visible = false;
  state.debris.length = 0;
  state.player.x = state.width * 0.5 - state.player.width / 2;
  state.player.y = state.height * 0.82 - 7 - state.player.height;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.onGround = true;
  state.oreParticles.forEach((particle, index) => {
    particle.targetIndex = index % 2;
    particle.progress = 0;
    particle.lifetime = 0;
    particle.separation = 0;
    particle.separated = false;
  });
  level2Button.hidden = true;
  victoryPanel.hidden = true;
}

function startLevelOne() {
  hideMenu();
  state.level = 1;
  state.transition = 1;
  restartRun();
  state.level = 1;
  level1Select.classList.add("is-active");
  level2Select.classList.remove("is-active");
}

function drawMountainRange(baseY, height, color, offset) {
  const { width } = state;
  context.beginPath();
  context.moveTo(0, baseY);
  for (let x = -80; x <= width + 80; x += 80) {
    const peak = baseY - height * (0.35 + random(x + offset) * 0.65);
    context.lineTo(x + 40, peak);
    context.lineTo(x + 100, baseY);
  }
  context.lineTo(width, state.height);
  context.lineTo(0, state.height);
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

function drawLavaCrack(points, width = 2) {
  context.save();
  context.shadowColor = "#ff7a20";
  context.shadowBlur = 14;
  context.strokeStyle = "rgba(255, 105, 24, 0.95)";
  context.lineWidth = width;
  context.lineCap = "round";
  context.beginPath();
  points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
  context.stroke();
  context.shadowBlur = 3;
  context.strokeStyle = "#ffd36a";
  context.lineWidth = Math.max(1, width * 0.34);
  context.stroke();
  context.restore();
}

function drawObsidianPlatform(x, y, platformWidth, platformHeight, platformId = "main") {
  const platformState = state.fragilePlatforms[platformId];
  if (platformState?.broken) return;
  const gradient = context.createLinearGradient(x, y, x, y + platformHeight);
  gradient.addColorStop(0, "#394044");
  gradient.addColorStop(0.32, "#151a1d");
  gradient.addColorStop(1, "#080a0c");
  context.save();
  context.shadowColor = "rgba(0, 0, 0, 0.8)";
  context.shadowBlur = 18;
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(x - platformWidth / 2, y + 7);
  context.lineTo(x - platformWidth * 0.36, y - 7);
  context.lineTo(x + platformWidth * 0.34, y - 5);
  context.lineTo(x + platformWidth / 2, y + 8);
  context.lineTo(x + platformWidth * 0.38, y + platformHeight);
  context.lineTo(x - platformWidth * 0.42, y + platformHeight - 2);
  context.closePath();
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = "rgba(151, 174, 178, 0.38)";
  context.stroke();
  drawLavaCrack([[x - platformWidth * 0.18, y], [x - platformWidth * 0.11, y + 17], [x - platformWidth * 0.02, y + 27]], 1.5);
  if (platformState?.cracking) {
    const intensity = Math.min(1, 1 - platformState.timer / 0.75);
    context.strokeStyle = `rgba(255, 211, 106, ${0.5 + intensity * 0.5})`;
    context.lineWidth = 1.5 + intensity;
    for (let crack = 0; crack < 4; crack += 1) {
      const startX = x - platformWidth * 0.35 + crack * platformWidth * 0.22;
      context.beginPath();
      context.moveTo(startX, y);
      context.lineTo(startX + Math.sin(crack * 4) * 10, y + platformHeight * 0.42);
      context.lineTo(startX - 8, y + platformHeight);
      context.stroke();
    }
  }
  context.restore();
}

function drawCrystal(x, y, size, color) {
  context.save();
  context.translate(x, y);
  context.shadowColor = color;
  context.shadowBlur = 18;
  context.fillStyle = color;
  context.globalAlpha = 0.82;
  context.beginPath();
  context.moveTo(0, -size);
  context.lineTo(size * 0.48, -size * 0.2);
  context.lineTo(size * 0.28, size);
  context.lineTo(-size * 0.35, size * 0.7);
  context.lineTo(-size * 0.5, -size * 0.25);
  context.closePath();
  context.fill();
  context.globalAlpha = 0.5;
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.moveTo(0, -size * 0.78);
  context.lineTo(size * 0.13, size * 0.45);
  context.lineTo(-size * 0.08, size * 0.35);
  context.closePath();
  context.fill();
  context.restore();
}

function drawCentrifugeAssembly(x, y, radius) {
  const rotation = state.elapsed * 0.9;
  const outerRadius = radius * 0.88;
  const collectorRadius = radius * 0.67;
  const drumRadius = radius * 0.28;

  context.save();
  context.translate(x, y);

  // Heavy mounting plate beneath the machine.
  context.fillStyle = "rgba(5, 7, 8, 0.86)";
  context.strokeStyle = "rgba(144, 169, 170, 0.5)";
  context.lineWidth = 3;
  context.beginPath();
  context.ellipse(0, 10, radius * 0.94, radius * 0.38, 0, 0, Math.PI * 2);
  context.fill();
  context.stroke();

  // Two explicit collector rings: light ores settle on ring A, heavy ores on ring B.
  [collectorRadius, outerRadius].forEach((ringRadius, ringIndex) => {
    context.save();
    context.rotate(rotation * (ringIndex ? -0.72 : 0.72));
    context.shadowColor = ringIndex ? "rgba(94, 178, 255, 0.75)" : "rgba(255, 123, 32, 0.75)";
    context.shadowBlur = 16;
    context.strokeStyle = ringIndex ? "#5aa8d1" : "#d89037";
    context.lineWidth = 6;
    context.beginPath();
    context.arc(0, 0, ringRadius, 0, Math.PI * 2);
    context.stroke();
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(225, 235, 224, 0.34)";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(0, 0, ringRadius + 8, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = ringIndex ? "#8bc7ff" : "#ffc66b";
    context.font = `${Math.max(8, radius * 0.1)}px Consolas, monospace`;
    context.textAlign = "center";
    context.fillText(ringIndex ? "B" : "A", ringRadius, 4);
    context.restore();
  });

  // Rotating inner collector ring and radial rotor arms.
  context.save();
  context.rotate(-rotation);
  context.strokeStyle = "rgba(255, 190, 80, 0.85)";
  context.lineWidth = 5;
  context.beginPath();
  context.arc(0, 0, collectorRadius, 0, Math.PI * 2);
  context.stroke();
  for (let arm = 0; arm < 8; arm += 1) {
    context.save();
    context.rotate((Math.PI * 2 * arm) / 8);
    context.fillStyle = "#263338";
    context.strokeStyle = "#89b6b2";
    context.lineWidth = 1.5;
    context.beginPath();
    context.roundRect(-5, -collectorRadius, 10, collectorRadius - drumRadius + 7, 4);
    context.fill();
    context.stroke();
    context.restore();
  }
  context.restore();

  // Twin ore input chambers on the left and right.
  [-1, 1].forEach((side) => {
    const chamberX = side * radius * 0.82;
    context.save();
    context.translate(chamberX, -radius * 0.05);
    context.fillStyle = "#182126";
    context.strokeStyle = "#a5c3bd";
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(-radius * 0.18, -radius * 0.2, radius * 0.36, radius * 0.42, 7);
    context.fill();
    context.stroke();
    context.fillStyle = "#6e4d2a";
    context.beginPath();
    context.arc(0, radius * 0.03, radius * 0.115, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#f1b54b";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(side * -radius * 0.18, radius * 0.02);
    context.lineTo(side * -radius * 0.34, radius * 0.02);
    context.stroke();
    context.restore();
  });

  // Central density drum with glass window, hub, and warning lights.
  context.save();
  context.shadowColor = "rgba(255, 105, 25, 0.7)";
  context.shadowBlur = 24;
  const drumGradient = context.createRadialGradient(-drumRadius * 0.35, -drumRadius * 0.45, 4, 0, 0, drumRadius);
  drumGradient.addColorStop(0, "#ffd675");
  drumGradient.addColorStop(0.28, "#c46e28");
  drumGradient.addColorStop(0.72, "#2a2020");
  drumGradient.addColorStop(1, "#0a0d0f");
  context.fillStyle = drumGradient;
  context.strokeStyle = "#f4c35e";
  context.lineWidth = 4;
  context.beginPath();
  context.arc(0, 0, drumRadius, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.shadowBlur = 0;
  context.save();
  context.rotate(state.drumRotation);
  context.strokeStyle = "rgba(255, 231, 159, 0.8)";
  context.lineWidth = 3;
  context.beginPath();
  context.arc(0, 0, drumRadius * 0.64, -0.5, Math.PI * 1.4);
  context.stroke();
  context.restore();
  context.fillStyle = "#0d171b";
  context.strokeStyle = "#a6eee2";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(0, 0, drumRadius * 0.28, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = state.interactionPulse > 0 ? "#fff2a8" : "#77d7c8";
  context.beginPath();
  context.arc(0, 0, 5, 0, Math.PI * 2);
  context.fill();
  context.restore();

  // Small labels and status lights make the machine read as a designed prop.
  context.fillStyle = "rgba(220, 224, 211, 0.7)";
  context.font = `${Math.max(8, radius * 0.105)}px Consolas, monospace`;
  context.textAlign = "center";
  context.fillText("VITRIC-EDGE", 0, radius * 1.08);
  context.fillStyle = "#e5a740";
  context.fillRect(-radius * 0.52, -radius * 1.03, 5, 5);
  context.fillStyle = "#75d6c5";
  context.fillRect(radius * 0.48, -radius * 1.03, 5, 5);
  context.restore();
}

function drawSplitLanes() {
  if (state.level !== 2) return;
  const targets = getCentrifuges();
  context.save();
  context.strokeStyle = "rgba(117, 214, 197, 0.22)";
  context.setLineDash([8, 12]);
  context.lineWidth = 2;
  targets.forEach((target, index) => {
    context.beginPath();
    context.moveTo(state.width * 0.5, state.height * 0.92);
    context.lineTo(target.x, target.y + target.radius * 1.2);
    context.stroke();
    context.fillStyle = index === 0 ? "#ffb85c" : "#75c7ff";
    context.font = "10px Consolas, monospace";
    context.textAlign = "center";
    context.fillText(`LANE ${index + 1}`, target.x, target.y + target.radius * 1.45);
  });
  context.restore();
}

function drawEnvironmentalLighting() {
  const hot = 0.12 + (Math.sin(state.elapsed * 3.5) + 1) * 0.035;
  context.save();
  context.globalCompositeOperation = "screen";
  const lights = [
    [state.width * 0.12, state.height * 0.87, "255, 90, 25", 130],
    [state.width * 0.86, state.height * 0.86, "255, 90, 25", 150],
    ...getCentrifuges().map((target) => [target.x, target.y, "255, 145, 45", target.radius * 2.5]),
  ];
  lights.forEach(([x, y, color, radius]) => {
    const glow = context.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `rgba(${color}, ${hot})`);
    glow.addColorStop(1, `rgba(${color}, 0)`);
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}

function drawQuarry() {
  const { width, height } = state;
  const background = context.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, "#1b2730");
  background.addColorStop(0.48, "#201c1d");
  background.addColorStop(1, "#0b090a");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  context.save();
  context.translate(-state.camera.x + state.renderShake.x, -state.camera.y + state.renderShake.y);

  // Atmospheric volcanic mountain layers.
  drawMountainRange(height * 0.55, height * 0.38, "#10161b", 14);
  drawMountainRange(height * 0.67, height * 0.3, "#171719", 42);
  drawMountainRange(height * 0.8, height * 0.22, "#211b1a", 74);

  // Faceted quarry walls.
  context.fillStyle = "rgba(55, 47, 44, 0.72)";
  context.beginPath();
  context.moveTo(0, height * 0.35);
  context.lineTo(width * 0.18, height * 0.43);
  context.lineTo(width * 0.3, height * 0.36);
  context.lineTo(width * 0.43, height * 0.53);
  context.lineTo(width * 0.6, height * 0.41);
  context.lineTo(width * 0.78, height * 0.5);
  context.lineTo(width, height * 0.35);
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();

  drawObsidianPlatform(width * 0.22, height * 0.63, Math.min(260, width * 0.3), 62, "left");
  drawObsidianPlatform(width * 0.76, height * 0.7, Math.min(300, width * 0.34), 74, "right");
  drawObsidianPlatform(width * 0.5, height * 0.82, Math.min(460, width * 0.55), 100, "main");

  drawSplitLanes();
  getCentrifuges().forEach((centrifuge) => drawCentrifugeAssembly(centrifuge.x, centrifuge.y, centrifuge.radius));
  drawEnvironmentalLighting();

  // Lava channels cutting through the quarry floor.
  drawLavaCrack([[0, height * 0.88], [width * 0.16, height * 0.84], [width * 0.25, height * 0.9], [width * 0.42, height * 0.84]], 3);
  drawLavaCrack([[width * 0.54, height], [width * 0.61, height * 0.89], [width * 0.73, height * 0.92], [width, height * 0.81]], 4);
  drawLavaCrack([[width * 0.34, height * 0.65], [width * 0.39, height * 0.71], [width * 0.38, height * 0.79]], 2);

  // Mineral clusters and angular loose rock.
  drawCrystal(width * 0.13, height * 0.76, 22, "#62d7c6");
  drawCrystal(width * 0.17, height * 0.77, 13, "#a7fff0");
  drawCrystal(width * 0.86, height * 0.63, 27, "#6ca8ff");
  drawCrystal(width * 0.9, height * 0.66, 16, "#a7c8ff");
  context.fillStyle = "#35383a";
  [[0.07, 0.81, 26], [0.31, 0.74, 19], [0.68, 0.84, 31], [0.93, 0.79, 22]].forEach(([x, y, size]) => {
    context.beginPath();
    context.moveTo(width * x, height * y - size);
    context.lineTo(width * x + size, height * y + size * 0.45);
    context.lineTo(width * x - size * 0.7, height * y + size * 0.6);
    context.closePath();
    context.fill();
  });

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

  // Slow ash and ember drift gives the quarry depth.
  state.particles.forEach((particle, index) => {
    particle.y -= particle.speed;
    particle.x += Math.sin(state.elapsed * 0.7 + index) * particle.drift;
    if (particle.y < 0) particle.y = 1;
    const px = particle.x * width;
    const py = particle.y * height;
    context.fillStyle = index % 8 === 0 ? "rgba(255, 132, 45, 0.65)" : "rgba(206, 218, 213, 0.32)";
    context.beginPath();
    context.arc(px, py, particle.size, 0, Math.PI * 2);
    context.fill();
  });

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

  context.restore();
  const vignette = context.createRadialGradient(centerX, centerY, arenaRadius * 0.3, centerX, centerY, Math.max(width, height) * 0.72);
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(0, 0, 0, 0.72)");
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);
}

function drawPlayer() {
  const { x, y, width, height, facing, motion, animationTime } = state.player;
  const cycle = Math.sin(animationTime * 12);
  const bob = motion === "idle" ? Math.sin(animationTime * 3) * 1.5 : 0;
  const legSwing = motion === "run" ? cycle * 6 : 0;
  const armSwing = motion === "run" ? cycle * 4 : 0;
  const jumpTilt = motion === "jump" ? state.player.vy * 0.00012 : 0;

  context.save();
  context.translate(-state.camera.x + state.renderShake.x, -state.camera.y + state.renderShake.y);
  context.translate(x + width / 2, y + height);
  context.scale(facing, 1);
  context.rotate(jumpTilt);
  context.translate(0, bob);

  // Ground shadow keeps the character anchored during jumps.
  context.save();
  context.scale(1, 0.28);
  context.fillStyle = "rgba(0, 0, 0, 0.48)";
  context.beginPath();
  context.ellipse(0, 5, 18, 8, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();

  // Legs and boots.
  context.strokeStyle = "#111518";
  context.lineWidth = 7;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-6, -15);
  context.lineTo(-7 + legSwing, 0);
  context.moveTo(6, -15);
  context.lineTo(7 - legSwing, 0);
  context.stroke();
  context.strokeStyle = "#d7a33d";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(-9 + legSwing, 0);
  context.lineTo(-2 + legSwing, 0);
  context.moveTo(4 - legSwing, 0);
  context.lineTo(11 - legSwing, 0);
  context.stroke();

  // Coat and arms.
  context.fillStyle = "#263940";
  context.strokeStyle = "#88c7c1";
  context.lineWidth = 1.5;
  context.beginPath();
  context.roundRect(-12, -40, 24, 27, 5);
  context.fill();
  context.stroke();
  context.strokeStyle = "#263940";
  context.lineWidth = 6;
  context.beginPath();
  context.moveTo(-10, -34);
  context.lineTo(-16 - armSwing, -20);
  context.moveTo(10, -34);
  context.lineTo(16 + armSwing, -20);
  context.stroke();

  // Helmet/head and warm visor.
  context.shadowColor = "rgba(240, 195, 90, 0.7)";
  context.shadowBlur = 12;
  context.fillStyle = "#d7a33d";
  context.beginPath();
  context.arc(0, -47, 11, Math.PI, Math.PI * 2);
  context.lineTo(11, -40);
  context.lineTo(-11, -40);
  context.closePath();
  context.fill();
  context.shadowBlur = 0;
  context.fillStyle = "#102025";
  context.beginPath();
  context.roundRect(-8, -47, 16, 7, 3);
  context.fill();
  context.fillStyle = "#f6d477";
  context.fillRect(2, -46, 3, 4);
  context.restore();
}

function update(delta) {
  if (state.inMenu) {
    syncMenuLevelState();
    return;
  }
  if (state.gameOver || state.victory) return;
  const direction = { x: 0, y: 0 };
  if (state.keys.has("ArrowLeft") || state.keys.has("a")) direction.x -= 1;
  if (state.keys.has("ArrowRight") || state.keys.has("d")) direction.x += 1;
  if (state.keys.has("ArrowUp") || state.keys.has("w")) direction.y -= 1;
  if (state.keys.has("ArrowDown") || state.keys.has("s")) direction.y += 1;

  const player = state.player;
  state.pathHistory.push({ time: state.elapsed, x: player.x + player.width / 2, y: player.y + player.height / 2 });
  while (state.pathHistory.length > 420) state.pathHistory.shift();
  updateShadowHazard();
  updateShatteringPlatforms(delta);
  const horizontalInput = direction.x;
  if (horizontalInput) {
    player.vx += horizontalInput * player.acceleration * delta;
    player.facing = horizontalInput > 0 ? 1 : -1;
  } else {
    player.vx *= Math.pow(0.0008, delta);
  }
  player.vx = Math.max(-player.maxSpeed, Math.min(player.maxSpeed, player.vx));

  if (state.jumpQueued && player.onGround) {
    player.vy = -player.jumpForce;
    player.onGround = false;
    state.jumped = true;
    state.jumpQueued = false;
  }

  const previousBottom = player.y + player.height;
  player.vy += player.gravity * delta;
  player.x += player.vx * delta;
  player.y += player.vy * delta;
  player.x = Math.max(12, Math.min(state.width - player.width - 12, player.x));

  player.onGround = false;
  const platforms = getPlatforms();
  for (const platform of platforms) {
    if (platform.fragile && state.fragilePlatforms[platform.id]?.broken) continue;
    const overlapsX = player.x + player.width > platform.x && player.x < platform.x + platform.width;
    const crossesTop = previousBottom <= platform.y && player.y + player.height >= platform.y;
    if (player.vy >= 0 && overlapsX && crossesTop) {
      player.y = platform.y - player.height;
      player.vy = 0;
      player.onGround = true;
      shatterPlatform(platform);
      break;
    }
  }
  const floorY = state.height - 45;
  if (player.y <= state.height + 120 && player.y + player.height >= floorY) {
    player.y = floorY - player.height;
    player.vy = 0;
    player.onGround = true;
  }

  if (player.y > state.height + 120) {
    state.falls += 1;
    state.health = Math.max(0, state.health - 15);
    if (state.health === 0) state.health = 100;
    player.x = state.width * 0.5 - player.width / 2;
    player.y = floorY - player.height;
    player.vx = 0;
    player.vy = 0;
    player.onGround = true;
    state.interactionMessage = `Safe return to quarry floor  •  falls ${state.falls}`;
  }

  // Keep the camera inside the single-screen frame while smoothing its response.
  const playerCenterX = player.x + player.width / 2;
  const playerCenterY = player.y + player.height / 2;
  state.camera.targetX = Math.max(-state.camera.limitX, Math.min(state.camera.limitX, playerCenterX - state.width / 2));
  state.camera.targetY = Math.max(-state.camera.limitY, Math.min(state.camera.limitY, playerCenterY - state.height * 0.54));
  const cameraEase = 1 - Math.pow(0.0001, delta);
  state.camera.x += (state.camera.targetX - state.camera.x) * cameraEase;
  state.camera.y += (state.camera.targetY - state.camera.y) * cameraEase;

  player.animationTime += delta;
  player.motion = !player.onGround ? "jump" : Math.abs(player.vx) > 20 ? "run" : "idle";
  const centrifuge = getNearestCentrifuge(playerCenterX, playerCenterY);
  const distance = Math.hypot(playerCenterX - centrifuge.x, playerCenterY - centrifuge.y);
  const isNearCentrifuge = distance < centrifuge.radius + 46;
  if (state.level === 1) {
    if (state.level1Complete && state.tutorialStep < 5) state.tutorialStep = 5;
    if (state.tutorialStep === 0 && Math.abs(player.x + player.width / 2 - state.width * 0.5) > 70) state.tutorialStep = 1;
    if (state.tutorialStep === 1 && state.jumped) state.tutorialStep = 2;
    if (state.tutorialStep === 2 && isNearCentrifuge) state.tutorialStep = 3;
    if (state.tutorialStep === 3 && Math.abs(state.drumVelocity) > 1.2) state.tutorialStep = 4;
    if (state.tutorialStep === 4 && state.separatedOre > 0) state.tutorialStep = 5;
    if (state.tutorialStep >= 5 && !state.level1Complete) {
      state.level1Complete = true;
      localStorage.setItem(progressionKey, "true");
    }
  } else {
    if (state.tutorialStep === 0 && isNearCentrifuge) state.tutorialStep = 1;
    if (state.tutorialStep === 1 && Math.abs(state.drumVelocity) > 1.2) state.tutorialStep = 2;
    if (state.tutorialStep === 2 && state.separatedOre >= 3) state.tutorialStep = 3;
  }
  const tutorialSteps = state.level === 1
    ? ["Move around the quarry with A/D or the arrow keys.", "Press SPACE to jump onto the safe obsidian platform.", "Walk toward the glowing Vitric-Edge centrifuge.", "Hold Q or R to rotate the density drum.", "Keep spinning until one ore batch locks into a collector ring.", "Level 1 complete. You are ready for deeper quarry sectors."]
    : ["Level 2 splits the feed across two centrifuges. Reach either target.", "The shadow is active now. Hold Q or R and keep moving.", "Separate 3 batches before the three-second replay catches you.", "Level 2 complete. Both lanes are calibrated."];
  tutorialStepLabel.textContent = state.level === 1 && state.tutorialStep >= 5 ? "LEVEL 1 COMPLETE" : `LEVEL ${state.level} / STEP ${state.tutorialStep + 1}`;
  tutorialStepText.textContent = tutorialSteps[state.tutorialStep];
  level2Button.hidden = !(state.level === 1 && state.tutorialStep >= 5);
  level2Select.disabled = !state.level1Complete;
  level2Lock.textContent = state.level1Complete ? "UNLOCKED" : "LOCKED";
  level1Select.classList.toggle("is-active", state.level === 1);
  level2Select.classList.toggle("is-active", state.level === 2);
  objectiveKicker.textContent = state.level === 1 ? "LEVEL 01 / QUARRY INITIATION" : "LEVEL 02 / SPLIT-FEED TRIAL";
  objectiveTitle.textContent = state.level === 1 ? "Machine calibration" : "Twin-lane calibration";
  interactionReadout.classList.toggle("is-ready", isNearCentrifuge);
  interactionReadout.textContent = isNearCentrifuge
    ? "[E] interact  •  [Q/R] rotate drum  •  [CLICK] control"
    : state.interactionMessage;
  state.interactionPulse = Math.max(0, state.interactionPulse - delta);
  const drumDirection = (state.keys.has("q") ? -1 : 0) + (state.keys.has("r") ? 1 : 0);
  if (drumDirection) {
    state.drumVelocity += drumDirection * 9 * delta;
  } else {
    state.drumVelocity *= Math.pow(0.018, delta);
  }
  state.drumVelocity = Math.max(-7.5, Math.min(7.5, state.drumVelocity));
  state.drumRotation += state.drumVelocity * delta;
  updateOreParticles(delta);
  updateMachineAudio();
  if (state.separatedOre > audio.lastSeparated) {
    audio.lastSeparated = state.separatedOre;
    playCollectionSound();
  }
  if (state.level === 2 && state.elapsed >= 75 && state.separatedOre < requiredOreCount()) triggerLoseCondition();
  triggerVictory();
  const separationActive = Math.abs(state.drumVelocity) > 1.2;
  separationReadout.classList.toggle("is-active", separationActive);
  separationReadout.textContent = separationActive
    ? `SEPARATION: ACTIVE  •  ${state.separatedOre} BATCHES`
    : `SEPARATION: IDLE  •  ${state.separatedOre} BATCHES`;
  state.ore = Math.floor(state.elapsed * 2.4) + state.oreBonus;
  const separationProgress = Math.round(
    (state.oreParticles.reduce((total, particle) => total + Math.min(1, particle.progress), 0) / state.oreParticles.length) * 100,
  );
  healthValue.textContent = `${state.health}%`;
  healthFill.style.width = `${state.health}%`;
  collectedReadout.textContent = String(state.separatedOre).padStart(3, "0");
  separationProgressValue.textContent = `${String(separationProgress).padStart(2, "0")}%`;
  separationProgressFill.style.width = `${separationProgress}%`;
  const rotationSpeed = Math.abs(state.drumVelocity);
  rotationReadout.textContent = rotationSpeed < 0.1
    ? "IDLE"
    : `${state.drumVelocity > 0 ? "CW" : "CCW"} ${rotationSpeed.toFixed(1)} r/s`;
  const feedComplete = state.oreParticles.some((particle) => particle.progress > 0.5);
  const spinComplete = rotationSpeed > 1.2;
  const collectComplete = state.separatedOre >= 3;
  objectiveFeed.classList.toggle("is-complete", feedComplete);
  objectiveSpin.classList.toggle("is-complete", spinComplete);
  objectiveCollect.classList.toggle("is-complete", collectComplete);
  objectiveFeed.querySelector(".objective-icon").textContent = feedComplete ? "✓" : "○";
  objectiveSpin.querySelector(".objective-icon").textContent = spinComplete ? "✓" : "○";
  objectiveCollect.querySelector(".objective-icon").textContent = collectComplete ? "✓" : "○";

  depthReadout.textContent = `${(state.elapsed * 0.7).toFixed(1).padStart(4, "0")}m`;
  oreReadout.textContent = String(state.ore).padStart(3, "0");
}

function frame(timestamp) {
  const delta = Math.min((timestamp - state.lastFrame) / 1000 || 0, 0.05);
  state.lastFrame = timestamp;
  state.elapsed += delta;
  state.screenShake *= Math.pow(0.0005, delta);
  state.renderShake.x = state.screenShake > 0.05 ? (Math.random() - 0.5) * state.screenShake : 0;
  state.renderShake.y = state.screenShake > 0.05 ? (Math.random() - 0.5) * state.screenShake : 0;
  state.transition = Math.max(0, state.transition - delta * 1.8);
  update(delta);
  drawQuarry();
  drawShatteringDebris();
  drawShadowHazard();
  drawOreParticles();
  drawPlayer();
  if (state.transition > 0) {
    context.save();
    context.fillStyle = `rgba(4, 5, 7, ${state.transition})`;
    context.fillRect(0, 0, state.width, state.height);
    context.restore();
  }
  window.requestAnimationFrame(frame);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  ensureAudio();
  if (state.inMenu) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if ((key === " " || key === "ArrowUp" || key === "w") && !event.repeat) {
    state.jumpQueued = true;
  }
  if (key === "e" && !event.repeat) interactWithCentrifuge();
  state.keys.add(key);
});
window.addEventListener("keyup", (event) => {
  state.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !state.inMenu && !state.gameOver && !state.victory) showMainMenu();
  if (event.key === "Enter" && state.gameOver) restartRun();
  if (event.key === "Enter" && state.victory) continueToLevelSelect();
  if (event.key === "2" && state.level === 1) startLevelTwo();
  if (event.key === "1" && state.level === 2) startLevelOne();
});
restartButton.addEventListener("click", restartRun);
level2Button.addEventListener("click", startLevelTwo);
level1Select.addEventListener("click", startLevelOne);
level2Select.addEventListener("click", startLevelTwo);
continueButton.addEventListener("click", continueToLevelSelect);
menuPlay.addEventListener("click", hideMenu);
menuLevelsButton.addEventListener("click", () => showMenuPanel(menuLevels));
menuControlsButton.addEventListener("click", () => showMenuPanel(menuControls));
menuSettingsButton.addEventListener("click", () => showMenuPanel(menuSettings));
document.querySelectorAll(".menu-panel__back").forEach((button) => button.addEventListener("click", () => showMenuPanel(null)));
menuLevel1.addEventListener("click", startLevelOne);
menuLevel2.addEventListener("click", startLevelTwo);
menuAudioToggle.addEventListener("click", () => {
  ensureAudio();
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.setTargetAtTime(audio.muted ? 0 : 0.22, audio.context.currentTime, 0.03);
  menuAudioToggle.querySelector("span").textContent = audio.muted ? "OFF" : "ON";
});

function continueToLevelSelect() {
  victoryPanel.hidden = true;
  state.victory = false;
  startLevelOne();
}

function interactWithCentrifuge() {
  const player = state.player;
  const centrifuge = getNearestCentrifuge(player.x + player.width / 2, player.y + player.height / 2);
  const distance = Math.hypot(player.x + player.width / 2 - centrifuge.x, player.y + player.height / 2 - centrifuge.y);
  if (distance < centrifuge.radius + 46) {
    state.oreBonus += 12;
    state.interactionMessage = "Centrifuge engaged  •  ore yield increased";
    state.interactionPulse = 0.35;
  } else {
    state.interactionMessage = "Move closer to the centrifuge to interact";
  }
}

function rotateDensityDrum(direction) {
  state.drumVelocity += direction * 2.4;
  state.drumVelocity = Math.max(-7.5, Math.min(7.5, state.drumVelocity));
  state.interactionMessage = direction > 0
    ? "Density drum rotating clockwise"
    : "Density drum rotating counter-clockwise";
  state.interactionPulse = 0.35;
}

canvas.addEventListener("click", (event) => {
  ensureAudio();
  const bounds = canvas.getBoundingClientRect();
  const clickX = event.clientX - bounds.left + state.camera.x;
  const clickY = event.clientY - bounds.top + state.camera.y;
  const centrifuge = getNearestCentrifuge(clickX, clickY);
  const localX = clickX - centrifuge.x;
  const localY = clickY - centrifuge.y;
  const drumRadius = centrifuge.radius * 0.28;
  if (Math.hypot(localX, localY) < drumRadius) {
    rotateDensityDrum(localX >= 0 ? 1 : -1);
  } else if (Math.hypot(localX, localY) < centrifuge.radius) {
    interactWithCentrifuge();
  }
});

resizeCanvas();
window.requestAnimationFrame(frame);
