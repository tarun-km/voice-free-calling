// Short button labels for the built-in phrases (the full sentence is what gets spoken).
// Languages without a short label show the full sentence.
import { pick } from '../core/phrases.js';

const SHORT = {
  g1: ['Say hello', 'नमस्ते कहें'], g2: ['Slower please', 'धीरे बोलिए'], g3: ['Say that again', 'फिर से बोलिए'], g4: ['Yes', 'हाँ'], g5: ['No', 'नहीं'], g6: ['Please wait', 'रुकिए'],
  g7: ['Thank you, bye', 'धन्यवाद'], g8: ['Send by SMS', 'SMS भेजिए'], g9: ["Don't understand", 'समझ नहीं आया'], g10: ['Okay', 'ठीक है'], g11: ['Can you hear me?', 'आवाज़ आ रही है?'],
  b1: ['Account balance', 'बैलेंस'], b2: ['Block my card', 'कार्ड ब्लॉक करें'], b3: ['Not my transaction', 'मेरा लेन-देन नहीं'], b4: ['Last 5 transactions', 'पिछले 5 लेन-देन'], b5: ['I won’t share OTP', 'OTP नहीं बताना'], b6: ['File a complaint', 'शिकायत दर्ज करें'],
  c1: ['Appointment', 'अपॉइंटमेंट'], c2: ['Doctor’s timing', 'डॉक्टर का समय'], c3: ['Test report', 'जाँच रिपोर्ट'], c4: ['Prescription', 'दवा की पर्ची'], c5: ['Is it confirmed?', 'पक्का हुआ?'], c6: ['Clinic address', 'क्लिनिक का पता'],
  d1: ['Where are you?', 'आप कहाँ हैं?'], d2: ['Come to the door', 'दरवाज़े पर आइए'], d3: ['Leave with guard', 'गार्ड को दीजिए'], d4: ['Send location', 'लोकेशन भेजिए'], d5: ['Pay by UPI', 'UPI से पेमेंट'],
  o1: ['Application status', 'आवेदन की स्थिति'], o2: ['My application no.', 'मेरा आवेदन नंबर'], o3: ['Which documents?', 'कौन से दस्तावेज़?'], o4: ['Office timings', 'दफ़्तर का समय'], o5: ['I have a disability', 'मुझे विकलांगता है'],
  p1: ['Is it available?', 'दवा है?'], p2: ['Home delivery', 'घर पहुँचाएँगे?'], p3: ['What’s the price?', 'कीमत कितनी?'], p4: ['Send the bill', 'बिल भेजिए'],
};

export function label(phrase, lang) {
  const s = SHORT[phrase.id];
  if (s && (lang === 'en' || lang === 'hi')) return s[lang === 'hi' ? 1 : 0];
  return pick(phrase.text, lang).replace(/[.।]$/, '');
}
