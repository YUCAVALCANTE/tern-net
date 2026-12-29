// HTTP: cache do navegador e da borda (RFC 9111) e o carregamento de uma página em HTTP/1.1, HTTP/2 e HTTP/3.
import { linhas, erro, M } from './base.js';

export function lerCabecalhos(texto) {
  const regras = [], erros = [];
  const DIR = ['public', 'private', 'no-cache', 'no-store', 'immutable', 'must-revalidate', 'max-age', 's-maxage', 'stale-while-revalidate'];
  for (const l of linhas(texto)) {
    const m = l.txt.match(/^(\/\S*)\s+(cache-control|etag|vary)\s*:\s*(.+)$/i);
    if (!m) { erros.push(erro(l.n, 'o formato é: /caminho Cache-Control: diretivas. Também valem ETag: on e Vary: cabeçalho.', 'the format is: /path Cache-Control: directives. ETag: on and Vary: header also work.')); continue; }
    const r = { caminho: m[1], n: l.n }, k = m[2].toLowerCase();
    if (k === 'cache-control') {
      r.cc = {}; let ruim = null;
      for (const x of m[3].split(',').map(y => y.trim().toLowerCase()).filter(Boolean)) { const [d, v] = x.split('='); if (!DIR.includes(d)) { ruim = erro(l.n, `“${d}” não é uma diretiva que este cache conhece. Valem: ${DIR.join(', ')}.`, `“${d}” is not a directive this cache knows. These work: ${DIR.join(', ')}.`); break; } if (/age|stale/.test(d)) { if (!/^\d+$/.test(v ?? '')) { ruim = erro(l.n, `${d} pede segundos: ${d}=60.`, `${d} needs seconds: ${d}=60.`); break; } r.cc[d] = +v; } else r.cc[d] = true; }
      if (ruim) { erros.push(ruim); continue; }
    } else if (k === 'etag') r.etag = /^(on|".*")$/i.test(m[3].trim()); else r.vary = m[3].split(',').map(x => x.trim().toLowerCase());
    regras.push(r);
  }
  return { regras, erros };
}
const serve = (p, c) => new RegExp(`^${p.split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`).test(c);
export function cabecalhos(regras, caminho) { // a última regra que casa vale, campo por campo
  const h = { cc: {}, etag: false, vary: [] };
  for (const r of regras) if (serve(r.caminho, caminho)) { if (r.cc) h.cc = r.cc; if (r.etag != null) h.etag = r.etag; if (r.vary) h.vary = r.vary; }
  return h;
}
// pedidos: [{ t, quem, caminho, lang }]; versao(caminho, t, quem, lang) = o que a origem entregaria naquele instante
export function rodarCache(regras, pedidos, versao) {
  const nav = {}, borda = {}, log = []; let origem = 0, corpos = 0;
  const vida = (h, comp) => (h.cc['no-store'] ? -1 : h.cc['no-cache'] ? 0 : comp && h.cc['s-maxage'] != null ? h.cc['s-maxage'] : h.cc['max-age'] ?? 0);
  for (const p of pedidos) {
    const h = cabecalhos(regras, p.caminho), ch = `${p.caminho}${h.vary.includes('accept-language') ? `|${p.lang}` : ''}`, meu = (nav[p.quem] ||= {});
    const real = versao(p.caminho, p.t, p.quem, p.lang), n = meu[ch];
    if (n && p.t - n.t < n.vida) { log.push({ ...p, v: n.v, real, de: 'navegador' }); continue; }
    const podeBorda = !h.cc.private && !h.cc['no-store'] && (h.cc.public || h.cc['max-age'] != null || h.cc['s-maxage'] != null || h.cc['no-cache']);
    let v, de, idade = 0; const b = borda[ch];
    if (podeBorda && b && p.t - b.t < b.vida) { v = b.v; de = 'borda'; idade = p.t - b.t; }
    else if (podeBorda && b && b.swr && p.t - b.t < b.vida + b.swr) { v = b.v; de = 'borda-velha'; idade = p.t - b.t; origem++; if (b.v !== real) corpos++; borda[ch] = { ...b, v: real, t: p.t }; }
    else { origem++; const mesmo = h.etag && ((n && n.v === real) || (podeBorda && b && b.v === real)); if (!mesmo) corpos++; v = real; de = mesmo ? '304' : 'origem'; if (podeBorda) borda[ch] = { v, t: p.t, vida: vida(h, true), swr: h.cc['stale-while-revalidate'] || 0 }; }
    const vn = vida(h, false);
    if (vn >= 0) meu[ch] = { v, t: p.t - idade, vida: vn }; // a idade acumulada na borda também conta (cabeçalho Age)
    log.push({ ...p, v, real, de });
  }
  return { log, origem, corpos };
}

