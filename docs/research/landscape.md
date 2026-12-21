# Voice-Free Calling: landscape and gap analysis

Researched 21 December 2026 by desk research only: official documentation, licences, project pages and repository metadata. No user testing was done. "Unverified" means I could not confirm the claim from a source I opened. "Judgement" marks researcher opinion. Numbers in [brackets] point to section 7. [S#] marks a fact seen only in search-result excerpts, because the page itself was not opened. Treat those as secondary.

## 1. Summary: the five biggest gaps

1. **No free way to type into an ordinary phone call in an Indian language on a budget Android phone.** Every working "type it and the other person hears it" feature is built into a proprietary OS: Pixel 6+ "Type responses during calls" [10], Samsung Bixby Text Call (English only in India) [S1], and iOS Live Speech / Add Audio in Calls [9][S2]. Android gives ordinary apps no public way to put audio into a cellular call [1][7].
2. **No captions of the other party in Kannada, Tamil, Telugu, Bengali or Marathi on ordinary calls.** Live Caption's only Indian language is Hindi, on Pixel and "selected Android phones" [10]. Samsung Call Captions lists Hindi and English (India) only [16]. Live Transcribe "cannot caption active phone calls" [11].
3. **No relay service in India for people who type rather than sign.** TRAI recommended a relay centre at emergency answering points in 2018 [53]. The only national relay I found is ISLRTC's Indian Sign Language video relay on 14456 (February 2025) [55]. Nothing serves people with aphasia, dysarthria or a laryngectomy, or deaf people who do not sign. (I found no national text relay. Its absence is unverified.)
4. **Nobody helps with phone menus (IVR).** No product turns spoken menu prompts into tappable buttons. On Android, only the default phone app, or a companion app paired with a wearable, receives the `Call` object that can send keypad tones (DTMF) [5][6][7].
5. **AAC apps don't make calls, and calling tools aren't AAC.** Cboard, AsTeRICS Grid, Jellow and Avaz have phrase boards and switch scanning, and Jellow and Avaz have Indian-language content [20][21][22][S9], but none has a call mode. The calling tools have no symbol boards, scanning or scenario scripts. Open Indic speech models exist [28][41][45][31], but nobody has packaged them to run offline at call speed on a ₹8,000 phone.

## 2. Comparison matrix

✓ = yes, ✗ = no, partial = limited, unverified = could not confirm. "Captions" and "Typed speech" both mean on an ordinary cellular call.

| Product | Open source? (licence) | Indian languages | Low-end Android | Offline | Captions of the other party | Typed speech into the call | AAC phrase/symbol board | IVR help | Switch/scanning | Cost |
|---|---|---|---|---|---|---|---|---|---|---|
| Pixel Live Caption on calls + "Type responses" (successor to the Live Relay research project [14]); Call Assist | ✗ | partial: Hindi + English captions [10]; Hindi in Live Translate calls [S13] | ✗: typing needs Pixel 6+; captions on "selected" others [10] | ✓ on-device after pack download [10] | ✓ | partial: Pixel 6+, phone's current language only [10] | ✗ | ✗ | partial (OS Switch Access) | Comes with a Pixel |
| Google Live Transcribe (app) | ✗ | unverified (Indic list not published) [11][13] | ✓ (Android Go unverified) | partial: Android 12+ select devices; only English offline on Android 8–11 [11] | ✗ on the same phone [11]; ✓ on a second device beside a phone on speaker | ✗ | ✗ | ✗ | partial (OS) | Free |
| `live-transcribe-speech-engine` | ✓ Apache-2.0, archived 18 Apr 2026 [12] | depends on Cloud API (unverified) | ✓ (library) | ✗: Cloud API key required [12] | ✗ | ✗ | ✗ | ✗ | ✗ | Cloud billing |
| Samsung Call Captions + Bixby Text Call | ✗ | partial: captions Hindi + English (IN) [16]; Text Call English only in India [S1] | partial: select Galaxy models | unverified | ✓ on Galaxy [16] | partial: English, select models [S1] | ✗ | ✗ | partial (OS) | Comes with a Galaxy |
| Apple Live Speech + Add Audio in Calls (iOS 18.2+) | ✗ | unverified ("not available in all languages") [S2] | ✗ (iPhone) | unverified | unverified | ✓ in Phone and FaceTime calls [S2]; third-party AAC apps can add audio [9] | partial, via third-party apps [9] | ✗ | ✓ iOS Switch Control | Needs an iPhone |
| RogerVoice | ✗ | unverified: claims 100+ languages; India not mentioned [17][18] | unverified | ✗ (cloud) | ✓ [18] | ✓ "Type-To-Speak" [18] | ✗ | unverified | unverified | US$5.99/month (1 h) or US$29.99/month; free for eligible US users [17][18] |
| Rylo (formerly Nagish) | ✗ | ✗ (US service under FCC IP CTS / IP Relay) [S3] | n/a in India | ✗ | ✓ (US) | ✓ (US) | ✗ | unverified | unverified | Free to eligible US users [S3] |
| Truecaller Assistant | ✗ | partial: Hindi, English, Hinglish [S4] | ✓ (Android) | ✗ (cloud) | partial: live transcript of calls the assistant screens [S4] | ✗ (the assistant speaks its own script) | ✗ | ✗ | ✗ | ₹149/month at the 2023 launch [S4] |
| Jio PhoneCall AI | ✗ | unverified | ✓ any handset, Jio only (add a 1-800 number to the call) [S5] | ✗ (Jio Cloud) | partial: transcript (live display unverified) [S5] | ✗ | ✗ | ✗ | ✗ | unverified |
| Linphone (app + liblinphone SDK) | ✓ app GPL-3.0; SDK AGPL-3.0 [58] | n/a (no speech engines) | ✓ | n/a | ✗ | partial: RFC 4103 real-time text on SIP calls [S6]; ordinary numbers need a licensed SIP provider | ✗ | partial: SIP DTMF (unverified) | ✗ | Free, plus a SIP provider |
| Jitsi Meet + Jigasi | ✓ Apache-2.0 [19] | partial: via Vosk or Whisper models [19][28] | partial: app on the phone, transcription on a server | partial: self-hosted, no cloud needed [19] | ✓ for Jitsi and SIP participants [19] | ✗ (chat only) | ✗ | ✗ | ✗ | Free, plus a server and a SIP trunk |
| Cboard | ✓ GPL-3.0; Mulberry symbols CC BY-SA, ARASAAC symbols CC BY-NC-SA [20] | partial: Hindi listed but machine-translated; voices come from the device [20][S7] | ✓ (PWA and Android) | ✓ [20] | ✗ | ✗ (speaks only in the room) | ✓ | ✗ | ✓ switch scanning [20] | Free |
| AsTeRICS Grid | ✓ AGPL-3.0 [21] | unverified (uses the device's voices) | ✓ (browser) | ✓ [21] | ✗ | ✗ | ✓ | ✗ | ✓ scanning, switches, head and eye tracking [21] | Free |
| OTTAA | ✓ GPL-3.0 code; ARASAAC (NC) symbols [S8] | ✗ (Spanish-first; unverified) | ✓ | unverified | ✗ | ✗ | ✓ | ✗ | unverified | Free; main repo last pushed Aug 2023 [58] |
| Jellow Communicator | ✓ code BSD; content CC BY-NC-SA 4.0 [22][23] | ✓ README lists English, Hindi, Bengali, Marathi; DPGA lists 11 incl. Tamil, Telugu, Kannada [22][23] | ✓ (Android) | partial: speaks through Google TTS, which is closed [23] | ✗ | ✗ | ✓ | ✗ | unverified | Free |
| Avaz (India) | ✗ | ✓ recorded audio in Hindi, Tamil, Kannada, Malayalam, Telugu, Marathi [S9] | partial: Android app, paid | unverified | ✗ | ✗ | ✓ | ✗ | ✓ on iOS via Switch Control [S9] | ₹11,999 lifetime or ₹2,999/year [S9] |
| Speech Assistant AAC | ✗ (free basic version, paid upgrade) [S10] | partial (uses the device's voices) | ✓ Android 8+ [S10] | unverified | ✗ | partial: iOS listing says it works in Phone/FaceTime calls; no evidence for Android [S10] | ✓ phrase buttons | ✗ | unverified | Free, with in-app upgrade |
| CoughDrop | partial: open source until Mar 2023; no open updates since [24] | unverified | ✓ | unverified | ✗ | ✗ | ✓ | ✗ | unverified | unverified |
| Udderance AAC (F-Droid) | ✓ AGPL-3.0; some CC BY-NC-SA assets [25] | unverified | ✓ Android 5+, no permissions [25] | ✓ (requests no permissions [25]) | ✗ | ✗ | ✓ typed and picture modes | ✗ | unverified | Free |
| ISLRTC Video Relay Service (14456) | ✗ (government service) | ✓ ISL interpreters [55] | partial (needs video data) | ✗ | ✗ (an interpreter, not captions) | ✗ for non-signers | ✗ | ✗ | ✗ | unverified |
| **Voice-Free Calling today** (README's web slice) | ✓ MIT | partial (depends on the browser's voices) | partial (browser) | partial | partial: browser ASR, and not on the same phone during a call (§6) | partial: through the speaker only | partial: quick phrases, no symbols | ✗ | ✗ | Free |

## 3. Heuristic comparison (desk evaluation, not user testing)

I scored each product 1 to 5 (5 is best) from documentation, not by watching anyone use it. **Speed** means time to first spoken reply: 5 is one tap on a ready opening line, 1 is no way to speak into the call. **Captions** means the other party captioned on ordinary calls on the user's own phone. **Languages** gives 5 for all seven target languages. **Motor** means motor accessibility: switch scanning, large targets and reusable phrases. **Mental load** is cognitive load: 5 is one predictable screen with scenario scripts. **India** means cost and availability on a ₹8,000 Android.

| Product | Speed | Captions | Languages | Motor | Mental load | India | Total /30 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Pixel Live Caption + Type responses | 3 | 5 | 2 | 2 | 4 | 1 | 17 |
| Samsung Call Captions + Bixby Text Call | 3 | 4 | 2 | 2 | 4 | 2 | 17 |
| Apple Live Speech + Add Audio in Calls | 4 | 2 | 2 | 4 | 4 | 1 | 17 |
| RogerVoice | 3 | 4 | 2 | 2 | 3 | 2 | 16 |
| Rylo (formerly Nagish) | 3 | 5 | 1 | 2 | 4 | 1 | 16 |
| Live Transcribe on a second phone | 1 | 3 | 3 | 3 | 2 | 4 | 16 |
| Truecaller Assistant | 1 | 2 | 3 | 2 | 3 | 3 | 14 |
| Jitsi + Jigasi (self-hosted) | 1 | 3 | 2 | 2 | 1 | 2 | 11 |
| Cboard on a second device | 3 | 1 | 2 | 4 | 3 | 5 | 18 |
| Jellow on a second device | 2 | 1 | 4 | 3 | 4 | 5 | 19 |
| Avaz on a second device | 2 | 1 | 4 | 4 | 4 | 2 | 17 |
| Voice-Free Calling web slice today | 4 | 2 | 2 | 3 | 4 | 5 | 20 |

Why these scores, briefly:
- **Pixel, Samsung, Apple.** Typing and captions are built into the dialer, so mental load is low. But each needs a specific premium phone, Indic coverage stops at Hindi, and typing is slow without phrase banks. Apple scores higher on motor access because of Switch Control and because third-party AAC apps can add audio to calls [9].
- **RogerVoice and Rylo.** Both are strong for captions and typed speech, but India and Indian languages are unverified, and Rylo is US-only.
- **Live Transcribe on a second phone.** Free and multilingual online, but it cannot speak, and the user has to juggle two devices.
- **Truecaller Assistant.** Built for India, but it speaks for itself to screen calls, not for the user.
- **Jitsi + Jigasi.** Powerful, but it needs a server and a SIP trunk. Infrastructure, not a product.
- **Cboard, Jellow, Avaz.** Good motor and language support, and free (except Avaz), but no captions and no call workflow. Their speech is heard only if spoken near a phone on speaker.
- **Voice-Free Calling today.** It wins on speed and cost because of its quick phrases and opening script. It loses on captions and languages until it ships on-device Indic models (§5) and solves the in-call audio limits (§6). These scores are based on the README; I did not run the code.

Judgement: no product scores 4 or more on both captions and India. That is the gap to fill.

## 4. Gap analysis: what each one misses, and what to adopt

| Product | What it misses for our users | What Voice-Free Calling should adopt |
|---|---|---|
| Pixel Live Caption / Live Relay | Pixel only; Hindi is the only Indian language; no phrase bank, scanning or IVR help | Captions and reply box on one call screen. Reply chips predicted from the last caption: Live Relay used Smart Reply and Smart Compose [14]. Processing on the device with nothing stored by default [10]. |
| Samsung Bixby Text Call | English only in India; select Galaxy phones [S1] | Automatically play the opening script as soon as the call connects; a choice of voice gender. |
| Apple Live Speech / Add Audio in Calls | iPhone only | An explicit consent toggle before adding audio to calls [9]; saved favourite phrases; later, consented voice banking (IndicF5's terms require permission to clone a voice [39]). File an Android feature request for an API like Apple's microphone injection. |
| RogerVoice / Rylo | Not available in India, or paid in US dollars; cloud only | A saved transcript for every call, with export; telling the other party that the call is assisted. |
| Truecaller Assistant | Speaks for itself, not for the user; paid; cloud | Expect Hinglish (code-mixed) speech in recognition and in the phrase banks; an "Ask why they are calling" prompt for incoming calls. |
| Jio PhoneCall AI | Jio only; records to the cloud | A "conference in a relay number" design for a future licensed relay mode, which would also work for feature phones. |
| Live Transcribe | Cannot caption calls; no speech output [11] | Large adjustable caption text, speaker labels, an offline language-pack manager, and a "type back" box. |
| Linphone | No speech engines | In relay mode, RFC 4103 real-time text (T.140) and RFC 4733 keypad tones through its SDK (AGPL or commercial licence). |
| Jitsi + Jigasi | Server only | A per-language mapping from language to recognition model [19]; a server NGOs can host themselves. |
| Cboard | No call mode; Indian languages machine-translated [20] | Switch scanning patterns; Mulberry symbols (CC BY-SA) instead of ARASAAC (non-commercial); Open Board Format import/export (whether Cboard supports it is unverified). |
| AsTeRICS Grid | No call mode | Pluggable input methods (scanning, head tracking, switches), offline PWA, community translations [21]. |
| Jellow | Not for adults; no calls; content is non-commercial [22] | Indian-context vocabulary and icons (reuse only with permission). Its lesson: the team chose Google TTS because the open Indic voices they tried sounded worse [23]. Measure our open voices against Google TTS honestly. |
| Avaz | Paid; no calls | Recorded human audio for key phrases where a language's TTS is weak (for example, a family member records the clinic phrases). |
| Speech Assistant AAC | No calls on Android | A "show text full screen" fallback for face-to-face use; a category editor. |
| ISLRTC VRS | ISL video only | A one-tap link to 14456 for ISL users as an escalation path. |

## 5. Recommended open engines per platform

| Platform | Job | Engine (licence) | Model size | Languages | Notes |
|---|---|---|---|---|---|
| Android (₹8,000 phone) | TTS | Android `TextToSpeech` with the user's installed engine | n/a | Whatever the engine has | Google TTS is closed but preinstalled on most phones; Jellow relies on it for Indic quality [23] |
| Android | TTS, open | sherpa-onnx runtime (Apache-2.0) [30] + Piper voices [31] | unverified per voice | hi_IN (pratham, priyamvada; rohan in the sherpa engine list [29]), te_IN, ta_IN, kn_IN, mr_IN, ml_IN, gu_IN, bn_BD [31][32] | The te, ta and kn voices are new "google" medium voices [31]; quality unverified. See the licence note below. |
| Android | TTS, system engine | SherpaTTS (GPL-3.0-only, F-Droid) [27] | Downloads the chosen voice | Piper/Coqui voices | Android 10+; offline after download [27]. Being installed separately keeps the VFC APK MIT. |
| Android | TTS, fallback | eSpeak NG (GPL-3.0-or-later) [34] | Small | hi, bn, ta, te, kn, mr, gu, ml, pa, or, as, ur, and more [33] | Robotic (judgement); whether it registers as an Android engine is unverified (the F-Droid page timed out) |
| Android | ASR | Vosk (Apache-2.0) [28] | hi 42 MB; en-IN 36 MB; te 58 MB; gu 100 MB | hi, en-IN, te, gu | Telugu WER 87.9 (unusable); en-IN WER 49 (weak); no Tamil, Kannada, Bengali or Marathi models [28] |
| Android | ASR, streaming | indic-lekhan Zipformer on sherpa-onnx (CC BY 4.0) [45] | 25.8M params; 28 MB int8 | hi, ta, te, ur | Dev-set WER: hi ~15–16%, ta ~33–34%, te ~42–45% (not an official test set; one community uploader) [45] |
| Android or PC | ASR | IndicConformer per-language (MIT, gated download) [42][43] | ~120M params | All 22 official languages | Hybrid CTC-RNNT; ONNX exports exist. Streaming support unverified. Best path for Kannada, Bengali and Marathi. |
| Windows companion | TTS | Windows voices [52] + bundled sherpa-onnx/Piper | n/a | en-IN natural (Prabhat, Neerja); hi-IN legacy (Hemant, Kalpana); Tamil legacy (Valluvar); no te, kn, bn or mr [52] | Bundle open voices for the missing languages |
| Windows companion | ASR | sherpa-onnx (above); whisper.cpp (MIT) [35]; IndicWhisper (MIT) [44] | whisper.cpp small 466 MiB / ~852 MB RAM [35] | IndicWhisper: 12 Indic languages [44] | Whisper models are not streaming by design; use for transcript cleanup |
| Browser / PWA | TTS | `speechSynthesis` [47] | n/a | OS or browser voices | Works in Chrome, Edge, Firefox and Safari; **not in Android WebView** [47] |
| Browser / PWA | ASR | `SpeechRecognition` [46]; sherpa-onnx WASM [30]; whisper.cpp WASM [35] | Chrome on-device packs ~60 MB per language [48] | Chrome's on-device language list unverified | Chrome on-device mode from 139 (Windows, Mac, Linux) [48]; Firefox on-device on desktop (BCD lists Firefox 160; Mozilla's intent targets 161) [46][49] |
| Server (optional, NGO-hosted) | ASR / TTS | Vosk hi big (Apache-2.0, 1.5 GB, WER ~13–15%) [28]; IndicConformer 600M multilingual (MIT, gated) [41]; Indic Parler-TTS (Apache-2.0, 0.9B, 21 languages) [38]; IndicF5 (MIT, ~0.4B, needs a reference clip) [39] | as stated | Broad Indic | Too large for real-time on a ₹8,000 phone (judgement) |

**Licence flags:**
- **Non-commercial.** MMS-TTS is CC-BY-NC 4.0 [37]. ARASAAC symbols [20] and Jellow content [22] are CC BY-NC-SA. AsTeRICS Grid credits ResponsiveVoice under CC BY-NC-ND [21].
- **Gated or with conditions.** IndicConformer requires sharing your Hugging Face details [41][42]. IndicF5 has consent terms for voice cloning [39]. The licence for AI4Bharat Indic-TTS checkpoints is not stated (the code is MIT) [40].
- **Copyleft.** Piper voices are phonemized with eSpeak NG. Marmalade TTS's F-Droid page states that because it includes eSpeak NG, the app is distributed under GPL-3.0-or-later even though its own code is MIT [26]. Judgement: if Voice-Free Calling bundles Piper through sherpa-onnx, the distributed APK will probably need to be GPL-3.0. Delegating to a separately installed engine such as SherpaTTS avoids that.
- **Repository status.** The original Piper repo was archived on 6 Oct 2025 [32]. Its successor `OHF-Voice/piper1-gpl` is GPL-3.0 [58].
- **Possibly too weak to ship.** Kokoro's Hindi voices are grade C [36].

## 6. Platform constraints that decide the architecture

**6.1 Can an ordinary Android app capture the microphone during a cellular call (Android 10+)?** No. An ordinary app receives silence. An accessibility service can capture the microphone. Only privileged, pre-installed apps can capture the call audio itself.
- Android documentation, "Voice call + ordinary app": "The call always receives audio. The app can capture audio if it is an accessibility service. The app can capture the voice call if it is a privileged (pre-installed) app with permission CAPTURE_AUDIO_OUTPUT." Also: "Two ordinary apps can never capture audio at the same time." Privileged apps "include the Google Assistant, and all accessibility services." [1]
- `CAPTURE_AUDIO_OUTPUT` is "Not for use by third-party applications." [6]
- Caveat (inference, must test): "The preprocessing associated with the highest-priority active app is enabled. All other preprocessing is ignored." [1] During a call, the call's echo canceller probably applies to an accessibility service's capture too. That canceller is built to remove the far-end voice coming out of the speaker, so same-phone captions may be poor.
- Play policy: "The Accessibility API is not designed and cannot be requested for: … remote call audio recording" [4]. The `isAccessibilityTool` flag is only for "services that are designed to help people with disabilities access their device" [3]. Judgement: Voice-Free Calling fits that purpose, but capturing the microphone from an accessibility service during calls is a review risk. Keep it caption-only, store no audio, and announce it in the opening script.

**6.2 Can a non-dialer app put audio or keypad tones (DTMF) into a cellular call?** No public way exists.
- **Audio.** I found no public API. `Call.STATE_AUDIO_PROCESSING` is "a call that is active with the network, but the audio from the call is being intercepted by an app on the local device" [7]. The method that enters this state is not in the public SDK reference (judgement: it is a system API).
- **Keypad tones.** `Call.playDtmfTone(char)` exists [7], but only `InCallService` implementations receive `Call` objects. The system binds an `InCallService` for the default phone app, which "must fully implement the InCallService API and provide both an incoming call UI, as well as an ongoing call UI". It also binds for companion apps that hold `MANAGE_ONGOING_CALLS` (protection level signature|appop) and are associated with a wearable through CompanionDeviceManager [5][6].
- **Workarounds.** (a) Voice-Free Calling becomes the optional default phone app. Fossify Phone (GPL-3.0, active) [58] is a base it could fork. (b) Add post-dial digits with `PAUSE` (`,`) and `WAIT` (`;`) when Voice-Free Calling places the call; Android parses these as "the post-dial sequence of DTMF control digits, pauses, and waits" [8]. This suits known menu paths. (c) Play tones aloud from a companion device next to the phone. How reliably they survive mobile voice codecs is unverified.
- **Apple, for contrast.** Apple shipped a supported path in iOS 18.2: it "is available to use with calling apps that capture microphone input using Apple's voice processing like Phone, FaceTime, and most VoIP apps". The user must turn on the "Add Audio in Calls" setting and grant permission [9].

**6.3 Does TTS played on speakerphone reach the other person?** No Android documentation covers this. Community reports conflict: one says audio played to the speaker is picked up by the microphone, another says the person "on the other line cannot hear it" [S11]. Judgement: the call's echo canceller treats the phone's own playback as echo, so results will vary by phone. Field-test on target phones (Redmi, Samsung A, Realme and similar), and add an in-app check ("call your voicemail and listen"). The robust option is to speak from a second device placed beside the phone. The phone then hears it as the user's speech, not as echo.

**6.4 Android WebView.** `speechSynthesis` is not supported (`webview_android: false`, crbug 40417848) [47]. For `SpeechRecognition`, MDN's compatibility data marks WebView as following Chrome [46], but Chromium disabled the Web Speech API in WebView with a "disable-speech-api" flag (2015) [S12]. The sources conflict, so treat it as unsupported. Either bridge to the native `TextToSpeech` and `SpeechRecognizer` APIs, or ship as a Trusted Web Activity, whose content is "rendered by the user's browser, in exactly the same way as a user would see it in their browser" [51].

**6.5 Electron.** `SpeechRecognition` returned a 'network' error in reports from 2016 and March 2025, with no reply from Google or Chromium staff. One participant noted that it "makes a network request to remote servers including an API key" [50]. Chrome's on-device Web Speech intent covers Windows, Mac and Linux, then ChromeOS, and does not mention embedders [48]. Whether Electron supports it is unverified. `speechSynthesis` uses OS voices in practice (unverified against primary documentation). Decision: the Windows app bundles its own recognition (sherpa-onnx, native or WASM), uses OS voices where they cover the language, and bundles voices for the rest.

**6.6 Captions in a browser on the same phone.** By 6.1, Chrome on the phone gets silence while a cellular call holds the microphone (inference). The browser and PWA modes are therefore companion-device modes.

**6.7 India context.**
- **Relay.** I found no national telecom relay service. TRAI (9 July 2018) recommended a special desk at each emergency answering point (PSAP) with "a relay center dedicated to requests coming from deaf and speech-impaired end-users", and special desks in operators' customer-care centres [53]. Its 2017 consultation paper described relay services in the UK, Australia, the US and the EU [54]. Whether these were implemented is unverified.
- **Sign-language relay.** ISLRTC added video relay with real-time ISL interpretation to the national helpline 14456 (1 Feb 2025) [55].
- **Internet telephony.** Access-service licensees may use the same mobile number series for cellular and internet telephony, and full KYC is mandatory (DoT circular, 16 June 2025) [56]. Judgement: an open-source project cannot run its own gateway to ordinary phone numbers. A "dial through our server" mode needs a licensed operator partner and legal review.
- **RPwD Act 2016.** Section 42 obliges government to ensure access to information and communication technology. IS 17802 was notified under Rule 15 on 10 May 2023 [57] (secondary source). This gives leverage with banks and clinics; it does not mandate a relay.

**What this means for the architecture (judgement):**
1. **Companion mode first.** The phone stays on speaker, and Voice-Free Calling runs on a second device (an old Android, a Windows PC or a browser). The companion's microphone captions the other party, and its speaker delivers the TTS. No telephony permissions are needed, and it works with any phone, including feature phones and landlines. Echo guard: pause recognition while TTS plays.
2. **Single-phone mode.** An optional default-dialer build handles speaker routing, the IVR keypad and post-dial macros, and when to play the opening script. Speech goes out through the speaker, which needs field testing. Same-phone captions ship only if an accessibility-service capture passes both Play review and echo-canceller testing.
3. **Later, relay mode.** A licensed operator's SIP trunk, with Linphone SDK or Asterisk and server-side recognition and TTS, gives clean audio both ways, real keypad tones and real-time text. It is heavy on regulation and cost.

## 7. Sources

**Opened:**
1. https://developer.android.com/media/platform/sharing-audio-input
2. https://source.android.com/docs/core/audio/concurrent
3. https://support.google.com/googleplay/android-developer/answer/10964491?hl=en
4. https://support.google.com/googleplay/android-developer/answer/9888170?hl=en
5. https://developer.android.com/reference/android/telecom/InCallService
6. https://developer.android.com/reference/android/Manifest.permission#CAPTURE_AUDIO_OUTPUT
7. https://developer.android.com/reference/android/telecom/Call
8. https://developer.android.com/reference/android/telephony/PhoneNumberUtils
9. https://developer.apple.com/tutorials/data/documentation/avfaudio/adding-synthesized-speech-to-calls.md
10. https://support.google.com/accessibility/android/answer/9350862?hl=en
11. https://support.google.com/accessibility/android/answer/9158064?hl=en
12. https://github.com/google/live-transcribe-speech-engine
13. https://www.android.com/intl/en_in/accessibility/live-transcribe/
14. https://blog.google/outreach-initiatives/accessibility/live-relay-phone-calls-io/
15. https://support.google.com/accessibility/android/answer/9042284 (RTT: carrier-dependent; India not mentioned)
16. https://www.samsung.com/us/support/answer/ANS10007436/
17. https://rogervoice.com/en/pricing
18. https://rogervoice.com/en-int/
19. https://github.com/jitsi/jigasi
20. https://github.com/cboard-org/cboard
21. https://github.com/asterics/AsTeRICS-Grid
22. https://github.com/jellow-aac/jellow-communicator-android
23. https://www.digitalpublicgoods.net/r/jellow-aac-communicator
24. https://blog.mycoughdrop.com/coughdrop-has-joined-forbes-aac/
25. https://f-droid.org/en/packages/app.udderance/
26. https://f-droid.org/packages/app.marmalade.tts/
27. https://f-droid.org/en/packages/org.woheller69.ttsengine/
28. https://alphacephei.com/vosk/models
29. https://k2-fsa.github.io/sherpa/onnx/tts/apk-engine.html (first 200k characters read)
30. https://github.com/k2-fsa/sherpa-onnx
31. https://huggingface.co/rhasspy/piper-voices/tree/main (and the /te, /kn, /ta, /mr, /bn subfolders)
32. https://github.com/rhasspy/piper/blob/master/VOICES.md
33. https://github.com/espeak-ng/espeak-ng/blob/master/docs/languages.md
34. https://github.com/espeak-ng/espeak-ng
35. https://github.com/ggml-org/whisper.cpp
36. https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md
37. https://huggingface.co/facebook/mms-tts-hin
38. https://huggingface.co/ai4bharat/indic-parler-tts
39. https://huggingface.co/ai4bharat/IndicF5
40. https://github.com/AI4Bharat/Indic-TTS
41. https://huggingface.co/ai4bharat/indic-conformer-600m-multilingual
42. https://huggingface.co/ai4bharat/indicconformer_stt_hi_hybrid_ctc_rnnt_large
43. https://github.com/AI4Bharat/IndicConformerASR
44. https://github.com/AI4Bharat/vistaar
45. https://huggingface.co/Henil1/indic-lekhan
46. https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/SpeechRecognition.json
47. https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/SpeechSynthesis.json
48. https://groups.google.com/a/chromium.org/g/blink-dev/c/VNOok2dbmHM
49. https://groups.google.com/a/mozilla.org/g/dev-platform/c/6f4l8P9hO6o
50. https://groups.google.com/a/chromium.org/g/chromium-dev/c/RBZXqc0Zvmc
51. https://developer.chrome.com/docs/android/trusted-web-activity/overview
52. https://support.microsoft.com/en-us/Accessibility/windows/narrator/appendix-a-supported-languages-and-voices
53. https://www.telecomlead.com/telecom-services/trai-releases-recommendations-on-ict-for-persons-with-disabilities-85161
54. https://www.trai.gov.in/sites/default/files/2024-09/CP_ICT_20122017.pdf
55. https://www.tripurastarnews.com/islrtc-announces-the-integration-of-video-relay-service-vrs-into-the-national-helpline-number-14456/
56. https://eservices.dot.gov.in/sites/default/files/circular-notifications/s.no-15-16.6.2025.pdf
57. https://www.deque.com/blog/how-the-rights-of-persons-with-disabilities-act-rpwd-impacts-digital-accessibility-in-india
58. GitHub API metadata (licence, last push), read 21 Dec 2026: https://github.com/BelledonneCommunications/linphone-android (GPL-3.0), https://github.com/BelledonneCommunications/liblinphone (AGPL-3.0), https://github.com/OHF-Voice/piper1-gpl (GPL-3.0), https://github.com/FossifyOrg/Phone (GPL-3.0), https://github.com/OTTAA-Project/ottaa_project_flutter (GPL-3.0, last push 2023-08-09), https://github.com/alphacep/vosk-api (Apache-2.0)

**Seen only in search results (not opened; secondary):**
- S1. Bixby Text Call in India, English only: https://www.gsmarena.com/bixby_text_call_now_available_in_india_too_only_in_english_though-news-60489.php (Samsung India newsroom page timed out)
- S2. Apple Live Speech in calls: https://support.apple.com/105018
- S3. Rylo / Nagish FCC certification: https://docs.fcc.gov/public/attachments/DA-26-566A1.pdf ; https://rylo.com/post/nagish-benefits-and-features
- S4. Truecaller Assistant India: https://www.gsmarena.com/truecaller_assistant_india_launch_price_details-news-59245.php
- S5. Jio PhoneCall AI: https://www.businesstoday.in/technology/news/story/reliance-agm-2024-jio-launches-phone-call-ai-a-one-stop-solution-for-recording-transcribing-translating-calls-443514-2024-08-29
- S6. Linphone real-time text API: https://linphone.org/releases/docs/liblinphone/latest/c/group__media__parameters.html
- S7. Cboard Hindi: https://support.ablenetinc.com/speech-apps/which-aac-apps-provide-alternative-language-options
- S8. OTTAA licences: https://github.com/OTTAA-Project
- S9. Avaz price, languages and scanning: https://avazapp.freshdesk.com/support/solutions/articles/1000213047 ; https://apps.apple.com/in/app/avaz-aac/id909574843 ; https://avazapp.freshdesk.com/support/solutions/articles/11000081757-how-to-use-scanning-in-avaz-
- S10. Speech Assistant AAC: https://apps.apple.com/us/app/speech-assistant-aac/id1139762358 ; https://www.appbrain.com/app/speech-assistant-aac/nl.asoft.speechassistant
- S11. TTS during calls (community): https://b4x.com/android/forum/threads/tts-speak-in-a-call.42383 ; https://community.appinventor.mit.edu/t/can-speechrecognizer-and-tts-be-used-during-a-call/144197
- S12. WebView "disable-speech-api": https://issues.chromium.org/41172064
- S13. Pixel Live Translate in calls (includes Hindi): https://support.google.com/pixelphone/answer/16477051
