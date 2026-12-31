// Tern.net: o lugar do jogo. A abertura é o mesmo arquipélago vivo da ementa (js/mapa.js): cada ilha é um mundo,
// mensagens viajam pelos enlaces, um enlace cai de vez em quando e a Tern segue uma mensagem. No jogo, cada ilha
// leva à próxima missão daquele mundo e mostra se já foi concluída. Cada mundo tem a sua ilha desenhada
// (img/ilhas/NN.svg, feitas por ferramentas/arte/gerar_ilhas.mjs) e cada ato, os bichos do seu mar.
import { L, getLang } from './i18n.js';
import { h, s, limpar } from './ui.js';
import { criarMapa } from '../mapa.js';
import { MUNDOS as MUNDOS_EMENTA } from '../ementa.js';
import { UI } from '../i18n.js';
import { nomeCurto } from './nomes.js';
import { semMovimento } from './mascote.js';

export const MUNDOS_MAPA = MUNDOS_EMENTA;
export const ILHA = n => new URL(`../../img/ilhas/${n}.svg`, import.meta.url).href;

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
  const mapa = criarMapa(caixa, { mundos: MUNDOS_MAPA, textos, registrar, href, estado, arte: m => ILHA(m.n), nomes: nomeCurto, alto: matchMedia('(max-width: 640px)').matches });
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

// A ilha de um mundo, vista do alto
export const ilhaMundo = (numero, classe = '') => h('img', { class: `ilha-desenho ${classe}`, src: ILHA(numero), alt: '', width: 490, height: 352, draggable: 'false' });

// Os bichos do mar de cada ato: cardume, bando de andorinhas, golfinhos, baleia com filhote
export const bichosAto = k => h('img', { class: 'ato-bichos', src: ILHA(`mar-${k + 1}`), alt: '', width: 480, height: 170, draggable: 'false' });

// A rota pontilhada entre a ilha de um mundo e a do seguinte
export const rotaEntre = volta => s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'rota-entre', 'aria-hidden': 'true', focusable: 'false' },
  s('path', { d: volta ? 'M100 0C100 62 0 38 0 100' : 'M0 0C0 62 100 38 100 100', 'vector-effect': 'non-scaling-stroke' }));

// Ondas geométricas (faixa do progresso e cena da lição)
export function ondas(altura = 90) {
  const svg = s('svg', { viewBox: `-300 0 1200 ${altura}`, class: 'vinheta', 'aria-hidden': 'true', focusable: 'false', preserveAspectRatio: 'xMidYMid slice' });
  for (let y = 26, k = 0; y < altura; y += 30, k++) { let d = `M-340 ${y}`; for (let x = -340; x < 960; x += 60) d += ' l30 -7 l30 7'; svg.append(s('path', { d, class: `v-onda o${1 + k % 2}` })); }
  return svg;
}

export const LUGARES = () => [L('Recifes das primeiras rotas', 'Reefs of the first routes'), L('Baía do farol', 'Lighthouse bay'), L('Porto movimentado', 'Busy harbour'), L('Mar aberto das torres', 'Open sea of towers')];

// Mensagens que sobem quando a missão termina (a festa do resultado)
export function festaPacotes() {
  return h('div', { class: 'festa', 'aria-hidden': 'true' }, Array.from({ length: 14 }, (_, n) => h('span', { class: `pacote-festa pf-${n % 7}` })));
}
