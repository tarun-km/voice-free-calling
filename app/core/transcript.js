// Call transcripts, kept on the device for the user's records.

export function createTranscript({ id, mode = 'call', contact = '', lang = 'en', startedAt = Date.now() } = {}) {
  return { id: id || `t${startedAt}`, mode, contact, lang, startedAt, endedAt: null, outcome: null, entries: [] };
}

/** who: 'them' | 'me' | 'system' */
export function addEntry(t, { who, text, at = Date.now(), source } = {}) {
  const clean = String(text || '').trim();
  if (!clean) return t;
  return { ...t, entries: [...t.entries, { who, text: clean, at, ...(source ? { source } : {}) }] };
}

export function endTranscript(t, { at = Date.now(), outcome = null } = {}) {
  return { ...t, endedAt: at, outcome };
}

function clock(ms, start) {
  const s = Math.max(0, Math.round((ms - start) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

const WHO = { them: 'Them', me: 'Me', system: 'Note' };

export function toText(t) {
  const head = [
    `Voice-Free Calling transcript`,
    `${t.mode === 'call' ? 'Call' : 'Conversation'}${t.contact ? ` with ${t.contact}` : ''}`,
    `Started: ${new Date(t.startedAt).toLocaleString()}`,
    t.endedAt ? `Duration: ${clock(t.endedAt, t.startedAt)}` : null,
    '',
  ].filter((x) => x !== null);
  const body = t.entries.map((e) => `[${clock(e.at, t.startedAt)}] ${WHO[e.who] || e.who}: ${e.text}`);
  return [...head, ...body].join('\n');
}

export function stats(t) {
  return {
    them: t.entries.filter((e) => e.who === 'them').length,
    me: t.entries.filter((e) => e.who === 'me').length,
    durationMs: t.endedAt ? t.endedAt - t.startedAt : null,
  };
}

/** Keep the newest `limit` transcripts. */
export function pruneHistory(list, limit = 100) {
  return [...(list || [])].sort((a, b) => b.startedAt - a.startedAt).slice(0, limit);
}
