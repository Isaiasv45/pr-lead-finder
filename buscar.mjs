// =====================================================================
//  BUSCADOR DE CLIENTES: negocios de Puerto Rico SIN página web
//  Uso (desde esta carpeta):
//    node buscar.mjs                              -> toda la isla, todos los rubros
//    node buscar.mjs --pueblo Isabela             -> solo un pueblo
//    node buscar.mjs --rubro barberia,comida      -> solo esos rubros
//    node buscar.mjs --max 30 --fotos             -> demos para los 30 mejores + foto PNG de cada uno
//  Fuente gratis: OpenStreetMap (sin clave). Si existe la variable de entorno
//  GOOGLE_PLACES_API_KEY usa Google Places (más completo y confirma si tiene web).
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hash, slug, telefono, bonito, horarioOSM, puntuar, mezclar } from './lib.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));
const PUEBLO = typeof args.pueblo === 'string' ? args.pueblo : '';
const MAX = Number(args.max) || 25;
const FOTOS = !!args.fotos;
const FIRMA = typeof args.firma === 'string' ? args.firma : 'Isaias';

// ---------- Rubros: qué buscar y cómo se ve el demo de cada uno ----------
const RUBROS = {
  barberia: {
    etiqueta: 'Barbería / salón', osm: ['shop~^(hairdresser|barber)$'], google: 'barbería',
    modo: 'citas', arte: 'poste', accion: 'reservar su turno',
    lema: 'Reserva tu turno por WhatsApp en 30 segundos. Sin esperar.',
    servicios: [
      { n: 'Recorte', d: 'Tijera o máquina', p: 15, min: 30 },
      { n: 'Fade + diseño', d: 'Degradado con línea', p: 20, min: 45 },
      { n: 'Barba', d: 'Perfilado con navaja', p: 10, min: 20 },
      { n: 'Recorte + barba', d: 'El combo', p: 25, min: 60 }
    ],
    horario: { 0: null, 1: null, 2: ['09:00', '19:00'], 3: ['09:00', '19:00'], 4: ['09:00', '19:00'], 5: ['09:00', '20:00'], 6: ['08:00', '16:00'] }
  },
  belleza: {
    etiqueta: 'Uñas / estética', osm: ['shop~^(beauty|nails|cosmetics)$'], google: 'salón de uñas',
    modo: 'citas', arte: 'inicial', accion: 'reservar su cita',
    lema: 'Reserva tu cita por WhatsApp en 30 segundos.',
    servicios: [
      { n: 'Manicura', d: 'Regular o gel', p: 25, min: 45 },
      { n: 'Pedicura', d: 'Spa completo', p: 35, min: 60 },
      { n: 'Acrílicas (set)', d: 'Diseño a escoger', p: 45, min: 90 },
      { n: 'Cejas', d: 'Diseño y depilación', p: 12, min: 20 }
    ],
    horario: { 0: null, 1: null, 2: ['09:00', '18:00'], 3: ['09:00', '18:00'], 4: ['09:00', '18:00'], 5: ['09:00', '19:00'], 6: ['09:00', '15:00'] }
  },
  comida: {
    etiqueta: 'Comida / food truck', osm: ['amenity~^(fast_food|restaurant|cafe)$', 'shop~^(bakery|pastry|deli)$'], google: 'restaurante',
    modo: 'pedidos', arte: 'inicial', accion: 'ver el menú y ordenar',
    lema: 'Pide por WhatsApp antes de llegar y recoge sin hacer fila.',
    servicios: [
      { n: 'Especial del día', d: 'Pregunta qué hay hoy', p: 10 },
      { n: 'Plato principal', d: 'Con acompañante', p: 12 },
      { n: 'Aperitivo', d: 'Para compartir', p: 6 },
      { n: 'Bebida', d: 'Fría', p: 2 }
    ],
    horario: { 0: ['11:00', '20:00'], 1: null, 2: ['11:00', '20:00'], 3: ['11:00', '20:00'], 4: ['11:00', '20:00'], 5: ['11:00', '22:00'], 6: ['11:00', '22:00'] }
  },
  taller: {
    etiqueta: 'Taller mecánico', osm: ['shop~^(car_repair|tyres)$'], google: 'taller mecánico',
    modo: 'citas', arte: 'inicial', accion: 'separar su cita',
    lema: 'Separa tu cita por WhatsApp y llega sin esperar turno.',
    servicios: [
      { n: 'Cambio de aceite', d: 'Con filtro', p: 45, min: 30 },
      { n: 'Diagnóstico', d: 'Escáner computadorizado', p: 40, min: 45 },
      { n: 'Frenos (eje)', d: 'Pastillas + revisión', p: 120, min: 90 },
      { n: 'Alineamiento', d: 'Las 4 gomas', p: 60, min: 60 }
    ],
    horario: { 0: null, 1: ['08:00', '17:00'], 2: ['08:00', '17:00'], 3: ['08:00', '17:00'], 4: ['08:00', '17:00'], 5: ['08:00', '17:00'], 6: ['08:00', '12:00'] }
  },
  dentista: {
    etiqueta: 'Dentista', osm: ['amenity=dentist', 'healthcare=dentist'], google: 'dentista',
    modo: 'citas', arte: 'inicial', accion: 'pedir su cita',
    lema: 'Pide tu cita por WhatsApp. Te confirmamos el mismo día.',
    servicios: [
      { n: 'Evaluación', d: 'Primera visita', p: 50, min: 30 },
      { n: 'Limpieza', d: 'Profilaxis', p: 75, min: 45 },
      { n: 'Empaste', d: 'Resina', p: 90, min: 45 },
      { n: 'Blanqueamiento', d: 'En oficina', p: 250, min: 60 }
    ],
    horario: { 0: null, 1: ['08:00', '17:00'], 2: ['08:00', '17:00'], 3: ['08:00', '17:00'], 4: ['08:00', '17:00'], 5: ['08:00', '15:00'], 6: null }
  }
};
const TEMAS = [
  { fondo: '#0f2a2e', tinta: '#f3f1ec', acento: '#e63b2e', suave: '#17393e', fuenteTitulo: 'Big Shoulders Display', fuenteTexto: 'Inter' },
  { fondo: '#1a1206', tinta: '#fff6df', acento: '#f2a007', suave: '#2c1f0b', fuenteTitulo: 'Rubik', fuenteTexto: 'Work Sans' },
  { fondo: '#f6f1ea', tinta: '#1f1a17', acento: '#c2410c', suave: '#ebe2d6', fuenteTitulo: 'Fraunces', fuenteTexto: 'Manrope' },
  { fondo: '#0d1b2a', tinta: '#e8eef5', acento: '#2ec4b6', suave: '#16283b', fuenteTitulo: 'Sora', fuenteTexto: 'Manrope' },
  { fondo: '#fbf7f4', tinta: '#2a1f2d', acento: '#b8336a', suave: '#f1e6ec', fuenteTitulo: 'Playfair Display', fuenteTexto: 'Work Sans' }
];

