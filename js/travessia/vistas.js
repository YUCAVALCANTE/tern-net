// Tern.net, a Grande Travessia: os desenhos dos resultados. Todos são feitos na medida real da tela, para o texto não encolher.
import { L, tx } from '../jogo/i18n.js';
import { h, s } from '../jogo/ui.js';
import { semMovimento } from '../jogo/mascote.js';
import { ARTE } from './mapa.js';
import { txtPrefixo, tamanho } from './sim/ip.js';
import { bandeiras } from './sim/captura.js';

// Redesenha quando a largura muda
export function elastico(classe, desenhar, rotulo) {
  const el = h('div', { class: `tv-vista ${classe}`, role: rotulo ? 'img' : null, 'aria-label': rotulo || null });
  let w = 0; const f = forcar => { const n = Math.round(el.clientWidth); if (!n || (n === w && !forcar)) return; w = n; el.replaceChildren(desenhar(n)); };
  const ro = new ResizeObserver(() => { if (!el.isConnected && w) ro.disconnect(); else f(); }); ro.observe(el);
  el.atualizar = () => f(true);
  return el;
}
const n = x => Math.round(x * 10) / 10;
const quando = (d, W) => (W < 520 ? d[0] : d[1]);

// ---------- mapa da rede ----------
export function mapaRede(cena) {
  let foco = null;
  // em tela estreita, rede grande fica de pé: a coluna vira linha, e sobra lugar para o nome de cada interface
  const nomes = Object.keys(cena.nos), desenhar = W => {
    const cel = W < 520, reta = new Set(nomes.map(k => cena.nos[k].y)).size === 1, vira = cel && !cena.bgp && nomes.length >= 8, H = reta ? (cel ? 150 : 210) : vira ? 610 : cel ? 340 : Math.min(460, Math.round(W * 0.66)), tam = cel ? 62 : 92, topo = cel ? 48 : 70, nx = k => cena.nos[k][vira ? 'y' : 'x'], ny = k => cena.nos[k][vira ? 'x' : 'y'], xs = nomes.map(nx), ys = nomes.map(ny), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], mx = Math.max(cel ? 32 : 56, ...nomes.filter(k => [x0, x1].includes(nx(k))).map(k => (k.length * (cel ? 7.3 : 8.2) + 18) / 2));
    const pos = Object.fromEntries(nomes.map(k => [k, { x: mx + (nx(k) - x0) / (x1 - x0 || 1) * (W - 2 * mx), y: y1 === y0 ? H / 2 : topo + (ny(k) - y0) / (y1 - y0) * (H - topo - (cel ? 48 : 58)) }]));
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true', focusable: 'false' });
    for (let y = 26, k = 0; y < H; y += 46, k++) svg.append(s('path', { d: `M${(k * 97) % W} ${y}l14 -4l14 4l14 -4l14 4`, class: 'tv-onda' }));
    const f = foco || {}, cortado = (a, b) => (f.caidos || []).some(c => c === `${a}-${b}` || c === `${b}-${a}` || c === a || c === b), rot = [];
    // Nome da interface: anda pelo cabo, dos dois lados, até achar um lugar que não encoste em ilha, placa ou outro nome
    const hi = tam * 128 / 140, ocup = nomes.flatMap(k => { const p = pos[k], l = k.length * (cel ? 7.3 : 8.2) + 12; return [[p.x - tam * 0.4, p.y - hi * 0.66, p.x + tam * 0.4, p.y + hi * 0.34], [p.x - l / 2, p.y + hi * 0.34 - 2, p.x + l / 2, p.y + hi * 0.34 + 20]]; });
    const lugar = (P, [ux, uy], d, l) => { let bom = null; for (let q = tam * 0.4; q < d * 0.62 && !bom; q += 5) for (const f of [0, 1, -1]) { const x = P.x + ux * q - uy * f * (l / 2 + 7), y = P.y + uy * q + ux * f * 13, c = [x - l / 2, y - 8, x + l / 2, y + 8]; if (c[0] < 1 || c[2] > W - 1 || c[1] < 1 || c[3] > H - 1) continue; if (!ocup.some(o => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1])) { bom = [x, y]; ocup.push(c); break; } } return bom; };
    for (const [pa, pb] of cena.cabos) {
      const [a, ia] = pa.split(':'), [b, ib] = pb.split(':'), A = pos[a], B = pos[b], d = Math.hypot(B.x - A.x, B.y - A.y), u = [(B.x - A.x) / d, (B.y - A.y) / d], cai = cortado(a, b);
      svg.append(s('path', { d: `M${n(A.x)} ${n(A.y + 5)}L${n(B.x)} ${n(B.y + 5)}`, class: 'tv-cabo-sombra' }), s('path', { d: `M${n(A.x)} ${n(A.y)}L${n(B.x)} ${n(B.y)}`, class: `tv-fio${cai ? ' cortado' : ''}` }));
      if (cai) { const m = [(A.x + B.x) / 2, (A.y + B.y) / 2]; rot.push(s('path', { d: `M${n(m[0] - 8)} ${n(m[1] - 8)}l16 16m0 -16l-16 16`, class: 'tv-x' })); }
      if (!cena.bgp) for (const [P, i, k] of [[A, ia, 1], [B, ib, -1]]) if (i !== 'e0') { const t = lugar(P, [u[0] * k, u[1] * k], d, i.length * 7.6 + 6); if (t) rot.push(s('text', { x: n(t[0]), y: n(t[1] + 4), 'text-anchor': 'middle', class: 'tv-iface' }, i)); }
    }
    const cam = (f.cam || []).filter(x => pos[x]);
    if (cam.length > 1) {
      const d = cam.map((x, i) => `${i ? 'L' : 'M'}${n(pos[x].x)} ${n(pos[x].y)}`).join(''); svg.append(s('path', { d, class: `tv-rota${f.ok === false ? ' ruim' : ''}` }));
      if (!semMovimento()) { const g = s('path', { d: 'M0 -8L8 0L0 8L-8 0Z', class: 'tv-pacote' }); g.append(s('animateMotion', { dur: `${Math.max(1.2, cam.length * 0.6)}s`, repeatCount: 'indefinite', path: d })); svg.append(g); } else { const p = pos[cam.at(-1)]; svg.append(s('path', { d: 'M0 -8L8 0L0 8L-8 0Z', class: 'tv-pacote', transform: `translate(${n(p.x)} ${n(p.y - 4)})` })); }
    }
    svg.append(...rot);
    for (const k of nomes) { const p = pos[k], no = cena.nos[k], w = tam, hh = w * 128 / 140; svg.append(s('image', { href: ARTE(`ap-${no.tipo}`), x: n(p.x - w / 2), y: n(p.y - hh * 0.68), width: w, height: n(hh) }));
      const larg = k.length * (cel ? 7.3 : 8.2) + 12, y = p.y + hh * 0.34; svg.append(s('rect', { x: n(p.x - larg / 2), y: n(y - 1), width: n(larg), height: cel ? 18 : 20, rx: 3, class: `tv-nome-f${(cena.meus || []).includes(k) ? ' meu' : ''}` }), s('text', { x: n(p.x), y: n(y + (cel ? 12.5 : 14)), 'text-anchor': 'middle', class: `tv-nome${(cena.meus || []).includes(k) ? ' meu' : ''}` }, k));
      if (f.queda === k) svg.append(s('g', { transform: `translate(${n(p.x + w * 0.24)} ${n(p.y - hh * 0.5)})` }, s('circle', { r: 11, class: 'tv-queda' }), s('path', { d: 'M-4.500 -4.500l9 9m0 -9l-9 9', class: 'tv-queda-x' }))); }
    return svg;
  };
  const el = elastico('tv-rede', desenhar);
  el.focar = x => { foco = x; el.atualizar(); };
  const cabos = cena.cabos.map(([a, b, o]) => h('li', {}, cena.bgp ? `${a.split(':')[0]} ↔ ${b.split(':')[0]}` : `${a} ↔ ${b}${o?.mtu ? ` · MTU ${o.mtu}` : ''}`));
  const meus = cena.meus || [];
  return { el: h('figure', { class: 'tv-figura' }, el, h('figcaption', {}, meus.length ? [h('i', { class: 'tv-leg-meu', 'aria-hidden': 'true' }), L(`você configura: ${meus.join(', ')}`, `you configure: ${meus.join(', ')}`)] : null, h('details', { class: 'tv-cabos' }, h('summary', {}, cena.bgp ? L('Quem se liga a quem', 'Who connects to whom') : L('Lista dos cabos', 'List of cables')), h('ul', {}, cabos)))), focar: el.focar };
}

