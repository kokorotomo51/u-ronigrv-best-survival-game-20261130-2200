// Emberwild: the sky clock. One job: track the time of day, the night's
// darkness, the sun and moon, and the weather rolling over the vale.

const DAY_LENGTH_SECONDS = 150;
const NIGHT_START = 0.78;
const NIGHT_END = 0.22;

function createSkyClock(startTimeOfDay) {
  return {
    timeOfDay: startTimeOfDay,
    day: 1,
    weather: 'clear',
    weatherTimer: 40,
    rainDrops: [],
    windGust: 0,
  };
}

function isNight(clock) {
  return clock.timeOfDay >= NIGHT_START || clock.timeOfDay < NIGHT_END;
}

function daylightFraction(clock) {
  // 0 at deep night, 1 at noon. Smooth ramps through dawn and dusk.
  const t = clock.timeOfDay;
  if (t < NIGHT_END) return 0;
  if (t < 0.30) return (t - NIGHT_END) / 0.08;
  if (t < 0.70) return 1;
  if (t < NIGHT_START) return 1 - (t - 0.70) / 0.08;
  return 0;
}

function darknessAlpha(clock) {
  return 0.62 * (1 - daylightFraction(clock));
}

function advanceSkyClock(clock, dt, random) {
  const before = clock.timeOfDay;
  clock.timeOfDay += dt / DAY_LENGTH_SECONDS;
  if (clock.timeOfDay >= 1) {
    clock.timeOfDay -= 1;
    clock.day += 1;
  }
  const crossedDawn = before < NIGHT_END && clock.timeOfDay >= NIGHT_END;
  clock.weatherTimer -= dt;
  if (clock.weatherTimer <= 0) {
    clock.weatherTimer = randomInRange(random, 35, 80);
    const roll = random();
    clock.weather = roll < 0.55 ? 'clear' : roll < 0.85 ? 'rain' : 'mist';
    clock.windGust = randomInRange(random, -30, 30);
  }
  if (clock.weather === 'rain') {
    for (let i = 0; i < 5; i++) {
      clock.rainDrops.push({
        x: randomInRange(random, -40, 1320),
        y: -20,
        speed: randomInRange(random, 620, 900),
        slant: randomInRange(random, -60, -20) + clock.windGust,
      });
    }
  }
  for (const drop of clock.rainDrops) {
    drop.y += drop.speed * dt;
    drop.x += drop.slant * dt;
  }
  clock.rainDrops = clock.rainDrops.filter((drop) => drop.y < 760);
  return crossedDawn;
}

function sunAndMoonPosition(clock, width) {
  // The sun arcs across the sky by day, the moon by night.
  const dayArc = (clock.timeOfDay - NIGHT_END) / (NIGHT_START - NIGHT_END);
  const nightArc = clock.timeOfDay >= NIGHT_START
    ? (clock.timeOfDay - NIGHT_START) / (1 - NIGHT_START + NIGHT_END)
    : (clock.timeOfDay + 1 - NIGHT_START) / (1 - NIGHT_START + NIGHT_END);
  return {
    sunX: 80 + dayArc * (width - 160),
    sunY: 110 - Math.sin(dayArc * Math.PI) * 70,
    moonX: 80 + nightArc * (width - 160),
    moonY: 100 - Math.sin(nightArc * Math.PI) * 60,
  };
}

function skyTint(clock) {
  const light = daylightFraction(clock);
  // Warmth gathers at dawn and dusk: the vale burns orange at the edges
  // of the day and cools to blue at night.
  const t = clock.timeOfDay;
  const dawnWarmth = Math.max(0, 1 - Math.abs(t - 0.26) / 0.06);
  const duskWarmth = Math.max(0, 1 - Math.abs(t - 0.74) / 0.06);
  const warmth = Math.min(1, dawnWarmth + duskWarmth);
  const r = Math.round(16 + light * 116 + warmth * 52);
  const g = Math.round(18 + light * 126 + warmth * 8);
  const b = Math.round(42 + light * 96 - warmth * 22);
  return { r, g, b, light };
}
