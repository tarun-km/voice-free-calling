// Turn-taking engine. Pure: time is passed in, so it is fully testable.
//
// Phases:  idle -> theirs (other person talking) -> yours (silence: your turn) -> speaking (our voice) -> ...
// It produces actions the UI acts on:
//   { type: 'yourTurn' }     show the big "your turn" cue (visual + vibration for Deaf users)
//   { type: 'holdFiller' }   speak "please wait, my reply is being typed" so the caller does not hang up
// It also gives the echo guard: do not caption while our own voice is playing.

export const TURN_DEFAULTS = {
  yourTurnAfterMs: 1300, // silence after the other person before it is your turn
  holdAfterMs: 7000, // composing this long in your turn -> speak the hold filler
  holdRepeatMs: 15000, // at most one filler per this interval
  maxFillersPerTurn: 2,
  composeActiveMs: 4000, // typing counts as "composing" for this long after the last key
  echoTailMs: 350, // keep captions paused this long after our voice stops
};

export function createTurnTaker(options = {}) {
  const o = { ...TURN_DEFAULTS, ...options };
  const s = {
    phase: 'idle',
    lastTheirsAt: null,
    yourTurnSince: null,
    lastComposeAt: null,
    lastFillerAt: null,
    fillersThisTurn: 0,
    speakingUntil: null,
    speakingSince: null,
    pendingLatencyFrom: null,
  };

  return {
    get state() { return { ...s }; },
    options: o,

    /** A partial or final caption from the other person. */
    theirSpeech(now) {
      if (s.phase === 'speaking') return []; // echo of our own voice, ignore
      s.lastTheirsAt = now;
      if (s.phase !== 'theirs') {
        s.phase = 'theirs';
        s.yourTurnSince = null;
        s.fillersThisTurn = 0;
      }
      return [];
    },

    composeActivity(now) {
      s.lastComposeAt = now;
      return [];
    },

    /**
     * Our voice starts. Returns the reply latency in ms if this answers the other person.
     * filler: a hold message or opening script. It does not count as the reply, and the turn
     * stays yours afterwards so the real reply's latency is still measured from the right moment.
     */
    speakingStart(now, { filler = false } = {}) {
      s.resumeYours = filler && s.phase === 'yours';
      s.phase = 'speaking';
      s.speakingSince = now;
      if (filler) return null;
      const from = s.pendingLatencyFrom ?? s.yourTurnSince;
      s.pendingLatencyFrom = null;
      return from != null ? now - from : null;
    },

    speakingEnd(now) {
      s.speakingUntil = now;
      if (s.resumeYours) {
        s.phase = 'yours';
      } else {
        s.phase = 'idle';
        s.yourTurnSince = null;
      }
      s.resumeYours = false;
      return [];
    },

    /** Call regularly (every ~250 ms). Returns actions. */
    tick(now, { composing = false, blindSince = null } = {}) {
      const actions = [];
      // No captions (the call is on this phone): we cannot know whose turn it is, so a long message
      // being written is the signal. blindSince is when that message was started.
      if (blindSince != null && s.phase === 'idle') {
        if (s.blindFor !== blindSince) { s.blindFor = blindSince; s.blindFillers = 0; }
        const since = now - Math.max(blindSince, s.lastFillerAt ?? 0);
        const need = s.blindFillers === 0 ? o.holdAfterMs : o.holdRepeatMs;
        if (s.blindFillers < o.maxFillersPerTurn && since >= need) {
          s.blindFillers += 1;
          s.lastFillerAt = now;
          actions.push({ type: 'holdFiller' });
        }
      }
      if (s.phase === 'theirs' && s.lastTheirsAt != null && now - s.lastTheirsAt >= o.yourTurnAfterMs) {
        s.phase = 'yours';
        s.yourTurnSince = s.lastTheirsAt;
        s.pendingLatencyFrom = s.lastTheirsAt;
        actions.push({ type: 'yourTurn' });
      }
      if (s.phase === 'yours') {
        const typing = composing || (s.lastComposeAt != null && now - s.lastComposeAt <= o.composeActiveMs);
        const waited = now - s.yourTurnSince;
        const sinceFiller = s.lastFillerAt == null ? Infinity : now - s.lastFillerAt;
        if (typing && waited >= o.holdAfterMs && sinceFiller >= o.holdRepeatMs && s.fillersThisTurn < o.maxFillersPerTurn) {
          s.lastFillerAt = now;
          s.fillersThisTurn += 1;
          actions.push({ type: 'holdFiller' });
        }
      }
      return actions;
    },

    /** Echo guard: captions should be paused while our voice plays and for a short tail after. */
    shouldCaption(now) {
      if (s.phase === 'speaking') return false;
      return s.speakingUntil == null || now - s.speakingUntil >= o.echoTailMs;
    },
  };
}
