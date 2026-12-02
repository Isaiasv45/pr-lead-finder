import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slug, telefono, bonito, horarioOSM, puntuar, mezclar } from '../lib.mjs';

test('slug strips accents and symbols', () => {
  assert.equal(slug('Café Coquí!'), 'cafe-coqui');
  assert.equal(slug('  Barbería  El Ñame #2 '), 'barberia-el-name-2');
});

test('telefono accepts Puerto Rico numbers in any format', () => {
  assert.equal(telefono('+1 787-555-0133'), '17875550133');
  assert.equal(telefono('(939) 555-0171'), '19395550171');
  assert.equal(telefono('7875550142; 7875550000'), '17875550142');
});

test('telefono rejects non-PR or invalid numbers', () => {
  assert.equal(telefono('+1 305 555 0100'), null);
  assert.equal(telefono('555-0100'), null);
  assert.equal(telefono(undefined), null);
});

test('bonito formats for display', () => {
  assert.equal(bonito('17875550142'), '(787) 555-0142');
});

test('horarioOSM parses day ranges, lists and closed days', () => {
  const h = horarioOSM('Mo-Fr 09:00-17:00; Sa 8:00-12:00; Su off');
  assert.deepEqual(h[1], ['09:00', '17:00']);
  assert.deepEqual(h[5], ['09:00', '17:00']);
  assert.deepEqual(h[6], ['08:00', '12:00']);
  assert.equal(h[0], null);
});

test('horarioOSM handles ranges that wrap past Sunday', () => {
  const h = horarioOSM('Fr-Mo 11:00-22:00');
  for (const d of [5, 6, 0, 1]) assert.deepEqual(h[d], ['11:00', '22:00']);
  for (const d of [2, 3, 4]) assert.equal(h[d], null);
});

test('horarioOSM returns null for formats it does not understand', () => {
  assert.equal(horarioOSM('24/7'), null);
  assert.equal(horarioOSM('Mo-Fr 09:00-12:00,13:00-17:00'), null);
  assert.equal(horarioOSM(''), null);
});

test('puntuar ranks reachable, complete listings higher', () => {
  assert.equal(puntuar({}), 0);
  assert.equal(puntuar({ tel: '1787', social: 'fb', horario: {}, direccion: 'x' }), 7);
  assert.ok(puntuar({ tel: '1', resenas: 50, rating: 4.8 }) > puntuar({ tel: '1' }));
});

test('mezclar round-robins categories and respects the limit', () => {
  const top = mezclar([['a1', 'a2', 'a3'], ['b1'], ['c1', 'c2']], 5);
  assert.deepEqual(top, ['a1', 'b1', 'c1', 'a2', 'c2']);
  assert.equal(mezclar([['a'], []], 10).length, 1);
});
