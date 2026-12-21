# Voice-Free Calling

> A call helper that lets non-speaking people make and receive ordinary phone calls in their language with typed or board-selected speech and live captions.

Part of the **[Open-Source Arena](https://github.com/tarun-km/opensource-arena)**: free, open-source tools that help disabled people live independently. Read [why this exists](ABOUT.md).

Status: **Build**: a real gap remains, and this project designs and builds the answer.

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

## Download (v0.2.0, pre-release)

| Platform | Get it |
|---|---|
| Android (8.0+) | [VoiceFreeCalling.apk](https://github.com/tarun-km/voice-free-calling/releases/download/v0.2.0/VoiceFreeCalling.apk), sideload; no internet permission |
| Windows 10/11 | [VoiceFreeCalling-Setup.exe](https://github.com/tarun-km/voice-free-calling/releases/download/v0.2.0/VoiceFreeCalling-Setup.exe), installs with a desktop shortcut; unsigned, so SmartScreen will ask |
| Developers | `npm install`, `npm test`, `npm start` (web), `npm run desktop`, `npm run android:sync` then `cd android && ./gradlew assembleRelease` |

## What it does

The interface adapts to the person. Choose every profile that fits: **I type to talk**, **I talk with pictures**, **I am Deaf**, **I hear a little**, **limited hand movement** (one-switch scanning), **low vision** (high contrast), **I want it simple** (guided 3-step calls).

- Typed or tapped replies spoken in English, Hindi, Marathi, Kannada, Tamil, Telugu and Bengali, with word and whole-phrase prediction that learns your words.
- An opening message, so the other person waits; an automatic "please wait, my reply is being typed" while you type.
- Live captions with a "Your turn" banner, flash and vibration. Offline captions on Windows (Vosk).
- Phone menus heard in captions ("press 1 for balance") become tappable keys. Contacts can pre-dial menu keys.
- Transcripts saved on the device, a missed-call text reply, and on-device metrics against the success bar, with A/B study mode.

| | | | |
|---|---|---|---|
| ![Welcome](docs/screenshots/01-welcome.png) | ![Profiles](docs/screenshots/02-profiles.png) | ![Home](docs/screenshots/03-home.png) | ![Typing](docs/screenshots/04-call-typing.png) |
| ![Pictures in Hindi](docs/screenshots/05-call-pictures-hindi.png) | ![Deaf + low vision](docs/screenshots/06-call-deaf-lowvision.png) | ![Hard of hearing, light](docs/screenshots/07-call-hard-of-hearing-light.png) | ![Simple guided](docs/screenshots/08-call-simple-guided.png) |
| ![Motor scanning](docs/screenshots/09-call-motor-scanning.png) | ![Insights](docs/screenshots/10-insights.png) | ![Settings](docs/screenshots/11-settings.png) | |

![Desktop call](docs/screenshots/12-desktop-call.png)

Docs: [architecture](docs/architecture.md) · [design system and profiles](docs/design-system.md) · [metrics and A/B protocol](docs/metrics.md) · [landscape and gap analysis](docs/research/landscape.md) · [translations](docs/translations.md)

**Honest limits.** Android lets ordinary apps neither hear nor inject audio into a cellular call. Replies go out through the speakerphone. For captions during a call, use the phone's Live Caption or run this app on a second device (the Windows app) next to the phone on speaker. Indic translations are drafts awaiting native review. Not tested with users yet.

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

This project is at the research and design stage. The problem statements were researched with AI-assisted web research; unsourced entries and verdicts about existing tools are researcher judgement and may be wrong. It is not a medical device or an emergency service, and nothing here should be relied on for health or safety until it has been tested with real users and qualified professionals. Product names mentioned belong to their owners. Full disclaimer: [ABOUT.md](ABOUT.md#disclaimer-these-projects-belong-to-everyone).

## Licence

[MIT](LICENSE). Free for everyone, forever.
