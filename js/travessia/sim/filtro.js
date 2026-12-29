// Filtro de captura na sintaxe de exibição do Wireshark (um subconjunto): campos, comparações, &&, ||, !, parênteses e "in {}".
import { M } from './base.js';
import { lerIp, lerPrefixo, contem } from './ip.js';

const fl = c => p => (p.proto === 'tcp' ? [p.f.includes(c) ? 1 : 0] : []);
const tcp = f => p => (p.proto === 'tcp' ? f(p) : []), udp = f => p => (p.proto === 'udp' ? f(p) : []);
export const CAMPOS = {
  'ip.src': p => [p.src], 'ip.dst': p => [p.dst], 'ip.addr': p => [p.src, p.dst],
  'tcp.port': tcp(p => [p.sport, p.dport]), 'tcp.srcport': tcp(p => [p.sport]), 'tcp.dstport': tcp(p => [p.dport]),
  'udp.port': udp(p => [p.sport, p.dport]), 'udp.srcport': udp(p => [p.sport]), 'udp.dstport': udp(p => [p.dport]),
  'tcp.flags.syn': fl('S'), 'tcp.flags.ack': fl('A'), 'tcp.flags.fin': fl('F'), 'tcp.flags.reset': fl('R'), 'tcp.flags.push': fl('P'),
  'tcp.flags': tcp(p => [[...p.f].reduce((a, c) => a | { F: 1, S: 2, R: 4, P: 8, A: 16 }[c], 0)]),
  'tcp.connection.syn': p => (p.f === 'S' ? [1] : []), 'tcp.connection.rst': p => (p.f?.includes('R') ? [1] : []),
  'tcp.len': tcp(p => [p.len]), 'tcp.seq': tcp(p => [p.seq]), 'tcp.ack': tcp(p => [p.ack]), 'tcp.window_size': tcp(p => [p.win]),
  'frame.len': p => [p.tam], 'frame.number': p => [p.n], 'frame.time_relative': p => [p.t / 1000],
  'tcp.analysis.retransmission': p => (p.retrans ? [1] : []), 'tcp.analysis.duplicate_ack': p => (p.dup ? [1] : []),
  'dns.flags.rcode': p => (p.rcode != null ? [p.rcode] : []), 'dns.qry.name': p => (p.nome ? [p.nome] : []), 'icmp.type': p => (p.proto === 'icmp' ? [p.tipo] : []), 'icmp.code': p => (p.proto === 'icmp' ? [p.cod] : []),
  tcp: tcp(() => [1]), udp: udp(() => [1]), icmp: p => (p.proto === 'icmp' ? [1] : []), dns: p => (p.nome ? [1] : []), ip: () => [1],
};
const falha = (pt, en) => { throw Object.assign(new Error(pt), { msg: M(pt, en) }); };
function fichas(txt) {
  const l = [], re = /\s*(?:(&&|\|\||==|!=|>=|<=|[<>!(){},])|("[^"]*")|([\w.:/-]+))/y;
  let i = 0;
  while (i < txt.length) { if (/^\s*$/.test(txt.slice(i))) break; re.lastIndex = i; const m = re.exec(txt); if (!m) falha(`Não entendi “${txt.slice(i).trim()[0]}”. Um “=” sozinho não compara: use “==”.`, `I don't understand “${txt.slice(i).trim()[0]}”. A single “=” does not compare: use “==”.`); l.push(m[1] || m[2] || m[3]); i = re.lastIndex; }
  return l.map(x => ({ and: '&&', or: '||', not: '!', eq: '==', ne: '!=', gt: '>', lt: '<', ge: '>=', le: '<=' }[x] || x));
}
function valor(v) {
  if (v == null) falha('Falta o valor depois da comparação.', 'The value after the comparison is missing.');
  if (/^".*"$/.test(v)) return { s: v.slice(1, -1) };
  if (/^0x[0-9a-f]+$/i.test(v)) return { n: parseInt(v, 16) };
  if (/^\d+(\.\d+)?$/.test(v)) return { n: +v };
  if (/^(true|false)$/i.test(v)) return { n: /true/i.test(v) ? 1 : 0 };
  if (lerPrefixo(v)) return { p: lerPrefixo(v) };
  if (lerIp(v)) return { ip: v };
  return { s: v };
}
const cmp = (a, op, v) => {
  if (v.p) { const ip = lerIp(a); const d = !!ip && contem(v.p, ip); return op === '==' ? d : !d; }
  const b = v.ip ?? v.s ?? v.n;
  switch (op) { case '==': return a === b; case '!=': return a !== b; case '>': return a > b; case '<': return a < b; case '>=': return a >= b; default: return a <= b; }
};
export function compilar(txt) {
  const f = fichas(String(txt).trim()); let i = 0;
  if (!f.length) falha('Escreva um filtro.', 'Write a filter.');
  const ou = () => { let a = e_(); while (f[i] === '||') { i++; const b = e_(), x = a; a = p => x(p) || b(p); } return a; };
  const e_ = () => { let a = um_(); while (f[i] === '&&') { i++; const b = um_(), x = a; a = p => x(p) && b(p); } return a; };
  const um_ = () => {
    if (f[i] === '!') { i++; const a = um_(); return p => !a(p); }
    if (f[i] === '(') { i++; const a = ou(); if (f[i] !== ')') falha('Falta fechar um parêntese.', 'A closing parenthesis is missing.'); i++; return a; }
    const c = f[i++];
    if (c == null) falha('O filtro terminou no meio.', 'The filter ended halfway.');
    if (!Object.hasOwn(CAMPOS, c)) falha(`Não existe o campo “${c}”. Alguns que existem: ip.addr, tcp.port, tcp.flags.syn, tcp.analysis.retransmission.`, `There is no field “${c}”. Some that exist: ip.addr, tcp.port, tcp.flags.syn, tcp.analysis.retransmission.`);
    const g = CAMPOS[c], op = f[i];
    if (op === 'in') { i++; if (f[i++] !== '{') falha('Depois de “in” vem uma lista entre chaves, como {80, 443}.', 'After “in” comes a list in braces, such as {80, 443}.'); const vs = []; while (f[i] !== '}') { if (i >= f.length) falha('Falta fechar a chave.', 'A closing brace is missing.'); if (f[i] !== ',') vs.push(valor(f[i])); i++; } i++; return p => g(p).some(a => vs.some(v => cmp(a, '==', v))); }
    if (['==', '!=', '>', '<', '>=', '<='].includes(op)) {
      i++; const v = valor(f[i++]);
      if (/^ip\.(src|dst|addr)$/.test(c) && !v.ip && !v.p) falha(`${c} compara com um endereço IP.`, `${c} compares with an IP address.`);
      if (op === '!=') return p => { const a = g(p); return a.length > 0 && a.every(x => cmp(x, '!=', v)); }; // Wireshark 3.6 em diante: nenhum dos valores é igual
      return p => g(p).some(a => cmp(a, op, v));
    }
    return p => g(p).length > 0; // só o nome do campo: "existe neste pacote"
  };
  const r = ou();
  if (i < f.length) falha(`Sobrou “${f[i]}” no fim. Ligue as partes com && ou ||.`, `“${f[i]}” is left over. Join the parts with && or ||.`);
  return r;
}
export function filtrar(txt, P) { try { const f = compilar(txt); return { ok: true, linhas: P.filter(f).map(p => p.n) }; } catch (e) { if (!e.msg) throw e; return { ok: false, msg: e.msg }; } }
