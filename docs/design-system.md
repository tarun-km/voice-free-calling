# Design system

## Visual language

Taken from the reference boards supplied with the brief (a health-insurance app concept): black and
graphite surfaces, a single electric-lime accent, white cards, pill tabs, round icon buttons, an
arrow-in-a-circle call to action, halftone dot textures and very large numerals, set in **Urbanist**.
Only the visual language is reused. No names, logos or brand marks from the references are used; the
app has its own mark (a speech bubble with three sound bars).

| Token | Dark | Light | High contrast |
|---|---|---|---|
| Background | `#000000` | `#E9E9E9` | `#000000` |
| Surface | `#1E1E1E` | `#FFFFFF` | `#000000` |
| Surface 2 / 3 | `#2A2A2A` / `#353535` | `#F3F3F3` / `#E2E2E2` | `#000000` / `#1A1A1A` |
| Text / muted | `#FFFFFF` / `#B3B3B3` | `#000000` / `#4D4D4D` | `#FFFFFF` / `#FFFFFF` |
| Accent (fill only) | `#E1FF01` + black text | `#E1FF01` + black text | `#E1FF01` + black text |
| Card | white + black text | graphite + white text | white + black text |

Rule: lime is never text on a light surface (1.1:1). It is a fill behind black text (17:1).
All tokens live in `app/core/design.js`; the CSS reads them at runtime, and
`test/core.test.js` fails the build if any text/background pair drops below its target
(AA 4.5:1 or 7:1 for primary text; AAA 7:1 everywhere in high contrast).

## Profiles: the interface adapts to the person

People choose every profile that fits; they combine and the stronger setting wins
(`resolveConfig` in `app/core/profiles.js`).

| Profile | Who | What changes | Why |
|---|---|---|---|
| I type to talk | Non-speaking, literate (AAC, aphasia with good reading, laryngectomy) | Compose box with word and whole-phrase prediction; quick replies; phrase list that speaks on tap | Typing speed is the bottleneck; prediction cuts keystrokes (KSR) |
| I talk with pictures | Symbol-based AAC users, low literacy | 3-column picture tiles that speak immediately; keyboard behind a toggle | One tap = one utterance; no spelling |
| I am Deaf | Deaf, may or may not voice | Captions become the hero (1.45× text), "Your turn" banner, screen-edge flash, vibration | The far side's speech must be read; turn-taking cues replace sound |
| I hear a little | Hard of hearing, speaks themself | Captions first (1.3×), typing collapsed, opening message says "reads captions" | They talk normally and only need to read |
| Limited hand movement | Motor impairment, tremor, CP, ALS | One-switch row/column scanning (Space, Enter, Bluetooth switch or tap anywhere), 88 px targets, 2 columns, end-call confirmation | Fewer, bigger targets; no precision needed |
| Low vision | Low vision | High-contrast theme, 1.4× text, 1.7× captions, 72 px targets, decoration removed | Legibility first |
| I want it simple | Cognitive disability, dementia, first-time smartphone users | Guided 3-step call (Say hello, Answer, Finish), at most 6 choices, short navigation | Lower cognitive load; always know the next step |

## Design metrics (checked in tests, shown in Insights)

| Metric | Bar | Where enforced |
|---|---|---|
| Touch target | ≥ 56 px everywhere (WCAG 2.5.5 AAA is 44 px); 72 px low vision and simple; 88 px motor | `designMetrics()` + test |
| Body text | ≥ 18 px; 25 px with low vision | test |
| Caption text | 25–60 px by profile | `captionScale` |
| Contrast | every used pair ≥ target; high contrast ≥ 7:1 | `audit()` + test |
| Choices per screen | ≤ 6 in simple mode | `maxChoices` |
| Single-switch operable | yes for the motor profile | scanner |
| Motion | reduced for motor, low-vision and simple profiles, and when the OS asks | `data-reduce-motion` |

## Components

Pill tabs (scenario picker), round icon buttons (mic, end), lime arrow CTA, white and lime cards,
stat tiles with large numerals, a conic progress ring (completion rate), chat bubbles (them: graphite,
me: lime), the IVR card (white with black key chips), bottom sheets, and a floating pill navigation bar
that moves to the top right on wide screens.
