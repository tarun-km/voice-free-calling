// Offline captions on Windows: Vosk (Kaldi) compiled to WebAssembly, fed from the microphone.
// The model is a one-time download handled by the desktop main process; after that, no network.

let model = null;
let loadedUrl = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = Object.assign(document.createElement('script'), { src, async: true });
    s.onload = resolve;
    s.onerror = () => reject(new Error('Offline caption engine is missing from this build.'));
    document.head.appendChild(s);
  });
}

export async function loadModel(url) {
  if (!window.Vosk) await loadScript(new URL('../vendor/vosk.js', import.meta.url).href);
  if (!model || loadedUrl !== url) {
    model?.terminate();
    model = await window.Vosk.createModel(url);
    loadedUrl = url;
  }
  return model;
}

/** Feed a Float32 mono buffer (for self-tests and file captions). */
export async function transcribeSamples(url, samples, sampleRate) {
  const m = await loadModel(url);
  const rec = new m.KaldiRecognizer(sampleRate);
  const parts = [];
  const done = new Promise((resolve) => {
    rec.on('result', (msg) => { if (msg.result.text) parts.push(msg.result.text); });
    rec.on('finalresult', (msg) => { if (msg.result?.text) parts.push(msg.result.text); resolve(); });
  });
  const chunk = 4096;
  for (let i = 0; i < samples.length; i += chunk) rec.acceptWaveformFloat(samples.subarray(i, i + chunk), sampleRate);
  rec.retrieveFinalResult();
  await Promise.race([done, new Promise((r) => setTimeout(r, 20000))]);
  rec.remove();
  return parts.join(' ').trim();
}

export async function startVosk(url, onText, onState) {
  const m = await loadModel(url);
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
  const ctx = new AudioContext();
  const rec = new m.KaldiRecognizer(ctx.sampleRate);
  rec.on('result', (msg) => { if (msg.result?.text) onText(msg.result.text, true); });
  rec.on('partialresult', (msg) => { if (msg.result?.partial) onText(msg.result.partial, false); });
  const src = ctx.createMediaStreamSource(stream);
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  proc.onaudioprocess = (e) => { try { rec.acceptWaveform(e.inputBuffer); } catch { /* model busy */ } };
  src.connect(proc);
  proc.connect(ctx.destination);
  onState?.('listening');
  return {
    stop() {
      proc.disconnect();
      src.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      ctx.close();
      rec.remove();
      onState?.('stopped');
    },
  };
}
