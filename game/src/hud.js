// Emberwild: the HUD. One job: draw every readout the survivor lives by —
// health, hunger, the day clock, the pack, the craft list — in the same
// painted art as the world, big enough to read at a glance.

function drawPanel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(12, 16, 12, ${alpha})`;
  ctx.strokeStyle = 'rgba(232, 196, 120, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBar(ctx, x, y, w, h, fraction, fillColor, label, valueText) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fillColor;
  const inner = Math.max(0, Math.min(1, fraction)) * (w - 4);
  if (inner > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, inner, h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 10, y + h / 2 + 1);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 10, y + h / 2 + 1);
  ctx.restore();
}

function drawSurvivalBars(ctx, player) {
  drawPanel(ctx, 18, 16, 300, 74, 0.62);
  drawBar(ctx, 30, 26, 276, 24, healthFraction(player), '#c94f43', 'HEALTH', `${Math.ceil(player.health)}`);
  drawBar(ctx, 30, 56, 276, 24, hungerFraction(player), '#e0a83e', 'HUNGER', `${Math.ceil(player.hunger)}`);
}

function drawDayClock(ctx, clock) {
  const night = isNight(clock);
  const icon = night ? 'MOON' : 'SUN';
  const label = `DAY ${clock.day}  •  ${icon}  •  ${clock.weather.toUpperCase()}`;
  ctx.save();
  drawPanel(ctx, 490, 16, 300, 40, 0.62);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 640, 37);
  ctx.restore();
}

function drawObjective(ctx, clock) {
  ctx.save();
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 6;
  const goal = clock.day >= 3 && !isNight(clock) ? 'Survive this last day, Wren.' : 'Survive 3 days in the vale.';
  ctx.fillText(goal, 640, 74);
  ctx.restore();
}

const PACK_SLOTS = [
  { kind: 'wood', letter: 'W', color: '#8a5a2b' },
  { kind: 'stone', letter: 'S', color: '#8d949c' },
  { kind: 'fiber', letter: 'F', color: '#7fae5a' },
  { kind: 'berry', letter: 'B', color: '#d94f6a' },
  { kind: 'meat', letter: 'M', color: '#b0563a' },
  { kind: 'roast', letter: 'R', color: '#e07b39' },
];

function drawPackHotbar(ctx, player) {
  const slotW = 86;
  const slotH = 62;
  const totalW = PACK_SLOTS.length * slotW + (PACK_SLOTS.length - 1) * 8;
  const startX = (1280 - totalW) / 2;
  const y = 720 - slotH - 14;
  for (let i = 0; i < PACK_SLOTS.length; i++) {
    const slot = PACK_SLOTS[i];
    const x = startX + i * (slotW + 8);
    drawPanel(ctx, x, y, slotW, slotH, 0.62);
    ctx.save();
    ctx.fillStyle = slot.color;
    ctx.beginPath();
    ctx.arc(x + slotW / 2, y + 19, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(slot.letter, x + slotW / 2, y + 20);
    ctx.font = 'bold 19px Verdana, sans-serif';
    ctx.fillText(String(player.pack[slot.kind]), x + slotW / 2, y + 47);
    ctx.restore();
  }
  // Torch and spear badges beside the pack.
  const badgeX = startX + totalW + 12;
  drawPanel(ctx, badgeX, y, 108, slotH, 0.62);
  ctx.save();
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(player.torchLit ? 'TORCH: LIT' : player.torchCount > 0 ? 'TORCH: OUT' : 'TORCH: NONE', badgeX + 10, y + 20);
  ctx.fillText(player.hasSpear ? 'SPEAR: READY' : 'SPEAR: FISTS', badgeX + 10, y + 42);
  ctx.restore();
}

function drawCraftPanel(ctx, player, world) {
  const w = 330;
  const h = 30 + CRAFT_RECIPES.length * 44;
  const x = 1280 - w - 18;
  const y = 16;
  drawPanel(ctx, x, y, w, h, 0.62);
  ctx.save();
  ctx.fillStyle = '#e8c478';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CRAFT  [1-4]', x + 14, y + 18);
  for (let i = 0; i < CRAFT_RECIPES.length; i++) {
    const recipe = CRAFT_RECIPES[i];
    const ry = y + 34 + i * 44;
    const afford = canAffordRecipe(player, recipe);
    const fireOk = !recipe.needsFire || nearestCampfire(world, player.x, player.y, 110);
    ctx.fillStyle = afford && fireOk ? '#fff8e6' : 'rgba(255, 248, 230, 0.45)';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillText(`[${recipe.key}] ${recipe.name}`, x + 14, ry);
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText(recipeCostText(recipe), x + 14, ry + 17);
  }
  ctx.restore();
}

function drawToasts(ctx, toasts) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < toasts.length; i++) {
    const toast = toasts[i];
    const alpha = Math.max(0, Math.min(1, toast.life / 0.6));
    ctx.font = 'bold 19px Verdana, sans-serif';
    ctx.fillStyle = `rgba(255, 248, 230, ${alpha})`;
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 8;
    ctx.fillText(toast.text, 640, 620 - i * 30);
  }
  ctx.restore();
}

function drawCenteredTitle(ctx, title, lines, hint) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 18, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e8c478';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(title, 640, 210);
  ctx.fillStyle = '#fff8e6';
  ctx.font = '20px Verdana, sans-serif';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 640, 300 + i * 32);
  }
  ctx.fillStyle = '#e8c478';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText(hint, 640, 560);
  ctx.restore();
}

function drawTitleScreen(ctx) {
  drawCenteredTitle(ctx, 'EMBERWILD', [
    'Wren the forager is alone in the pine vale, three days from home.',
    'Gather wood, stone, fiber and sunberries. Craft a torch and a campfire.',
    'When night falls the dusk wolves come. Keep a light, or keep running.',
    'WASD move  •  Click / Space strike  •  E gather  •  1-4 craft  •  T torch  •  F eat',
  ], 'CLICK TO BEGIN');
}

function drawGameOverScreen(ctx, daysSurvived) {
  drawCenteredTitle(ctx, 'THE VALE KEEPS YOU', [
    `Wren survived ${daysSurvived} day${daysSurvived === 1 ? '' : 's'} under the pines.`,
    'The wolves will tell this story by the fire tonight.',
  ], 'PRESS R TO TRY AGAIN');
}

function drawWinScreen(ctx) {
  drawCenteredTitle(ctx, 'DAWN OF THE FOURTH DAY', [
    'Three days, three nights — and Wren walks out of the vale alive.',
    'The fire held. The wolves kept their distance. The road home is open.',
  ], 'PRESS R TO PLAY AGAIN');
}

function drawPausedOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 18, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', 640, 340);
  ctx.font = '19px Verdana, sans-serif';
  ctx.fillText('Press P to carry on.', 640, 392);
  ctx.restore();
}
