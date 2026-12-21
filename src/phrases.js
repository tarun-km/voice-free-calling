// Pure logic for the call helper: quick-phrase bank, pre-call script card,
// and text preparation for speech. No DOM, no network. Works in the browser
// (as a plain script) and in Node (for tests).
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CallPhrases = api;
})(typeof self !== 'undefined' ? self : this, function () {
  // Scenarios from the README v1 scope: bank, doctor, delivery.
  const SCENARIOS = {
    bank: {
      label: 'Bank',
      phrases: [
        'Hello, I need help with my account.',
        'Please tell me the last transaction on my account.',
        'I want to block my card.',
        'Can you repeat that more slowly, please?',
        'Please send the details by SMS.',
      ],
    },
    doctor: {
      label: 'Doctor / clinic',
      phrases: [
        'Hello, I would like to book an appointment.',
        'I have pain here.',
        'Is there a medicine I can take for this?',
        'Can you repeat that more slowly, please?',
        'Please write the instructions down or send them by SMS.',
      ],
    },
    delivery: {
      label: 'Delivery',
      phrases: [
        'Hello, I am waiting for my delivery.',
        'Please leave it at the gate with the guard.',
        'Please call me back on this number.',
        'Can you send me a message with the time?',
        'Thank you.',
      ],
    },
  };

  // Shown to the other party before or at the start of a call.
  function scriptCard(name) {
    const who = name ? `${name} ` : '';
    return (
      `Hello. I am ${who}and I cannot speak on the phone. ` +
      'I will type my replies, and my phone will speak them aloud. ' +
      'Please speak slowly, and wait for my reply after each question. Thank you.'
    );
  }

  // Normalise typed text before it goes to the speech engine.
  // Collapses whitespace, trims, and caps length so a long paste cannot
  // keep the caller waiting. Returns '' for empty input.
  function prepareSpeech(text, maxLength) {
    const limit = maxLength || 300;
    const cleaned = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    return cleaned.length > limit ? cleaned.slice(0, limit) : cleaned;
  }

  function getScenario(key) {
    return SCENARIOS[key] || null;
  }

  return { SCENARIOS, scriptCard, prepareSpeech, getScenario };
});
