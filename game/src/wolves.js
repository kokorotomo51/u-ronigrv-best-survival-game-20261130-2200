// Emberwild: the dusk wolves. One job: stalk, chase, bite and flee — the
// threat that makes the night worth fearing, and the meat worth hunting.

const WOLF_RADIUS = 15;
const WOLF_BITE_DAMAGE = 9;
const WOLF_BITE_RANGE = 26;

function wolfCanBite(wolf, player) {
  return Math.hypot(wolf.x - player.x, wolf.y - player.y) < WOLF_BITE_RANGE;
}

function createWolf(x, y, random) {
  return {
    x,
    y,
    radius: WOLF_RADIUS,
    health: 3,
    state: 'stalk',
    stalkAngle: random() * Math.PI * 2,
    biteCooldown: 0,
    howlTimer: randomInRange(random, 2, 9),
    runPhase: 0,
    dead: false,
    fade: 0,
  };
}

function spawnWolvesForNight(wolves, world, player, nightNumber, random) {
  const count = Math.min(1 + nightNumber, 5);
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const distance = randomInRange(random, 520, 720);
    let x = Math.max(30, Math.min(WORLD_WIDTH - 30, player.x + Math.cos(angle) * distance));
    let y = Math.max(30, Math.min(WORLD_HEIGHT - 30, player.y + Math.sin(angle) * distance));
    // Wolves den on dry ground: never spawn standing in the pond.
    if (isWaterAt(world, x, y)) {
      x = Math.max(30, Math.min(WORLD_WIDTH - 30, x + 90));
      y = Math.max(30, Math.min(WORLD_HEIGHT - 30, y - 90));
    }
    wolves.push(createWolf(x, y, random));
  }
  return count;
}

function wolfIsRepelled(wolf, world, player) {
  const fire = nearestCampfire(world, wolf.x, wolf.y, 170);
  if (fire) return true;
  if (player.torchLit) {
    const d = Math.hypot(wolf.x - player.x, wolf.y - player.y);
    if (d < 150) return true;
  }
  return false;
}

function updateWolf(wolf, world, player, dt, random, onBite, onHowl) {
  if (wolf.dead) {
    wolf.fade += dt;
    return;
  }
  if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
  if (wolf.howlTimer > 0) {
    wolf.howlTimer -= dt;
    if (wolf.howlTimer <= 0) {
      wolf.howlTimer = randomInRange(random, 8, 20);
      onHowl();
    }
  }
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const repelled = wolfIsRepelled(wolf, world, player);
  wolf.state = repelled ? 'circle' : wolfCanBite(wolf, player) ? 'bite' : 'chase';
  let speed = 0;
  let moveAngle = Math.atan2(dy, dx);
  if (wolf.state === 'chase' || wolf.state === 'bite') {
    speed = 132;
  } else {
    // Circle the light's edge, waiting for it to go out.
    wolf.stalkAngle += dt * 0.35;
    const tx = player.x + Math.cos(wolf.stalkAngle) * 175;
    const ty = player.y + Math.sin(wolf.stalkAngle) * 175;
    moveAngle = Math.atan2(ty - wolf.y, tx - wolf.x);
    speed = 88;
  }
  wolf.x += Math.cos(moveAngle) * speed * dt;
  wolf.y += Math.sin(moveAngle) * speed * dt;
  wolf.x = Math.max(20, Math.min(WORLD_WIDTH - 20, wolf.x));
  wolf.y = Math.max(20, Math.min(WORLD_HEIGHT - 20, wolf.y));
  wolf.runPhase += dt * 9;
  if (wolf.state === 'bite' && wolf.biteCooldown <= 0) {
    wolf.biteCooldown = 1.1;
    onBite(WOLF_BITE_DAMAGE);
  }
}

function hitWolf(wolf, damage, fromX, fromY) {
  if (wolf.dead) return false;
  wolf.health -= damage;
  // A struck wolf flinches away from the blow.
  const dx = wolf.x - fromX;
  const dy = wolf.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  wolf.x += (dx / d) * 26;
  wolf.y += (dy / d) * 26;
  if (wolf.health <= 0) {
    wolf.dead = true;
    wolf.fade = 0;
    return true;
  }
  return false;
}

function nearestWolf(wolves, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const wolf of wolves) {
    if (wolf.dead) continue;
    const d = Math.hypot(wolf.x - x, wolf.y - y);
    if (d < bestDistance) {
      best = wolf;
      bestDistance = d;
    }
  }
  return best;
}

function wolvesRemaining(wolves) {
  return wolves.filter((wolf) => !wolf.dead).length;
}