const elegidos = (typeof args.rubro === 'string' ? args.rubro.split(',') : Object.keys(RUBROS)).map(s => s.trim());
for (const r of elegidos) if (!RUBROS[r]) { console.error(`Rubro "${r}" no existe. Usa: ${Object.keys(RUBROS).join(', ')}`); process.exit(1); }

// ---------- Caché de 24 h ----------
async function conCache(clave, fn) {
  const dir = path.join(AQUI, 'cache'); fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, hash(clave) + '.json');
  if (fs.existsSync(f) && Date.now() - fs.statSync(f).mtimeMs < 24 * 3600e3) return JSON.parse(fs.readFileSync(f, 'utf8'));
  const data = await fn(); fs.writeFileSync(f, JSON.stringify(data)); return data;
}

// ---------- Fuente 1: OpenStreetMap (gratis) ----------
async function buscarOSM(soloIsla = false) {
  const filtros = elegidos.flatMap(r => RUBROS[r].osm.map(f => {
    const [k, v] = f.includes('~') ? f.split('~') : f.split('=');
    return `nwr["${k}"${f.includes('~') ? '~' : '='}"${v}"](area.zona);`;
  })).join('');
  const zona = PUEBLO && !soloIsla
    ? `area["ISO3166-1"="PR"]->.pr;rel["boundary"="administrative"]["admin_level"="6"]["name"~"^${PUEBLO.replace(/[^\p{L} ]/gu, '')}$",i](area.pr);map_to_area->.zona;`
    : `area["ISO3166-1"="PR"]->.zona;`;
  const q = `[out:json][timeout:120];${zona}(${filtros});out tags center;`;
  let data;
  try { data = await bajar(q); } catch (e) {
    if (!PUEBLO || soloIsla) throw e;
    // Plan B: buscar en toda la isla y quedarse con los que dicen ese pueblo en la dirección
    console.warn(`  La búsqueda por pueblo falló. Plan B: toda la isla filtrando por dirección "${PUEBLO}" (salen menos).`);
    const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    return (await buscarOSM(true)).filter(l => l.pueblo && norm(l.pueblo).startsWith(norm(PUEBLO)));
  }
  return convertir(data, soloIsla);
}
async function bajar(q) {
  return conCache(q, async () => {
    for (const url of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'User-Agent': 'pr-lead-finder/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(150000) });
        if (r.ok) return await r.json();
        console.warn(`  ${url} respondió ${r.status}, probando otro servidor...`);
      } catch (e) { console.warn(`  ${url} falló (${e.message}), probando otro servidor...`); }
    }
    throw new Error('Ningún servidor de OpenStreetMap respondió. Intenta en unos minutos.');
  });
}
function convertir(data, soloIsla) {
  return data.elements.map(e => {
    const t = e.tags || {};
    const rubro = elegidos.find(r => RUBROS[r].osm.some(f => {
      const [k, v] = f.includes('~') ? f.split('~') : f.split('=');
      return f.includes('~') ? new RegExp(v).test(t[k] || '') : t[k] === v;
    }));
    const web = t.website || t['contact:website'] || t.url;
    const social = t['contact:facebook'] || t.facebook || t['contact:instagram'] || t.instagram || '';
    return {
      fuente: 'OSM', rubro, nombre: t.name, web,
      cadena: !!(t.brand || t['brand:wikidata']),
      cerrado: !!(t['disused:shop'] || t['disused:amenity'] || t['was:shop']),
      tel: telefono(t.phone || t['contact:phone'] || t['contact:mobile']),
      social: social && !social.startsWith('http') ? (t['contact:instagram'] || t.instagram ? 'https://instagram.com/' : 'https://facebook.com/') + social.replace(/^@/, '') : social,
      pueblo: (soloIsla ? '' : PUEBLO) || t['addr:city'] || '',
      direccion: [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '),
      horario: horarioOSM(t.opening_hours),
      lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon,
      cocina: t.cuisine || ''
    };
  });
}

// ---------- Fuente 2: Google Places (opcional, necesita clave) ----------
async function buscarGoogle(key) {
  const res = [];
  for (const r of elegidos) {
    let token = '';
    for (let pag = 0; pag < 3; pag++) {
      const body = { textQuery: `${RUBROS[r].google} en ${PUEBLO || 'Puerto Rico'}, Puerto Rico`, languageCode: 'es', regionCode: 'PR', pageSize: 20 };
      if (token) body.pageToken = token;
      const data = await conCache('g' + JSON.stringify(body), async () => {
        const resp = await fetch('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json', 'X-Goog-Api-Key': key,
            'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.rating,places.userRatingCount,places.businessStatus,places.location,places.addressComponents,nextPageToken'
          },
          body: JSON.stringify(body)
        });
        if (!resp.ok) throw new Error(`Google Places ${resp.status}: ${(await resp.text()).slice(0, 300)}`);
        return resp.json();
      });
      for (const p of data.places || []) {
        const pueblo = (p.addressComponents || []).find(c => c.types?.includes('locality'))?.longText || PUEBLO;
        res.push({
          fuente: 'Google', rubro: r, nombre: p.displayName?.text, web: p.websiteUri,
          cadena: false, cerrado: p.businessStatus && p.businessStatus !== 'OPERATIONAL',
          tel: telefono(p.nationalPhoneNumber), social: '', pueblo,
          direccion: p.formattedAddress || '', horario: null,
          lat: p.location?.latitude, lon: p.location?.longitude,
          rating: p.rating, resenas: p.userRatingCount, mapa: p.googleMapsUri
        });
      }
      token = data.nextPageToken; if (!token) break;
    }
  }
  return res;
}

