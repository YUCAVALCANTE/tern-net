// Tern.net: o lugar do jogo. A abertura é o mesmo arquipélago vivo da ementa (js/mapa.js): cada ilha é um mundo,
// mensagens viajam pelos enlaces, um enlace cai de vez em quando e a Tern segue uma mensagem. No jogo, cada ilha
// leva à próxima missão daquele mundo e mostra se já foi concluída. Os atos ganham vinhetas geométricas
// (ilhas, farol, porto, torre de rádio) e cada mundo um selo com a forma da sua ilha.
import { L, getLang } from './i18n.js';
import { h, s, limpar } from './ui.js';
import { criarMapa } from '../mapa.js';
import { MUNDOS as MUNDOS_EMENTA } from '../ementa.js';
import { UI } from '../i18n.js';
import { semMovimento } from './mascote.js';
import { poligono } from './bancadas.js';

export const MUNDOS_MAPA = MUNDOS_EMENTA;
const FORMA = { tri: [3, -90], dia: [4, 0], pent: [5, -90], hex: [6, 30], oct: [8, 22.5] };

// Cena da abertura: devolve { el, encerrar } (encerrar para a simulação quando a tela muda)
export function cenaArquipelago({ href, estado, legenda }) {
  const caixa = h('div', { class: 'mapa-svg cena-mapa' });
  const rastro = h('ol', { class: 'rastro-lista' });
  const textos = () => ({ ...UI[getLang()], _lang: getLang() });
  const registrar = (chave, vars) => {
    let txt = textos()[chave] || '';
    for (const [k, v] of Object.entries(vars || {})) txt = txt.replaceAll(`{${k}}`, v);
    rastro.prepend(h('li', { class: `r-${chave}` }, txt));
    while (rastro.children.length > 4) rastro.lastElementChild.remove();
  };
  const mapa = criarMapa(caixa, { mundos: MUNDOS_MAPA, textos, registrar, href, estado });
  let visivel = true;
  const sincronizar = () => { if (!semMovimento() && visivel && !document.hidden) mapa.iniciar(); else mapa.parar(); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { visivel = e.isIntersecting; sincronizar(); }) : null;
  io?.observe(caixa);
  document.addEventListener('visibilitychange', sincronizar);
  addEventListener('cf-movimento', sincronizar);
  requestAnimationFrame(sincronizar);
  const el = h('figure', { class: 'cena-arquipelago' }, caixa,
    h('div', { class: 'rastro', 'aria-hidden': 'true' }, h('p', { class: 'rastro-titulo' }, textos().rastro), rastro),
    legenda ? h('figcaption', {}, legenda) : null);
  return {
    el,
    encerrar() { mapa.parar(); io?.disconnect(); document.removeEventListener('visibilitychange', sincronizar); removeEventListener('cf-movimento', sincronizar); },
  };
}

// Selo de um mundo: a ilha facetada com a forma do mapa e o número
export function seloMundo(numero, classe = '') {
  const m = MUNDOS_MAPA.find(x => x.n === numero) || { forma: 'hex', ato: 1 };
  const [lados, giro] = FORMA[m.forma] || FORMA.hex;
  const r = m.forma === 'tri' ? 27 : 23;
  return s('svg', { viewBox: '0 0 64 64', class: `selo-mundo ato-${m.ato} ${classe}`, 'aria-hidden': 'true', focusable: 'false' },
    s('polygon', { points: poligono(32, 32, 30, lados, giro), class: 'raso' }),
    s('polygon', { points: poligono(32, 37, r, lados, giro), class: 'base' }),
    s('polygon', { points: poligono(32, 32, r, lados, giro), class: 'face' }),
    s('text', { x: 32, y: m.forma === 'tri' ? 42 : 37, class: 'num' }, numero));
}

