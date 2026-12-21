// Line icons (Lucide, ISC) and the app's own mark.
import P from './icon-paths.js';

const LOGO = '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z" fill="currentColor"/><path d="M8.5 9v2.5M12 7.5V13M15.5 9v2.5" stroke="var(--mark-bars, var(--accent))"/>';

export function icon(name) {
  return `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${name === 'logo' ? LOGO : P[name] || P.star}</svg>`;
}

// Line icon per topic, profile and built-in phrase. Colour pictures (emoji) are kept for the
// picture layout only, where colour helps people recognise a symbol.
export const TOPIC_ICON = { mine: 'idcard', general: 'chats', bank: 'bank', clinic: 'clinic', delivery: 'package', office: 'office', pharmacy: 'pill' };
export const PROFILE_ICON = { typing: 'keyboard', pictures: 'picture', deaf: 'earOff', hoh: 'ear', motor: 'hand', lowvision: 'eye', simple: 'puzzle' };
export const PHRASE_ICON = {
  g1: 'wave', g2: 'slow', g3: 'repeat', g4: 'check', g5: 'x', g6: 'hourglass', g7: 'thanks', g8: 'message', g9: 'help', g10: 'ok', g11: 'ear',
  b1: 'wallet', b2: 'card', b3: 'warning', b4: 'receipt', b5: 'lock', b6: 'file',
  c1: 'calendar', c2: 'time', c3: 'file', c4: 'pill', c5: 'help', c6: 'pin',
  d1: 'bike', d2: 'door', d3: 'guard', d4: 'pin', d5: 'mobile',
  o1: 'search', o2: 'number', o3: 'folder', o4: 'time', o5: 'access',
  p1: 'pill', p2: 'home', p3: 'rupee', p4: 'receipt',
  'me-name': 'user', 'me-address': 'pin', 'me-phone': 'phone', 'me-dob': 'cake',
};
