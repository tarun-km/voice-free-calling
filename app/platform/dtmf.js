// Keypad tones through the speaker, for phone menus when this device sits next to the phone.
import { DTMF } from '../core/ivr.js';

let ctx = null;

export function playDtmf(digit, ms = 220) {
  const f = DTMF[digit];
  if (!f) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = ctx || new AC();
  const t = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.35, t + 0.01);
  gain.gain.setValueAtTime(0.35, t + ms / 1000 - 0.02);
  gain.gain.linearRampToValueAtTime(0, t + ms / 1000);
  gain.connect(ctx.destination);
  for (const hz of f) {
    const o = ctx.createOscillator();
    o.frequency.value = hz;
    o.connect(gain);
    o.start(t);
    o.stop(t + ms / 1000);
  }
}
