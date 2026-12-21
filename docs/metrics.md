# Metrics and validation

The README's success bar is "8 of 10 users complete a routine call unaided" and "call success rate
over 80 percent". The app measures that on the device, with nothing uploaded, so field studies can
use the same numbers.

## Outcome metrics (from `app/core/metrics.js`)

| Metric | Definition | Target | Why it matters |
|---|---|---|---|
| Call completion rate | Calls rated "It worked" ÷ rated calls (asked after every call: It worked / They hung up / I needed help / Skip) | ≥ 80% | The README success bar |
| Unaided completion | People whose routine call was rated "It worked" (not "I needed help") | 8 of 10 users | Independence, the reason the product exists |
| Hang-up rate | "They hung up" ÷ rated calls | falling over time | We assume silence while typing drives hang-ups; the first experiment tests it |
| Median reply latency | Time from the other person's last words to our voice starting | ≤ 10 s | What the other person experiences as waiting |
| P90 reply latency | 90th percentile of the above | ≤ 20 s | Worst-case waits cause hang-ups |
| Keystroke savings (KSR) | 1 − keystrokes ÷ characters spoken | ≥ 50% | Standard AAC efficiency measure; prediction and phrases raise it |
| Output rate | Words in composed replies ÷ time spent composing them (tapped phrases excluded) | 10–20 wpm typical for AAC | Conversation pace |
| Reply sources | Share of replies typed, from phrases, symbols, suggestions | – | Shows which input the person relies on |
| Hold messages | Automatic "please wait" fillers spoken | – | Proxy for long composing gaps |
| Menu keys | IVR keys pressed | – | IVR support usage |
| Asked to repeat | Uses of "Please say that again" | falling | Caption quality and comprehension |

## Design metrics

See `docs/design-system.md`. Target size, text size, caption size, contrast, choices per screen,
single-switch operability and motion are computed per profile and covered by tests.

## A/B experiments (study mode)

Off by default. In research mode (History → Is it working? → Research mode) each device gets one fixed arm per experiment
(FNV-1a hash of a random install ID), so a participant always sees the same variant.

| Experiment | Arms | Hypothesis | Primary metric |
|---|---|---|---|
| `holdFiller` | on / off | Speaking "please wait, my reply is being typed" after 7 s of composing reduces hang-ups | Hang-up rate |
| `suggestions` | phrases / words | Whole-phrase suggestions save more keystrokes than word suggestions | Keystroke savings |
| `opening` | full / short | The full opening script reduces early hang-ups | Hang-up rate in the first 30 s |

### Study protocol (proposed, for validation with non-speaking adults and SLPs)

1. Recruit 10–20 participants per profile through AAC NGOs and Deaf associations; get informed consent in an accessible format.
2. Each participant makes 6 scripted routine calls (bank balance, clinic appointment, delivery) to trained confederates, plus 2 real calls of their choice.
3. Turn on research mode; the device's arms are fixed for the study.
4. After each call the participant rates the outcome in the app; the facilitator records whether help was given.
5. Export the JSON (Is it working? → Export numbers) at the end; it contains arms, summary and raw events, with no transcript text.
6. Compare arms with a mixed-effects logistic model for hang-ups (calls nested in participants) and a
   Mann-Whitney U test on per-participant medians for reply time and typing saved. Sample size: to detect
   hang-ups falling from 30% to 15% with 80% power needs about 120 independent calls per arm. Calls by the
   same person are not independent; with 8 calls each and an assumed intra-class correlation of 0.1, that
   becomes about 26 people per arm. Treat anything smaller, including a first round of 10 to 20 people, as
   directional.
7. Add System Usability Scale (SUS) and NASA-TLX after the session, administered in the participant's own mode of communication.

## Comparative evaluation of existing tools

`docs/research/landscape.md` §3 scores the main alternatives (Pixel Live Caption, Live Transcribe,
Samsung Call Captions, RogerVoice, Linphone, Cboard, AsTeRICS Grid, Jellow, Avaz) on time to first
spoken reply, caption availability, language coverage, motor access, cognitive load, and cost in
India. That is desk evaluation, not user testing; the study above is how we test our own product.
