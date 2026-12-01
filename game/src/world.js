// Emberwild: the vale itself. One job: grow the terrain, scatter the trees,
// rocks, berry bushes and reeds, and answer questions about what stands where.

const TILE_SIZE = 40;
const WORLD_COLS = 60;
const WORLD_ROWS = 40;
const WORLD_WIDTH = WORLD_COLS * TILE_SIZE;
const WORLD_HEIGHT = WORLD_ROWS * TILE_SIZE;

const GROUND_MEADOW = 0;
const GROUND_GROVE = 1;
const GROUND_ROCKY = 2;
const GROUND_MARSH = 3;
const GROUND_POND = 4;

function createWorld(random) {
  const ground = [];
  const shade = [];
  for (let y = 0; y < WORLD_ROWS; y++) {
    ground.push([]);
    shade.push([]);
    for (let x = 0; x < WORLD_COLS; x++) {
      ground[y].push(GROUND_MEADOW);
      shade[y].push(random());
    }
  }
  paintGroundPatch(ground, random, GROUND_GROVE, 7, 4, 9);
  paintGroundPatch(ground, random, GROUND_GROVE, 38, 26, 8);
  paintGroundPatch(ground, random, GROUND_ROCKY, 44, 4, 7);
  paintGroundPatch(ground, random, GROUND_ROCKY, 8, 30, 6);
  paintGroundPatch(ground, random, GROUND_MARSH, 24, 30, 8);
  paintPond(ground, 28, 33, 7, 4);

  const nodes = [];
  scatterNodes(nodes, ground, random, 'pine', 64, [GROUND_GROVE, GROUND_MEADOW]);
  scatterNodes(nodes, ground, random, 'rock', 34, [GROUND_ROCKY, GROUND_MEADOW]);
  scatterNodes(nodes, ground, random, 'bush', 26, [GROUND_MEADOW, GROUND_GROVE]);
  scatterNodes(nodes, ground, random, 'reed', 30, [GROUND_MARSH]);
  scatterNodes(nodes, ground, random, 'glowcap', 14, [GROUND_GROVE]);

  const decorations = [];
  for (let i = 0; i < 420; i++) {
    const x = random() * WORLD_WIDTH;
    const y = random() * WORLD_HEIGHT;
    // Tufts and pebbles belong on dry ground, never floating in the pond.
    if (groundAt({ ground }, x, y) === GROUND_POND) continue;
    decorations.push({
      x,
      y,
      kind: pickRandom(random, ['tuft', 'tuft', 'pebble', 'flower', 'tuft']),
      sway: random() * Math.PI * 2,
    });
  }
  return {
    ground,
    shade,
    nodes,
    decorations,
    campfires: [],
    droppedItems: [],
  };
}

function paintGroundPatch(ground, random, kind, cx, cy, radius) {
  for (let y = 0; y < WORLD_ROWS; y++) {
    for (let x = 0; x < WORLD_COLS; x++) {
      const dx = x - cx + randomInRange(random, -1.5, 1.5);
      const dy = y - cy + randomInRange(random, -1.5, 1.5);
      if (dx * dx + dy * dy < radius * radius && ground[y][x] === GROUND_MEADOW) {
        ground[y][x] = kind;
      }
    }
  }
}

function paintPond(ground, cx, cy, rx, ry) {
  for (let y = 0; y < WORLD_ROWS; y++) {
    for (let x = 0; x < WORLD_COLS; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy < 1) ground[y][x] = GROUND_POND;
    }
  }
}

function scatterNodes(nodes, ground, random, kind, count, allowedGround) {
  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 40) {
    guard++;
    const x = randomInRange(random, 60, WORLD_WIDTH - 60);
    const y = randomInRange(random, 60, WORLD_HEIGHT - 60);
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);
    if (!allowedGround.includes(ground[row][col])) continue;
    if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 70)) continue;
    nodes.push(makeResourceNode(kind, x, y, random));
    placed++;
  }
}

function makeResourceNode(kind, x, y, random) {
  const base = { kind, x, y, hits: 0, sway: random() * Math.PI * 2, gone: false };
  if (kind === 'pine') return { ...base, maxHits: 3, radius: 20 };
  if (kind === 'rock') return { ...base, maxHits: 3, radius: 22 };
  if (kind === 'bush') return { ...base, maxHits: 1, radius: 16 };
  if (kind === 'reed') return { ...base, maxHits: 1, radius: 12 };
  return { ...base, maxHits: 1, radius: 12 };
}

function groundAt(world, x, y) {
  const col = Math.floor(x / TILE_SIZE);
  const row = Math.floor(y / TILE_SIZE);
  if (col < 0 || row < 0 || col >= WORLD_COLS || row >= WORLD_ROWS) return GROUND_MEADOW;
  return world.ground[row][col];
}

function isWaterAt(world, x, y) {
  return groundAt(world, x, y) === GROUND_POND;
}

function nearestNode(world, x, y, maxDistance, kinds) {
  let best = null;
  let bestDistance = maxDistance;
  for (const node of world.nodes) {
    if (node.gone) continue;
    if (kinds && !kinds.includes(node.kind)) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDistance) {
      best = node;
      bestDistance = d;
    }
  }
  return best;
}

function blockingNodeAt(world, x, y, radius) {
  for (const node of world.nodes) {
    if (node.gone) continue;
    if (node.kind !== 'pine' && node.kind !== 'rock') continue;
    if (Math.hypot(node.x - x, node.y - y) < node.radius + radius - 6) return node;
  }
  return null;
}

function placeCampfire(world, x, y) {
  const fire = { x, y, radius: 26, glow: 170, age: 0 };
  world.campfires.push(fire);
  return fire;
}

function nearestCampfire(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const fire of world.campfires) {
    const d = Math.hypot(fire.x - x, fire.y - y);
    if (d < bestDistance) {
      best = fire;
      bestDistance = d;
    }
  }
  return best;
}

function dropItem(world, kind, x, y, amount) {
  world.droppedItems.push({ kind, x, y, bob: 0, amount: amount || 1 });
}

function collectDroppedItems(world, x, y, radius, onCollect) {
  world.droppedItems = world.droppedItems.filter((item) => {
    if (Math.hypot(item.x - x, item.y - y) < radius) {
      onCollect(item);
      return false;
    }
    return true;
  });
}
