# Design system

## The idea: the Lens

A phone call without hearing or speaking loses its most basic signal: whose turn it is. The app's
signature element gives it back. Two overlapping circles: **stripes are them, halftone dots are you**.
The active circle fills, the card behind it changes colour, and the words say the same thing:

| State | Card | Lens | Words |
|---|---|---|---|
| Listening | graphite | outlines | Listening |
| They are talking | white | their circle fills, stripes move | They're talking |
| Your turn | lime | your circle fills; a ring counts down to "please wait" | Your turn |
| We are speaking | black, lime edge | your circle pulses | Speaking for you |

Colour, shape, movement and words each carry the state alone, so it works without colour vision, without
motion, and from across a room. The same patterned circles are the contacts on the home screen and the
charts in "Is it working?".

The visual language (black and graphite, one electric lime, white cards, patterned circles, pill
controls, large numerals, Urbanist) follows the reference boards supplied with the brief. Only the visual
language is reused, with no names, logos or marks from them.

## The call screen

One fixed screen. Nothing that matters is below the fold, because you cannot scroll and hold a call.

1. **Turn card.** Whose turn it is.
2. **Captions.** The newest thing they said is the largest text on the screen; older lines step back.
   Your own words are lime bubbles, and tapping one says it again.
3. **Alerts, only when needed.** A recorded menu becomes keys. A request for an OTP, PIN or CVV raises a
   warning with a one-tap safe reply.
4. **Dock.** Quick replies, then the composer, then a tray for phrases, pictures or the keypad.

## Colour

| Token | Dark | Light | High contrast |
|---|---|---|---|
| Background | `#000000` | `#E9E9E9` | `#000000` |
| Surface | `#1E1E1E` | `#FFFFFF` | `#000000` with white outlines |
| Text / quiet text | `#FFFFFF` / `#B3B3B3` | `#000000` / `#4D4D4D` | `#FFFFFF` / `#FFFFFF` |
| Accent | `#E1FF01` behind black text | same | same |
| Card | white, black text | graphite, white text | white, black text |

Lime is never text on a light surface (1.1:1); it is a fill behind black text (over 17:1). Tokens live in
`app/core/design.js`, and a test fails if any pair drops below its target (7:1 everywhere in high contrast).

## It adapts to the person

People choose everything that fits, and the stronger setting wins (`resolveConfig` in
`app/core/profiles.js`). The choice screen shows a live miniature of the result.

| Choice | What changes | Why |
|---|---|---|
| I type to talk | Word and whole-sentence suggestions, quick replies | Typing speed is the bottleneck |
| I talk with pictures | Picture tiles that speak at once, Yes and No always first, keyboard on request | One tap is one sentence |
| I am Deaf | Captions 1.45×, screen-edge flash and vibration on your turn | Turn-taking cues replace sound |
| I hear a little | Captions first, keyboard on request, a different introduction | They speak for themselves |
| Limited hand movement | 88 px targets, no swiping needed, asks before ending. Then a choice: big buttons, one switch, or tap anywhere | Scanning is opted into. Many people press large buttons well, and scanning would take that away |
| Low vision | High contrast, 1.4× text, captions up to 12% of the screen width, 72 px targets | Legibility first |
| I want it simple | Three steps (hello, answer, goodbye), six choices at most, no navigation clutter | Always know what comes next |

Colour pictures are used only in the picture tiles, where colour helps recognition. Everything else uses
one line-icon family (Lucide, ISC).

## Checks that run on every change

`npm run test:e2e` opens every screen in every profile at three sizes (360, 412 and 1280 px wide) and fails if:

- anything overflows sideways, or the dock leaves the screen, or captions shrink below 70 px
- a button is smaller than 44 px, has cut-off text, or has no accessible name
- axe-core finds a WCAG 2.2 A or AA violation

Automated checks catch roughly what a machine can see. They do not replace testing with the people
this is for, which has not happened yet.

## Writing

Say what happens, in the words a person would use: "Someone answered", "It's a recorded menu", "They hung
up". No jargon in the interface (no IVR, TTS, latency or completion rate). Errors say what still works.
