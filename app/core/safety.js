// Fraud guard. Phone scams in India lean on one move: asking for an OTP, PIN or CVV. When live
// captions hear that request, the app shows a calm warning and a one-tap safe reply. It never blocks
// speech: some requests are genuine (a delivery person asking for a delivery code).

const SECRET = /\b(?:o\.?\s?t\.?\s?p\.?|one[- ]?time (?:password|pin|code)|c\.?v\.?v\.?|(?:atm|upi|card|debit card|m) ?pin|pin (?:number|code)? ?(?:of|for) (?:your|the) card|password|passcode)\b|ओटीपी|ओ टी पी|सीवीवी|पासवर्ड|एटीएम पिन|यूपीआई पिन|ಒಟಿಪಿ|ಪಾಸ್‌ವರ್ಡ್|ஓடிபி|பாஸ்வேர்ட்|ఓటీపీ|పాస్‌వర్డ్|ওটিপি|পাসওয়ার্ড/iu;
const REASSURING = /\b(?:never|do not|don't|will not|won't) (?:ever )?(?:share|ask|tell|give|disclose)\b/i;

/** True when the other person seems to be asking for a secret code. */
export function asksForSecret(text) {
  const t = String(text || '');
  return SECRET.test(t) && !REASSURING.test(t);
}
