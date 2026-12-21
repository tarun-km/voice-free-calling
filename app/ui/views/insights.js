// Insights: the success bar from the README measured on real use, AAC metrics, design metrics,
// the colour-contrast audit, and study mode for A/B validation sessions. All on-device.
import { icon } from '../icons.js';
import { esc, seconds, pct } from '../dom.js';
import { summarize, successBar } from '../../core/metrics.js';
import { EXPERIMENTS, variant } from '../../core/experiments.js';
import { designMetrics } from '../../core/profiles.js';
import { audit } from '../../core/design.js';
import { shareText } from '../../platform/speech.js';

export function render(app) {
  const { t, state, cfg } = app;
  const m = summarize(state.events);
  const bar = successBar(m);
  const d = designMetrics(cfg);
  const themeName = cfg.theme || state.settings.theme;
  const contrast = audit(themeName);
  const sources = Object.entries(m.sourceShare);
  const total = sources.reduce((a, [, n]) => a + n, 0);
  const ringP = m.completionRate == null ? 0 : Math.round(m.completionRate * 100);

  return `<main class="screen">
    <header class="stack" style="gap:6px"><h1>${esc(t('insightsTitle'))}</h1><p class="muted">${icon('shield')} ${esc(t('insightsSub'))}</p></header>

    <section class="grid2" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)">
      <div class="card card-accent" style="display:grid;gap:16px">
        <div class="leaf"></div>
        <div class="row spread nowrap"><span class="card-title">${esc(t('completionRate'))}</span><span class="badge" style="background:#000;color:#fff">${esc(t('target', { n: '80%' }))}</span></div>
        <div class="row nowrap" style="gap:18px">
          <div class="ring" style="--p:${ringP};background:conic-gradient(#000 calc(var(--p)*1%), rgba(0,0,0,.15) 0)"><span style="background:var(--accent)">${ringP}%</span></div>
          <div><div class="big-num">${m.completed}<span class="unit">/ ${m.rated}</span></div><p class="muted">${bar.meetsCompletion == null ? 'Rate a few calls to see this.' : bar.meetsCompletion ? 'Meets the 80% bar.' : 'Below the 80% bar.'}</p></div>
        </div>
      </div>
      <div class="card card-white" style="display:grid;gap:10px">
        <span class="card-title">${esc(t('replyTime'))}</span>
        <div class="big-num">${seconds(m.medianReplyMs)}<span class="unit">s</span></div>
        <p class="muted">${esc(t('p90'))}: ${seconds(m.p90ReplyMs)} s</p>
      </div>
    </section>

    <section class="grid3">
      <div class="stat black"><span class="label">${esc(t('ksr'))}</span><span class="mid-num">${pct(m.keystrokeSavings)}<span class="unit">%</span></span></div>
      <div class="stat"><span class="label">${esc(t('wpm'))}</span><span class="mid-num">${m.wordsPerMinute ?? '–'}</span></div>
      <div class="stat"><span class="label">${esc(t('calls'))}</span><span class="mid-num">${m.calls}</span></div>
      <div class="stat"><span class="label">${esc(t('fillers'))}</span><span class="mid-num">${m.fillers}</span></div>
      <div class="stat"><span class="label">${esc(t('ivrPresses'))}</span><span class="mid-num">${m.ivrPresses}</span></div>
      <div class="stat"><span class="label">${esc(t('repeats'))}</span><span class="mid-num">${m.repeatRequests}</span></div>
    </section>

    <section class="card stack">
      <h3>${esc(t('sources'))}</h3>
      ${total ? sources.map(([k, n]) => `<div class="stack" style="gap:4px"><div class="row spread"><span>${esc(k)}</span><span>${Math.round((n / total) * 100)}%</span></div><div class="bar"><i style="width:${(n / total) * 100}%"></i></div></div>`).join('') : '<p class="muted">–</p>'}
    </section>

    <section class="card stack">
      <h3>${esc(t('designMetrics'))}</h3>
      <table class="audit"><tbody>
        <tr><td>Touch target</td><td><b>${d.targetSizePx}px</b> (WCAG 2.5.5 AAA ≥ 44px)</td></tr>
        <tr><td>Body text</td><td><b>${d.bodyTextPx}px</b></td></tr>
        <tr><td>Caption text</td><td><b>${d.captionTextPx}px</b></td></tr>
        <tr><td>Choices per screen</td><td><b>${d.choicesPerScreen}</b></td></tr>
        <tr><td>Navigation items</td><td><b>${d.navItems}</b></td></tr>
        <tr><td>Single-switch operable</td><td><b>${d.singleSwitchOperable ? 'Yes' : 'Off'}</b></td></tr>
        <tr><td>Motion reduced</td><td><b>${d.motionReduced ? 'Yes' : 'No'}</b></td></tr>
      </tbody></table>
    </section>

    <section class="card stack">
      <h3>${esc(t('contrastAudit'))} · ${esc(themeName)}</h3>
      <table class="audit"><thead><tr><th>Pair</th><th>Ratio</th><th>Need</th><th></th></tr></thead><tbody>
        ${contrast.map((r) => `<tr><td>${esc(r.fg)} / ${esc(r.bg)}</td><td>${r.ratio}:1</td><td>${r.need}:1</td><td>${r.pass ? '<span class="badge good">pass</span>' : '<span class="badge bad">fail</span>'}</td></tr>`).join('')}
      </tbody></table>
    </section>

    <section class="card stack" data-scan-group>
      <label class="switch"><span><strong>${esc(t('experiments'))}</strong><br><span class="hint">${esc(t('studyHint'))}</span></span>
        <input type="checkbox" data-scan data-input="in-study" data-on="change" ${state.settings.studyMode ? 'checked' : ''}></label>
      ${Object.entries(EXPERIMENTS).map(([id, e]) => `<div class="row spread"><span>${esc(e.question)}</span><span class="badge ${state.settings.studyMode ? 'good' : ''}">${esc(variant(state.settings, id))}</span></div>`).join('')}
      <p class="hint">Device ID ${esc(state.settings.installId)} · ${state.events.length} events</p>
      <div class="row">
        <button class="btn btn-accent" data-scan data-action="in-export">${icon('download')} ${esc(t('exportData'))}</button>
        <button class="btn" data-scan data-action="in-reset">${icon('trash')} ${esc(t('resetData'))}</button>
      </div>
    </section>
  </main>`;
}

export const actions = {
  'in-export': (app) => {
    const { settings, events } = app.state;
    const payload = {
      app: 'voice-free-calling', version: '0.2.0', exportedAt: new Date().toISOString(), installId: settings.installId,
      profiles: settings.profiles, lang: settings.lang, studyMode: settings.studyMode,
      variants: Object.fromEntries(Object.keys(EXPERIMENTS).map((id) => [id, variant(settings, id)])),
      summary: summarize(events), events,
    };
    shareText(JSON.stringify(payload, null, 2), `vfc-metrics-${settings.installId}.json`);
  },
  'in-reset': (app) => { app.resetMetrics(); app.render(); },
};

export const inputs = {
  'in-study': (app, el) => app.setSettings({ studyMode: el.checked }),
};