// Página com muitos arquivos. perdas = números de pacote (na ordem de envio, contando todas as conexões) que se perdem.
export function carregarPagina({ proto, objetos, rtt, mbps, perdas = [], iw = 10 }) {
  const PAC = 1200, pipe = Math.max(1, Math.floor(mbps * 1e6 * rtt / 1000 / 8 / PAC)), tam = objetos.map(kb => Math.ceil(kb * 1000 / PAC));
  const abre = { 'http/1.1': 3, h2: 3, h3: 2 }[proto] - 1; // idas e voltas antes do primeiro dado (TCP + TLS 1.3, ou QUIC)
  const conex = proto === 'http/1.1' ? Array.from({ length: Math.min(6, objetos.length) }, () => ({ fila: [], cwnd: iw, volta: [] })) : [{ fila: [], cwnd: iw, volta: [] }];
  const falta = tam.slice(), entregue = tam.map(() => 0), pronto = tam.map(() => null), espera = objetos.map((_, i) => i), barras = objetos.map(() => ({ ini: null, fim: null, trava: 0 }));
  if (proto !== 'http/1.1') conex[0].fila = espera.splice(0); let n = 0, r = 0;
  for (; pronto.includes(null) && r < 5000; r++) {
    let livre = pipe;
    for (const c of conex) {
      if (!c.fila.length && !c.volta.length && espera.length) c.fila.push(espera.shift());
      const atras = c.volta; c.volta = [];
      let w = Math.min(c.cwnd, livre), perdeu = false; const chega = [];
      for (const x of atras) { if (w-- > 0) { livre--; chega.push(x); } else c.volta.push(x); }
      let k = 0; const preso = proto !== 'h3' && c.volta.length > 0; let travou = preso;
      while (w > 0 && c.fila.some(o => falta[o] > 0)) {
        const vivos = c.fila.filter(o => falta[o] > 0), o = vivos[k++ % vivos.length];
        falta[o]--; w--; livre--; n++; barras[o].ini ??= r;
        const some = perdas.includes(n);
        if (some) { perdeu = true; c.volta.push(o); travou = proto !== 'h3'; if (proto === 'h3') c.preso = (c.preso || new Set()).add(o); }
        else if (travou) { c.volta.push({ o, guardado: true }); barras[o].trava++; } // chegou, mas o TCP só entrega em ordem
        else if (proto === 'h3' && c.preso?.has(o)) c.volta.push({ o, guardado: true });
        else chega.push(o);
      }
      if (proto === 'h3') c.preso = null;
      for (const x of chega) { const o = typeof x === 'object' ? x.o : x; if (++entregue[o] >= tam[o]) { pronto[o] = r + 1; barras[o].fim = r + 1; } }
      c.volta.sort((a, b) => (typeof a === 'object') - (typeof b === 'object'));
      c.cwnd = perdeu ? Math.max(2, Math.floor(c.cwnd / 2)) : Math.min(c.cwnd * 2, pipe * 2);
      c.fila = c.fila.filter(o => pronto[o] == null && (falta[o] > 0 || proto === 'http/1.1'));
    }
  }
  const ms = x => (abre + x) * rtt;
  return { total: ms(Math.max(...pronto)), prontos: pronto.map(ms), barras: barras.map(b => ({ ini: ms(b.ini ?? 0), fim: ms(b.fim ?? 0), trava: b.trava })), conexoes: conex.length };
}
