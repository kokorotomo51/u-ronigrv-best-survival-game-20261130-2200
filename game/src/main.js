// Emberwild: the main loop. One job: run the game — read input, step the
// world, resolve strikes and crafts, and paint every frame.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const WIN_DAY = 4;
const SHOT_PRESETS = ['day', 'night', 'craft', 'storm'];

let world = null;
let player = null;
let wolves = [];
let clock = null;
let random = null;
let camera = createCamera();
let gameState = 'title';
let toasts = [];
let floatingTexts = [];
let keysDown = {};
let mouseX = 640;
let mouseY = 360;
let mouseDown = false;
let nightSpawned = false;
let statusTimer = 0;
let lastFrameTime = 0;

function showToast(text) {
  toasts.push({ text, life: 2.6 });
  if (toasts.length > 4) toasts.shift();
}

function showFloatingText(x, y, text) {
  floatingTexts.push({ x, y, text, life: 1.1 });
}

function initGame(seed, shot) {
  random = makeSeededRandom(seed);
  world = createWorld(random);
  clock = createSkyClock(0.30);
  player = createPlayer(WORLD_WIDTH / 2, WORLD_HEIGHT / 2 - 120);
  wolves = [];
  toasts = [];
  floatingTexts = [];
  nightSpawned = false;
  gameState = shot ? 'play' : 'title';
  if (shot === 'day') stageDayShot();
  else if (shot === 'night') stageNightShot();
  else if (shot === 'craft') stageCraftShot();
  else if (shot === 'storm') stageStormShot();
  centerCameraOn(camera, player.x, player.y);
}

function placePlayerNear(kind, distance) {
  // The node nearest the middle of the vale, so staged shots frame the
  // player near the center of the screen with the vale around them.
  const homeX = WORLD_WIDTH / 2;
  const homeY = WORLD_HEIGHT / 2 - 120;
  let best = null;
  let bestDistance = Infinity;
  for (const node of world.nodes) {
    if (node.gone || node.kind !== kind) continue;
    const d = Math.hypot(node.x - homeX, node.y - homeY);
    if (d < bestDistance) {
      best = node;
      bestDistance = d;
    }
  }
  if (!best) return;
  player.x = Math.max(30, Math.min(WORLD_WIDTH - 30, best.x + distance));
  player.y = Math.max(30, Math.min(WORLD_HEIGHT - 30, best.y + distance * 0.5));
}

function stageDayShot() {
  clock.timeOfDay = 0.34;
  clock.weather = 'clear';
  placePlayerNear('pine', 130);
  givePackItem(player, 'wood', 2);
  givePackItem(player, 'stone', 1);
}

function stageNightShot() {
  clock.timeOfDay = 0.86;
  clock.weather = 'clear';
  placePlayerNear('pine', 120);
  givePackItem(player, 'wood', 6);
  givePackItem(player, 'stone', 4);
  givePackItem(player, 'fiber', 3);
  givePackItem(player, 'berry', 4);
  givePackItem(player, 'meat', 1);
  player.torchCount = 1;
  player.torchLit = true;
  player.hasSpear = true;
  placeCampfire(world, player.x + 70, player.y + 40);
  player.campfiresBuilt = 1;
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + 0.5;
    wolves.push(createWolf(
      player.x + Math.cos(angle) * 330,
      player.y + Math.sin(angle) * 300,
      random,
    ));
  }
  nightSpawned = true;
}

function stageCraftShot() {
  clock.timeOfDay = 0.765;
  clock.weather = 'clear';
  placePlayerNear('pine', 110);
  givePackItem(player, 'wood', 6);
  givePackItem(player, 'stone', 4);
  givePackItem(player, 'fiber', 3);
  givePackItem(player, 'berry', 3);
  givePackItem(player, 'meat', 2);
  player.torchCount = 1;
  player.torchLit = true;
  placeCampfire(world, player.x + 60, player.y + 30);
  player.campfiresBuilt = 1;
  wolves.push(createWolf(player.x + 300, player.y - 150, random));
  nightSpawned = true;
}

