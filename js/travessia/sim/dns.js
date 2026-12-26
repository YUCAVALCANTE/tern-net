// DNS por dentro: zonas no formato mestre (RFC 1035, seção 5), resolução a partir da raiz seguindo delegações, cache com TTL,
// e a corrente do DNSSEC (RFC 4034): o DS do pai é o SHA-256 da chave do filho, calculado aqui de verdade.
import { M, linhas, erro, desconhecido, num } from './base.js';
import { lerIp } from './ip.js';

const TIPOS = ['A', 'AAAA', 'NS', 'CNAME', 'MX', 'TXT', 'SOA', 'DS', 'DNSKEY', 'CAA'];
const temPonto = n => n.endsWith('.');
export const absoluto = (n, origem) => (n === '@' ? origem : temPonto(n) ? n.toLowerCase() : `${n}.${origem === '.' ? '' : origem}`.toLowerCase());
const ttlDe = s => { const m = String(s).match(/^(\d+)([smhdw]?)$/i); return m ? +m[1] * ({ s: 1, m: 60, h: 3600, d: 86400, w: 604800 }[m[2].toLowerCase()] || 1) : null; };

export function lerZona(nome, texto) {
  const z = { nome, rr: [] }, erros = []; let padrao = 3600, origem = nome, ultimo = nome;
  for (const [i, bruta] of String(texto).split('\n').entries()) {
    const aspas = []; const t = bruta.replace(/"([^"]*)"/g, (_, x) => { aspas.push(x); return `\u0001${aspas.length - 1}`; }).replace(/;.*$/, '');
    if (!t.trim()) continue;
    const p = t.trim().split(/\s+/), n = i + 1;
    if (p[0] === '$TTL') { padrao = ttlDe(p[1]); if (padrao == null) { erros.push(erro(n, '$TTL pede um tempo em segundos, como 3600.', '$TTL needs a time in seconds, such as 3600.')); padrao = 3600; } continue; }
    if (p[0] === '$ORIGIN') { origem = p[1]; continue; }
    let dono = ultimo;
    if (!/^\s/.test(t)) dono = absoluto(p.shift(), origem);
    let ttl = padrao;
    while (p.length && (ttlDe(p[0]) != null || /^IN$/i.test(p[0]))) { if (!/^IN$/i.test(p[0])) ttl = ttlDe(p[0]); p.shift(); }
    const tipo = (p.shift() || '').toUpperCase();
    if (!TIPOS.includes(tipo)) { erros.push(erro(n, `não achei o tipo do registro (A, AAAA, NS, CNAME, MX, TXT…) nesta linha.`, `I could not find the record type (A, AAAA, NS, CNAME, MX, TXT…) on this line.`)); continue; }
    ultimo = dono;
    const v = p.map(x => x.replace(/\u0001(\d+)/, (_, k) => aspas[+k]));
    let d;
    if (tipo === 'A' || tipo === 'AAAA') { const ip = lerIp(v[0]); if (!ip || ip.f !== (tipo === 'A' ? 4 : 6)) { erros.push(erro(n, `${tipo} guarda um endereço IPv${tipo === 'A' ? 4 : 6}, não “${v[0] ?? ''}”.`, `${tipo} holds an IPv${tipo === 'A' ? 4 : 6} address, not “${v[0] ?? ''}”.`)); continue; } d = v[0]; }
    else if (['NS', 'CNAME'].includes(tipo)) { if (!v[0] || lerIp(v[0])) { erros.push(erro(n, `${tipo} aponta para um nome, nunca para um endereço IP.`, `${tipo} points to a name, never to an IP address.`)); continue; } d = absoluto(v[0], origem); }
    else if (tipo === 'MX') { if (num(v[0], 0, 65535) == null || !v[1] || lerIp(v[1])) { erros.push(erro(n, 'MX pede uma prioridade e um nome: MX 10 correio.exemplo.', 'MX needs a priority and a name: MX 10 mail.example.')); continue; } d = { pri: +v[0], alvo: absoluto(v[1], origem) }; }
    else if (tipo === 'DS') d = { tag: +v[0], alg: +v[1], dig: +v[2], hash: v.slice(3).join('').toUpperCase() };
    else if (tipo === 'DNSKEY') d = { flags: +v[0], prot: +v[1], alg: +v[2], chave: v.slice(3).join('') };
    else if (tipo === 'SOA') d = { min: ttlDe(v[6]) ?? 300 };
    else d = v.join(' ');
    z.rr.push({ nome: dono, ttl, tipo, d, n });
  }
  for (const c of z.rr.filter(r => r.tipo === 'CNAME')) if (z.rr.some(r => r !== c && r.nome === c.nome)) erros.push(erro(c.n, `${c.nome} já tem outro registro. Um nome com CNAME não pode ter mais nada (RFC 1034, 3.6.2), e por isso a raiz da zona, que tem SOA e NS, nunca recebe CNAME.`, `${c.nome} already has another record. A name with a CNAME cannot hold anything else (RFC 1034, 3.6.2), which is why the zone apex, with its SOA and NS, never takes a CNAME.`));
  return { zona: z, erros };
}

