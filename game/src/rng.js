// Emberwild: deterministic random numbers for world generation and staging.
// One job: turn a seed into a repeatable stream of random values.

function makeSeededRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInRange(random, low, high) {
  return low + random() * (high - low);
}

function randomInt(random, low, high) {
  return Math.floor(randomInRange(random, low, high + 1));
}

function pickRandom(random, list) {
  if (list.length === 0) return undefined;
  return list[Math.floor(random() * list.length)];
}

function randomSign(random) {
  return random() < 0.5 ? -1 : 1;
}

function shuffleList(random, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

// A shuffled copy that leaves the original order untouched, for spawn
// tables and other draws where the source list must stay as written.
function shuffledCopy(random, list) {
  return shuffleList(random, list.slice());
}
