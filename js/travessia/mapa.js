// Tern.net, a Grande Travessia: o mapa. Um mar contínuo do Ártico à Antártida, desenhado na medida da tela,
// com um cabo submarino que liga as dezesseis estações. Os nomes são HTML por cima do desenho, para ficarem legíveis e acessíveis.
import { L, tx } from '../jogo/i18n.js';
import { h, s, icone, limpar } from '../jogo/ui.js';
import { ternAnimada, semMovimento } from '../jogo/mascote.js';
import { seloTravessia, seloSVG } from '../jogo/conquistas.js';
import * as E from '../jogo/estado.js';
import { ILHA } from '../jogo/arquipelago.js';
import { ESTACOES, aberta, contar, concluida, mundoDe, resumo } from './progresso.js';

export const ARTE = n => new URL(`../../img/travessia/${n}.svg`, import.meta.url).href;
const LINHAS = [[66.5, () => L('Círculo Polar Ártico · 66° N', 'Arctic Circle · 66° N')], [23.4, () => L('Trópico de Câncer · 23° N', 'Tropic of Cancer · 23° N')], [0, () => L('Equador · 0°', 'Equator · 0°')], [-23.4, () => L('Trópico de Capricórnio · 23° S', 'Tropic of Capricorn · 23° S')], [-66.5, () => L('Círculo Polar Antártico · 66° S', 'Antarctic Circle · 66° S')]];
const LAT = [80, 69, 62, 54, 45, 33, 26, 18, 9, 2, -6, -16, -28, -40, -53, -74];
export const latitude = k => `${Math.abs(LAT[k])}° ${LAT[k] < 0 ? 'S' : 'N'}`;

function medidas(W) {
  const largo = W >= 860, iw = largo ? Math.min(330, W * 0.27) : Math.min(250, W * 0.58), passo = largo ? 212 : Math.max(196, iw * 0.88);
  const fr = largo ? [0.2, 0.46, 0.74, 0.55, 0.27, 0.45, 0.73, 0.52] : null, topo = largo ? 150 : 128;
  const pos = ESTACOES.map((_, k) => { const x = largo ? W * fr[k % 8] : k % 2 ? W - iw / 2 - 2 : iw / 2 + 2; return { x, y: topo + k * passo, lado: largo ? (fr[k % 8] < 0.5 ? 1 : fr[k % 8] > 0.6 ? -1 : k % 2 ? 1 : -1) : k % 2 ? -1 : 1 }; });
  return { W, largo, iw, passo, pos, H: topo + 15 * passo + iw * 0.36 + (largo ? 90 : 70) };
}
const trecho = (a, b) => `C${a.x} ${a.y + (b.y - a.y) * 0.62} ${b.x} ${b.y - (b.y - a.y) * 0.62} ${b.x} ${b.y}`;