// mundo: { zonas: {nome: zona}, serve: {ip: [nomes de zona]}, raiz: ['ip'], fora: Set de ips }
export class Resolvedor {
  constructor(mundo) { this.m = mundo; this.cache = new Map(); }
  servidor(ip, nome, tipo) { // o que um servidor autoritativo responde
    if (this.m.fora?.has(ip) || !this.m.serve[ip]) return { mudo: true };
    const zs = this.m.serve[ip].filter(z => nome === z || nome.endsWith(z === '.' ? '.' : `.${z}`)).sort((a, b) => b.length - a.length);
    if (!zs.length) return { rcode: 'REFUSED' };
    const z = this.m.zonas[zs[0]], rr = z.rr;
    // delegação: o corte mais perto do topo entre a zona e o nome
    const partes = nome.slice(0, nome.length - (z.nome === '.' ? 1 : z.nome.length)).split('.').filter(Boolean);
    let corte = z.nome === '.' ? '' : z.nome;
    for (let i = partes.length - 1; i >= 0; i--) {
      corte = `${partes[i]}.${corte}`;
      const ns = rr.filter(r => r.nome === corte && r.tipo === 'NS');
      if (ns.length && corte !== z.nome && !(tipo === 'DS' && corte === nome)) return { delega: corte, ns, cola: rr.filter(r => ns.some(q => q.d === r.nome) && ['A', 'AAAA'].includes(r.tipo)), ds: rr.filter(r => r.nome === corte && r.tipo === 'DS'), zona: z.nome };
    }
    const doNome = rr.filter(r => r.nome === nome), ok = doNome.filter(r => r.tipo === tipo), cn = doNome.find(r => r.tipo === 'CNAME');
    if (ok.length) return { aa: true, rr: ok, zona: z.nome };
    if (cn) return { aa: true, rr: [cn], cname: cn.d, zona: z.nome };
    const soa = rr.find(r => r.tipo === 'SOA');
    return { aa: true, rr: [], neg: soa?.d.min ?? 300, zona: z.nome, rcode: doNome.length || rr.some(r => r.nome.endsWith(`.${nome}`)) ? 'NOERROR' : 'NXDOMAIN' };
  }
  resolver(nome, tipo, agora = 0, prof = 0) {
    nome = temPonto(nome) ? nome : `${nome}.`;
    const k = `${nome}|${tipo}`, g = this.cache.get(k);
    if (g && g.ate > agora) return { ...g.r, cache: true, ttl: g.ate - agora, passos: [] };
    if (prof > 8) return { rcode: 'SERVFAIL', rr: [], passos: [], motivo: M('a resolução deu voltas sem chegar a um servidor', 'resolution went round in circles without reaching a server') };
    let ips = this.m.raiz.slice(), passos = [], zona = '.', motivo = null;
    for (let i = 0; i < 12; i++) {
      let r = null, usado = null;
      for (const ip of ips) { const q = this.servidor(ip, nome, tipo); passos.push({ ip, zona, q }); if (!q.mudo && q.rcode !== 'REFUSED') { r = q; usado = ip; break; } }
      if (!r) return { rcode: 'SERVFAIL', rr: [], passos, motivo: motivo || M(`nenhum servidor indicado para ${zona} respondeu por ela`, `no server listed for ${zona} answered for it`) };
      if (r.delega) {
        zona = r.delega; ips = [];
        for (const ns of r.ns) {
          const cola = r.cola.filter(c => c.nome === ns.d && c.tipo === 'A').map(c => c.d);
          if (cola.length) ips.push(...cola);
          else if (ns.d.endsWith(`.${zona}`) || ns.d === zona) motivo = M(`${ns.d} fica dentro de ${zona}, e falta o endereço dele (a cola, ou glue) na zona de cima`, `${ns.d} lives inside ${zona}, and its address (the glue) is missing from the zone above`);
          else { const s = this.resolver(ns.d, 'A', agora, prof + 1); ips.push(...s.rr.filter(q => q.tipo === 'A').map(q => q.d)); if (!s.rr.length) motivo = M(`o servidor ${ns.d}, indicado para ${zona}, não tem endereço`, `the server ${ns.d}, listed for ${zona}, has no address`); }
        }
        if (!ips.length) return { rcode: 'SERVFAIL', rr: [], passos, motivo };
        continue;
      }
      if (r.cname && tipo !== 'CNAME') {
        const s = this.resolver(r.cname, tipo, agora, prof + 1), res = { rcode: s.rcode, rr: [...r.rr, ...s.rr], motivo: s.motivo, zona: r.zona };
        const ttl = Math.min(r.rr[0].ttl, s.ttl ?? Infinity); if (s.rcode !== 'SERVFAIL') this.cache.set(k, { r: res, ate: agora + ttl });
        return { ...res, passos: [...passos, ...s.passos], ttl };
      }
      const ttl = r.rr.length ? Math.min(...r.rr.map(q => q.ttl)) : r.neg, res = { rcode: r.rcode || 'NOERROR', rr: r.rr, zona: r.zona, servidor: usado };
      this.cache.set(k, { r: res, ate: agora + ttl });
      return { ...res, passos, ttl };
    }
    return { rcode: 'SERVFAIL', rr: [], passos, motivo };
  }
}
export const valorRR = r => (r.tipo === 'MX' ? `${r.d.pri} ${r.d.alvo}` : typeof r.d === 'string' ? r.d : JSON.stringify(r.d));

