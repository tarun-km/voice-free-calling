// "Is it working?": the README's success bar measured on real use, in the same patterned circles.
import { icon } from '../icons.js';
import { esc, seconds, pct } from '../dom.js';
import { summarize } from '../../core/metrics.js';
import { EXPERIMENTS, variant } from '../../core/experiments.js';
import { designMetrics } from '../../core/profiles.js';
import { audit } from '../../core/design.js';
import { shareText } from '../../platform/speech.js';

export function render(app) {
  const { t, state, cfg } = app;
  const m = summarize(state.events);
  const d = designMetrics(cfg);
  const themeName = cfg.theme || state.settings.theme;
  const pairs = audit(themeName);
  const p = m.completionRate == null ? 0 : Math.round(m.completionRate * 100);
  const replies = m.replies.slice(-16);
  const top = Math.max(10000, ...replies);
  const src = [['typed', 'srcTyped'], ['suggestion', 'srcSuggestion'], ['phrase', 'srcPhrase'], ['symbol', 'srcSymbol']].map(([k, l]) => ({ n: m.sourceShare[k] || 0, l: t(l) })).filter((x) => x.n);
  const total = src.reduce((a, x) => a + x.n, 0);
  const stat = (k, v, unit = '') => `<div class="panel graphite" style="padding:18px 20px;gap:14px;align-content:space-between"><span class="hint">${esc(t(k))}</span><b class="num">${v}${unit && v !== '–' ? `<small>${unit}</small>` : ''}</b></div>`;

  return `<main class="screen">${app.bar()}
    <header class="stack" style="gap:8px"><h1>${esc(t('insightsTitle'))}</h1><p class="muted">${esc(t('insightsSub'))}</p></header>
    <div class="needs">
      <section class="panel lime on-lime"><div class="row spread"><h3>${esc(t('completionRate'))}</h3><span class="tag-pill" style="background:#000;color:#fff">${esc(t('target'))}</span></div>
        <div class="dial" style="--p:${p}" role="img" aria-label="${esc(t('completionRate'))}: ${m.rated ? `${p}%` : t('noRated')}"><span class="goal"></span><div class="c"><b class="num xl">${m.rated ? p : '–'}${m.rated ? '<small style="font-size:.4em">%</small>' : ''}</b></div></div>
        <p style="text-align:center;font-weight:560">${esc(m.rated ? t('ofRated', { a: m.completed, b: m.rated }) : t('noRated'))}</p></section>
      <section class="panel white" style="align-content:space-between"><div><h3>${esc(t('replyTime'))}</h3></div>
        <b class="num xl">${seconds(m.medianReplyMs)}${m.medianReplyMs == null ? '' : '<small style="font-size:.4em">s</small>'}</b>
        ${replies.length ? `<div class="bars" role="img" aria-label="${esc(t('replyTime'))}">${replies.map((r) => `<i class="${r > 10000 ? 'slow' : ''}" style="height:${Math.max(6, (r / top) * 100)}%"></i>`).join('')}</div><p class="hint">${replies.some((r) => r > 10000) ? esc(t('within10')) : ''}</p>` : `<p class="hint">${esc(t('repliesEmpty'))}</p>`}</section>
    </div>
    ${total ? `<section class="panel graphite"><h3>${esc(t('sources'))}</h3><div class="venn">${src.map((x, i) => { const w = Math.round(64 + 78 * Math.sqrt(x.n / total)); return `<figure><figcaption>${esc(x.l)}</figcaption><span class="disc ${i % 2 ? 'dots plain' : 'stripes'}" style="width:${w}px;color:${i % 2 ? 'var(--text)' : 'var(--accent)'}"><b style="color:var(--text)">${Math.round((x.n / total) * 100)}%</b></span></figure>`; }).join('')}</div></section>` : ''}
    <section class="bento" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${stat('ksr', pct(m.keystrokeSavings), '%')}${stat('wpm', m.wordsPerMinute ?? '–')}${stat('fillers', m.fillers)}${stat('ivrPresses', m.ivrPresses)}${stat('repeats', m.repeatRequests)}</section>
    <details class="panel graphite"><summary><h3>${esc(t('accessCheck'))}</h3>${icon('down')}</summary><table><tbody>
      <tr><td>Touch target (WCAG AAA: 44 px)</td><td>${d.targetSizePx} px</td></tr><tr><td>Body text</td><td>${d.bodyTextPx} px</td></tr><tr><td>Newest caption</td><td>${d.captionTextPx} px</td></tr>
      <tr><td>Choices per step</td><td>${d.choicesPerScreen}</td></tr><tr><td>One-switch scanning</td><td>${d.singleSwitchOperable ? 'on' : 'off'}</td></tr><tr><td>Movement reduced</td><td>${d.motionReduced ? 'yes' : 'no'}</td></tr>
      <tr><td>Colour pairs that pass (${esc(themeName)})</td><td>${pairs.filter((x) => x.pass).length} of ${pairs.length}</td></tr><tr><td>Lowest contrast</td><td>${Math.min(...pairs.map((x) => x.ratio))}:1</td></tr></tbody></table></details>
    <details class="panel graphite" ${state.settings.studyMode ? 'open' : ''}><summary><h3>${esc(t('research'))}</h3>${icon('down')}</summary>
      <label class="toggle"><span>${esc(t('studyHint'))}</span><input type="checkbox" role="switch" id="in-study" data-scan data-input="in-study" data-on="change" ${state.settings.studyMode ? 'checked' : ''}></label>
      <table><tbody>${Object.entries(EXPERIMENTS).map(([id, e]) => `<tr><td>${esc(e.question)}</td><td><span class="tag-pill ${state.settings.studyMode ? 'ok' : ''}">${esc(variant(state.settings, id))}</span></td></tr>`).join('')}</tbody></table>
      <div class="row wrap" data-scan-group><button class="btn lime grow" data-scan data-action="in-export">${icon('download')}${esc(t('exportData'))}</button><button class="btn line grow" data-scan data-action="in-reset">${esc(t('resetData'))}</button></div></details>
  </main>`;
}

export const actions = {
  'in-export': (app) => {
    const { settings, events } = app.state;
    shareText(JSON.stringify({
      app: 'voice-free-calling', version: app.version, exportedAt: new Date().toISOString(), installId: settings.installId,
      profiles: settings.profiles, lang: settings.lang, studyMode: settings.studyMode,
      variants: Object.fromEntries(Object.keys(EXPERIMENTS).map((id) => [id, variant(settings, id)])),
      summary: summarize(events), events,
    }, null, 2), `voice-free-calling-numbers-${settings.installId}.json`);
  },
  'in-reset': (app) => { app.resetMetrics(); app.render(); },
};

export const inputs = { 'in-study': (app, el) => app.setSettings({ studyMode: el.checked }) };