// Vinhetas dos atos (faixa decorativa no alto de cada ato): Ilhas, Endereços (farol e carta), Tráfego (porto), Conectividade (torre)
export function vinhetaAto(k) {
  const svg = s('svg', { viewBox: '-300 0 1200 90', class: `vinheta vinheta-${k}`, 'aria-hidden': 'true', focusable: 'false', preserveAspectRatio: 'xMidYMid slice' });
  const onda = (y, cls) => { let d = `M-340 ${y}`; for (let x = -340; x < 960; x += 60) d += ' l30 -7 l30 7'; return s('path', { d, class: `v-onda ${cls}` }); };
  svg.append(s('rect', { x: -300, width: 1200, height: 90, class: 'v-mar' }), onda(70, 'o1'), onda(82, 'o2'));
  if (k === 0) {
    svg.append(s('line', { x1: 150, y1: 48, x2: 450, y2: 44, class: 'v-enlace' }),
      s('polygon', { points: poligono(150, 50, 26, 6, 30), class: 'v-ilha' }), s('polygon', { points: poligono(450, 46, 22, 5, -90), class: 'v-ilha' }),
      s('rect', { x: -5, y: -5, width: 10, height: 10, class: 'v-pacote', transform: 'rotate(45)' },
        s('animateMotion', { path: 'M150 48 L450 44', dur: '3.2s', repeatCount: 'indefinite' })));
  } else if (k === 1) {
    for (let x = -260; x < 900; x += 60) svg.append(s('line', { x1: x, y1: 0, x2: x, y2: 90, class: 'v-grade' }));
    svg.append(s('g', { transform: 'translate(300 34)' },
      s('g', {}, s('animateTransform', { attributeName: 'transform', type: 'rotate', values: '-25;25;-25', dur: '6s', repeatCount: 'indefinite' }),
        s('polygon', { points: '0,0 240,-30 240,30', class: 'v-facho' }), s('polygon', { points: '0,0 -240,-30 -240,30', class: 'v-facho fraco' }))),
      s('polygon', { points: '288,76 292,30 308,30 312,76', class: 'v-farol' }), s('rect', { x: 290, y: 18, width: 20, height: 12, class: 'v-luz' }),
      s('polygon', { points: '286,18 300,8 314,18', class: 'v-teto' }));
  } else if (k === 2) {
    svg.append(s('polygon', { points: '40,70 80,40 200,40 220,70', class: 'v-ilha' }), s('line', { x1: 220, y1: 56, x2: 560, y2: 56, class: 'v-enlace' }));
    for (let i = 0; i < 6; i++) svg.append(s('rect', { x: -5, y: -5, width: 10, height: 10, class: `v-pacote${i % 3 === 2 ? ' fila' : ''}`, transform: 'rotate(45)' },
      s('animateMotion', { path: 'M560 56 L220 56', dur: '4.8s', begin: `${-i * 0.8}s`, repeatCount: 'indefinite' })));
  } else {
    svg.append(s('path', { d: 'M300 80 L284 22 L316 22 Z M290 46 H310 M287 62 H313', class: 'v-torre' }), s('circle', { cx: 300, cy: 20, r: 5, class: 'v-luz' }));
    [0, 0.6, 1.2].forEach(b => svg.append(s('circle', { cx: 300, cy: 20, r: 8, class: 'v-sinal' },
      s('animate', { attributeName: 'r', values: '8;60', dur: '1.8s', begin: `${b}s`, repeatCount: 'indefinite' }),
      s('animate', { attributeName: 'opacity', values: '.8;0', dur: '1.8s', begin: `${b}s`, repeatCount: 'indefinite' }))));
    svg.append(s('polygon', { points: poligono(110, 52, 20, 6, 30), class: 'v-ilha' }), s('polygon', { points: poligono(490, 50, 20, 8, 22.5), class: 'v-ilha' }));
  }
  return svg;
}

export const LUGARES = () => [L('Recifes das primeiras rotas', 'Reefs of the first routes'), L('Baía do farol', 'Lighthouse bay'), L('Porto movimentado', 'Busy harbour'), L('Mar aberto das torres', 'Open sea of towers')];

// Mensagens que sobem quando a missão termina (a festa do resultado)
export function festaPacotes() {
  return h('div', { class: 'festa', 'aria-hidden': 'true' }, Array.from({ length: 14 }, (_, n) => h('span', { class: `pacote-festa pf-${n % 7}` })));
}
