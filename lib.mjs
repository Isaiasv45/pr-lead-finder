// Pure helpers used by buscar.mjs. No I/O here, so they are easy to test.
import crypto from 'node:crypto';

export const hash = s => crypto.createHash('sha1').update(s).digest('hex');

// "Café Coquí!" -> "cafe-coqui"
export const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

// Normalizes a Puerto Rico phone (787/939) to "1787XXXXXXX", or null if it isn't one.
export function telefono(raw) {
  if (!raw) return null;
  const d = String(raw).split(/[;,]/)[0].replace(/\D/g, '');
  const n = d.length === 10 ? '1' + d : d;
  return /^1(787|939)\d{7}$/.test(n) ? n : null;
}

// "17875550142" -> "(787) 555-0142"
export const bonito = n => `(${n.slice(1, 4)}) ${n.slice(4, 7)}-${n.slice(7)}`;

// Parses simple OSM opening_hours ("Mo-Fr 09:00-17:00; Sa 08:00-12:00; Su off")
// into { 0..6: [open, close] | null } (0 = Sunday). Returns null for anything more complex.
const DIA = '(?:Mo|Tu|We|Th|Fr|Sa|Su)';
const DIAS = `((?:${DIA}(?:-${DIA})?,?)+)`;
export function horarioOSM(oh) {
  if (!oh) return null;
  const D = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };
  const out = { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null };
  let alguno = false;
  for (const parte of oh.split(';').map(s => s.trim()).filter(Boolean)) {
    const m = parte.match(new RegExp(`^${DIAS}\\s+(\\d{1,2}:\\d{2})-(\\d{1,2}:\\d{2})$`));
    if (!m) {
      if (new RegExp(`^${DIAS}\\s+(off|closed)$`).test(parte)) continue;
      return null;
    }
    const pad = t => t.padStart(5, '0');
    for (const g of m[1].split(',').filter(Boolean)) {
      const [a, b] = g.split('-');
      let i = D[a]; const fin = b ? D[b] : D[a];
      for (let k = 0; k < 7; k++) {
        out[i] = [pad(m[2]), pad(m[3])]; alguno = true;
        if (i === fin) break;
        i = (i + 1) % 7;
      }
    }
  }
  return alguno ? out : null;
}

// Lead score: higher = easier to contact and more complete data.
export function puntuar(l) {
  let s = 0;
  if (l.tel) s += 3;                // reachable on WhatsApp
  if (l.social) s += 2;             // active Facebook/IG page: reachable by DM
  if (l.horario) s += 1;            // more complete listing
  if (l.direccion) s += 1;
  if (l.resenas >= 20) s += 2;      // (Google) has a real customer base
  if (l.rating >= 4.3) s += 1;
  return s;
}

// Round-robin across categories so the top N isn't 30 restaurants.
export function mezclar(grupos, max) {
  const total = Math.min(max, grupos.reduce((a, g) => a + g.length, 0));
  const top = [];
  for (let i = 0; top.length < total; i++)
    for (const g of grupos) if (g[i] && top.length < total) top.push(g[i]);
  return top;
}
