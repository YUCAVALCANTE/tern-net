// Tern.net: a andorinha-do-mar Tern, viva.
// O mesmo desenho facetado da ementa (js/arte.js), separado em partes para ganhar vida:
//  - parada no ar: as asas batem (SMIL, como na ementa), o corpo flutua na corrente de vento e o olho pisca;
//  - reações curtas: feliz (sobe num looping curto, asas rápidas), pensa (plana com a cabeça inclinada),
//    fala (bico abre e fecha) e chega (entra voando pela direita).
// Tudo é decorativo (aria-hidden). Com "reduzir movimento" ou animações desligadas no jogo, o CSS para o corpo
// e pararAnimacoes() congela as asas abertas: a Tern fica parada e bonita.
import { s } from './ui.js';

const vivos = new Set();
const COR = { oceano3: '#132C3D', sol: '#E5BB57', solEsc: '#C9962F', espuma: '#F2F4EF', branco: '#FFFFFF' };
const BATER = 0.62;

export function semMovimento() {
  return document.documentElement.classList.contains('sem-movimento') || matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const poli = (pts, fill, cls) => s('polygon', { points: pts, fill, class: cls || null });

function asa(tons) {
  const [t1, t2, t3, t4, t5, borda] = tons;
  const anim = s('animateTransform', { attributeName: 'transform', type: 'scale', values: '1 1;1 -0.62;1 1', keyTimes: '0;0.5;1', calcMode: 'spline', keySplines: '.45 0 .55 1;.45 0 .55 1', dur: `${BATER}s`, repeatCount: 'indefinite', class: 'm-bate' });
  return s('g', {}, anim,
    poli('0,0 15,-35 -6,-31 -15,-5', t1), poli('15,-35 -27,-49 -6,-31', t2), poli('15,-35 -56,-57 -27,-49', t3),
    poli('-6,-31 -27,-49 -23,-29', t4), poli('-6,-31 -23,-29 -15,-5', t5),
    s('polyline', { points: '15,-35 -50,-55.2', fill: 'none', stroke: borda, 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
}

function desenho() {
  const frente = [COR.branco, '#EEF2F0', '#D3DDE4', '#DCE5EA', '#E7EDF0', '#8EA3B2'];
  const tras = ['#C9D5DD', '#BAC8D2', '#A9B9C5', '#B3C2CD', '#C1CED7', '#8EA3B2'];
  const olho = s('circle', { cx: 71, cy: -8, r: 1.6, fill: COR.espuma, class: 'm-olho' });
  const bicoBaixo = poli('78,-1 110,0 76,3', COR.solEsc, 'm-bico-baixo');
  const cabeca = s('g', { class: 'm-cabeca' },
    poli('50,-8 58,-14 70,-14 78,-6 76,4 62,8 50,4', COR.branco),
    poli('50,4 62,8 76,4 66,2', '#E3E9ED'),
    poli('49,-6 57,-14 70,-15 79,-6 72,-2 58,-3 49,-1', COR.oceano3),
    olho, bicoBaixo, poli('77,-6 110,0 78,-1', COR.sol, 'm-bico'));
  const corpo = s('g', { transform: 'translate(4 0) scale(.8 1.1)' },
    s('g', { class: 'm-cauda' },
      poli('-38,-3 -98,-21 -62,-1', '#E4EAEE'), poli('-38,3 -94,19 -62,1', '#D3DDE3'), poli('-38,-3 -62,-1 -62,1 -38,3', COR.branco)),
    poli('-40,0 10,-8 50,-7 60,2 10,4', COR.branco),
    poli('-40,0 10,4 60,2 48,10 8,12', '#E7EDF0'),
    poli('-40,0 8,12 -20,8', '#CCD7DE'),
    cabeca);
  const ave = s('g', { class: 'm-ave' },
    s('g', { transform: 'translate(18 -7)' }, asa(tras)),
    corpo,
    s('g', { transform: 'translate(6 -5) scale(1.22)' }, asa(frente)));
  const sombra = s('ellipse', { class: 'm-sombra', cx: 6, cy: 58, rx: 54, ry: 5, fill: COR.oceano3, opacity: '.16' });
  return [sombra, s('g', { class: 'm-voo' }, s('g', { class: 'm-pulo' }, ave))];
}

// Congela (ou solta) as asas de um SVG com SMIL, com as asas abertas (tempo 0).
export function pararAnimacoes(svg, parar = semMovimento()) {
  if (!svg?.pauseAnimations) return;
  if (parar) { svg.pauseAnimations(); try { svg.setCurrentTime(0); } catch { /* ainda não montado */ } } else svg.unpauseAnimations();
}

// Cria a Tern. tamanho: 'grande' (abertura e resultado), 'medio', 'mini' (retornos) ou 'retrato'.
export function ternAnimada({ tamanho = 'medio', classe = '', chegar = false } = {}) {
  const svg = s('svg', { viewBox: '-100 -84 214 150', class: `tern-viva tern-${tamanho} ${classe}`, 'aria-hidden': 'true', focusable: 'false' }, ...desenho());
  if (chegar) svg.classList.add('m-chega');
  const anims = () => [...svg.querySelectorAll('.m-bate')];
  const ritmo = d => anims().forEach(a => a.setAttribute('dur', `${d}s`));
  requestAnimationFrame(() => pararAnimacoes(svg));
  const api = {
    el: svg,
    reagir(estado, ms = 1400) {
      if (!svg.isConnected) return;
      svg.classList.remove('m-feliz', 'm-pensa', 'm-chega');
      void svg.getBoundingClientRect(); // reinicia a animação se a mesma reação vier duas vezes
      svg.classList.add(`m-${estado}`);
      if (!semMovimento()) ritmo(estado === 'feliz' ? 0.26 : estado === 'pensa' ? 1.6 : BATER);
      clearTimeout(api._t);
      api._t = setTimeout(() => { svg.classList.remove(`m-${estado}`); if (!semMovimento()) ritmo(BATER); }, ms);
    },
    falar(ms = 1600) {
      svg.classList.add('m-fala');
      clearTimeout(api._f);
      api._f = setTimeout(() => svg.classList.remove('m-fala'), ms);
    },
  };
  vivos.add(api);
  return api;
}

// Retrato hexagonal da Tern viva (nas falas das missões): céu, sol e mar atrás, como o retrato da ementa.
export function retratoVivo(classe = '') {
  const a = ternAnimada({ tamanho: 'retrato' });
  const HEX = '80,6 144,43 144,117 80,154 16,117 16,43';
  const fundo = s('svg', { viewBox: '0 0 160 160', class: 'retrato-hex', 'aria-hidden': 'true', focusable: 'false' },
    s('polygon', { points: HEX, fill: '#2F5E80' }),
    s('polygon', { points: '80,6 144,43 144,80 16,80 16,43', fill: '#3B6E91' }),
    s('circle', { cx: 116, cy: 46, r: 15, fill: COR.sol, opacity: '.9' }),
    s('polygon', { points: '16,118 40,112 80,120 120,110 144,116 144,117 80,154 16,117', fill: '#1B3D53' }),
    s('polygon', { points: HEX, fill: 'none', stroke: COR.espuma, 'stroke-opacity': '.3', 'stroke-width': 3 }));
  const el = document.createElement('span');
  el.className = `retrato retrato-vivo ${classe}`;
  el.setAttribute('aria-hidden', 'true');
  el.append(fundo, a.el);
  requestAnimationFrame(() => a.falar(1400));
  return el;
}

// Reação de todas as Tern visíveis (por exemplo, ao acertar ou errar uma etapa)
export function reagirTodos(estado) {
  for (const a of [...vivos]) {
    if (!a.el.isConnected) { vivos.delete(a); continue; }
    a.reagir(estado);
  }
}

// Liga ou desliga as asas de todas as Tern e cenas SMIL da página (o ajuste "Animações" chama isto)
export function sincronizarMovimento() {
  document.querySelectorAll('svg').forEach(svg => { if (svg.querySelector('animate, animateTransform, animateMotion')) pararAnimacoes(svg); });
}
