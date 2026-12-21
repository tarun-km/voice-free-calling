# Translations

All phrases are in `app/core/phrasebank.js`: 36 phrases in 6 scenarios, an opening script in two
forms (non-speaking, hard of hearing), and a missed-call reply.

| Language | Status |
|---|---|
| English (India) | Source text |
| Hindi | Drafted; needs review by a native speaker |
| Marathi | Drafted; needs review by a native speaker |
| Kannada | Drafted; needs review by a native speaker |
| Tamil | Drafted; needs review by a native speaker |
| Telugu | Drafted; needs review by a native speaker |
| Bengali | Drafted; needs review by a native speaker |

## Rules for translators

- First-person sentences avoid gendered verb forms (Hindi and Marathi mark gender in verbs), so one
  phrase works for every user. For example, Hindi uses "मुझे … चाहिए" and passive forms instead of
  "करता/करती हूँ".
- Keep sentences short and polite; they are spoken to strangers on the phone.
- Keep brand and system words as people say them: OTP, PIN, UPI, SMS, WhatsApp.
- Disability wording: prefer neutral terms ("विकलांगता", "अपंगत्व", "மாற்றுத்திறன்") and avoid pity.

To review a language, open a pull request that edits only that language's strings, and say in the
description that you are a native speaker. The test suite checks that every phrase exists in every
language.

The interface itself is in English and Hindi (`app/ui/i18n.js`); other languages show English
interface text with phrases in the chosen language until interface translations arrive.