function stageStormShot() {
  clock.timeOfDay = 0.45;
  clock.weather = 'rain';
  clock.weatherTimer = 60;
  placePlayerNear('reed', 110);
  givePackItem(player, 'fiber', 2);
  givePackItem(player, 'wood', 3);
}

function readShotFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (SHOT_PRESETS.includes(shot)) return shot;
    return null;
  } catch (err) {
    return null;
  }
}

function readSeedFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const seed = Number(params.get('seed'));
    if (Number.isSafeInteger(seed) && seed > 0) return seed;
  } catch (err) {
    // Fall through to a time-based seed.
  }
  return (Date.now() % 2147483646) + 1;
}

function canvasAimPoint() {
  const rect = canvas.getBoundingClientRect();
  const scaleX = 1280 / rect.width;
  const scaleY = 720 / rect.height;
  return {
    x: (mouseX - rect.left) * scaleX + camera.x,
    y: (mouseY - rect.top) * scaleY + camera.y,
  };
}

function resolveStrike() {
  const aim = canvasAimPoint();
  const angle = Math.atan2(aim.y - player.y, aim.x - player.x);
  if (!startSwing(player, angle)) return;
  const reach = playerAttackReach(player);
  const wolf = nearestWolf(wolves, player.x + Math.cos(angle) * reach * 0.6, player.y + Math.sin(angle) * reach * 0.6, reach * 0.75);
  if (wolf) {
    const killed = hitWolf(wolf, playerAttackDamage(player), player.x, player.y);
    playChopSound();
    if (killed) {
      playWolfDownSound();
      dropItem(world, 'meat', wolf.x, wolf.y, 1);
      showToast('The wolf is down. Meat lies where it fell.');
    } else {
      showFloatingText(wolf.x, wolf.y - 20, 'Hit!');
    }
    return;
  }
  const node = gatherableTarget(world, player.x, player.y, aim.x, aim.y, player.facingX, player.facingY);
  if (node) {
    const struck = strikeNode(world, player, node, (kind, amount, isBreak) => {
      if (isBreak && (kind === 'wood' || kind === 'stone')) {
        showFloatingText(node.x, node.y - 24, `+${amount} ${kind} on the ground`);
      } else {
        givePackItem(player, kind, amount);
        showFloatingText(node.x, node.y - 24, `+${amount} ${kind}`);
      }
      playPickupSound();
    }, (message) => {
      showToast(message);
      dropNodeLoot(world, node);
    });
    if (struck) {
      node.shakeTimer = 0.3;
      playChopSound();
    }
  }
}

function resolveGatherKey() {
  const struck = pickNearestNode(world, player, (kind, amount, isBreak) => {
    if (isBreak && (kind === 'wood' || kind === 'stone')) {
      showFloatingText(player.x, player.y - 30, `+${amount} ${kind} on the ground`);
    } else {
      givePackItem(player, kind, amount);
      showFloatingText(player.x, player.y - 30, `+${amount} ${kind}`);
    }
    playPickupSound();
  }, (message) => {
    showToast(message);
  });
  if (struck) {
    const node = nearestNode(world, player.x, player.y, GATHER_RANGE, null);
    if (node) node.shakeTimer = 0.3;
    playChopSound();
  }
}

function resolveCraftKey(key) {
  const recipe = recipeByKey(key);
  if (!recipe) return;
  const result = craftRecipe(player, world, recipe);
  if (result === 'short') {
    showToast(`Not enough: ${recipeCostText(recipe)}.`);
  } else if (result === 'nofire') {
    showToast('Roasting needs a campfire nearby.');
  } else if (result === 'torch') {
    playCraftSound();
    showToast('Pine torch crafted — and lit. The dark steps back.');
  } else if (result === 'campfire') {
    playFireSound();
    showToast('Campfire built. Wolves will not cross its light.');
  } else if (result === 'spear') {
    playCraftSound();
    showToast('Ash spear crafted. Your reach just grew.');
  } else if (result === 'roast') {
    playCraftSound();
    showToast('Meat roasted over the fire. A proper meal.');
  }
}

