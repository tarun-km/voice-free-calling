// Bridge between the page and the Windows services. Only these calls are exposed.
const { contextBridge, ipcRenderer } = require('electron');

let audio = null;

contextBridge.exposeInMainWorld('vfcDesktop', {
  platform: 'desktop',
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  asr: {
    status: (lang) => ipcRenderer.invoke('asr:status', lang),
    modelUrl: (lang) => ipcRenderer.invoke('asr:modelUrl', lang),
    download: (lang) => ipcRenderer.invoke('asr:download', lang),
    onProgress: (fn) => {
      const h = (_e, p) => fn(p);
      ipcRenderer.on('asr:progress', h);
      return () => ipcRenderer.removeListener('asr:progress', h);
    },
  },
  tts: {
    voices: () => ipcRenderer.invoke('tts:voices'),
    has: async (lang) => {
      const prefix = String(lang).split('-')[0].toLowerCase();
      const list = await ipcRenderer.invoke('tts:voices');
      return list.some((v) => String(v.lang).toLowerCase().startsWith(prefix));
    },
    speak: async (text, lang, rate) => {
      const res = await ipcRenderer.invoke('tts:synth', text, lang, rate);
      if (!res || res.error) return false;
      return new Promise((resolve) => {
        audio?.pause();
        audio = new Audio(res.url);
        audio.onended = () => resolve(true);
        audio.onerror = () => resolve(false);
        audio.onpause = () => { if (!audio.ended) resolve(false); };
        audio.play().catch(() => resolve(false));
      });
    },
    stop: () => { audio?.pause(); },
  },
});
