// Browser wiring for the call helper. Uses the Web Speech API when the
// browser provides it (speech out: speechSynthesis; captions in: SpeechRecognition).
// The logic lives in phrases.js so it can be tested without a browser.
(function () {
  const P = window.CallPhrases;
  const $ = (id) => document.getElementById(id);
  const synth = window.speechSynthesis || null;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let recognizer = null;

  // Populate scenarios and quick-phrase chips.
  const scenarioSel = $('scenario');
  Object.keys(P.SCENARIOS).forEach((key) => {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = P.SCENARIOS[key].label;
    scenarioSel.appendChild(opt);
  });

  function renderChips() {
    const scenario = P.getScenario(scenarioSel.value);
    const box = $('chips');
    box.textContent = '';
    scenario.phrases.forEach((text) => {
      const b = document.createElement('button');
      b.textContent = text;
      b.addEventListener('click', () => speak(text));
      box.appendChild(b);
    });
  }

  function speak(raw) {
    const text = P.prepareSpeech(raw);
    if (!text) return;
    if (!synth) {
      $('support').textContent = 'Speech output is not supported in this browser.';
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = $('lang').value;
    u.rate = 0.9; // slightly slower for clarity on a speakerphone
    synth.speak(u);
  }

  function updateScript() {
    $('script').textContent = P.scriptCard($('myName').value.trim());
  }

  function startCaptions() {
    if (!Recognition) {
      $('captionStatus').textContent = 'Live captions need a browser with speech recognition. Typed replies still work.';
      return;
    }
    recognizer = new Recognition();
    recognizer.lang = $('lang').value;
    recognizer.continuous = true;
    recognizer.interimResults = true;
    recognizer.onresult = (e) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      $('captions').textContent = text;
    };
    recognizer.onerror = (e) => { $('captionStatus').textContent = 'Captions stopped: ' + e.error; };
    recognizer.start();
    $('captionStatus').textContent = 'Listening for the other person.';
  }

  function stopCaptions() {
    if (recognizer) recognizer.stop();
    recognizer = null;
    $('captionStatus').textContent = '';
  }

  scenarioSel.addEventListener('change', renderChips);
  $('speak').addEventListener('click', () => speak($('typed').value));
  $('typed').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) speak($('typed').value);
  });
  $('stop').addEventListener('click', () => synth && synth.cancel());
  $('listen').addEventListener('click', startCaptions);
  $('stopListen').addEventListener('click', stopCaptions);
  $('myName').addEventListener('input', updateScript);
  $('copyScript').addEventListener('click', () => {
    const text = $('script').textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(text);
  });

  if (!synth) $('support').textContent = 'This browser has no speech output. Use a current Chrome or Edge.';
  renderChips();
  updateScript();
})();
