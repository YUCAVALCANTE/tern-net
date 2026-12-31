// Tern.net: o nome dos mundos. Em português, o nome traduzido vem em destaque e o original em inglês, pequeno, ao lado.
import { L } from './i18n.js';
import { h } from './ui.js';

export const EM_PORTUGUES = {
  'Nodes': 'Nós',
  'Layers': 'Camadas',
  'Address': 'Endereços',
  'Names': 'Nomes',
  'Routes': 'Rotas',
  'Transport': 'Transporte',
  'Web': 'Web',
  'Traffic': 'Tráfego',
  'Balance': 'Equilíbrio',
  'Network': 'Rede',
};
export const nomeCurto = nome => L(EM_PORTUGUES[nome] || nome, nome);

/** O nome para títulos: traduzido, com o original pequeno ao lado quando os dois são diferentes. */
export function nomeDoMundo(nome) {
  const curto = nomeCurto(nome);
  return h('span', { class: 'nome-mundo' }, curto, curto === nome ? null : h('small', { class: 'nome-en', lang: 'en' }, ` ${nome}`));
}

/** Os atos já trazem o nome em português no começo da descrição ("Observar · amostras"): separa um do outro. */
export function nomeDoAto(nome, sub) {
  const partes = /^(.+?)(?: · |: )(.+)$/.exec(sub);
  const pt = L(partes ? partes[1] : nome, nome);
  return {
    nome: h('span', { class: 'nome-mundo' }, pt, pt === nome ? null : h('small', { class: 'nome-en', lang: 'en' }, ` ${nome}`)),
    sub: L(partes ? partes[2][0].toUpperCase() + partes[2].slice(1) : sub, sub),
  };
}
