// Emberwild: Wren, the forager. One job: hold the player's body, health,
// hunger and pack, and move and swing them through the vale.

const PLAYER_RADIUS = 14;
const PLAYER_WALK_SPEED = 185;

function createPlayer(x, y) {
  return {
    x,
    y,
    radius: PLAYER_RADIUS,
    facingX: 1,
    facingY: 0,
    moving: false,
    walkPhase: 0,
    health: 100,
    maxHealth: 100,
    hunger: 100,
    maxHunger: 100,
    pack: { wood: 0, stone: 0, fiber: 0, berry: 0, meat: 0, roast: 0 },
    torchCount: 0,
    torchLit: false,
    hasSpear: false,
    campfiresBuilt: 0,
    swingTimer: 0,
    swingAngle: 0,
    hurtFlash: 0,
    eatFlash: 0,
    alive: true,
  };
}

function playerIsStarving(player) {
  return player.hunger <= 0;
}

function healthFraction(player) {
  return player.health / player.maxHealth;
}

function hungerFraction(player) {
  return player.hunger / player.maxHunger;
}

function playerSpeed(player, world) {
  let speed = PLAYER_WALK_SPEED;
  if (isWaterAt(world, player.x, player.y)) speed *= 0.6;
  if (playerIsStarving(player)) speed *= 0.75;
  return speed;
}

function movePlayer(player, world, dx, dy, dt) {
  if (dx === 0 && dy === 0) {
    player.moving = false;
    return;
  }
  const length = Math.hypot(dx, dy);
  const nx = dx / length;
  const ny = dy / length;
  player.facingX = nx;
  player.facingY = ny;
  player.moving = true;
  player.walkPhase += dt * 10;
  const speed = playerSpeed(player, world);
  const stepX = nx * speed * dt;
  const stepY = ny * speed * dt;
  const tryX = player.x + stepX;
  if (tryX > 20 && tryX < WORLD_WIDTH - 20 && !blockingNodeAt(world, tryX, player.y, player.radius)) {
    player.x = tryX;
  }
  const tryY = player.y + stepY;
  if (tryY > 20 && tryY < WORLD_HEIGHT - 20 && !blockingNodeAt(world, player.x, tryY, player.radius)) {
    player.y = tryY;
  }
}

function playerAttackReach(player) {
  return player.hasSpear ? 74 : 52;
}

function playerAttackDamage(player) {
  return player.hasSpear ? 2 : 1;
}

function startSwing(player, angle) {
  if (player.swingTimer > 0) return false;
  player.swingTimer = 0.28;
  player.swingAngle = angle;
  return true;
}

function updatePlayerTimers(player, dt) {
  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.eatFlash > 0) player.eatFlash -= dt;
}

function drainHunger(player, dt, raining) {
  const rate = raining ? 0.55 : 0.45;
  player.hunger = Math.max(0, player.hunger - rate * dt);
  if (playerIsStarving(player)) {
    player.health = Math.max(0, player.health - 1.6 * dt);
  }
}

function healNearCampfire(player, world, dt) {
  const fire = nearestCampfire(world, player.x, player.y, 120);
  if (fire && player.health < player.maxHealth && player.hunger > 0) {
    player.health = Math.min(player.maxHealth, player.health + 3.5 * dt);
  }
}

function hurtPlayer(player, amount) {
  if (!player.alive) return;
  player.health -= amount;
  player.hurtFlash = 0.35;
  if (player.health <= 0) {
    player.health = 0;
    player.alive = false;
  }
}

function eatFood(player, kind) {
  if (kind === 'berry' && player.pack.berry > 0) {
    player.pack.berry--;
    player.hunger = Math.min(player.maxHunger, player.hunger + 22);
    player.eatFlash = 0.5;
    return 'berry';
  }
  if (kind === 'roast' && player.pack.roast > 0) {
    player.pack.roast--;
    player.hunger = Math.min(player.maxHunger, player.hunger + 55);
    player.health = Math.min(player.maxHealth, player.health + 10);
    player.eatFlash = 0.5;
    return 'roast';
  }
  if (kind === 'meat' && player.pack.meat > 0) {
    player.pack.meat--;
    player.hunger = Math.min(player.maxHunger, player.hunger + 12);
    player.eatFlash = 0.5;
    return 'meat';
  }
  return null;
}

function givePackItem(player, kind, amount) {
  if (kind in player.pack) player.pack[kind] += amount;
}

function packTotal(player) {
  return Object.values(player.pack).reduce((sum, n) => sum + n, 0);
}
