// TCP por dentro. Dois modelos: a transferência longa, rodada por rodada (uma rodada = um RTT), e a conversa curta,
// pacote por pacote, que vira captura. Controle de congestionamento: Reno (RFC 5681) e CUBIC (RFC 9438), sem SACK.
import { linhas, erro, desconhecido, num } from './base.js';

export const bdp = (mbps, rttMs) => mbps * 1e6 * (rttMs / 1000) / 8; // bytes "em voo" para encher o enlace
export const vazaoJanela = (bytes, rttMs) => bytes * 8 / (rttMs / 1000) / 1e6; // Mb/s
export const mathis = (mss, rttMs, p) => (mss * 8 / (rttMs / 1000)) * Math.sqrt(3 / (2 * p)) / 1e6; // Reno com perda p

export function lerTcp(texto) {
  const c = { escala: false, buffer: 65536, iw: 10, cc: 'cubic' }, erros = [];
  for (const l of linhas(texto)) {
    const [k, v] = l.p;
    if (k === 'window-scaling' && ['on', 'off'].includes(v)) c.escala = v === 'on';
    else if (k === 'receive-buffer') { const b = num(v, 1024, 1073741824); if (!b) erros.push(erro(l.n, 'o buffer é um número inteiro de bytes, de 1024 a 1073741824, sem ponto nem unidade.', 'the buffer is a whole number of bytes, from 1024 to 1073741824, no separators or unit.')); else c.buffer = b; }
    else if (k === 'initial-window') { const b = num(v, 1, 100); if (!b) erros.push(erro(l.n, 'a janela inicial vai de 1 a 100 segmentos.', 'the initial window goes from 1 to 100 segments.')); else c.iw = b; }
    else if (k === 'congestion') { if (!['reno', 'cubic'].includes(v)) erros.push(erro(l.n, 'aqui valem reno e cubic.', 'reno and cubic work here.')); else c.cc = v; }
    else if (k === 'window-scaling') erros.push(erro(l.n, 'window-scaling é on ou off.', 'window-scaling is on or off.'));
    else erros.push(desconhecido(l, ['window-scaling', 'receive-buffer', 'initial-window', 'congestion']));
  }
  return { c, erros };
}

// Transferência longa. fila = pacotes que o roteador guarda no gargalo; cadaPerda = perde 1 a cada N segmentos
export function transferir({ mbps, rtt, bytes, mss = 1460, fila = 100, cadaPerda = 0, cfg }) {
  const janela = Math.min(cfg.buffer, cfg.escala ? 2 ** 30 : 65535), rw = Math.max(1, Math.floor(janela / mss)), pipe = mbps * 1e6 * rtt / 1000 / 8 / mss;
  let cwnd = cfg.iw, ss = Infinity, falta = Math.ceil(bytes / mss), t = 0, cont = 0, wmax = 0, desde = 0, picoFila = 0;
  const serie = [];
  for (let k = 0; falta > 0 && k < 200000; k++) {
    const w = Math.max(1, Math.min(Math.floor(cwnd), rw)), env = Math.min(w, falta), dur = Math.max(rtt, env / pipe * rtt) / 1000, sobra = Math.max(0, w - pipe);
    picoFila = Math.max(picoFila, Math.min(sobra, fila));
    let perdeu = sobra > fila;
    cont += env;
    if (cadaPerda && cont >= cadaPerda) { cont -= cadaPerda; perdeu = true; }
    t += dur; falta -= env;
    if (k < 4000) serie.push({ t, w, mbps: env * mss * 8 / dur / 1e6 });
    if (perdeu) { wmax = w; ss = Math.max(2, w * (cfg.cc === 'cubic' ? 0.7 : 0.5)); cwnd = ss; desde = t; }
    else if (cwnd < ss) cwnd = Math.min(cwnd * 2, Math.max(ss, cwnd));
    else if (cfg.cc === 'cubic') { const K = Math.cbrt(wmax * 0.3 / 0.4), x = t - desde + rtt / 1000; cwnd = Math.max(cwnd + 0.53, 0.4 * (x - K) ** 3 + wmax); }
    else cwnd += 1;
    if (cwnd > rw * 2) cwnd = rw * 2;
  }
  return { t, mbps: bytes * 8 / t / 1e6, serie, janela, picoFila };
}

