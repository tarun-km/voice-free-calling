// On-device outcome metrics. Nothing leaves the device unless the user exports it.
//
// The README's success bar is "8 of 10 users complete a routine call unaided" and "call success
// rate over 80 percent". These metrics measure exactly that, plus the AAC measures that predict it:
// reply latency (how long the other person waits), keystroke savings, output rate and fillers used.

export const EVENT_LIMIT = 5000;

export function percentile(values, p) {
  const v = values.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const idx = (v.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return Math.round(v[lo] + (v[hi] - v[lo]) * (idx - lo));
}

export const median = (values) => percentile(values, 0.5);

/** Append an event, keeping the log bounded. Returns a new array. */
export function record(events, event, limit = EVENT_LIMIT) {
  const next = [...(events || []), { at: Date.now(), ...event }];
  return next.length > limit ? next.slice(next.length - limit) : next;
}

/**
 * Summarize an event log.
 * Events used:
 *  session_start { session, mode }
 *  session_end   { session, outcome: 'completed'|'hung_up'|'needed_help'|'unknown', durationMs }
 *  utterance     { session, source: 'typed'|'phrase'|'symbol'|'suggestion'|'filler'|'opening', chars, keystrokes, latencyMs }
 *  caption       { session, chars }
 *  ivr_press     { session, digit }
 *  repeat_request{ session }
 */
export function summarize(events = [], { sinceMs = 0 } = {}) {
  const ev = events.filter((e) => (e.at || 0) >= sinceMs);
  const starts = ev.filter((e) => e.type === 'session_start');
  const ends = ev.filter((e) => e.type === 'session_end');
  const rated = ends.filter((e) => e.outcome && e.outcome !== 'unknown');
  const completed = rated.filter((e) => e.outcome === 'completed').length;
  const utt = ev.filter((e) => e.type === 'utterance');
  const userUtt = utt.filter((e) => e.source !== 'filler' && e.source !== 'opening');
  const typedLike = userUtt.filter((e) => Number.isFinite(e.keystrokes));
  const chars = typedLike.reduce((a, e) => a + (e.chars || 0), 0);
  const keys = typedLike.reduce((a, e) => a + (e.keystrokes || 0), 0);
  const latencies = userUtt.map((e) => e.latencyMs).filter((x) => Number.isFinite(x) && x >= 0);
  // Output rate counts composed replies only: a tapped phrase has no composing time and would inflate it.
  const composed = userUtt.filter((e) => e.composeMs > 0);
  const composeMs = composed.reduce((a, e) => a + e.composeMs, 0);
  const words = composed.reduce((a, e) => a + (e.words || 0), 0);
  const bySource = {};
  for (const e of userUtt) bySource[e.source] = (bySource[e.source] || 0) + 1;
  const durations = ends.map((e) => e.durationMs).filter(Number.isFinite);

  return {
    sessions: starts.length,
    calls: starts.filter((e) => e.mode === 'call').length,
    rated: rated.length,
    completed,
    completionRate: rated.length ? completed / rated.length : null,
    hungUp: rated.filter((e) => e.outcome === 'hung_up').length,
    neededHelp: rated.filter((e) => e.outcome === 'needed_help').length,
    utterances: userUtt.length,
    fillers: utt.filter((e) => e.source === 'filler').length,
    replies: latencies,
    medianReplyMs: median(latencies),
    p90ReplyMs: percentile(latencies, 0.9),
    keystrokeSavings: chars ? Math.max(0, 1 - keys / chars) : null,
    wordsPerMinute: composeMs > 0 ? Math.round((words / composeMs) * 60000 * 10) / 10 : null,
    sourceShare: bySource,
    captionChars: ev.filter((e) => e.type === 'caption').reduce((a, e) => a + (e.chars || 0), 0),
    ivrPresses: ev.filter((e) => e.type === 'ivr_press').length,
    repeatRequests: ev.filter((e) => e.type === 'repeat_request').length,
    medianCallMs: median(durations),
  };
}

/** The README success bar, evaluated on real data. */
export function successBar(summary) {
  return {
    completionTarget: 0.8,
    completionRate: summary.completionRate,
    meetsCompletion: summary.completionRate != null ? summary.completionRate >= 0.8 : null,
    replyTargetMs: 10000,
    meetsReply: summary.medianReplyMs != null ? summary.medianReplyMs <= 10000 : null,
  };
}

export function countWords(text) {
  return (String(text || '').match(/[\p{L}\p{M}\p{N}]+/gu) || []).length;
}