function resolveEatKey() {
  const eaten = eatFood(player, 'berry') || eatFood(player, 'roast') || eatFood(player, 'meat');
  if (eaten) {
    playEatSound();
    showToast(eaten === 'berry' ? 'Sunberries. Tart, but they keep you going.' : eaten === 'roast' ? 'A full belly at last.' : 'Raw meat. Better than nothing.');
  } else {
    showToast('Nothing to eat. Gather berries, or hunt.');
  }
}

function stepGame(dt, timeSeconds) {
  const night = isNight(clock);
  const crossedDawn = advanceSkyClock(clock, dt, random);
  if (crossedDawn) {
    nightSpawned = false;
    showToast(`Dawn of day ${clock.day}.`);
    playDawnSound();
  }
  if (clock.day >= WIN_DAY) {
    gameState = 'win';
    return;
  }
  if (night && !nightSpawned) {
    nightSpawned = true;
    const count = spawnWolvesForNight(wolves, world, player, clock.day, random);
    showToast(count === 1 ? 'Something howls in the dark.' : `${count} howls answer each other in the dark.`);
  }
  updateWeatherSound(clock.weather);

  // Movement.
  let dx = 0;
  let dy = 0;
  if (keysDown['arrowleft'] || keysDown['a']) dx -= 1;
  if (keysDown['arrowright'] || keysDown['d']) dx += 1;
  if (keysDown['arrowup'] || keysDown['w']) dy -= 1;
  if (keysDown['arrowdown'] || keysDown['s']) dy += 1;
  movePlayer(player, world, dx, dy, dt);
  updatePlayerTimers(player, dt);
  drainHunger(player, dt, clock.weather === 'rain');
  healNearCampfire(player, world, dt);
  if (!player.alive) {
    gameState = 'over';
    return;
  }

  // Node shake timers.
  for (const node of world.nodes) {
    if (node.shakeTimer > 0) node.shakeTimer -= dt;
  }
  // Dropped items bob and collect.
  for (const item of world.droppedItems) item.bob += dt;
  collectDroppedItems(world, player.x, player.y, 30, (item) => {
    givePackItem(player, item.kind, item.amount || 1);
    showFloatingText(player.x, player.y - 30, `+${item.amount || 1} ${item.kind}`);
    playPickupSound();
  });

  // Wolves.
  for (const wolf of wolves) {
    updateWolf(wolf, world, player, dt, random, (damage) => {
      hurtPlayer(player, damage);
      playBiteSound();
      showFloatingText(player.x, player.y - 30, `-${damage}`);
    }, () => {
      playHowlSound();
    });
  }
  wolves = wolves.filter((wolf) => !wolf.dead || wolf.fade < 0.6);
  if (!player.alive) {
    gameState = 'over';
    return;
  }

  // Toasts and floating text.
  for (const toast of toasts) toast.life -= dt;
  toasts = toasts.filter((toast) => toast.life > 0);
  for (const text of floatingTexts) text.life -= dt;
  floatingTexts = floatingTexts.filter((text) => text.life > 0);

  centerCameraOn(camera, player.x, player.y);
}

function paintGame(timeSeconds) {
  ctx.clearRect(0, 0, 1280, 720);
  const tint = skyTint(clock);
  ctx.fillStyle = `rgb(${tint.r}, ${tint.g}, ${tint.b})`;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawGround(ctx, world, camera);
  drawDecorations(ctx, world, camera, timeSeconds);
  // Paint in depth order: campfires and nodes below the actors, then actors.
  for (const fire of world.campfires) drawCampfire(ctx, fire, timeSeconds);
  const sortedNodes = [...world.nodes].sort((a, b) => a.y - b.y);
  for (const node of sortedNodes) drawNode(ctx, node, timeSeconds);
  drawDroppedItems(ctx, world, camera, timeSeconds);
  const actors = [{ kind: 'player', y: player.y }, ...wolves.map((w) => ({ kind: 'wolf', y: w.y, wolf: w }))];
  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) {
    if (actor.kind === 'player') drawPlayerFigure(ctx, player, camera, timeSeconds);
    else drawWolfFigure(ctx, actor.wolf, camera, timeSeconds);
  }
  ctx.restore();
  drawSunAndMoon(ctx, clock);
  drawMist(ctx, clock);
  // Light: torch, campfires, and a small halo so Wren is never lost.
  const lights = [{ x: player.x - camera.x, y: player.y - camera.y, radius: 110, strength: 0.3 }];
  if (player.torchLit) {
    lights.push({ x: player.x - camera.x, y: player.y - camera.y, radius: 210, strength: 0.95 });
  }
  for (const fire of world.campfires) {
    lights.push({ x: fire.x - camera.x, y: fire.y - camera.y, radius: 215, strength: 0.95 });
  }
  drawLighting(ctx, clock, lights, 1280, 720);
  drawRain(ctx, clock);
  drawFloatingTexts(ctx, floatingTexts, camera);
  drawSurvivalBars(ctx, player);
  drawDayClock(ctx, clock);
  drawObjective(ctx, clock);
  drawCraftPanel(ctx, player, world);
  drawPackHotbar(ctx, player);
  drawToasts(ctx, toasts);
}