// ---------- régua do bloco de endereços ----------
function bloco(v) {
  const B = v.bloco, tot = Number(tamanho(B.f, B.p)), itens = [...v.subs].map(x => ({ ...x, ini: Number(x.n - B.n) / tot, larg: Number(tamanho(x.f, x.p)) / tot, oc: v.ocupados.some(o => o.nome === x.nome) })).sort((a, b) => a.ini - b.ini);
  const el = elastico('tv-bloco', W => {
    const linhas = W < 520 ? 4 : 2, lw = W, lh = 58, svg = s('svg', { viewBox: `0 0 ${W} ${linhas * lh + 4}`, width: W, height: linhas * lh + 4, 'aria-hidden': 'true' });
    for (let l = 0; l < linhas; l++) { svg.append(s('rect', { x: 0.5, y: l * lh + 16, width: lw - 1, height: 34, class: 'tv-bl-livre' })); for (let q = 0; q <= 8; q++) svg.append(s('path', { d: `M${n(q / 8 * lw)} ${l * lh + 50}v-6`, class: 'tv-bl-marca' })); svg.append(s('text', { x: 2, y: l * lh + 11, class: 'tv-iface' }, `.${Math.round(l / linhas * tot) % 256}`)); }
    itens.forEach((x, k) => { for (let l = 0; l < linhas; l++) { const a = Math.max(x.ini, l / linhas), b = Math.min(x.ini + x.larg, (l + 1) / linhas); if (b <= a) continue; const px = (a * linhas - l) * lw, pw = Math.max(2, (b - a) * linhas * lw); svg.append(s('rect', { x: n(px + 0.5), y: l * lh + 16, width: n(Math.max(1.5, pw - 1)), height: 34, class: `tv-bl c${x.oc ? 'x' : k % 5}` })); if (pw > x.nome.length * 7.4 + 8) svg.append(s('text', { x: n(px + pw / 2), y: l * lh + 37, 'text-anchor': 'middle', class: 'tv-bl-nome' }, x.nome)); } });
    return svg;
  });
  return h('figure', { class: 'tv-figura' }, el, h('figcaption', {}, h('span', {}, L('O bloco inteiro, do primeiro ao último endereço. O fundo escuro está livre.', 'The whole block, from first to last address. The dark background is free.')), h('ul', { class: 'tv-legenda' }, itens.map((x, k) => h('li', {}, h('i', { class: `tv-bl-chip c${x.oc ? 'x' : k % 5}` }), `${x.nome} ${txtPrefixo(x)}`)))));
}
// ---------- vazão no tempo ----------
function curva(v) {
  const el = elastico('tv-curva', W => {
    const H = 190, cols = v.series.length, svg = s('svg', { viewBox: `0 0 ${W} ${H * cols}`, width: W, height: H * cols, 'aria-hidden': 'true' });
    v.series.forEach((c, k) => { const y0 = k * H, T = Math.min(c.serie.at(-1)?.t || 1, 60), px = t => 46 + t / T * (W - 58), py = m => y0 + H - 28 - Math.min(m / c.teto, 1.05) * (H - 62); const p = c.serie.filter(q => q.t <= T), passo = Math.max(1, Math.floor(p.length / 300));
      svg.append(s('text', { x: 46, y: y0 + 16, class: 'tv-ct' }, tx(c.nome)), s('path', { d: `M46 ${py(c.teto)}H${W - 10}`, class: 'tv-teto' }), s('text', { x: W - 10, y: py(c.teto) - 6, 'text-anchor': 'end', class: 'tv-iface' }, L(`enlace: ${c.teto} Mb/s`, `link: ${c.teto} Mb/s`)));
      let d = `M46 ${py(0)}`; p.forEach((q, i) => { if (i % passo === 0) d += `L${n(px(q.t))} ${n(py(q.mbps))}`; }); const ult = p.filter((_, i) => i % passo === 0).at(-1); svg.append(s('path', { d: `${d}L${n(px(ult?.t || 0))} ${py(0)}Z`, class: 'tv-area' }), s('path', { d: d.replace(/^M[^L]+L/, 'M'), class: 'tv-linha' }), s('path', { d: `M46 ${y0 + 28}V${py(0)}H${W - 10}`, class: 'tv-eixo' }));
      [0, 0.5, 1].forEach(f => svg.append(s('text', { x: 40, y: py(c.teto * f) + 4, 'text-anchor': 'end', class: 'tv-iface' }, String(c.teto * f).replace('.', L(',', '.'))), s('text', { x: px(T * f), y: y0 + H - 10, 'text-anchor': f === 1 ? 'end' : f ? 'middle' : 'start', class: 'tv-iface' }, `${(T * f).toFixed(T < 10 ? 1 : 0).replace('.', L(',', '.'))} s`))); });
    return svg; });
  return h('figure', { class: 'tv-figura' }, el, h('figcaption', {}, L('Vazão em cada ida e volta, em Mb/s. Cada queda é uma perda.', 'Throughput in each round trip, in Mb/s. Each drop is a loss.')));
}
// ---------- linha do tempo (DNS e chaves) ----------
function tempo(v) {
  const el = elastico('tv-tempo', W => {
    const lh = 46, H = v.faixas.length * lh + 34, svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' }), px = t => 8 + Math.min(t, v.ate) / v.ate * (W - 16), passo = [6, 12, 24, 48, 96].find(p => v.ate / p <= (W < 520 ? 6 : 10)) || 120;
    for (let t = 0; t <= v.ate; t += passo) svg.append(s('path', { d: `M${n(px(t))} 0V${H - 22}`, class: 'tv-grade' }), s('text', { x: n(px(t)), y: H - 6, 'text-anchor': t ? (t + passo > v.ate ? 'end' : 'middle') : 'start', class: 'tv-iface' }, `${t}h`));
    v.faixas.forEach((x, k) => { const y = k * lh + 18, a = px(x.ini), b = px(x.fim); svg.append(s('text', { x: 8, y: y - 4, class: 'tv-iface' }, `${tx(x.rotulo)}  ·  ${x.txt}`)); if (x.cauda && x.cauda > x.fim) svg.append(s('rect', { x: n(b), y: y + 2, width: n(Math.max(0, px(x.cauda) - b)), height: 16, class: `tv-cauda ${x.tom}` })); svg.append(s('rect', { x: n(a), y: y + 2, width: n(Math.max(3, b - a)), height: 16, class: `tv-fx ${x.tom}` })); });
    if (v.marco) svg.append(s('path', { d: `M${n(px(v.marco.h))} 0V${H - 22}`, class: 'tv-marco' }), s('text', { x: n(px(v.marco.h)) + (v.marco.h > v.ate * 0.6 ? -5 : 5), y: H - 26, 'text-anchor': v.marco.h > v.ate * 0.6 ? 'end' : 'start', class: 'tv-iface forte' }, v.marco.txt));
    return svg; });
  return h('figure', { class: 'tv-figura' }, el, h('figcaption', {}, L('Barra cheia: o que está publicado. Barra clara: quem ainda guarda a resposta anterior.', 'Solid bar: what is published. Pale bar: whoever still holds the previous answer.')));
}
// ---------- cascata de arquivos ----------
function cascata(v) {
  const el = elastico('tv-cascata', W => {
    const bh = 9, top = 26, hs = v.cenas.map(c => top + c.barras.length * bh + 16), H = hs.reduce((a, b) => a + b, 0), svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' }), max = Math.max(...v.cenas.map(c => c.total)); let y0 = 0;
    v.cenas.forEach((c, k) => { const px = t => t / max * (W - 4); svg.append(s('text', { x: 0, y: y0 + 16, class: 'tv-ct' }, `${tx(c.nome)} · ${c.proto}`), s('text', { x: W, y: y0 + 16, 'text-anchor': 'end', class: 'tv-ct ouro' }, `${c.total} ms`)); c.barras.forEach((b, i) => { const y = y0 + top + i * bh; svg.append(s('rect', { x: 0, y, width: n(px(b.ini)), height: bh - 3, class: 'tv-espera' }), s('rect', { x: n(px(b.ini)), y, width: n(Math.max(2, px(b.fim) - px(b.ini))), height: bh - 3, class: `tv-barra${b.trava ? ' presa' : ''}` })); }); y0 += hs[k]; });
    return svg; });
  return h('figure', { class: 'tv-figura' }, el, h('figcaption', {}, L('Alguns arquivos de cada público. Apagado: esperando a vez. Dourado: chegando. Vermelho: parte já tinha chegado e ficou presa atrás de uma perda.', 'Some files for each audience. Dim: waiting its turn. Gold: arriving. Red: part had already arrived and was held behind a loss.')));
}
function carga(v) {
  const nomes = Object.keys(v.total), max = Math.max(...Object.values(v.total));
  const el = elastico('tv-carga', W => { const lh = 54, svg = s('svg', { viewBox: `0 0 ${W} ${nomes.length * lh}`, width: W, height: nomes.length * lh, 'aria-hidden': 'true' }); nomes.forEach((k, i) => { const y = i * lh, w = v.total[k] / max * (W - 4); svg.append(s('text', { x: 0, y: y + 15, class: 'tv-ct' }, k), s('text', { x: W, y: y + 15, 'text-anchor': 'end', class: 'tv-iface' }, L(`${v.total[k]} pedidos · pico de ${v.pico[k]} ao mesmo tempo`, `${v.total[k]} requests · peak of ${v.pico[k]} at once`)), s('rect', { x: 0, y: y + 23, width: W, height: 15, class: 'tv-bl-livre' }), s('rect', { x: 0, y: y + 23, width: n(w), height: 15, class: 'tv-barra' })); }); return svg; });
  return h('figure', { class: 'tv-figura' }, el, h('figcaption', {}, v.nota ? tx(v.nota) : L('Quantos pedidos cada servidor atendeu numa das três noites simuladas.', 'How many requests each server handled on one of the three simulated nights.')));
}
const DE = { navegador: () => L('navegador', 'browser'), borda: () => L('borda', 'edge'), 'borda-velha': () => L('borda, velha', 'edge, stale'), origem: () => L('origem', 'origin'), 304: () => L('confirmado (304)', 'confirmed (304)') };
function tabela(cab, linhas, rotulo, classe = '') { return h('div', { class: `tv-tabela ${classe}`, tabindex: '0', role: 'region', 'aria-label': rotulo }, h('table', { role: 'table' }, h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, cab.map(c => h('th', { scope: 'col', role: 'columnheader' }, c)))), h('tbody', { role: 'rowgroup' }, linhas))); }
const pedidos = v => tabela([L('segundo', 'second'), L('quem', 'who'), L('pedido', 'request'), L('veio de', 'came from'), L('certo?', 'right?')], v.log.map(x => h('tr', { role: 'row', class: x.v === x.real ? null : 'ruim' }, h('td', { role: 'cell' }, x.t), h('td', { role: 'cell' }, x.quem), h('td', { role: 'cell' }, x.caminho), h('td', { role: 'cell' }, DE[x.de]?.() || x.de), h('td', { role: 'cell' }, x.v === x.real ? L('sim', 'yes') : L('não', 'no')))), L('Pedidos simulados', 'Simulated requests'));
export function captura(P, marcadas) { // a lista de pacotes, como no Wireshark
  const m = new Set(marcadas || []);
  return tabela(['n.', L('tempo', 'time'), L('origem', 'source'), L('destino', 'destination'), L('o que é', 'info')], P.map(p => h('tr', { role: 'row', class: marcadas ? (m.has(p.n) ? 'marcada' : 'apagada') : null }, h('td', { role: 'cell' }, p.n), h('td', { role: 'cell' }, (p.t / 1000).toFixed(3)), h('td', { role: 'cell' }, `${p.src}:${p.sport}`), h('td', { role: 'cell' }, `${p.dst}:${p.dport}`), h('td', { role: 'cell' }, p.proto === 'udp' ? `DNS ${p.sport === 53 ? ['NOERROR', 'FORMERR', 'SERVFAIL', 'NXDOMAIN'][p.rcode] : '?'} ${p.nome}` : `[${bandeiras(p)}] seq=${p.seq}${/A/.test(p.f) ? ` ack=${p.ack}` : ''} len=${p.len}`))), L('Pacotes capturados', 'Captured packets'), 'pacotes');
}
export const vista = v => ({ bloco, curva, tempo, cascata, carga, pedidos, captura: x => captura(x.P, x.linhas) }[v.tipo]?.(v) || null);