// ---------- Demo personalizado ----------
const PLANTILLA = fs.readFileSync(path.join(AQUI, 'plantilla.html'), 'utf8');
function demo(l) {
  const R = RUBROS[l.rubro];
  const tema = TEMAS[parseInt(hash(l.nombre).slice(0, 6), 16) % TEMAS.length];
  const mapa = l.mapa || (l.lat ? `https://www.google.com/maps/search/?api=1&query=${l.lat},${l.lon}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.nombre + ' ' + l.pueblo + ' Puerto Rico')}`);
  const N = {
    nombre: l.nombre, tipo: l.rubro, modo: R.modo,
    arte: l.rubro === 'comida' && /fast_food|food/.test(l.cocina) ? 'truck' : R.arte,
    aviso: `Propuesta de muestra para ${l.nombre}. No es la página oficial del negocio.`,
    lema: R.lema, pueblo: l.pueblo ? `${l.pueblo}, PR` : 'Puerto Rico',
    direccion: [l.direccion, l.pueblo, 'PR'].filter(Boolean).join(', '),
    mapa, whatsapp: l.tel || '1787', telefono: l.tel ? bonito(l.tel) : 'Por confirmar', instagram: l.social || '',
    horario: l.horario || R.horario, horarioEjemplo: !l.horario,
    servicios: R.servicios, preciosEjemplo: true, tema
  };
  const json = JSON.stringify(N, null, 2).replace(/</g, '\\u003c');
  const bloque = /const NEGOCIO = \{[\s\S]*?\r?\n\};\r?\n/;
  if (!bloque.test(PLANTILLA)) throw new Error('No encontré el bloque NEGOCIO en plantilla.html');
  return PLANTILLA
    .replace(bloque, () => `const NEGOCIO = ${json};\n`)
    .replace(/<title>.*?<\/title>/, () => `<title>${l.nombre.replace(/[<&]/g, '')} (muestra)</title>`);
}
// Estrategia de 2 pasos: 1) pedir permiso  2) enviar la foto solo si dice que sí
function mensajes(l) {
  const R = RUBROS[l.rubro];
  const citas = R.modo === 'citas';
  const n = l.nombre;
  return {
    // Gancho: quién soy + el problema que le cuesta dinero + algo ya hecho para él + pregunta fácil
    msg1: `¡Saludos! Soy ${FIRMA}, desarrollador de software aquí en Puerto Rico. Creo sistemas para que negocios como ${n} ` +
      (citas ? `llenen su agenda sin estar pegados al teléfono.` : `vendan más sin estar pegados al teléfono.`) + `\n\n` +
      `Me fijé que cuando alguien busca ${n} en Google, no tiene dónde ` +
      (citas ? `ver precios ni reservar. Ese cliente casi siempre termina en el próximo negocio que le contesta primero.`
             : `ver el menú ni ordenar. Ese cliente con hambre casi siempre termina en el negocio de al lado.`) + `\n\n` +
      `Por eso le preparé una versión de cómo se vería el sistema de ${n}, ya armada con su nombre. ¿Se la enseño? Toma 30 segundos verla.`,
    msg2: `¡Brutal! Aquí está 👇\n\n` +
      (citas
        ? `Así funcionaría:\n✅ El cliente ve sus servicios y precios\n✅ Escoge el día y la hora\n✅ La cita le llega lista a su WhatsApp\n\nSin apps que descargar y sin pagar comisión por cada cita.`
        : `Así funcionaría:\n✅ El cliente ve su menú con precios\n✅ Arma su pedido y ve el total\n✅ El pedido le llega listo a su WhatsApp\n\nSin pagar comisión por cada pedido como en las apps de delivery.`) +
      `\n\nSi le gusta, en menos de una semana la dejo funcionando con sus fotos, precios y horario reales. ¿Le explico en una llamada de 5 minutos?`,
    precio: `Estoy abriendo con solo 3 negocios del área a precio de lanzamiento: $150, una sola vez. Incluye el sistema completo, su link para Instagram, Facebook y Google, y un código QR para el local. ` +
      `A cambio solo le pido que me deje usar ${n} como ejemplo de mi trabajo. Sin mensualidad obligatoria.`,
    no: `Perfecto, gracias por su tiempo. No le escribo más. ¡Éxito con ${l.nombre}!`
  };
}