function frame(timestamp) {
  requestAnimationFrame(frame);
  const timeSeconds = timestamp / 1000;
  let dt = lastFrameTime === 0 ? 0.016 : (timestamp - lastFrameTime) / 1000;
  lastFrameTime = timestamp;
  if (dt > 0.05) dt = 0.05;
  if (gameState === 'play') {
    stepGame(dt, timeSeconds);
    if (gameState === 'play') paintGame(timeSeconds);
    else if (gameState === 'over') drawGameOverScreen(ctx, clock.day);
    else if (gameState === 'win') drawWinScreen(ctx);
  } else if (gameState === 'title') {
    paintGame(timeSeconds);
    drawTitleScreen(ctx);
  } else if (gameState === 'pause') {
    paintGame(timeSeconds);
    drawPausedOverlay(ctx);
  } else if (gameState === 'over') {
    drawGameOverScreen(ctx, clock.day);
  } else if (gameState === 'win') {
    drawWinScreen(ctx);
  }
  statusTimer -= dt;
  if (statusTimer <= 0 && statusLine) {
    statusTimer = 1;
    statusLine.textContent = `Day ${clock.day}, ${isNight(clock) ? 'night' : 'day'}. Health ${Math.ceil(player.health)}, hunger ${Math.ceil(player.hunger)}.`;
  }
}

function restartGame() {
  initGame(readSeedFromUrl(), readShotFromUrl());
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keysDown[key] = true;
  if (gameState === 'play') {
    if (key === ' ') resolveStrike();
    else if (key === 'e') resolveGatherKey();
    else if (key === '1' || key === '2' || key === '3' || key === '4') resolveCraftKey(key);
    else if (key === 't') {
      if (toggleTorch(player)) {
        showToast(player.torchLit ? 'Torch lit.' : 'Torch doused.');
        playFireSound();
      } else {
        showToast('No torch yet. Craft one: 2 wood + 1 fiber.');
      }
    } else if (key === 'f') resolveEatKey();
    else if (key === 'p') gameState = 'pause';
  } else if (gameState === 'pause' && key === 'p') {
    gameState = 'play';
  } else if ((gameState === 'over' || gameState === 'win') && key === 'r') {
    restartGame();
  } else if (gameState === 'title' && (key === 'enter' || key === ' ')) {
    ensureAudio();
    gameState = 'play';
  }
});

window.addEventListener('keyup', (event) => {
  keysDown[event.key.toLowerCase()] = false;
});

canvas.addEventListener('mousemove', (event) => {
  mouseX = event.clientX;
  mouseY = event.clientY;
});

canvas.addEventListener('mousedown', (event) => {
  ensureAudio();
  mouseX = event.clientX;
  mouseY = event.clientY;
  mouseDown = true;
  if (gameState === 'title') {
    gameState = 'play';
    return;
  }
  if (gameState === 'play') resolveStrike();
});

window.addEventListener('mouseup', () => {
  mouseDown = false;
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

initGame(readSeedFromUrl(), readShotFromUrl());
requestAnimationFrame(frame);
