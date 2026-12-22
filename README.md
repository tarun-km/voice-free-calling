# Voice-Free Calling

**Hold an ordinary phone call without your voice.** Type or tap, and your phone speaks for you in English, Hindi, Marathi, Kannada, Tamil, Telugu or Bengali. What the other person says appears in writing, big and clear.

![Four screens of Voice-Free Calling: choosing who to call, live captions while the other person talks, typing a reply with suggestions, and picture buttons in Hindi](docs/screenshots/00-banner.png)

### Get it

| | |
|---|---|
| **Android** 8 or newer | [**Download the APK**](https://github.com/tarun-km/voice-free-calling/releases/download/v0.2.0/VoiceFreeCalling.apk) (under 1 MB; the redesigned 0.3 is being checked). Open it and allow installing from your browser. |
| **Windows** 10 or 11 | [**Download the installer**](https://github.com/tarun-km/voice-free-calling/releases/latest/download/VoiceFreeCalling-Setup.exe). Adds a desktop shortcut. Windows will warn that the publisher is unknown: choose *More info*, then *Run anyway*. |
| **Any browser** | [**Open the web app**](https://tarun-km.github.io/voice-free-calling/). Works offline after the first visit. Captions need Chrome or Edge. |

Free, open source, no account, no ads. This is an early beta: it has been tested by machines, not yet by the people it is for. [Tell us what gets in your way](https://github.com/tarun-km/voice-free-calling/issues).

## How a call works

1. **Pick who to call.** Put the call on speaker.
2. **When someone answers, tap once.** The app introduces you: *"Hello, this call is from Asha. The caller cannot speak, so this phone reads out typed replies..."*
3. **Read and reply.** The newest thing they said is the biggest thing on the screen. When they stop, the screen turns lime: your turn.
4. **Take your time.** If your reply takes a while, the app asks them to wait, so they do not hang up.

| ![Their words appear live](docs/screenshots/05-they-are-talking.png) | ![Your turn, with a whole-sentence suggestion](docs/screenshots/04-your-turn.png) | ![A recorded menu becomes keys](docs/screenshots/08-recorded-menu.png) | ![A warning when someone asks for an OTP](docs/screenshots/07-fraud-guard.png) |
|---|---|---|---|
| They talk, you read | Your turn, with whole-sentence suggestions | "Press 1 for..." becomes keys | Asked for an OTP? One tap refuses |

## It changes to fit you

Choose everything that fits. The choices combine.

| ![Choosing what fits you](docs/screenshots/02-what-fits-you.png) | ![Picture buttons in Hindi](docs/screenshots/06-pictures-hindi.png) | ![Low vision and Deaf together](docs/screenshots/09-low-vision.png) | ![One switch scanning](docs/screenshots/10-one-switch.png) |
|---|---|---|---|
| **What fits you?** Mix and match | **Pictures** that speak when tapped | **Low vision + Deaf:** high contrast, huge captions | **Limited hand movement:** big buttons, or one switch for everything |
| ![Step by step](docs/screenshots/11-step-by-step.png) | ![Light colours, hard of hearing](docs/screenshots/12-light.png) | ![Before the call](docs/screenshots/13-before-the-call.png) | ![Is it working?](docs/screenshots/14-is-it-working.png) |
| **Simple:** one step at a time | **Hard of hearing:** captions first, your own voice | **Before the call:** clear steps, no surprises | **Is it working?** Measured on your device only |

![The Windows app during a call](docs/screenshots/15-desktop-call.png)

**Also in the box:** your name, address and date of birth as one-tap answers · card and phone numbers read digit by digit · your own phrases · suggestions that learn your words · a one-tap text reply to missed calls · saved conversations · face-to-face mode for counters and clinics.

## What it cannot do

- **Captions of a call on the same Android phone.** Android does not let apps listen to a phone call. Use the phone's own Live Caption if it has it, or put the phone next to a second device: the Windows app, the web app, or another phone. Your replies are still spoken either way.
- **Perfect captions.** Expect wrong words, and ask people to repeat numbers. The small offline models in the Windows app are the weakest: [their makers measured](https://alphacephei.com/vosk/models) about 49% of words wrong on Indian English lectures, and 21 to 25% in Hindi. Phone and browser speech services usually do better but may send sound online.
- **Talk inside the call.** Replies go out through the loudspeaker, so sound quality depends on the phone and the room. This still needs testing on real budget phones.
- **Every language equally.** Offline captions on Windows cover English and Hindi so far. Voices come from your device, and some need installing. Every translation is a draft that needs a native speaker.
- **Emergencies.** Use the 112 India app.

## For developers

`npm install`, then `npm start` (web), `npm run desktop` (Windows), `npm test` and `npm run test:e2e`. For Android: `npm run android:sync`, then `cd android && ./gradlew assembleRelease`.

[Architecture](docs/architecture.md) · [Design system](docs/design-system.md) · [Metrics and study protocol](docs/metrics.md) · [Landscape and gap analysis](docs/research/landscape.md) · [Translations](docs/translations.md) · [Third-party work](THIRD_PARTY.md)

---

# The research behind it

Part of the **[Open-Source Arena](https://github.com/tarun-km/opensource-arena)**: free, open-source tools that help disabled people live independently. Read [why this exists](ABOUT.md).

## At a glance

| Metric | Value |
|---|---|
| Problems solved | 5 |
| Highest priority | 100/125 |
| Average severity / reach / feasibility | 4.4 / 4.4 / 3.2 (out of 5) |
| How well existing tools cover it | 1.8/5 on average (lower = bigger gap) |
| People it serves | Nonverbal/AAC user, Deaf, Hard of hearing, Deaf and hard of hearing |
| India-specific problems | 2 of 5 |
| Estimated effort for v1 | M |
| Problems backed by published sources | 2 of 5 (3 citations) |

## Who it is for

A non-speaking adult in Bengaluru who needs to talk to a bank or clinic and currently depends on a relative.

## The one job it must do flawlessly

Hold a normal call, typing or tapping replies spoken aloud in an Indic voice, with live captions of the other party.

## Version 1

- Speakerphone-based outgoing speech with call-quality tuning
- Quick phrases for bank, doctor, delivery
- Live captions of the other party using on-device ASR
- Pre-call script card for the callee
- Missed-call text reply

**Also proposed for related problems** (candidates for later versions):

- Call mode: speakerphone on, typed text played by Indian-language TTS
- Live captions of the other party using offline ASR
- Quick-phrase bank per scenario (clinic, bank, delivery, police) in Hindi/regional/English
- Opening script ('I am deaf, I will type, please speak slowly')
- Call transcript saved for records
- Echo guard (mute mic while TTS plays)
- Dial-through-server VoIP call (SIP trunk) so the phone needs no special telephony access
- IVR menu transcription into tappable buttons that send DTMF digits
- Typed lines spoken by an Indic TTS voice with quick-reply phrase chips
- Live captions of the other party (Hindi, English, Tamil, Telugu, Bengali first)
- Call transcript saved on device for reference

**Deliberately not in v1:**

- Human relay service
- Emergency call routing

## Usability bar (non-negotiable)

- Works on 8,000-rupee Android
- Low data
- Large controls

## How we will know it works

Success is measured with real users, not demos:

- 8 of 10 users complete a routine call unaided
- Call success rate over 80 percent

## Why people will use it

It lets them call without a helper.

## What exists today, and the gap

| Problem | Best existing solution | Covers it | What is still missing |
|---|---|---:|---|
| SMS-003 Nonverbal people cannot make or take phone calls | Pixel Live Caption/Call Assist (English, Pixel only); Live Transcribe; Be My Voice style TTS call apps; no relay in India | 2/5 | Typed-to-speech calls with Indic voices and live captions on low-end Android. |
| DHH-016 Placing voice calls without hearing or relay | Live Transcribe in speakerphone; Pixel Live Relay (English, limited countries); no relay in India | 2/5 | Typed two-way phone calls on any Android |
| DHH-017 Cost and coverage of captioned phones | Regulated captioned telephone services (not in India); Live Caption on some phones | 2/5 | Call captions on ordinary Android |
| MKT-003 Automated phone menus exclude deaf and speech-impaired callers | Relay/TRS services where they exist (limited and mostly absent in India); Google Call Screen and Live Caption on calls (English-centric) | 2/5 | No free relay in India; IVR menus are inaccessible; text-only helplines are rare. |
| SMS-084 TTY and relay services are slow or unavailable | Text relay in some countries; none in India | 1/5 | Typed relay/call in India. |

We only build where a real gap remains. If you know a free, working solution we missed, please open an issue: we would rather point people to it than duplicate it.

## Problems this project solves

Each row is also an open issue you can pick up.

| ID | Problem | Group | Severity | Reach | Feasibility | Priority | Existing solution covers it | Verdict |
|---|---|---|---:|---:|---:|---:|---:|---|
| [SMS-003](docs/problems/SMS-003.md) | Nonverbal people cannot make or take phone calls | Nonverbal/AAC user | 5/5 | 5/5 | 4/5 | **100**/125 | 2/5 | Build |
| [DHH-016](docs/problems/DHH-016.md) | Placing voice calls without hearing or relay | Deaf | 5/5 | 5/5 | 3/5 | **75**/125 | 2/5 | Build |
| [DHH-017](docs/problems/DHH-017.md) | Cost and coverage of captioned phones | Hard of hearing | 4/5 | 4/5 | 3/5 | **48**/125 | 2/5 | Build |
| [MKT-003](docs/problems/MKT-003.md) | Automated phone menus exclude deaf and speech-impaired callers | Deaf and hard of hearing | 4/5 | 4/5 | 3/5 | **48**/125 | 2/5 | Build |
| [SMS-084](docs/problems/SMS-084.md) | TTY and relay services are slow or unavailable | Nonverbal/AAC user | 4/5 | 4/5 | 3/5 | **48**/125 | 1/5 | Build |

Scores are 1 to 5 and are researcher judgements, not measurements. Priority = severity x reach x feasibility (max 125).

## How it reaches people

Play Store, AAC NGOs, bank accessibility outreach

## Technical direction

Android telecom APIs, system TTS, Vosk/Whisper ASR

**Builds on or contributes to:**

- Cboard
- Vosk
- Cboard (phrase boards)
- sherpa-onnx
- Piper TTS
- eSpeak NG
- AI4Bharat IndicTTS
- Asterisk
- Whisper
- Piper
- Jitsi

## Risks

Android blocks injecting audio into cellular calls, so quality relies on speakerphone; callers may hang up.

## Validate with

Non-speaking adults, SLPs

## Citations

1. <https://lr.in.psf.lt/r/deaf/comments/1amqmxw/using_711_is_such_a_pain/kpnq2qg/?context=3>
2. <https://ears.ucsf.edu/node/1461>
3. <https://support.google.com/accessibility/android/answer/9158064?hl=en>

Market context for assistive technology (prices, market sizes, WHO access figures) is in the hub: [market-context.md](https://github.com/tarun-km/opensource-arena/blob/main/research/market-context.md).

## Contributing

Everyone is welcome: fork this repo, create your own branch, and send a pull request. I am open to changes to anything here, including the scope and the design, as long as it serves the people this is for. If you live with the disability this project serves, your feedback matters most. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## Disclaimer

This project is an early beta that has not been tested with users. The problem statements were researched with AI-assisted web research; unsourced entries and verdicts about existing tools are researcher judgement and may be wrong. It is not a medical device or an emergency service, and nothing here should be relied on for health or safety until it has been tested with real users and qualified professionals. Product names mentioned belong to their owners. Full disclaimer: [ABOUT.md](ABOUT.md#disclaimer-these-projects-belong-to-everyone).

## Licence

[MIT](LICENSE). Free for everyone, forever.
