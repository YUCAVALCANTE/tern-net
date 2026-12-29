// Balanceador: algoritmo, checagem de saúde, saída de um servidor sem cortar conversas e novas tentativas. Simulação por eventos.
import { linhas, erro, desconhecido, num, rng } from './base.js';

const seg = s => { const m = String(s ?? '').match(/^(\d+(?:\.\d+)?)(ms|s)$/); return m ? +m[1] * (m[2] === 's' ? 1000 : 1) : null; };
export const ALGOS = ['round-robin', 'least-connections', 'source-hash', 'consistent-hash'];
export function lerBalanco(texto) {
  const c = { modo: 'http', algo: 'round-robin', saude: null, dreno: 0, repete: 'off', xff: false, pesos: {} }, erros = [];
  for (const l of linhas(texto)) {
    const [k, v] = l.p, p = l.p;
    if (k === 'mode' && ['tcp', 'http'].includes(v)) c.modo = v;
    else if (k === 'algorithm') { if (!ALGOS.includes(v)) erros.push(erro(l.n, `os algoritmos daqui são: ${ALGOS.join(', ')}.`, `the algorithms here are: ${ALGOS.join(', ')}.`)); else c.algo = v; }
    else if (k === 'check') { // check /healthz every 2s fall 3 rise 2
      const g = n => p[p.indexOf(n) + 1], tem = n => p.includes(n), cada = seg(g('every')), fall = tem('fall') ? num(g('fall'), 1, 10) : 3, rise = tem('rise') ? num(g('rise'), 1, 10) : 2;
      if (!(v === 'tcp' || v?.startsWith('/')) || !tem('every') || !cada || cada < 500 || !fall || !rise) erros.push(erro(l.n, 'o formato é: check /healthz every 2s fall 3 rise 2 (ou check tcp every 2s). O intervalo mínimo é 500ms.', 'the format is: check /healthz every 2s fall 3 rise 2 (or check tcp every 2s). The minimum interval is 500ms.'));
      else c.saude = { alvo: v, cada, fall, rise };
    } else if (k === 'drain') { const s = seg(v); if (s == null) erros.push(erro(l.n, 'o formato é: drain 30s', 'the format is: drain 30s')); else c.dreno = s; }
    else if (k === 'retry') { if (!['off', 'idempotent', 'all'].includes(v)) erros.push(erro(l.n, 'retry aceita off, idempotent ou all.', 'retry takes off, idempotent or all.')); else c.repete = v; }
    else if (k === 'forwarded-for') c.xff = v === 'on';
    else if (k === 'weight') { const w = num(p[2], 0, 256); if (!v || w == null) erros.push(erro(l.n, 'o formato é: weight nome 3', 'the format is: weight name 3')); else c.pesos[v] = w; }
    else erros.push(desconhecido(l, ['mode', 'algorithm', 'check', 'drain', 'retry', 'forwarded-for', 'weight']));
  }
  return { c, erros };
}
export const h32 = s => { let h = 2166136261; for (const x of String(s)) h = Math.imul(h ^ x.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; };
export function escolherHash(algo, chave, vivos, pesos = {}) {
  if (algo === 'source-hash') return vivos[h32(chave) % vivos.length];
  const anel = vivos.flatMap(s => Array.from({ length: 100 * (pesos[s] ?? 1) }, (_, i) => [h32(`${s}#${i}`), s])).sort((a, b) => a[0] - b[0]), h = h32(chave);
  return (anel.find(([x]) => x >= h) || anel[0])[1];
}
// srv: [{ nome, vel (fator de demora), morre, volta, doente (responde a / mas a aplicação falha), sai (retirada para atualizar) }]
// pedidos: gerados com semente; { n, porSeg, dur (ms), longos (fração com durLonga), posts (fração) }
export function rodarBalanco(c, srv, { n = 2000, porSeg = 50, dur = 100, longos = 0, durLonga = 0, posts = 0.2, clientes = 200, semente = 1 }) {
  const r = rng(semente), E = srv.map(s => ({ ...s, ok: true, falhas: 0, certos: 0, conex: [], total: 0, pico: 0 })), log = [], rot = { i: 0, cw: {} };
  const morto = (s, t) => s.morre != null && t >= s.morre && (s.volta == null || t < s.volta), adoece = (s, t) => s.doente != null && t >= s.doente && (s.cura == null || t < s.cura);
  let prox = c.saude ? c.saude.cada : Infinity, t = 0, erros = 0, cortados = 0, dobrados = 0; const lat = [];
  const escolhe = (cli, tt, fora = []) => {
    const v = E.filter(s => s.ok && !(s.sai != null && tt >= s.sai) && !fora.includes(s) && (c.pesos[s.nome] ?? 1) > 0); if (!v.length) return null;
    if (c.algo === 'round-robin') { let tot = 0, m = null; for (const s of v) { const w = c.pesos[s.nome] ?? 1; tot += w; rot.cw[s.nome] = (rot.cw[s.nome] || 0) + w; if (!m || rot.cw[s.nome] > rot.cw[m.nome]) m = s; } rot.cw[m.nome] -= tot; return m; }
    if (c.algo === 'least-connections') return v.reduce((a, b) => (b.conex.length / (c.pesos[b.nome] ?? 1) < a.conex.length / (c.pesos[a.nome] ?? 1) ? b : a));
    const nome = escolherHash(c.algo, cli, v.map(s => s.nome), c.pesos); return v.find(s => s.nome === nome);
  };
  for (let k = 0; k < n; k++) {
    t += -Math.log(1 - r()) * 1000 / porSeg;
    while (prox <= t) { for (const s of E) { const bom = !morto(s, prox) && !(c.saude.alvo !== 'tcp' && c.saude.alvo !== '/' && adoece(s, prox)); if (bom) { s.certos++; s.falhas = 0; if (!s.ok && s.certos >= c.saude.rise) s.ok = true; } else { s.falhas++; s.certos = 0; if (s.falhas >= c.saude.fall) s.ok = false; } } prox += c.saude.cada; }
    for (const s of E) s.conex = s.conex.filter(f => f > t);
    const cli = `10.0.${Math.floor(r() * 4)}.${Math.floor(r() * clientes)}`, post = r() < posts, longo = r() < longos;
    let s = escolhe(cli, t), feito = false; const tent = [];
    while (s && !feito) {
      tent.push(s); const d = (longo ? durLonga : dur) * (s.vel || 1) * (0.6 + 0.8 * r());
      if (morto(s, t) || adoece(s, t)) { const pode = c.repete === 'all' || (c.repete === 'idempotent' && !post); if (post && adoece(s, t) && c.repete === 'all') dobrados++; if (!pode || tent.length > 2 || c.modo === 'tcp') break; s = escolhe(cli, t, tent); continue; }
      const f = t + d; s.conex.push(f); s.total++; s.pico = Math.max(s.pico, s.conex.length); feito = true;
      if (s.sai != null && t < s.sai && f > s.sai + c.dreno) cortados++; // servidor retirado com conversa aberta
      else if (s.morre != null && t < s.morre && f > s.morre) cortados++;
      lat.push(d);
    }
    if (!feito) { erros++; log.push(t); }
  }
  lat.sort((a, b) => a - b);
  return { n, erros, cortados, dobrados, total: Object.fromEntries(E.map(s => [s.nome, s.total])), pico: Object.fromEntries(E.map(s => [s.nome, s.pico])), ultimoErro: log.at(-1) ?? null, fim: t };
}