// ---------- conversa pacote por pacote ----------
// perdas: números de envio de dados (1 = primeiro segmento enviado) que somem no caminho; ponto = 'cliente' ou 'servidor' (onde se captura)
export function conversa({ cli = '10.0.20.15', srv = '203.0.113.10', porta = 443, sport = 51000, segs = 10, mss = 1460, rtt = 40, iw = 4, perdas = [], ponto = 'cliente', pedido = 420, t0 = 0, isnC = 1000, isnS = 5000, fim = 'fin', janela = 64240, tipo = 'normal' }) {
  const P = [], m = rtt / 2, cap = (tEnv, deCli, chega, x) => { const t = (deCli === (ponto === 'cliente')) ? tEnv : tEnv + m; if ((deCli !== (ponto === 'cliente')) && !chega) return; P.push({ t: t0 + t, src: deCli ? cli : srv, dst: deCli ? srv : cli, sport: deCli ? sport : porta, dport: deCli ? porta : sport, proto: 'tcp', win: janela, len: 0, ...x }); };
  const syn = (t, chega) => cap(t, true, chega, { f: 'S', seq: isnC, ack: 0, mss });
  if (tipo === 'muda') { [0, 1000, 3000, 7000].forEach(t => syn(t, false)); return P; } // SYN repetido com espera dobrada (RFC 6298)
  if (tipo === 'recusada') { syn(0, true); cap(m, false, true, { f: 'RA', seq: 0, ack: isnC + 1, win: 0 }); return P.sort((a, b) => a.t - b.t); }
  syn(0, true); cap(m, false, true, { f: 'SA', seq: isnS, ack: isnC + 1, mss }); cap(rtt, true, true, { f: 'A', seq: isnC + 1, ack: isnS + 1 });
  cap(rtt + 1, true, true, { f: 'PA', seq: isnC + 1, ack: isnS + 1, len: pedido });
  const c1 = isnC + 1 + pedido, s1 = isnS + 1;
  // eventos: chegada de dado no cliente, chegada de ACK no servidor, estouro do temporizador
  let ev = [], n = 0, cwnd = iw, ss = 64, base = 0, prox = 0, dup = 0, recup = -1, rto = Math.max(1000, 3 * rtt), rtoId = 0, fimT = 0;
  const por = (t, k, x) => { ev.push({ t, k, ...x }); ev.sort((a, b) => a.t - b.t); };
  const recebidos = new Set(); let espera = 0;
  const arma = t => { const id = ++rtoId; por(t + rto, 'rto', { id }); };
  const manda = (t, i) => { n++; const some = perdas.includes(n); cap(t, false, !some, { f: i === segs - 1 ? 'PA' : 'A', seq: s1 + i * mss, ack: c1, len: mss, some }); if (!some) por(t + m, 'dado', { i }); };
  const enche = t => { let q = 0; while (prox < segs && prox - base < Math.floor(cwnd)) { manda(t + 0.1 * q++, prox); prox++; } };
  let t = rtt + 1 + m + 2; enche(t); arma(t);
  for (let g = 0; ev.length && g < 3000; g++) {
    const e = ev.shift(); t = e.t;
    if (e.k === 'dado') {
      recebidos.add(e.i); while (recebidos.has(espera)) espera++;
      cap(t + 0.05, true, true, { f: 'A', seq: c1, ack: s1 + espera * mss }); por(t + 0.05 + m, 'ack', { a: espera });
    } else if (e.k === 'ack') {
      if (e.a > base) {
        const novos = e.a - base; base = e.a; dup = 0; rto = Math.max(1000, 3 * rtt);
        if (recup >= 0 && base < recup) manda(t, base); // ACK parcial (NewReno, RFC 6582)
        else { if (recup >= 0) { recup = -1; cwnd = ss; } else cwnd += cwnd < ss ? novos : novos / cwnd; }
        if (base >= segs) { rtoId++; fimT = t; break; }
        enche(t); arma(t);
      } else if (base < segs) { dup++; if (dup === 3 && recup < 0) { ss = Math.max(2, (prox - base) / 2); cwnd = ss; recup = prox; manda(t, base); arma(t); } }
    } else if (e.id === rtoId && base < segs) { ss = Math.max(2, (prox - base) / 2); cwnd = 1; recup = prox; dup = 0; rto *= 2; manda(t, base); arma(t); }
  }
  const f = s1 + segs * mss;
  if (fim === 'fin') { cap(fimT + 1, false, true, { f: 'FA', seq: f, ack: c1 }); cap(fimT + 1 + m, true, true, { f: 'FA', seq: c1, ack: f + 1 }); cap(fimT + 1 + rtt, false, true, { f: 'A', seq: f + 1, ack: c1 + 1 }); }
  if (fim === 'rst') cap(fimT + 1, false, true, { f: 'RA', seq: f, ack: c1, win: 0 });
  return P.sort((a, b) => a.t - b.t);
}
// Marca o que o Wireshark deduz da captura: retransmissão (dado abaixo do próximo número esperado) e ACK duplicado
export function analisar(P) {
  const lado = {};
  return P.map((p, i) => {
    const q = { ...p, n: i + 1, tam: p.len + (p.proto === 'tcp' ? 54 : 42) };
    if (p.proto !== 'tcp') return q;
    const k = `${p.src}:${p.sport}>${p.dst}:${p.dport}`, e = (lado[k] ||= { prox: null, ack: null, dup: 0 });
    const ocupa = p.len + (/[SF]/.test(p.f) ? 1 : 0);
    if (ocupa && e.prox != null && p.seq < e.prox) q.retrans = true;
    if (ocupa) e.prox = Math.max(e.prox ?? 0, p.seq + ocupa);
    if (!ocupa && p.f === 'A' && e.ack === p.ack) { const volta = lado[`${p.dst}:${p.dport}>${p.src}:${p.sport}`]; if (volta && volta.prox > p.ack) q.dup = ++e.dup; } else e.dup = 0;
    if (/A/.test(p.f)) e.ack = p.ack;
    return q;
  });
}
