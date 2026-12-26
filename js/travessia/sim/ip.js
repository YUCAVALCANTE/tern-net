// Endereços IPv4 e IPv6 com BigInt: ler, escrever na forma canônica (RFC 5952) e comparar prefixos.
const BITS = { 4: 32, 6: 128 };
export function lerIp(txt) {
  const s = String(txt ?? '').trim().toLowerCase();
  if (s.includes(':')) return ler6(s);
  const p = s.split('.');
  if (p.length !== 4 || p.some(x => !/^\d{1,3}$/.test(x) || +x > 255 || (x.length > 1 && x[0] === '0'))) return null;
  return { f: 4, n: p.reduce((n, x) => n * 256n + BigInt(x), 0n) };
}
function ler6(s) {
  if ((s.match(/::/g) || []).length > 1 || /:::/.test(s) || !/^[0-9a-f:.]+$/.test(s)) return null;
  const v4 = s.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) { const q = lerIp(v4[2]); if (!q) return null; s = `${v4[1]}${(q.n >> 16n).toString(16)}:${(q.n & 0xffffn).toString(16)}`; }
  const [a, b] = s.split('::');
  const g = x => (x ? x.split(':') : []);
  const ini = g(a), fim = b === undefined ? [] : g(b);
  const falta = 8 - ini.length - fim.length;
  if (b === undefined ? falta !== 0 : falta < 1) return null;
  const todos = [...ini, ...Array(b === undefined ? 0 : falta).fill('0'), ...fim];
  if (todos.some(x => !/^[0-9a-f]{1,4}$/.test(x))) return null;
  return { f: 6, n: todos.reduce((n, x) => (n << 16n) + BigInt(parseInt(x, 16)), 0n) };
}
export function escrever({ f, n }) {
  if (f === 4) return [24n, 16n, 8n, 0n].map(k => (n >> k) & 255n).join('.');
  const g = Array.from({ length: 8 }, (_, i) => Number((n >> BigInt(112 - 16 * i)) & 0xffffn));
  let bi = -1, bt = 1; // a maior sequência de zeros (2 ou mais) vira ::
  for (let i = 0; i < 8; i++) { let j = i; while (j < 8 && g[j] === 0) j++; if (j - i > bt) { bi = i; bt = j - i; } i = Math.max(i, j - 1); }
  const h = l => l.map(x => x.toString(16)).join(':');
  return bi < 0 ? h(g) : `${h(g.slice(0, bi))}::${h(g.slice(bi + bt))}`;
}
export const expandir = ip => Array.from({ length: 8 }, (_, i) => ((ip.n >> BigInt(112 - 16 * i)) & 0xffffn).toString(16).padStart(4, '0')).join(':');
export const tamanho = (f, p) => 1n << BigInt(BITS[f] - p);
// "10.0.8.10/25" → { f, n: rede, p, ip: 10.0.8.10, limpo: se já era o endereço da rede }
export function lerPrefixo(txt) {
  const m = String(txt ?? '').trim().match(/^([^/]+)\/(\d{1,3})$/);
  if (!m) return null;
  const ip = lerIp(m[1]), p = +m[2];
  if (!ip || p > BITS[ip.f]) return null;
  const t = tamanho(ip.f, p), n = (ip.n / t) * t;
  return { f: ip.f, n, p, ip, limpo: n === ip.n };
}
export const txtPrefixo = q => `${escrever({ f: q.f, n: q.n })}/${q.p}`;
export const fim = q => ({ f: q.f, n: q.n + tamanho(q.f, q.p) - 1n });
export const contem = (q, ip) => q.f === ip.f && ip.n >= q.n && ip.n <= fim(q).n;
export const dentro = (a, b) => a.f === b.f && a.p >= b.p && contem(b, a); // a cabe em b
export const sobrepoe = (a, b) => dentro(a, b) || dentro(b, a);
export const igual = (a, b) => a && b && a.f === b.f && a.n === b.n && a.p === b.p;
export const mesmoIp = (a, b) => a && b && a.f === b.f && a.n === b.n;
// Aparelhos que cabem (IPv4): tira rede e broadcast; /31 vale 2 em enlace ponto a ponto (RFC 3021)
export const uteis = p => (p === 32 ? 1 : p === 31 ? 2 : 2 ** (32 - p) - 2);
export const PADRAO = { 4: lerPrefixo('0.0.0.0/0'), 6: lerPrefixo('::/0') };
const FAIXAS = [['privado', '10.0.0.0/8'], ['privado', '172.16.0.0/12'], ['privado', '192.168.0.0/16'], ['cgnat', '100.64.0.0/10'], ['enlace', '169.254.0.0/16'], ['loopback', '127.0.0.0/8'], ['multicast', '224.0.0.0/4'],
  ['enlace', 'fe80::/10'], ['ula', 'fc00::/7'], ['multicast', 'ff00::/8'], ['loopback', '::1/128'], ['documentacao', '2001:db8::/32'], ['global', '2000::/3']].map(([t, p]) => [t, lerPrefixo(p)]);
export const tipoIp = ip => FAIXAS.find(([, p]) => contem(p, ip))?.[0] || (ip.f === 4 ? 'publico' : 'reservado');
// Identificador de interface EUI-64 modificado (RFC 4291, apêndice A): ff:fe no meio e o bit U/L invertido
export function eui64(mac) {
  const b = mac.split(':').map(x => parseInt(x, 16));
  return [b[0] ^ 2, b[1], b[2], 0xff, 0xfe, b[3], b[4], b[5]].reduce((n, x) => (n << 8n) + BigInt(x), 0n);
}
