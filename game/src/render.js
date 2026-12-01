// Emberwild: rendering. One job: paint the vale — ground, pines, rocks,
// Wren, the wolves, the firelight and the rain — in one warm painted style.

function createCamera() {
  return { x: 0, y: 0 };
}

function centerCameraOn(camera, x, y) {
  camera.x = Math.max(0, Math.min(WORLD_WIDTH - 1280, x - 640));
  camera.y = Math.max(0, Math.min(WORLD_HEIGHT - 720, y - 360));
}

const GROUND_COLORS = {
  [GROUND_MEADOW]: ['#5d7a3a', '#557036', '#63823f'],
  [GROUND_GROVE]: ['#48682f', '#425f2b', '#4d7033'],
  [GROUND_ROCKY]: ['#7d7a6a', '#757263', '#858274'],
  [GROUND_MARSH]: ['#4f6e4a', '#486545', '#557452'],
  [GROUND_POND]: ['#3d6e7a', '#38708a', '#417a86'],
};

function drawGround(ctx, world, camera) {
  const col0 = Math.max(0, Math.floor(camera.x / TILE_SIZE));
  const col1 = Math.min(WORLD_COLS - 1, Math.ceil((camera.x + 1280) / TILE_SIZE));
  const row0 = Math.max(0, Math.floor(camera.y / TILE_SIZE));
  const row1 = Math.min(WORLD_ROWS - 1, Math.ceil((camera.y + 720) / TILE_SIZE));
  for (let row = row0; row <= row1; row++) {
    for (let col = col0; col <= col1; col++) {
      const kind = world.ground[row][col];
      const palette = GROUND_COLORS[kind];
      const shade = world.shade[row][col];
      ctx.fillStyle = palette[Math.floor(shade * palette.length) % palette.length];
      ctx.fillRect(col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }
  }
  // Pond shimmer.
  ctx.save();
  ctx.strokeStyle = 'rgba(220, 240, 245, 0.25)';
  ctx.lineWidth = 2;
  for (let row = row0; row <= row1; row++) {
    for (let col = col0; col <= col1; col++) {
      if (world.ground[row][col] !== GROUND_POND) continue;
      const sx = col * TILE_SIZE;
      const sy = row * TILE_SIZE;
      const wobble = Math.sin(Date.now() / 700 + col * 1.7 + row) * 6;
      ctx.beginPath();
      ctx.moveTo(sx + 8, sy + 20 + wobble);
      ctx.quadraticCurveTo(sx + 20, sy + 14 + wobble, sx + 32, sy + 20 + wobble);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDecorations(ctx, world, camera, timeSeconds) {
  ctx.save();
  for (const deco of world.decorations) {
    const sx = deco.x;
    const sy = deco.y;
    if (sx < camera.x - 30 || sx > camera.x + 1310 || sy < camera.y - 30 || sy > camera.y + 750) continue;
    const sway = Math.sin(timeSeconds * 1.4 + deco.sway) * 2;
    if (deco.kind === 'tuft') {
      ctx.strokeStyle = '#6d8a44';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + sway, sy - 8, sx + sway * 1.4, sy - 13);
      ctx.moveTo(sx + 4, sy);
      ctx.quadraticCurveTo(sx + 4 + sway, sy - 7, sx + 4 + sway, sy - 11);
      ctx.stroke();
    } else if (deco.kind === 'pebble') {
      ctx.fillStyle = '#8b8878';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 5, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#d9a0b8';
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8c478';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPine(ctx, node, timeSeconds) {
  const sway = Math.sin(timeSeconds * 0.9 + node.sway) * 2;
  const shake = node.hits > 0 && node.shakeTimer > 0 ? Math.sin(node.shakeTimer * 40) * 3 : 0;
  ctx.save();
  ctx.translate(node.x, node.y);
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(-4, -6, 8, 16);
  const tiers = [
    { y: -52, w: 26 },
    { y: -38, w: 34 },
    { y: -22, w: 42 },
  ];
  for (const tier of tiers) {
    ctx.fillStyle = '#2f5426';
    ctx.beginPath();
    ctx.moveTo(sway * 0.4 + shake, tier.y);
    ctx.lineTo(-tier.w / 2 + sway * 0.3, tier.y + 26);
    ctx.lineTo(tier.w / 2 + sway * 0.3, tier.y + 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#3c6b31';
  ctx.beginPath();
  ctx.moveTo(sway * 0.4 + shake, -52);
  ctx.lineTo(-10 + sway * 0.3, -30);
  ctx.lineTo(10 + sway * 0.3, -30);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, node) {
  const shake = node.hits > 0 && node.shakeTimer > 0 ? Math.sin(node.shakeTimer * 40) * 2 : 0;
  ctx.save();
  ctx.translate(node.x + shake, node.y);
  ctx.fillStyle = '#7e7a6e';
  ctx.beginPath();
  ctx.moveTo(-20, 8);
  ctx.lineTo(-14, -14);
  ctx.lineTo(2, -22);
  ctx.lineTo(18, -10);
  ctx.lineTo(20, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#94908a';
  ctx.beginPath();
  ctx.moveTo(-14, -14);
  ctx.lineTo(2, -22);
  ctx.lineTo(10, -12);
  ctx.lineTo(-6, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBush(ctx, node) {
  ctx.save();
  ctx.translate(node.x, node.y);
  ctx.fillStyle = '#3e6b2f';
  ctx.beginPath();
  ctx.arc(-10, -4, 12, 0, Math.PI * 2);
  ctx.arc(8, -8, 13, 0, Math.PI * 2);
  ctx.arc(0, 2, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f6a';
  for (const dot of [[-12, -8], [6, -14], [10, 0], [-2, -12], [0, 4]]) {
    ctx.beginPath();
    ctx.arc(dot[0], dot[1], 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawReeds(ctx, node, timeSeconds) {
  const sway = Math.sin(timeSeconds * 1.6 + node.sway) * 3;
  ctx.save();
  ctx.translate(node.x, node.y);
  ctx.strokeStyle = '#7fae5a';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 5, 4);
    ctx.quadraticCurveTo(i * 5 + sway, -14, i * 5 + sway * 1.6, -26 - Math.abs(i) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGlowcap(ctx, node, timeSeconds) {
  const pulse = 0.6 + Math.sin(timeSeconds * 2.2 + node.sway) * 0.4;
  ctx.save();
  ctx.translate(node.x, node.y);
  ctx.fillStyle = `rgba(150, 220, 255, ${0.25 * pulse})`;
  ctx.beginPath();
  ctx.arc(0, -8, 18 * pulse + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ec8e8';
  ctx.beginPath();
  ctx.arc(0, -10, 8, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#e8f6ff';
  ctx.fillRect(-2, -10, 4, 12);
  ctx.restore();
}

function drawNode(ctx, node, timeSeconds) {
  if (node.gone) return;
  if (node.kind === 'pine') drawPine(ctx, node, timeSeconds);
  else if (node.kind === 'rock') drawRock(ctx, node);
  else if (node.kind === 'bush') drawBush(ctx, node);
  else if (node.kind === 'reed') drawReeds(ctx, node, timeSeconds);
  else drawGlowcap(ctx, node, timeSeconds);
}

function drawCampfire(ctx, fire, timeSeconds) {
  const flicker = Math.sin(timeSeconds * 11 + fire.x) * 2 + Math.sin(timeSeconds * 23) * 1.5;
  ctx.save();
  ctx.translate(fire.x, fire.y);
  ctx.fillStyle = '#6b6f6a';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 14, Math.sin(a) * 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(-12, -4, 24, 5);
  ctx.fillStyle = '#e07b39';
  ctx.beginPath();
  ctx.moveTo(0, -26 - flicker);
  ctx.quadraticCurveTo(10, -12, 6, -2);
  ctx.quadraticCurveTo(0, 4, -6, -2);
  ctx.quadraticCurveTo(-10, -12, 0, -26 - flicker);
  ctx.fill();
  ctx.fillStyle = '#f5c04a';
  ctx.beginPath();
  ctx.moveTo(0, -18 - flicker);
  ctx.quadraticCurveTo(6, -8, 3, -2);
  ctx.quadraticCurveTo(0, 2, -3, -2);
  ctx.quadraticCurveTo(-6, -8, 0, -18 - flicker);
  ctx.fill();
  ctx.restore();
}

function drawDroppedItems(ctx, world, camera, timeSeconds) {
  ctx.save();
  for (const item of world.droppedItems) {
    const sx = item.x;
    const sy = item.y + Math.sin(timeSeconds * 3 + item.x) * 2;
    ctx.fillStyle = '#fff8e6';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fillStyle = item.kind === 'wood' ? '#8a5a2b' : '#8d949c';
    ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.fillText(item.kind === 'wood' ? 'W' : 'S', sx, sy + 4);
  }
  ctx.restore();
}

function drawPlayerFigure(ctx, player, camera, timeSeconds) {
  const sx = player.x;
  const sy = player.y;
  const bob = player.moving ? Math.sin(player.walkPhase) * 2 : 0;
  const flash = player.hurtFlash > 0 && Math.floor(timeSeconds * 16) % 2 === 0;
  ctx.save();
  ctx.translate(sx, sy);
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  const legSwing = player.moving ? Math.sin(player.walkPhase) * 5 : 0;
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.lineTo(-4 + legSwing, 11);
  ctx.moveTo(4, 2);
  ctx.lineTo(4 - legSwing, 11);
  ctx.stroke();
  // Cloak.
  ctx.fillStyle = flash ? '#e8e8e8' : '#a8442e';
  ctx.beginPath();
  ctx.moveTo(0, -26 + bob);
  ctx.quadraticCurveTo(13, -12 + bob, 10, 4 + bob);
  ctx.lineTo(-10, 4 + bob);
  ctx.quadraticCurveTo(-13, -12 + bob, 0, -26 + bob);
  ctx.fill();
  // Head and hood.
  ctx.fillStyle = flash ? '#ffe8d0' : '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -28 + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#e8e8e8' : '#7c2f1d';
  ctx.beginPath();
  ctx.arc(0, -30 + bob, 9, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  // Torch flame in hand.
  if (player.torchLit) {
    const fx = player.facingX * 16;
    const fy = -14 + bob + player.facingY * 8;
    const flicker = Math.sin(timeSeconds * 13) * 2;
    ctx.fillStyle = '#e07b39';
    ctx.beginPath();
    ctx.moveTo(fx, fy - 14 - flicker);
    ctx.quadraticCurveTo(fx + 6, fy - 4, fx, fy + 2);
    ctx.quadraticCurveTo(fx - 6, fy - 4, fx, fy - 14 - flicker);
    ctx.fill();
    ctx.fillStyle = '#f5c04a';
    ctx.beginPath();
    ctx.arc(fx, fy - 6, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Swing arc.
  if (player.swingTimer > 0) {
    const progress = 1 - player.swingTimer / 0.28;
    const arcAngle = player.swingAngle - 0.9 + progress * 1.8;
    const reach = playerAttackReach(player);
    ctx.strokeStyle = 'rgba(255, 248, 230, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, reach * 0.7, arcAngle - 0.35, arcAngle + 0.35);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWolfFigure(ctx, wolf, camera, timeSeconds) {
  if (wolf.dead && wolf.fade > 0.6) return;
  const sx = wolf.x;
  const sy = wolf.y;
  const alpha = wolf.dead ? Math.max(0, 1 - wolf.fade / 0.6) : 1;
  const runBob = Math.sin(wolf.runPhase) * 1.6;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(sx, sy);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 9, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body, low and long.
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.ellipse(0, -6 + runBob * 0.4, 20, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head with snout and ears.
  ctx.fillStyle = '#454b58';
  ctx.beginPath();
  ctx.arc(14, -12 + runBob * 0.4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(9, -18 + runBob * 0.4);
  ctx.lineTo(11, -26 + runBob * 0.4);
  ctx.lineTo(14, -18 + runBob * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, -6 + runBob * 0.4);
  ctx.lineTo(30, -8 + runBob * 0.4);
  ctx.lineTo(22, -2 + runBob * 0.4);
  ctx.closePath();
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#454b58';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-18, -8 + runBob * 0.4);
  ctx.quadraticCurveTo(-27, -14 + runBob, -30, -8 + runBob);
  ctx.stroke();
  // Eyes: ember dots the player can read in the dark.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(16, -14 + runBob * 0.4, 1.8, 0, Math.PI * 2);
  ctx.arc(12, -14 + runBob * 0.4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#2f333d';
  ctx.lineWidth = 4;
  const leg = Math.sin(wolf.runPhase) * 4;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-10 + leg, 9);
  ctx.moveTo(10, 0);
  ctx.lineTo(10 - leg, 9);
  ctx.stroke();
  ctx.restore();
}

function drawLighting(ctx, clock, lights, width, height) {
  const alpha = darknessAlpha(clock);
  if (alpha <= 0.02 && lights.length === 0) return;
  const overlay = drawLighting.overlay || (drawLighting.overlay = document.createElement('canvas'));
  if (overlay.width !== width) {
    overlay.width = width;
    overlay.height = height;
  }
  const octx = overlay.getContext('2d');
  octx.clearRect(0, 0, width, height);
  octx.fillStyle = `rgba(8, 10, 40, ${alpha})`;
  octx.fillRect(0, 0, width, height);
  octx.globalCompositeOperation = 'destination-out';
  for (const light of lights) {
    const gradient = octx.createRadialGradient(light.x, light.y, 8, light.x, light.y, light.radius);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${light.strength})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    octx.fillStyle = gradient;
    octx.beginPath();
    octx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
    octx.fill();
  }
  octx.globalCompositeOperation = 'source-over';
  ctx.drawImage(overlay, 0, 0);
}

function drawSunAndMoon(ctx, clock) {
  const positions = sunAndMoonPosition(clock, 1280);
  const light = daylightFraction(clock);
  ctx.save();
  if (light > 0.05) {
    ctx.fillStyle = `rgba(245, 192, 74, ${0.35 + light * 0.65})`;
    ctx.beginPath();
    ctx.arc(positions.sunX, positions.sunY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 232, 150, 0.9)';
    ctx.beginPath();
    ctx.arc(positions.sunX, positions.sunY, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  if (light < 0.95) {
    const moonAlpha = 1 - light;
    ctx.fillStyle = `rgba(220, 228, 240, ${moonAlpha})`;
    ctx.beginPath();
    ctx.arc(positions.moonX, positions.moonY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(8, 10, 40, ${moonAlpha * 0.55})`;
    ctx.beginPath();
    ctx.arc(positions.moonX + 7, positions.moonY - 4, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRain(ctx, clock) {
  if (clock.weather !== 'rain') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 200, 220, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const drop of clock.rainDrops) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 5, drop.y + 20);
  }
  ctx.stroke();
  ctx.restore();
}

function drawMist(ctx, clock) {
  if (clock.weather !== 'mist') return;
  ctx.save();
  ctx.fillStyle = 'rgba(200, 210, 205, 0.10)';
  for (let i = 0; i < 4; i++) {
    const y = 120 + i * 150 + Math.sin(Date.now() / 3000 + i) * 12;
    ctx.fillRect(0, y, 1280, 60);
  }
  ctx.restore();
}

function drawFloatingTexts(ctx, texts, camera) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const text of texts) {
    const alpha = Math.max(0, Math.min(1, text.life / 0.5));
    ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.fillStyle = `rgba(255, 248, 230, ${alpha})`;
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 6;
    ctx.fillText(text.text, text.x, text.y - (1.1 - text.life) * 26);
  }
  ctx.restore();
}
