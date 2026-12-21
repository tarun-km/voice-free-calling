// Speech engines behind one interface, so the UI never cares where it runs.
//
//   Android app  -> native TextToSpeech + SpeechRecognizer through the VFCNative bridge
//   Windows app  -> Web Speech voices (SAPI), offline Vosk captions through the vfcDesktop bridge
//   Browser/PWA  -> Web Speech API (speechSynthesis + SpeechRecognition where the browser has it)
import { sentences } from '../core/phrases.js';

export function platform() {
  if (typeof window === 'undefined') return 'node';
  if (window.VFCNative) return 'android';
  if (window.vfcDesktop) return 'desktop';
  return 'web';
}

// ---- native bridge event bus -------------------------------------------------
const listeners = new Set();
if (typeof window !== 'undefined') {
  window.vfcNativeEvent = (json) => {
    let e;
    try { e = typeof json === 'string' ? JSON.parse(json) : json; } catch { return; }
    for (const fn of listeners) fn(e);
  };
}
function onNative(fn) { listeners.add(fn); return () => listeners.delete(fn); }

const sameLang = (a = '', b = '') => a.replace('_', '-').toLowerCase() === b.replace('_', '-').toLowerCase();
const langPrefix = (a = '') => a.split(/[-_]/)[0].toLowerCase();

// =============================================================================
// Speech out
// =============================================================================
export function createSpeechOut() {
  const p = platform();
  let seq = 0;

  if (p === 'android') {
    const pending = new Map();
    onNative((e) => {
      if (e.kind !== 'tts') return;
      const job = pending.get(e.id);
      if (!job) return;
      if (e.state === 'start') job.onstart?.();
      if (e.state === 'done' || e.state === 'error' || e.state === 'stopped') {
        pending.delete(e.id);
        job.resolve(e.state === 'done');
      }
    });
    return {
      kind: 'native',
      async voices(bcp47) {
        try {
          const all = JSON.parse(window.VFCNative.voices() || '[]');
          return all.filter((v) => !bcp47 || langPrefix(v.lang) === langPrefix(bcp47)).map((v) => ({ id: v.name, name: v.name, lang: v.lang, local: !v.network }));
        } catch { return []; }
      },
      speak(text, o = {}) {
        const id = `u${++seq}`;
        if (window.VFCNative.hasLanguage && !window.VFCNative.hasLanguage(o.lang || 'en-IN')) o.onNoVoice?.();
        return new Promise((resolve) => {
          pending.set(id, { resolve, onstart: o.onstart });
          const ok = window.VFCNative.speak(id, text, o.lang || 'en-IN', o.voice || '', o.rate || 1, o.pitch || 1);
          if (!ok) { pending.delete(id); resolve(false); }
        });
      },
      stop() { window.VFCNative.stopSpeaking(); },
    };
  }

  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  let voiceList = [];
  const loadVoices = () => { voiceList = synth ? synth.getVoices() : []; };
  if (synth) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices); }
  let cancelled = false;

  function chooseVoice(bcp47, voiceId) {
    if (!voiceList.length) loadVoices();
    if (voiceId) {
      const v = voiceList.find((x) => x.voiceURI === voiceId);
      if (v && langPrefix(v.lang) === langPrefix(bcp47)) return v;
    }
    return voiceList.find((v) => sameLang(v.lang, bcp47)) || voiceList.find((v) => langPrefix(v.lang) === langPrefix(bcp47)) || null;
  }

  return {
    kind: synth ? 'web' : 'none',
    async voices(bcp47) {
      if (!voiceList.length) {
        loadVoices();
        if (!voiceList.length) await new Promise((r) => setTimeout(r, 400));
        loadVoices();
      }
      return voiceList.filter((v) => !bcp47 || langPrefix(v.lang) === langPrefix(bcp47)).map((v) => ({ id: v.voiceURI, name: v.name, lang: v.lang, local: v.localService }));
    },
    hasVoice(bcp47) { return !!chooseVoice(bcp47); },
    async speak(text, o = {}) {
      if (!synth) return false;
      const bcp47 = o.lang || 'en-IN';
      const voice = chooseVoice(bcp47, o.voice);
      // Desktop fallback: Windows OneCore voices (Hindi, Tamil, ...) through the main process.
      if (!voice && window.vfcDesktop?.tts) {
        if (!(await window.vfcDesktop.tts.has(bcp47))) { o.onNoVoice?.(); return false; }
        o.onstart?.();
        return window.vfcDesktop.tts.speak(text, bcp47, o.rate || 1);
      }
      if (!voice) o.onNoVoice?.();
      synth.cancel();
      cancelled = false;
      const parts = sentences(text);
      let first = true;
      for (const part of parts) {
        if (cancelled) return false;
        const ok = await new Promise((resolve) => {
          const u = new SpeechSynthesisUtterance(part);
          u.lang = voice?.lang || bcp47;
          if (voice) u.voice = voice;
          u.rate = o.rate || 1;
          u.pitch = o.pitch || 1;
          u.volume = o.volume ?? 1;
          u.onstart = () => { if (first) { first = false; o.onstart?.(); } };
          u.onend = () => resolve(true);
          u.onerror = () => resolve(false);
          synth.speak(u);
          // Some engines never fire onend; never hang the conversation.
          setTimeout(() => resolve(true), 1500 + part.length * 180);
        });
        if (!ok) return false;
      }
      return true;
    },
    stop() {
      cancelled = true;
      synth?.cancel();
      window.vfcDesktop?.tts?.stop?.();
    },
  };
}

// =============================================================================
// Speech in (captions of the other person)
// =============================================================================
/**
 * Returns { kind, available(lang) -> {ok, reason, action?}, start(lang, onText, onState), stop() }
 * onText(text, isFinal); onState('listening'|'stopped'|'error', detail)
 */
