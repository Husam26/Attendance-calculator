// Web Audio API Synthesizer for futuristic interface sound effects
let isMuted = localStorage.getItem('att_muted') === 'true';

const getAudioContext = () => {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  return AudioContext ? new AudioContext() : null;
};

export const setMuted = (muted) => {
  isMuted = muted;
  localStorage.setItem('att_muted', muted ? 'true' : 'false');
};

export const getMuted = () => {
  return isMuted;
};

const playTone = (freqs, durations, type = 'sine', volume = 0.1) => {
  if (isMuted) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  // Resume context if suspended (browser security autoplay policies)
  if (ctx.state === 'suspended') {
    ctx.resume();
  }

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.connect(gain);
  gain.connect(ctx.destination);

  const startTime = ctx.currentTime;
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);

  // Program frequency transitions
  let timeCursor = startTime;
  freqs.forEach((freq, idx) => {
    const dur = durations[idx] || 0.1;
    osc.frequency.setValueAtTime(freq, timeCursor);
    timeCursor += dur;
  });

  gain.gain.setValueAtTime(volume, timeCursor - 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, timeCursor);

  osc.start(startTime);
  osc.stop(timeCursor);
};

export const playClick = () => {
  playTone([800, 1200], [0.03, 0.03], 'sine', 0.05);
};

export const playSwipeRight = () => {
  // Rising upbeat chime
  playTone([300, 450, 600, 900], [0.06, 0.06, 0.06, 0.1], 'triangle', 0.08);
};

export const playSwipeLeft = () => {
  // Descending heavy sci-fi sound
  playTone([500, 350, 200, 100], [0.06, 0.06, 0.08, 0.15], 'sawtooth', 0.06);
};

export const playSuccess = () => {
  // Uplifting chord progression
  playTone([523.25, 659.25, 783.99, 1046.50], [0.1, 0.1, 0.1, 0.25], 'sine', 0.1);
};

export const playWarning = () => {
  // Sci-fi alert sound
  playTone([400, 300, 400, 300], [0.15, 0.15, 0.15, 0.2], 'sawtooth', 0.05);
};

export const playMonthSwipe = () => {
  // Sweep frequency sound
  playTone([100, 200, 400, 800], [0.04, 0.04, 0.04, 0.08], 'sine', 0.05);
};

export const playSelectDay = () => {
  // Quick clock tick click
  playTone([600], [0.03], 'sine', 0.04);
};

export const playTimeTravel = () => {
  // Sci-fi bubble rising sweep
  playTone([200, 300, 450, 600, 800, 1100], [0.03, 0.03, 0.03, 0.03, 0.03, 0.06], 'sine', 0.06);
};