function fundo(m) {
  const { W, H, pos, largo } = m, yLat = v => { let k = LAT.findIndex(q => q <= v); if (k <= 0) k = 1; const t = (LAT[k - 1] - v) / (LAT[k - 1] - LAT[k]); return pos[k - 1].y + (pos[k].y - pos[k - 1].y) * t; };
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'tv-mar', 'aria-hidden': 'true', focusable: 'false' });
  svg.append(s('defs', {}, s('linearGradient', { id: 'tv-agua', x1: 0, y1: 0, x2: 0, y2: 1 }, [[0, '#132C3D'], [0.1, '#1D4259'], [0.3, '#234C66'], [0.5, '#2A6674'], [0.62, '#2A6674'], [0.8, '#234C66'], [0.93, '#1D4259'], [1, '#173548']].map(([o, c]) => s('stop', { offset: o, 'stop-color': c })))), s('rect', { width: W, height: H, fill: 'url(#tv-agua)' }));
  // manchas de fundo facetadas: dão profundidade sem competir com as ilhas
  for (let k = 0; k < 15; k++) { const a = pos[k], b = pos[k + 1], cx = W - (a.x + b.x) / 2, cy = (a.y + b.y) / 2, r = largo ? 190 : 110; svg.append(s('path', { d: `M${[0, 1, 2, 3, 4, 5, 6].map(q => { const t = q / 7 * 6.283 + k, f = r * (0.8 + ((k * 7 + q * 5) % 5) * 0.09); return `${(cx + Math.cos(t) * f * 1.5).toFixed(0)} ${(cy + Math.sin(t) * f * 0.62).toFixed(0)}`; }).join('L')}Z`, class: 'tv-fundo' })); }
  for (let y = 60, k = 0; y < H; y += 74, k++) { const x = (k * 283) % W; svg.append(s('path', { d: `M${x} ${y}l18 -5l18 5l18 -5l18 5M${(x + W * 0.47) % W} ${y + 30}l18 -5l18 5l18 -5l18 5`, class: 'tv-onda' })); }
  LINHAS.forEach(([v, nome]) => { const y = yLat(v); svg.append(s('path', { d: `M0 ${y}H${W}`, class: 'tv-lat' }), largo ? s('text', { x: W - 18, y: y - 7, 'text-anchor': 'end', class: 'tv-lat-nome' }, nome()) : ''); });
  const img = (href, x, y, w, c = '') => svg.append(s('image', { href, x: x - w / 2, y, width: w, class: c }));
  if (largo) {
    [[0, 'gelo2', 130, 0.8, 40], [0, 'gelo3', 80, 0.93, -40], [1, 'gelo1', 120, 0.92, 96], [2, 'gelo3', 90, 0.1, -20], [3, 'gelo3', 60, 0.07, 60], [13, 'gelo3', 70, 0.95, 30], [14, 'gelo1', 130, 0.13, 40], [15, 'gelo2', 150, 0.08, 40], [15, 'gelo1', 130, 0.86, -60], [15, 'gelo3', 80, 0.74, 90]].forEach(([k, n, w, f, dy]) => img(ARTE(n), W * f, pos[k].y + dy, w));
    img(ILHA('mar-4'), W * 0.13, pos[3].y - 20, 250, 'tv-bicho'); img(ILHA('mar-2'), W * 0.88, pos[5].y - 90, 260, 'tv-bicho'); img(ILHA('mar-1'), W * 0.12, pos[9].y - 80, 230, 'tv-bicho'); img(ILHA('mar-3'), W * 0.9, pos[12].y + 30, 270, 'tv-bicho');
  } else img(ARTE('gelo1'), W * 0.16, pos[15].y + 84, 64);
  // cabo: sombra, capa e o miolo dourado até onde a pessoa já ligou
  let d = `M${pos[0].x} ${pos[0].y}`; const tr = [];
  for (let k = 0; k < 15; k++) { const t = trecho(pos[k], pos[k + 1]); d += t; tr.push(`M${pos[k].x} ${pos[k].y}${t}`); }
  svg.append(s('path', { d, class: 'tv-cabo-sombra', transform: 'translate(0 7)' }), s('path', { d, class: 'tv-cabo-capa' }));
  tr.forEach((t, k) => { const ok = concluida(ESTACOES[k]); svg.append(s('path', { d: t, class: `tv-cabo${ok ? ' ligado' : ''}` })); const mx = (pos[k].x + pos[k + 1].x) / 2, my = (pos[k].y + pos[k + 1].y) / 2; svg.append(s('rect', { x: mx - 6, y: my - 6, width: 12, height: 12, transform: `rotate(45 ${mx} ${my})`, class: `tv-rep${ok ? ' ligado' : ''}` })); });
  if (!semMovimento()) [0, 1, 2].forEach(k => { const g = s('path', { d: 'M0 -7L7 0L0 7L-7 0Z', class: 'tv-pacote' }); g.append(s('animateMotion', { dur: '64s', begin: `${-k * 21}s`, repeatCount: 'indefinite', path: d })); svg.append(g); });
  return svg;
}
function ceu(W) { // noite polar e aurora em facetas
  const g = s('svg', { viewBox: '0 0 1440 460', preserveAspectRatio: 'xMidYMax slice', class: 'tv-ceu', 'aria-hidden': 'true', focusable: 'false' });
  g.append(s('rect', { width: 1440, height: 460, fill: '#132C3D' }));
  for (let k = 0; k < 60; k++) g.append(s('circle', { cx: (k * 397) % 1440, cy: (k * 151) % 300, r: k % 7 ? 1.1 : 2, fill: '#F2F4EF', opacity: 0.25 + (k % 5) * 0.12 }));
  const faixa = (y, a, cor, op) => { for (let x = -80, k = 0; x < 1500; x += 90, k++) { const o = q => y + Math.sin(q / 210) * 46 + Math.sin(q / 71) * 12, hh = a * (0.72 + ((k * 5) % 4) * 0.13); g.append(s('path', { d: `M${x} ${o(x)}L${x + 91} ${o(x + 91)}L${x + 108} ${o(x + 91) - hh}L${x + 14} ${o(x) - hh * 0.8}Z`, fill: k % 2 ? cor[0] : cor[1], opacity: op })); } };
  faixa(250, 170, ['#6CA8A7', '#8FD0B6'], 0.22); faixa(300, 120, ['#679CC4', '#6CA8A7'], 0.3); faixa(330, 60, ['#E5BB57', '#8FD0B6'], 0.16);
  g.append(s('path', { d: 'M0 430L90 372L150 398L240 330L330 392L420 356L520 412L640 380L760 420L880 366L980 402L1090 338L1180 386L1270 352L1360 398L1440 368V460H0Z', fill: '#22485E' }), s('path', { d: 'M240 330L285 361L262 372L240 356L214 368L196 363ZM1090 338L1134 361L1112 374L1088 356L1062 372L1048 364ZM90 372L112 381L92 390L70 385Z', fill: '#DCEBEF' }), s('path', { d: 'M0 448L200 432L420 446L700 434L980 448L1240 432L1440 446V460H0Z', fill: '#173548' }));
  return g;
}
export const bolinhas = est => h('span', { class: 'tv-boias', 'aria-hidden': 'true' }, est.exs.map((_, k) => h('i', { class: k < contar(est) ? 'ok' : null })));
const situacao = (C, est) => { const n = contar(est), m = mundoDe(C, est); if (concluida(est)) return L('Estação ligada', 'Station connected'); if (!aberta(C, est)) return [icone('cadeado'), L(`Abre com o mundo ${est.mundo}, ${m?.nome}`, `Opens with world ${est.mundo}, ${m?.nome}`)]; return n ? L(`${n} de ${est.exs.length} exercícios`, `${n} of ${est.exs.length} exercises`) : L(`${est.exs.length} exercícios · uns ${est.min} min`, `${est.exs.length} exercises · about ${est.min} min`); };

