// Tern.net: insígnias. Celebram competências que o próprio jogo consegue observar (concluir um mundo,
// prever bem com certeza, resolver casos novos sem ajuda, revisar). Não liberam nada (GDD: XP não substitui domínio).
import { L } from './i18n.js';
import { h } from './ui.js';
import { ESTACOES } from '../travessia/indice.js';

const doMundo = (no, cor, icone, nome, desc) => ({
  id: `mundo-${no}`, cor, icone, nome, desc,
  medir: (C, st) => {
    const m = C.mundos.find(x => x.numero === no);
    const ids = m?.missoes || [];
    return { feitos: ids.filter(id => st.missoes[id]?.concluida).length, total: ids.length };
  },
});
const previsoes = st => Object.values(st.missoes).flatMap(r => Object.values(r.previsoes || {})).filter(p => p && typeof p === 'object');

export const CONQUISTAS = [
  doMundo('01', '#6CA8A7', 'M5 12h4M15 12h4M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M3 12a2 2 0 1 0 0 .1M21 12a2 2 0 1 0 0 .1',
    { pt: 'Primeiro enlace', en: 'First link' },
    { pt: 'Concluiu o Mundo 01: nós, enlaces e serviços.', en: 'Completed World 01: nodes, links and services.' }),
  doMundo('02', '#679CC4', 'M4 6h16v4H4zM6 10h12v4H6zM8 14h8v4H8z',
    { pt: 'Carta em camadas', en: 'Layered letter' },
    { pt: 'Concluiu o Mundo 02: camadas e encapsulamento.', en: 'Completed World 02: layers and encapsulation.' }),
  doMundo('03', '#E5BB57', 'M4 5h16v14H4zM4 10h16M9 5v14',
    { pt: 'Endereço certo', en: 'Right address' },
    { pt: 'Concluiu o Mundo 03: endereços IP e sub-redes.', en: 'Completed World 03: IP addresses and subnets.' }),
  doMundo('04', '#2F5E80', 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    { pt: 'Nome e número', en: 'Name and number' },
    { pt: 'Concluiu o Mundo 04: DNS e resolução de nomes.', en: 'Completed World 04: DNS and name resolution.' }),
  doMundo('05', '#2D6766', 'M5 18l5-6 4 3 5-9M5 18h.1M19 6h.1',
    { pt: 'Melhor caminho', en: 'Best path' },
    { pt: 'Concluiu o Mundo 05: roteamento e caminhos.', en: 'Completed World 05: routing and paths.' }),
  doMundo('06', '#7D5A0E', 'M4 20V8l8-4 8 4v12M9 20v-6h6v6',
    { pt: 'Portas do porto', en: 'Harbour gates' },
    { pt: 'Concluiu o Mundo 06: portas, TCP e UDP.', en: 'Completed World 06: ports, TCP and UDP.' }),
  doMundo('07', '#3B6E91', 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z',
    { pt: 'Cadeado', en: 'Padlock' },
    { pt: 'Concluiu o Mundo 07: HTTP, HTTPS e o ciclo de uma requisição.', en: 'Completed World 07: HTTP, HTTPS and the round trip of a request.' }),
  doMundo('08', '#C9962F', 'M3 17h4l3-8 4 12 3-7h4',
    { pt: 'Vazão e espera', en: 'Throughput and wait' },
    { pt: 'Concluiu o Mundo 08: latência, vazão e congestionamento.', en: 'Completed World 08: latency, throughput and congestion.' }),
  doMundo('09', '#234C66', 'M12 4v6M5 14l7-4 7 4M3 18h4M10 18h4M17 18h4',
    { pt: 'Carga dividida', en: 'Shared load' },
    { pt: 'Concluiu o Mundo 09: balanceamento e redundância.', en: 'Completed World 09: load balancing and redundancy.' }),
  doMundo('10', '#132C3D', 'M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7z',
    { pt: 'Ilha de volta', en: 'Island back online' },
    { pt: 'Concluiu o Mundo 10: diagnóstico de falhas na rede.', en: 'Completed World 10: network fault diagnosis.' }),
  {
    id: 'calibrado', cor: '#5E7FA0', icone: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    nome: { pt: 'Olho calibrado', en: 'Calibrated eye' },
    desc: { pt: 'Acertou 8 previsões antes de ver o resultado.', en: 'Got 8 predictions right before seeing the result.' },
    medir: (C, st) => ({ feitos: Math.min(previsoes(st).filter(p => p.certa).length, 8), total: 8 }),
  },
  {
    id: 'surpresa', cor: '#8A6A9E', icone: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18',
    nome: { pt: 'Mudou de ideia', en: 'Changed your mind' },
    desc: { pt: 'Teve certeza, viu que não era bem assim e seguiu até o fim da missão. Duas vezes.', en: 'Was sure, saw it was not quite so, and carried on to the end of the mission. Twice.' },
    medir: (C, st) => ({ feitos: Math.min(Object.values(st.missoes).filter(r => r.concluida && Object.values(r.previsoes || {}).some(p => p?.conf === 3 && !p.certa)).length, 2), total: 2 }),
  },
  {
    id: 'autonomia', cor: '#85562A', icone: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z',
    nome: { pt: 'Por conta própria', en: 'On your own' },
    desc: { pt: 'Resolveu 3 casos novos sem abrir nenhuma pista.', en: 'Solved 3 new cases without opening any hint.' },
    medir: (C, st) => ({ feitos: Math.min(Object.values(st.missoes).filter(r => r.transf && !r.transf.pista).length, 3), total: 3 }),
  },
  {
    id: 'memoria', cor: '#4F8069', icone: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4M12 8v4l3 2',
    nome: { pt: 'Memória de bordo', en: 'Logbook memory' },
    desc: { pt: 'Fez a revisão em 3 dias diferentes.', en: 'Did the review on 3 different days.' },
    medir: (C, st) => ({ feitos: Math.min((st.revisoes || []).length, 3), total: 3 }),
  },
];

