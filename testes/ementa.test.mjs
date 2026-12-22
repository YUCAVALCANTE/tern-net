// Confere a ementa, os textos bilíngues e o roteamento do mapa.
// Rode com: node --test testes/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MUNDOS, ATOS, CICLO, PERSONAGENS } from '../js/ementa.js';
import { UI } from '../js/i18n.js';
import { rota, chave, ENLACES } from '../js/mapa.js';

function bilingue(v, onde) {
  assert.ok(v && typeof v === 'object', `${onde}: esperado { pt, en }`);
  for (const l of ['pt', 'en']) {
    const x = v[l];
    const vazio = Array.isArray(x) ? x.length === 0 || x.some((s) => !String(s).trim()) : !String(x ?? '').trim();
    assert.ok(!vazio, `${onde}.${l} vazio`);
  }
  if (Array.isArray(v.pt)) assert.equal(v.pt.length, v.en.length, `${onde}: listas pt/en com tamanhos diferentes`);
}

test('dez mundos, na ordem do GDD, sem ids repetidos', () => {
  assert.equal(MUNDOS.length, 10);
  assert.deepEqual(MUNDOS.map((m) => m.nome), ['Nodes', 'Layers', 'Address', 'Names', 'Routes', 'Transport', 'Web', 'Traffic', 'Balance', 'Network']);
  assert.deepEqual(MUNDOS.map((m) => m.n), ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10']);
  assert.equal(new Set(MUNDOS.map((m) => m.id)).size, 10);
});

test('todo texto da ementa existe em português e inglês', () => {
  for (const m of MUNDOS) for (const k of ['competencia', 'missao', 'evidencia', 'temas']) bilingue(m[k], `${m.nome}.${k}`);
  ATOS.forEach((a) => { bilingue(a.nome, `ato ${a.n}.nome`); bilingue(a.texto, `ato ${a.n}.texto`); });
  CICLO.forEach((c, i) => bilingue(c, `ciclo ${i + 1}`));
  PERSONAGENS.forEach((p) => bilingue(p.papel, `${p.nome}.papel`));
});

test('quatro atos e todo mundo pertence a um deles', () => {
  assert.deepEqual(ATOS.map((a) => a.n), [1, 2, 3, 4]);
  for (const m of MUNDOS) assert.ok([1, 2, 3, 4].includes(m.ato), m.nome);
  for (const a of ATOS) assert.ok(MUNDOS.some((m) => m.ato === a.n), `ato ${a.n} sem mundos`);
});

test('textos da interface têm as mesmas chaves nos dois idiomas', () => {
  assert.deepEqual(Object.keys(UI.pt).sort(), Object.keys(UI.en).sort());
  for (const l of ['pt', 'en']) for (const [k, v] of Object.entries(UI[l])) assert.ok(String(v).trim(), `UI.${l}.${k} vazio`);
});

test('chaves data-t da ementa existem no dicionário', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../ementa/index.html', import.meta.url), 'utf8');
  const chaves = [...html.matchAll(/data-t(?:-aria)?="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(chaves.length > 20);
  for (const k of chaves) assert.ok(k in UI.pt, `chave ${k} sem texto`);
});

test('rota escolhe o menor número de saltos', () => {
  const r = rota(0, 7);
  assert.equal(r[0], 0); assert.equal(r.at(-1), 7);
  for (let i = 1; i < r.length; i++) assert.ok(ENLACES.some(([a, b]) => chave(a, b) === chave(r[i - 1], r[i])));
  assert.equal(rota(0, 1).length, 2);
});

test('rota desvia de enlaces fora do ar e avisa quando não há caminho', () => {
  const fora = new Set([chave(0, 1)]);
  const r = rota(0, 1, fora);
  assert.ok(r.length > 2, 'deveria dar a volta');
  assert.equal(rota(0, 1, new Set([chave(0, 1), chave(0, 2)])), null);
});

test('o arquipélago é conectado: toda ilha alcança todas', () => {
  for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) assert.ok(rota(a, b), `${a} → ${b}`);
});
