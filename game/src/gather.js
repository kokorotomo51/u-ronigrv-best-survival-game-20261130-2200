// Emberwild: gathering. One job: turn swings and presses near trees, rocks,
// bushes, reeds and glowcaps into resources in the pack.

const GATHER_RANGE = 90;

function gatherableTarget(world, x, y, aimX, aimY, facingX, facingY) {
  // Prefer the node nearest the aim point, so clicking a tree chops that tree.
  // A node roughly where the player faces scores better than one behind them.
  let best = null;
  let bestScore = GATHER_RANGE + 60;
  for (const node of world.nodes) {
    if (node.gone) continue;
    const dAim = Math.hypot(node.x - aimX, node.y - aimY);
    const dPlayer = Math.hypot(node.x - x, node.y - y);
    if (dPlayer > GATHER_RANGE + node.radius) continue;
    let score = dAim + dPlayer * 0.4;
    if (facingX !== undefined) {
      const facing = ((node.x - x) * facingX + (node.y - y) * facingY) / (dPlayer || 1);
      if (facing < 0) score += 40;
    }
    if (score < bestScore) {
      best = node;
      bestScore = score;
    }
  }
  return best;
}

function strikeNode(world, player, node, onYield, onBreak) {
  if (!node || node.gone) return false;
  node.hits++;
  if (node.hits < node.maxHits) {
    onYield(node.kind, 1, false);
    return true;
  }
  node.gone = true;
  if (node.kind === 'pine') {
    onYield('wood', 2, true);
    onBreak('The pine comes down with a crack.');
  } else if (node.kind === 'rock') {
    onYield('stone', 2, true);
    onBreak('The rock splits open.');
  } else if (node.kind === 'bush') {
    onYield('berry', 3, true);
    onBreak('Sunberries tumble into your pack.');
  } else if (node.kind === 'reed') {
    onYield('fiber', 2, true);
    onBreak('Reed fiber, good for binding.');
  } else if (node.kind === 'glowcap') {
    onYield('berry', 1, true);
    givePackItem(player, 'fiber', 1);
    onBreak('The glowcap glimmers as you pick it.');
  }
  return true;
}

function pickNearestNode(world, player, onYield, onBreak) {
  const node = nearestNode(world, player.x, player.y, GATHER_RANGE, null);
  if (!node) return false;
  return strikeNode(world, player, node, onYield, onBreak);
}

function dropNodeLoot(world, node) {
  if (node.kind === 'pine') dropItem(world, 'wood', node.x, node.y, 2);
  if (node.kind === 'rock') dropItem(world, 'stone', node.x, node.y, 2);
}
