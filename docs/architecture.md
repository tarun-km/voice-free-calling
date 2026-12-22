# Architecture

One web app, three shells. Everything a person touches is the same code on every platform; only the
speech engines differ, behind one interface.

```mermaid
flowchart TB
  subgraph UI["app/ui  (adaptive interface)"]
    V[views: onboarding · home · talk · phrases · history · insights · settings]
    SC[scanner: one-switch row/column scanning]
  end
  subgraph CORE["app/core  (pure logic, unit-tested in Node)"]
    PR[profiles: disability profiles → one layout config]
    PB[phrasebank + phrases: 7 languages, opening script, missed-call text]
    PD[predict: word + whole-phrase prediction, learns the user's words]
    TT[turn: turn-taking, please-wait message, echo guard, reply time]
    SF[safety: notices requests for OTP, PIN or CVV]
    IV[ivr: spoken menus → tappable keys, keypad tones]
    MX[metrics + experiments: on-device outcomes, A/B arms]
    DS[design: tokens + WCAG contrast audit]
  end
  subgraph PLAT["app/platform  (speech engines behind one API)"]
    SO[createSpeechOut]
    SI[createSpeechIn]
  end
  V --> CORE
  V --> PLAT
  SO -->|Android| A1[TextToSpeech via VFCNative bridge]
  SO -->|Windows| W1[Web Speech SAPI voices → OneCore voices via PowerShell WinRT worker]
  SO -->|Browser| B1[speechSynthesis]
  SI -->|Android| A2[SpeechRecognizer, prefer offline]
  SI -->|Windows| W2[Vosk WebAssembly, offline model downloaded once]
  SI -->|Browser| B2[SpeechRecognition where the browser has it]
```

## Shells

| Shell | Folder | How the web app is served | Speech out | Captions |
|---|---|---|---|---|
| Android APK | `android/` | Assets intercepted at `https://app.vfc.local/` inside a WebView; no INTERNET permission | Android `TextToSpeech` (any installed engine: Google, Samsung, sherpa-onnx, eSpeak NG) | Android `SpeechRecognizer` with `EXTRA_PREFER_OFFLINE` |
| Windows installer | `desktop/` | Private `app://` scheme in Electron, sandboxed renderer, context isolation | SAPI voices; falls back to Windows OneCore voices (Hindi, Tamil, Telugu…) through `winrt-tts.ps1` | Vosk (Kaldi, Apache-2.0) in WebAssembly, en-IN and hi models downloaded once from alphacephei.com |
| Web / PWA | `app/` | Any static host; service worker caches the shell over HTTPS | `speechSynthesis` | `SpeechRecognition` in Chrome/Edge (may use the browser vendor's cloud) |

## Why three shells (platform constraints)

These come from `docs/research/landscape.md` §6 and decide the design:

1. **An ordinary Android app cannot hear a cellular call.** From Android 10, other apps capturing the microphone get silence while a call is active, unless they are accessibility services or privileged. So on the calling phone we speak replies through the speaker, but captions of the far side need either the phone's own Live Caption (Hindi and English on some phones) or **a second device next to the phone on speaker**. The Windows app is that second device: it captions offline and speaks replies.
2. **An ordinary Android app cannot inject audio or keypad tones into a call.** Spoken replies go out acoustically through the speakerphone. For known phone menus, a contact can carry menu keys; they are appended to the dialled number with pauses (`18004253800,,1,2`), which the dialer sends after connecting. The DTMF keypad plays tones aloud for the companion-device setup and shows which key to press.
3. **Android WebView has no `speechSynthesis`**, and Electron's `SpeechRecognition` fails, so both shells carry native engines behind the bridge.

## Caption accuracy

The Windows models are small so they run on ordinary laptops. Published word error rates
([alphacephei.com/vosk/models](https://alphacephei.com/vosk/models)): `small-en-in-0.4` 49% (NPTEL lectures),
`small-hi-0.22` 21% (IITM) and 25% (MUCS). None of these is phone audio through a loudspeaker, which we have
not measured. A better open model for Indian English is the most valuable single upgrade to this app.

## Data flow in a call

```mermaid
sequenceDiagram
  participant Them as Other person (phone on speaker)
  participant ASR as Captions engine
  participant Turn as turn.js
  participant UI as Talk screen
  participant TTS as Voice
  Them->>ASR: speech
  ASR->>Turn: partial/final text (ignored while our voice plays: echo guard)
  Turn->>UI: phase "they are talking"
  ASR->>UI: caption bubble; ivr.js turns "press 1 for…" into keys
  Note over Turn: 1.3 s silence
  Turn->>UI: "Your turn" banner + vibration (Deaf / hard of hearing)
  UI->>Turn: user is typing for 7 s
  Turn->>TTS: hold filler "please wait, my reply is being typed"
  UI->>TTS: typed or tapped reply
  TTS->>Them: spoken through the speaker
  TTS->>Turn: speaking start → reply latency recorded (metrics.js)
```

## Privacy

- No accounts, no analytics, no network calls from the app itself. The Android build has no INTERNET permission.
- Transcripts, metrics, custom phrases and contacts live in the device's local storage. Export is explicit (share sheet / download).
- Browser captions may use the browser vendor's cloud recognizer; the Settings screen says so. The Windows app's captions are fully offline after the one-time model download.

## Testing

| What | How |
|---|---|
| Core logic, interface text, icons, offline cache | `npm test` (Node's built-in runner, no dependencies) |
| A whole call, every screen and profile, accessibility | `npm run test:e2e` (hidden Electron window, simulated caller, axe-core) |
| Desktop app | `electron . --selftest [--selftest-wav=file.wav]`: renders the UI, checks the bridge, synthesises with a Windows voice, and transcribes the WAV offline with Vosk |
| Android | `npm run android:sync` then `./gradlew assembleRelease`; every change is installed on an Android 15 emulator, where `scripts/android-smoke.py` sets up the app, starts a call, types, speaks, ends and rates it |
| README images | `npm run screenshots` renders the real app with sample data |