export function telaMapa(C, raiz) {
  const r = resumo(C), caixa = h('div', { class: 'tv-mapa' }), lista = h('ol', { class: 'tv-estacoes', 'aria-label': L('Estações da travessia', 'Stations on the crossing') });
  const itens = ESTACOES.map((est, k) => {
    const ab = aberta(C, est), ok = concluida(est), prox = r.seguinte?.id === est.id;
    const li = h('li', { class: `tv-est${ab ? '' : ' fechada'}${ok ? ' ligada' : ''}${prox ? ' proxima' : ''}` },
      h('a', { href: `#/travessia/${est.id}`, 'aria-current': prox ? 'step' : null },
        h('img', { src: ARTE(est.id), alt: '', width: 490, height: 352, draggable: 'false', loading: k > 5 ? 'lazy' : null }),
        h('span', { class: 'tv-placa' }, h('span', { class: 'tv-num' }, h('span', { class: 'visualmente-oculto' }, L('Estação ', 'Station ')), String(k + 1).padStart(2, '0'), h('span', { class: 'tv-lat-est' }, ` · ${latitude(k)}`)),
          h('b', {}, tx(est.estacao)), h('span', { class: 'tv-tit' }, tx(est.titulo)), h('span', { class: 'tv-sit' }, situacao(C, est)), ab && !ok ? bolinhas(est) : null)),
      prox ? h('span', { class: 'tv-ave' }, ternAnimada({ tamanho: 'medio' }).el) : null);
    lista.append(li); return li;
  });
  let ultimo = 0;
  const desenhar = () => {
    const W = Math.round(caixa.clientWidth); if (!W || W === ultimo) return; ultimo = W;
    const m = medidas(W); caixa.querySelector('.tv-mar')?.remove(); caixa.prepend(fundo(m)); caixa.style.height = `${m.H}px`;
    itens.forEach((li, k) => { const p = m.pos[k], a = li.firstElementChild, im = a.firstElementChild, pl = im.nextElementSibling, ih = m.iw * 352 / 490, lab = m.largo ? Math.min(250, m.W * 0.22) : m.W - m.iw - 14;
      li.style.top = `${p.y - ih * 0.54}px`; li.style.left = `${p.x - m.iw / 2 - (p.lado < 0 ? lab : 0)}px`; li.style.width = `${m.iw + lab}px`; li.style.height = `${ih}px`;
      im.style.width = `${m.iw}px`; im.style.left = p.lado < 0 ? `${lab}px` : '0'; pl.style.width = `${lab}px`; pl.style.left = p.lado < 0 ? '0' : `${m.iw}px`; a.classList.toggle('esq', p.lado < 0);
      const av = li.querySelector('.tv-ave'); if (av) av.style.left = `${(p.lado < 0 ? lab : 0) + m.iw * 0.36}px`; });
  };
  caixa.append(lista);
  const alvo = r.seguinte;
  limpar(raiz).append(h('article', { class: 'travessia' },
    h('header', { class: 'tv-abre' }, ceu(), h('div', { class: 'envelope tv-abre-txt' },
      h('p', { class: 'sobre' }, L('Nível avançado · depois do curso', 'Advanced level · after the course')),
      h('h1', { tabindex: '-1' }, L('A Grande Travessia', 'The Great Crossing')),
      h('p', { class: 'tv-lead' }, L('Todo ano a andorinha-do-ártico voa de um polo ao outro e volta. Desta vez ela segue um cabo submarino, e em cada estação há um problema de rede como os do trabalho: você calcula, configura, lê a captura e testa numa rede que responde de verdade.', 'Every year the Arctic tern flies from one pole to the other and back. This time it follows a submarine cable, and at each station there is a network problem like the ones at work: you calculate, configure, read the capture and test on a network that really answers.')),
      h('p', { class: 'tv-conta' }, h('b', {}, L(`${r.prontas} de ${r.total}`, `${r.prontas} of ${r.total}`)), L(' estações ligadas · ', ' stations connected · '), h('b', {}, L(`${r.feitos} de ${r.exercicios}`, `${r.feitos} of ${r.exercicios}`)), L(` exercícios · uns ${r.horas} h no total`, ` exercises · about ${r.horas} h in all`)),
      r.completa ? h('p', { class: 'tv-selo' }, seloSVG(seloTravessia(E.estado())), h('b', {}, L('Selo Nível avançado conquistado', 'Advanced level seal earned'))) : null,
      h('div', { class: 'acoes esq' }, alvo ? h('a', { class: 'btn tv-ouro', href: `#/travessia/${alvo.id}` }, icone('seguir'), contar(alvo) ? L(`Continuar em ${tx(alvo.estacao)}`, `Continue at ${tx(alvo.estacao)}`) : L(`Ir para ${tx(alvo.estacao)}`, `Go to ${tx(alvo.estacao)}`)) : null, h('a', { class: 'btn tv-vazado', href: '#/' }, L('Voltar ao arquipélago', 'Back to the archipelago'))),
      h('p', { class: 'tv-nota' }, r.abertas < r.total ? L(`${r.abertas} de ${r.total} abertas para praticar. Cada estação abre quando você conclui o mundo dela no arquipélago; a explicação de todas já pode ser lida.`, `${r.abertas} of ${r.total} open for practice. Each station opens when you finish its world in the archipelago; every explanation can already be read.`) : r.completa ? L('As dezesseis estações estão ligadas. O selo da travessia está nas suas conquistas.', 'All sixteen stations are connected. The crossing\'s seal is among your achievements.') : L('Faça na ordem que quiser.', 'Do them in any order.'), ' ', L('A travessia tem contagem própria: não dá XP e não muda o certificado do curso.', 'The crossing has its own count: it gives no XP and does not change the course certificate.')))),
    caixa));
  desenhar();
  const ro = new ResizeObserver(desenhar); ro.observe(caixa);
  return () => ro.disconnect();
}

