// Emberwild: crafting. One job: the recipes that turn gathered resources
// into the tools that answer the night — and the choice of what to spend.

const CRAFT_RECIPES = [
  {
    id: 'torch',
    name: 'Pine Torch',
    key: '1',
    cost: { wood: 2, fiber: 1 },
    blurb: 'A flame to carry. Wolves keep their distance from its light.',
  },
  {
    id: 'campfire',
    name: 'Campfire',
    key: '2',
    cost: { wood: 4, stone: 3 },
    blurb: 'A fire that holds its ground. Heals you, and wolves will not cross it.',
  },
  {
    id: 'spear',
    name: 'Ash Spear',
    key: '3',
    cost: { wood: 3, stone: 2 },
    blurb: 'Longer reach, harder hits. Two thrusts end a dusk wolf.',
  },
  {
    id: 'roast',
    name: 'Roast Meat',
    key: '4',
    cost: { meat: 1 },
    needsFire: true,
    blurb: 'Roast at a campfire. Fills the belly and steadies the heart.',
  },
];

function recipeByKey(key) {
  return CRAFT_RECIPES.find((recipe) => recipe.key === key) || null;
}

function canAffordRecipe(player, recipe) {
  for (const kind of Object.keys(recipe.cost)) {
    if ((player.pack[kind] || 0) < recipe.cost[kind]) return false;
  }
  return true;
}

function craftRecipe(player, world, recipe) {
  if (!canAffordRecipe(player, recipe)) return 'short';
  if (recipe.needsFire) {
    const fire = nearestCampfire(world, player.x, player.y, 110);
    if (!fire) return 'nofire';
  }
  for (const kind of Object.keys(recipe.cost)) {
    player.pack[kind] -= recipe.cost[kind];
  }
  if (recipe.id === 'torch') {
    player.torchCount++;
    player.torchLit = true;
    return 'torch';
  }
  if (recipe.id === 'campfire') {
    // A fire needs dry ground: slide the site out of the pond if needed.
    let fx = player.x + player.facingX * 46;
    let fy = player.y + player.facingY * 46;
    if (isWaterAt(world, fx, fy)) {
      fx = player.x - player.facingX * 46;
      fy = player.y - player.facingY * 46;
    }
    placeCampfire(world, fx, fy);
    player.campfiresBuilt++;
    return 'campfire';
  }
  if (recipe.id === 'spear') {
    player.hasSpear = true;
    return 'spear';
  }
  if (recipe.id === 'roast') {
    player.pack.roast++;
    return 'roast';
  }
  return 'made';
}

function toggleTorch(player) {
  if (player.torchCount <= 0) return false;
  player.torchLit = !player.torchLit;
  return true;
}

function recipeCostText(recipe) {
  return Object.keys(recipe.cost)
    .map((kind) => `${recipe.cost[kind]} ${kind}`)
    .join(' + ');
}