// ---------- DNSSEC ----------
const K = (() => { const k = []; let n = 2; const p = []; while (k.length < 64) { if (p.every(q => n % q)) { p.push(n); k.push((Math.cbrt(n) % 1) * 2 ** 32 | 0); } n++; } return k; })();
export function sha256(bytes) {
  const l = bytes.length, b = new Uint8Array(((l + 8 >> 6) + 1) * 64); b.set(bytes); b[l] = 0x80; new DataView(b.buffer).setUint32(b.length - 4, l * 8);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], w = new Int32Array(64), v = new DataView(b.buffer), r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < b.length; o += 64) {
    for (let i = 0; i < 64; i++) w[i] = i < 16 ? v.getInt32(o + i * 4) : (w[i - 16] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10))) | 0;
    let [a, c, d, e, f, g, h, j] = H;
    for (let i = 0; i < 64; i++) { const t1 = (j + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0; j = h; h = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0; }
    [a, c, d, e, f, g, h, j].forEach((x, i) => { H[i] = (H[i] + x) | 0; });
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('').toUpperCase();
}
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rdata = k => Uint8Array.from([k.flags >> 8, k.flags & 255, k.prot, k.alg, ...b64(k.chave)]);
export function etiqueta(k) { let a = 0; rdata(k).forEach((b, i) => { a += i & 1 ? b : b << 8; }); return (a + ((a >> 16) & 0xffff)) & 0xffff; } // key tag, RFC 4034 apêndice B
export function dsDe(nome, k) { const dono = nome.toLowerCase().split('.').filter(Boolean).flatMap(p => [p.length, ...[...p].map(c => c.charCodeAt(0))]); return { tag: etiqueta(k), alg: k.alg, dig: 2, hash: sha256(Uint8Array.from([...dono, 0, ...rdata(k)])) }; }
export const bateDs = (nome, ds, k) => { const e = dsDe(nome, k); return ds.tag === e.tag && ds.alg === e.alg && ds.dig === 2 && ds.hash === e.hash; };

// ---------- roteiros no tempo ----------
// "at 24h set www 203.0.113.80", "at 0h ttl www 300", "at 72h stop old", "at 0h add dnskey new"
export function lerRoteiro(texto, verbos) {
  const passos = [], erros = [];
  for (const l of linhas(texto)) {
    const [a, q, v, ...r] = l.p, h = (q || '').match(/^(\d+)h$/);
    if (a !== 'at') { erros.push(desconhecido(l, ['at'])); continue; }
    if (!h || +h[1] > 2000) { erros.push(erro(l.n, 'depois de “at” vem a hora do roteiro, contada desde o começo: at 24h …', 'after “at” comes the hour of the plan, counted from the start: at 24h …')); continue; }
    if (!verbos[v]) { erros.push(erro(l.n, `depois da hora vem uma ação: ${Object.values(verbos).map(x => x.uso).join(' · ')}`, `after the hour comes an action: ${Object.values(verbos).map(x => x.uso).join(' · ')}`)); continue; }
    const e = verbos[v].confere?.(r); if (e) { erros.push({ linha: l.n, msg: e }); continue; }
    passos.push({ h: +h[1], v, r, n: l.n });
  }
  return { passos: passos.map((p, i) => [p, i]).sort((x, y) => x[0].h - y[0].h || x[1] - y[1]).map(x => x[0]), erros };
}