// ---------- Principal ----------
const key = process.env.GOOGLE_PLACES_API_KEY;
console.log(`Buscando ${elegidos.join(', ')} en ${PUEBLO || 'todo Puerto Rico'} (${key ? 'Google Places' : 'OpenStreetMap'})...`);
const crudos = key ? await buscarGoogle(key) : await buscarOSM();
const vistos = new Set();
const leads = crudos
  .filter(l => l.nombre && l.rubro && !l.web && !l.cadena && !l.cerrado && (l.tel || l.social))
  .filter(l => { const k = slug(l.nombre) + (l.tel || ''); if (vistos.has(k)) return false; vistos.add(k); return true; })
  .map(l => ({ ...l, puntos: puntuar(l), id: slug(l.nombre + ' ' + (l.pueblo || '')) || hash(l.nombre).slice(0, 8) }))
  .sort((a, b) => b.puntos - a.puntos || a.nombre.localeCompare(b.nombre));
console.log(`Encontrados: ${crudos.length} negocios. Sin página y con forma de contacto: ${leads.length}.`);

const fecha = new Date().toISOString().slice(0, 10);
const OUT = path.join(AQUI, 'salida', `${fecha}${PUEBLO ? '-' + slug(PUEBLO) : ''}`);
fs.mkdirSync(path.join(OUT, 'demos'), { recursive: true });
// Mezcla rubros (turnándose) para no quedarse con 30 restaurantes
const top = mezclar(elegidos.map(r => leads.filter(l => l.rubro === r)), MAX);
for (const l of leads) Object.assign(l, mensajes(l));
for (const l of top) {
  l.verificar = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.nombre + ' ' + (l.pueblo || '') + ' Puerto Rico')}`;
  fs.writeFileSync(path.join(OUT, 'demos', l.id + '.html'), demo(l));
}

// CSV (abre en Excel, con acentos bien)
const col = ['puntos', 'nombre', 'rubro', 'pueblo', 'tel', 'social', 'direccion', 'verificar', 'fuente', 'msg1', 'msg2'];
const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
fs.writeFileSync(path.join(OUT, 'leads.csv'), '﻿' + [col.join(','), ...leads.map(l => col.map(c => csvCell(c === 'tel' && l.tel ? bonito(l.tel) : l[c])).join(','))].join('\r\n'));

// Fotos del demo en tamaño celular, para mandarlas por DM
if (FOTOS && top.length) {
  fs.mkdirSync(path.join(OUT, 'fotos'), { recursive: true });
  const { chromium } = await import('playwright-core');
  const b = await chromium.launch({ channel: 'msedge' });
  const p = await b.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2 });
  for (const l of top) {
    await p.goto('file:///' + path.join(OUT, 'demos', l.id + '.html').replace(/\\/g, '/'));
    await p.waitForLoadState('networkidle').catch(() => {});
    await p.screenshot({ path: path.join(OUT, 'fotos', l.id + '.png') });
    process.stdout.write('.');
  }
  await b.close(); console.log(' fotos listas');
}

// Panel para trabajar los leads
const datos = JSON.stringify(top.map(l => ({ id: l.id, n: l.nombre, r: RUBROS[l.rubro].etiqueta, pu: l.pueblo, t: l.tel, s: l.social, v: l.verificar, m1: l.msg1, m2: l.msg2, pr: l.precio, no: l.no, p: l.puntos, f: FOTOS }))).replace(/</g, '\\u003c');
fs.writeFileSync(path.join(OUT, 'panel.html'), fs.readFileSync(path.join(AQUI, 'panel-plantilla.html'), 'utf8').replace('/*DATOS*/[]', () => datos).replace('{{TITULO}}', `${top.length} prospectos · ${PUEBLO || 'Puerto Rico'} · ${fecha}`));
console.log(`\nListo. Abre: ${path.join(OUT, 'panel.html')}`);
console.log(`Lista completa (${leads.length}) en: ${path.join(OUT, 'leads.csv')}`);
if (args.abrir && process.platform === 'win32') (await import('node:child_process')).exec(`start "" "${path.join(OUT, 'panel.html')}"`);
