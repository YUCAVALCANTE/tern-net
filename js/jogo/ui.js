// Tern.net: peças de tela.
import { t, tx, L } from './i18n.js';
import { ternAnimada, retratoVivo } from './mascote.js';
import { som } from './sons.js';
import { retratoBeacon, retratoGale } from '../arte.js';
import { ordemNaTela } from './ordem.js';

export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}

// Elementos SVG (h() cria HTML)
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...filhos) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}

// Ícones do jogo, no mesmo traço reto da carta náutica (no lugar dos emojis)
const ICONES = {
  visto: ['path', { d: 'M4 12.5l5.500 5.500L20 6.500', class: 'ic-traco' }],
  seguir: ['path', { d: 'M7 4l13 8-13 8z' }],
  cadeado: ['path', { d: 'M5 11h14v10H5zM8 11V7l2.500-3h3L16 7v4h-2.500V8l-1-1.500h-1L10.500 8v3z' }],
  chama: ['path', { d: 'M12 2l6 9 1 5-3 5-4 1-4-1-3-5 1-4 3 2z' }],
};
export const icone = nome => s('svg', { viewBox: '0 0 24 24', class: `icone icone-${nome}`, 'aria-hidden': 'true', focusable: 'false' }, s(...ICONES[nome]));

let vivo;
export function anunciar(msg) {
  vivo = vivo || document.getElementById('anuncio');
  if (!vivo) return;
  vivo.textContent = '';
  setTimeout(() => { vivo.textContent = msg; }, 50);
}

// Ação sem volta: o primeiro clique só pergunta e quem confirma é outro clique, separado.
// Duplo clique, toque duplo e tecla segurada contam como um clique só.
export function cliqueSeparado() {
  let ultimo = -1e9;
  return e => { const colado = e.detail > 1 || e.timeStamp - ultimo < 600; ultimo = e.timeStamp; return !colado; };
}

// Esvazia o elemento e devolve um append que ignora null/false (o append nativo escreveria "null")
export const limpar = el => {
  el.replaceChildren();
  return { append: (...k) => { el.append(...k.flat(Infinity).filter(x => x != null && x !== false)); return el; } };
};

export function svgUso(simbolo, viewBox, classe) {
  return s('svg', { viewBox, 'aria-hidden': 'true', class: classe }, s('use', { href: `#${simbolo}` }));
}

// Retratos: a Tern é viva (mascote.js); Beacon (o farol cartógrafo) e Gale (a torre de rádio) vêm da arte da ementa.
// Os ids dos recortes ganham um número para não repetirem quando há vários retratos na tela.
let nRetrato = 0;
const ARTE = { beacon: retratoBeacon, gale: retratoGale };
export function retrato(quem, classe = '') {
  if (quem === 'tern' || !ARTE[quem]) return retratoVivo(classe);
  const n = ++nRetrato;
  const svg = s('svg', { viewBox: '0 0 160 160', 'aria-hidden': 'true', focusable: 'false', class: `retrato retrato-${quem} ${classe}` });
  svg.innerHTML = ARTE[quem]().replaceAll(`corte-${quem}`, `corte-${quem}-${n}`);
  return svg;
}
const QUEM = { tern: 'quemTern', beacon: 'quemBeacon', gale: 'quemGale' };
export const nomeQuem = q => t(QUEM[q] || 'quemTern');

export function fala(quem, ...conteudo) {
  return h('div', { class: `fala fala-${quem}` }, retrato(quem), h('div', { class: 'fala-balao' }, h('p', { class: 'fala-quem' }, nomeQuem(quem)), ...conteudo));
}

// Texto do conteúdo com **destaque** (só negrito; nada de HTML vindo do JSON)
export function rico(o, tag = 'p', attrs = {}) {
  const el = h(tag, attrs);
  String(tx(o)).split(/(\*\*[^*]+\*\*)/).forEach(p => {
    if (/^\*\*[^*]+\*\*$/.test(p)) el.append(h('strong', {}, p.slice(2, -2)));
    else if (p) el.append(p);
  });
  return el;
}

export function retorno(tipo, titulo, ...texto) {
  const corpo = [h('p', { class: 'retorno-titulo' }, titulo), ...texto.filter(Boolean).map(x => typeof x === 'string' || (x && !(x instanceof Node)) ? rico(x) : x)];
  if (tipo !== 'ok' && tipo !== 'nao') return h('div', { class: `retorno retorno-${tipo}`, role: 'status' }, ...corpo);
  // A Tern reage junto: comemora no acerto e inclina a cabeça, pensando, no erro.
  const ave = ternAnimada({ tamanho: 'mini' });
  som(tipo === 'ok' ? 'certo' : 'erro');
  requestAnimationFrame(() => requestAnimationFrame(() => ave.reagir(tipo === 'ok' ? 'feliz' : 'pensa')));
  return h('div', { class: `retorno retorno-${tipo} retorno-com-ave`, role: tipo === 'nao' ? 'alert' : 'status' }, ave.el, h('div', { class: 'retorno-corpo' }, ...corpo));
}

// Escolha acessível: um grupo de botões; cada um mostra o retorno da alternativa.
export function escolha(opcoes, aoEscolher, rotulo) {
  const grupo = h('div', { class: 'opcoes', role: 'group', 'aria-label': rotulo || null });
  ordemNaTela(opcoes).forEach((i, pos) => {
    const o = opcoes[i];
    const b = h('button', { class: 'opcao', type: 'button', 'data-op': i, onclick: () => aoEscolher(o, i, b) }, h('span', { class: 'opcao-letra', 'aria-hidden': 'true' }, 'ABCDE'[pos]), rico(o.texto, 'span'));
    grupo.append(b);
  });
  return grupo;
}

// Tabela simples de dados (fichas de campo). Valor null aparece como "sem registro".
export function tabelaDados({ colunas, linhas, legenda }) {
  return h('div', { class: 'tab-rolagem', tabindex: '0', role: 'region', 'aria-label': tx(legenda) || L('Tabela de dados', 'Data table') },
    h('table', { class: 'tab-dados' },
      legenda ? h('caption', {}, tx(legenda)) : null,
      h('thead', {}, h('tr', {}, colunas.map(c => h('th', { scope: 'col' }, tx(c))))),
      h('tbody', {}, linhas.map(l => h('tr', {}, l.map(v => v == null
        ? h('td', { class: 'nulo' }, h('span', { 'aria-hidden': 'true' }, '—'), h('span', { class: 'visualmente-oculto' }, L('sem registro', 'no record')))
        : h('td', { class: typeof v === 'number' ? 'num' : null }, typeof v === 'number' ? String(v).replace('.', L(',', '.')) : tx(v))))))));
}
export { L };
