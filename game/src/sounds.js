// Emberwild: sound. One job: small synthesized sounds — no audio files,
// everything the vale makes is an oscillator and a little noise.

let audioContext = null;
let rainNoise = null;

function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return audioContext;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    audioContext = new Ctor();
  } catch (err) {
    audioContext = null;
  }
  return audioContext;
}

function playTone(frequency, duration, type, volume, slideTo) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const safeVolume = Math.max(0.001, Math.min(0.12, volume || 0.08));
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(safeVolume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function playChopSound() {
  playTone(140, 0.09, 'square', 0.06, 70);
}

function playPickupSound() {
  playTone(660, 0.08, 'sine', 0.07, 990);
}

function playCraftSound() {
  playTone(330, 0.1, 'triangle', 0.08, 440);
  setTimeout(() => playTone(495, 0.12, 'triangle', 0.07, 660), 90);
}

function playBiteSound() {
  playTone(220, 0.14, 'sawtooth', 0.09, 90);
}

function playHowlSound() {
  playTone(520, 0.7, 'sine', 0.045, 780);
}

function playEatSound() {
  playTone(300, 0.08, 'sine', 0.07, 420);
}

function playFireSound() {
  playTone(180, 0.25, 'triangle', 0.05, 90);
}

function playWolfDownSound() {
  playTone(300, 0.2, 'sawtooth', 0.08, 60);
}

function playDawnSound() {
  playTone(392, 0.22, 'sine', 0.06, 523);
  setTimeout(() => playTone(523, 0.3, 'sine', 0.06, 659), 180);
}

function startRainSound() {
  const ctx = ensureAudio();
  if (!ctx || rainNoise) return;
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const gain = ctx.createGain();
  gain.gain.value = 0.025;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
  rainNoise = { source, gain };
}

function stopRainSound() {
  if (!rainNoise) return;
  try {
    rainNoise.source.stop();
  } catch (err) {
    // Already stopped.
  }
  rainNoise = null;
}

function updateWeatherSound(weather) {
  if (weather === 'rain') startRainSound();
  else stopRainSound();
}