export function createSpeechIn(preferred = 'auto') {
  const p = platform();
  if (p === 'android' && (preferred === 'auto' || preferred === 'native')) return nativeIn();
  if (p === 'desktop' && (preferred === 'auto' || preferred === 'vosk') && window.vfcDesktop?.asr) return desktopIn();
  return webIn();
}

function nativeIn() {
  let active = false;
  let off = null;
  return {
    kind: 'native',
    async available() {
      return window.VFCNative.asrAvailable() ? { ok: true } : { ok: false, reason: 'This phone has no speech recognition service. Install or turn on Google Speech Services for captions. You can still type and speak.' };
    },
    start(lang, onText, onState) {
      active = true;
      off?.();
      off = onNative((e) => {
        if (e.kind !== 'asr' || !active) return;
        if (e.type === 'partial') onText(e.text, false);
        else if (e.type === 'final') onText(e.text, true);
        else if (e.type === 'error') onState?.('error', e.error);
        else if (e.type === 'ready') onState?.('listening');
      });
      window.VFCNative.startListening(lang);
    },
    stop() { active = false; off?.(); window.VFCNative.stopListening(); },
  };
}

function webIn() {
  const Rec = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  let rec = null;
  let active = false;
  return {
    kind: 'web',
    async available() {
      if (!Rec) return { ok: false, reason: 'This browser cannot write captions. Chrome or Edge can, and so can the Windows and Android apps. You can still type and speak.' };
      return { ok: true };
    },
    start(lang, onText, onState) {
      if (!Rec) return onState?.('error', 'unsupported');
      active = true;
      const begin = () => {
        rec = new Rec();
        rec.lang = lang;
        rec.continuous = true;
        rec.interimResults = true;
        rec.onstart = () => onState?.('listening');
        rec.onresult = (e) => {
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const r = e.results[i];
            onText(r[0].transcript, r.isFinal);
          }
        };
        rec.onerror = (e) => {
          if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { active = false; onState?.('error', 'Captions need the microphone. Allow it in your browser or system settings, then turn captions on again.'); }
          else if (e.error !== 'no-speech' && e.error !== 'aborted') onState?.('error', e.error);
        };
        rec.onend = () => { if (active) setTimeout(() => active && begin(), 250); else onState?.('stopped'); };
        try { rec.start(); } catch { /* already started */ }
      };
      begin();
    },
    stop() { active = false; try { rec?.stop(); } catch { /* ignore */ } },
  };
}

// Desktop: offline Vosk recognizer running in the page (WebAssembly), model managed by the main process.
function desktopIn() {
  let session = null;
  return {
    kind: 'vosk',
    async available(lang) {
      const st = await window.vfcDesktop.asr.status(lang);
      if (!st.supported) return { ok: false, reason: 'Offline captions are ready for English and Hindi only so far. You can still type and speak in your language.' };
      if (!st.downloaded) return { ok: false, reason: 'Captions work offline after one download. Nothing you or they say leaves this computer.', action: 'download', size: st.size };
      return { ok: true };
    },
    async start(lang, onText, onState) {
      try {
        const { startVosk } = await import('./vosk.js');
        const url = await window.vfcDesktop.asr.modelUrl(lang);
        session = await startVosk(url, onText, onState);
      } catch (err) {
        onState?.('error', String(err?.message || err));
      }
    },
    stop() { session?.stop(); session = null; },
  };
}

// =============================================================================
// Small device helpers
// =============================================================================
export function vibrate(ms = 200) {
  if (window.VFCNative?.vibrate) return window.VFCNative.vibrate(ms);
  if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.(ms);
}

/** A phone (app or mobile browser), where the call may be happening on this same device. */
export function isPhone() {
  const forced = new URLSearchParams(location.search).get('device');
  if (forced) return forced === 'phone';
  return platform() === 'android' || (platform() === 'web' && /Android|iPhone/i.test(navigator.userAgent));
}

let lock = null;
/** Keep the screen on during a conversation. */
export async function keepAwake(on) {
  if (window.VFCNative?.keepAwake) { window.VFCNative.keepAwake(!!on); return; }
  try {
    if (on) lock = await navigator.wakeLock?.request('screen');
    else { await lock?.release(); lock = null; }
  } catch { /* not allowed or not supported: harmless */ }
}

/** Tell the native shell which colour sits behind the system bars. */
export function setChrome(color, light) {
  window.VFCNative?.setChrome?.(color, !!light);
}

export function openLink(url) {
  if (window.VFCNative?.openUrl) return window.VFCNative.openUrl(url);
  if (window.vfcDesktop?.openExternal) return window.vfcDesktop.openExternal(url);
  window.open(url, '_blank', 'noopener');
}

export async function shareText(text, filename = 'voice-free-calling.txt') {
  if (window.VFCNative?.share) return window.VFCNative.share(text, filename);
  if (navigator.share && platform() === 'web' && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try { await navigator.share({ text, title: filename }); return; } catch { /* fall through */ }
  }
  download(text, filename, filename.endsWith('.json') ? 'application/json' : 'text/plain');
}

export function download(text, filename, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fallback below */ }
  const ta = Object.assign(document.createElement('textarea'), { value: text });
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  return ok;
}

export function placeCall(number) {
  if (window.VFCNative?.placeCall) { window.VFCNative.placeCall(number || ''); return true; }
  if (/Android|iPhone/i.test(navigator.userAgent) && number) { location.href = `tel:${number.replace(/[^\d+*#]/g, '')}`; return true; }
  return false;
}

export function setSpeakerphone(on) {
  window.VFCNative?.setSpeakerphone?.(!!on);
}
