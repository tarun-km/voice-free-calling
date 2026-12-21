// "What fits me": shared by onboarding and settings. Each choice shows what it changes, in a live
// miniature of the call screen, before the person commits to it.
import { icon, PROFILE_ICON } from './icons.js';
import { esc } from './dom.js';
import { PROFILES } from '../core/profiles.js';

export function needsHtml(app, action) {
  const s = app.state.settings;
  return `<div class="needs" data-scan-group>${PROFILES.map((p) => `<button class="need" data-scan data-action="${action}" data-id="${p.id}" aria-pressed="${s.profiles.includes(p.id)}">
    <span class="ic">${icon(PROFILE_ICON[p.id])}</span><span><strong>${esc(p.label[s.uiLang] || p.label.en)}</strong><span class="sub">${esc(p.hint[s.uiLang] || p.hint.en)}</span></span><span class="tick">${icon('check')}</span></button>`).join('')}</div>`;
}

export function toggleNeed(app, id) {
  const set = new Set(app.state.settings.profiles);
  if (set.has(id)) set.delete(id); else set.add(id);
  if (!set.size) set.add('typing');
  app.setSettings({ profiles: [...set] });
}

/** How a person with limited hand movement presses things. Direct presses are the default. */
export function pressHtml(app) {
  const { t, state } = app;
  const m = state.settings.scanMode;
  return `<section class="panel graphite" data-scan-group><h3>${esc(t('pressHow'))}</h3>
    <div class="seg" role="radiogroup" aria-label="${esc(t('pressHow'))}">${[['off', 'hand', 'pressButtons'], ['switch', 'switch', 'pressSwitch'], ['anywhere', 'mobile', 'pressAnywhere']]
    .map(([v, , k]) => `<button role="radio" data-scan data-action="press-mode" data-v="${v}" aria-checked="${m === v}">${esc(t(k))}</button>`).join('')}</div>
    <p class="hint">${esc(t({ off: 'pressButtonsHint', switch: 'pressSwitchHint', anywhere: 'pressAnywhereHint' }[m]))}</p></section>`;
}

export function previewHtml(app) {
  const { t, cfg, state } = app;
  const bits = [cfg.guided ? 'pvGuided' : cfg.layout === 'symbols' ? 'pvPictures' : cfg.layout === 'captions' ? 'pvCaptions' : 'pvType'];
  if (cfg.captions === 'hero') bits.push('pvBigCaps');
  if (cfg.theme === 'contrast') bits.push('pvContrast');
  if (cfg.targetSize >= 72) bits.push('pvBig');
  const big = Math.min(15, 5.5 * cfg.captionScale * cfg.fontScale);
  const tiles = cfg.guided || cfg.layout === 'symbols';
  const cols = tiles ? cfg.columns : cfg.targetSize >= 72 ? 2 : 4;
  const n = tiles ? cols * 2 : cols;
  const h = tiles ? 32 : Math.round(cfg.targetSize / 4.4);
  const theme = cfg.theme || state.settings.theme;
  return `<section class="panel graphite"><div class="preview">
    <div class="mini ${theme === 'light' ? 'light' : ''} ${theme === 'contrast' ? 'hc' : ''}" aria-hidden="true"><b></b>
      <div class="t"><i style="height:4px;width:46%;opacity:.4"></i><i style="height:${big}px;width:92%"></i><i style="height:${big}px;width:64%"></i></div>
      <div class="g" style="grid-template-columns:repeat(${cols},1fr)">${Array.from({ length: n }, () => `<i style="height:${h}px"></i>`).join('')}</div>
      ${tiles || cfg.layout === 'captions' ? '' : `<div class="g"><i style="height:${h + 6}px;background:#fff"></i></div>`}</div>
    <div class="stack" style="gap:8px"><h3>${esc(t('layoutPreview'))}</h3>${bits.map((b) => `<span class="row" style="align-items:flex-start;gap:9px;line-height:1.25">${icon('check')}<span>${esc(t(b))}</span></span>`).join('')}</div>
  </div></section>`;
}

export const actions = {
  'press-mode': (app, el) => app.setSettings({ scanMode: el.dataset.v }),
};