// Faixa da página inicial: o trecho do cabo que sai do arquipélago
export function faixaInicio(C) {
  const r = resumo(C), prox = r.seguinte, primeira = ESTACOES.map(e => mundoDe(C, e)).sort((a, b) => a.numero.localeCompare(b.numero))[0];
  return h('section', { class: 'tv-faixa', 'aria-labelledby': 'tv-faixa-t' }, ceu(),
    h('div', { class: 'tv-faixa-ilhas', 'aria-hidden': 'true' }, s('svg', { viewBox: '0 0 1000 240', preserveAspectRatio: 'none', class: 'tv-faixa-cabo', focusable: 'false' }, s('path', { d: 'M-20 150C160 60 260 200 420 130S720 60 820 150S960 190 1020 120', 'vector-effect': 'non-scaling-stroke' })), ['t01', 't09', 't16'].map(n => h('img', { src: ARTE(n), alt: '', width: 490, height: 352, loading: 'lazy', draggable: 'false' }))),
    h('div', { class: 'envelope tv-faixa-txt' }, h('p', { class: 'sobre' }, L('Nível avançado', 'Advanced level')), h('h2', { id: 'tv-faixa-t' }, L('A Grande Travessia', 'The Great Crossing')),
      h('p', {}, L(`${r.total} estações de polo a polo, com VLAN, OSPF, BGP, IPv6, NAT, firewall, TCP por dentro, captura de pacotes, DNSSEC, TLS e balanceamento. Cada configuração roda numa rede simulada, e você vê onde o pacote parou.`, `${r.total} stations from pole to pole, with VLANs, OSPF, BGP, IPv6, NAT, firewalls, TCP from the inside, packet captures, DNSSEC, TLS and load balancing. Every configuration runs on a simulated network, and you see where the packet stopped.`)),
      h('p', { class: 'tv-conta' }, L(`${C.ordem.length} missões do curso + ${r.total} avançadas`, `${C.ordem.length} course missions + ${r.total} advanced`), ' · ', r.abertas === 0 ? L(`a primeira abre com o mundo ${primeira.numero}, ${primeira.nome}`, `the first opens with world ${primeira.numero}, ${primeira.nome}`) : r.completa ? L('todas ligadas', 'all connected') : [r.abertas === 1 ? L('1 aberta', '1 open') : L(`${r.abertas} abertas`, `${r.abertas} open`), ', ', r.prontas === 1 ? L('1 ligada', '1 connected') : L(`${r.prontas} ligadas`, `${r.prontas} connected`)]),
      h('div', { class: 'acoes esq' }, h('a', { class: 'btn tv-ouro', href: '#/travessia' }, icone('seguir'), r.feitos ? L('Seguir a travessia', 'Carry on with the crossing') : L('Ver a travessia', 'See the crossing')), prox && r.feitos ? h('a', { class: 'btn tv-vazado', href: `#/travessia/${prox.id}` }, tx(prox.estacao)) : null)));
}