// Selo do nível avançado. Fica fora de CONQUISTAS de propósito: não entra na contagem do curso nem no certificado.
export const seloTravessia = st => {
  const feitos = ESTACOES.filter(e => st.avancado?.[e.id]?.concluida).length;
  return { id: 'travessia', cor: '#1F6F78', icone: 'M3 5c5 0 7 3 9 7s4 7 9 7M12 9.500l2.500 2.500-2.500 2.500-2.500-2.500zM17 4l4 1-3 3M3 19h5', feitos, total: ESTACOES.length, ganha: feitos >= ESTACOES.length,
    nome: { pt: 'Nível avançado', en: 'Advanced level' },
    desc: { pt: `Ligou as ${ESTACOES.length} estações da Grande Travessia. Conta à parte do curso.`, en: `Connected all ${ESTACOES.length} stations of the Great Crossing. Counted apart from the course.` } };
};

export function calcularConquistas(C, st) {
  // mundos ainda sem missões (em breve) não mostram insígnia
  return CONQUISTAS.map(c => {
    const { feitos, total } = c.medir(C, st);
    return { ...c, feitos, total, ganha: total > 0 && feitos >= total };
  }).filter(c => c.total > 0);
}
export const idsGanhas = (C, st) => new Set(calcularConquistas(C, st).filter(c => c.ganha).map(c => c.id));
export const novasDesde = (C, st, antes) => calcularConquistas(C, st).filter(c => c.ganha && !antes.has(c.id));

export function seloSVG(c, ganha = true) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'selo-svg');
  const el = (pai, tag, attrs) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); pai.append(e); return e; };
  const claro = '#F7F4EA';
  el(s, 'path', { d: 'M24 2l19 11v22L24 46 5 35V13z', fill: ganha ? c.cor : 'none', stroke: ganha ? c.cor : 'currentColor', 'stroke-width': 2, 'stroke-dasharray': ganha ? '' : '4 4', opacity: ganha ? 1 : 0.5 });
  el(s, 'path', { d: 'M24 7l15 8.7v16.6L24 41 9 32.3V15.7z', fill: 'none', stroke: ganha ? claro : 'currentColor', 'stroke-width': 1, opacity: ganha ? 0.55 : 0.3 });
  const g = el(s, 'g', { transform: 'translate(12 12)', fill: 'none', stroke: ganha ? claro : 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: ganha ? 1 : 0.5 });
  el(g, 'path', { d: c.icone });
  return s;
}

const rotuloProgresso = c => c.ganha ? L('Conquistada', 'Earned') : L(`${c.feitos} de ${c.total}`, `${c.feitos} of ${c.total}`);

// Seção do mapa com todas as conquistas e quanto falta para cada uma
export function secaoConquistas(C, st) {
  const lista = calcularConquistas(C, st);
  const n = lista.filter(c => c.ganha).length;
  return h('section', { class: 'conquistas', 'aria-labelledby': 'conq-t' },
    h('div', { class: 'conq-cab' }, h('h2', { id: 'conq-t' }, L('Conquistas', 'Achievements')),
      h('p', { class: 'small' }, L(`${n} de ${lista.length}. Marcam o caminho; não liberam nada.`, `${n} of ${lista.length}. They mark the path; they don't unlock anything.`))),
    h('ul', { class: 'conq-lista' }, [...lista, seloTravessia(st)].map(c => h('li', { class: `conq ${c.ganha ? 'ganha' : ''}` },
      seloSVG(c, c.ganha),
      h('div', {}, h('b', {}, L(c.nome.pt, c.nome.en)), h('p', {}, L(c.desc.pt, c.desc.en)),
        h('p', { class: 'conq-prog' }, rotuloProgresso(c),
          c.ganha ? null : h('progress', { class: 'barra', max: c.total, value: c.feitos, 'aria-hidden': 'true' })))))));
}

// Cartão que aparece quando uma conquista nova chega (fim de missão ou de revisão)
export function avisoNovas(novas) {
  if (!novas.length) return null;
  return h('div', { class: 'conq-nova', role: 'status' },
    ...novas.map(c => h('div', { class: 'conq-nova-item' }, seloSVG(c, true),
      h('div', {}, h('p', { class: 'kicker' }, L('Nova conquista', 'New achievement')), h('b', {}, L(c.nome.pt, c.nome.en)), h('p', {}, L(c.desc.pt, c.desc.en))))));
}
