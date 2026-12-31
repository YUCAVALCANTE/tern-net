// Tern.net: tela focada das lições, missões e do diagnóstico (o mesmo jeito do Coral.py e do Silk.web):
// topo com "fechar", trilha e contador; barra de progresso; conteúdo no centro; botão principal fixo embaixo.
import { gestoDeEspera } from './espera.js';
import { som } from './sons.js';
import { L } from './i18n.js';
import { h, limpar } from './ui.js';
import { ternAnimada } from './mascote.js';
import { ondas, ilhaMundo, bichosAto } from './arquipelago.js';

export function abrirFoco(raiz, { trilha, contador, fechar = '#/', ato = 0, mundo = null }) {
  document.body.classList.add('em-foco');
  // a barra de progresso é a rota da Tern: um mar do ato, uma linha pontilhada de ilha a ilha e ela voando por cima
  const barra = h('div', { class: 'foco-barra-int' });
  const ave = ternAnimada({ tamanho: 'mini', classe: 'foco-ave' });
  const voo = h('div', { class: 'foco-voo', 'aria-hidden': 'true' }, ave.el);
  const corpo = h('div', { class: 'foco-corpo' });
  const rodape = h('div', { class: 'foco-rodape-int' });
  rodape.addEventListener('click', e => { if (e.target.closest('.btn.primario')) som('pagina'); }); // se o botão já tocou acerto, erro ou fim, este fica quieto
  const cont = h('p', { class: 'foco-contador' }, contador || '');
  // embaixo da lição, onde sobrava papel vazio: o mar do ato, a ilha do mundo e uma Tern de vigia, que dá um oi para quem fica parado
  const vigia = ternAnimada({ tamanho: 'medio' });
  const poleiro = h('div', { class: 'foco-vigia' }, vigia.el);
  const paisagem = h('div', { class: `foco-paisagem foco-mar-${Math.max(0, ato)}`, 'aria-hidden': 'true' }, ondas(300), bichosAto(Math.max(0, ato)), mundo ? ilhaMundo(mundo.numero, 'foco-ilha-mundo') : null, poleiro);
  limpar(raiz).append(h('div', { class: 'foco' },
    h('header', { class: 'foco-topo' },
      h('a', { class: 'foco-fechar', href: fechar, 'aria-label': L('Fechar e voltar ao início', 'Close and go back home') }, h('span', { 'aria-hidden': 'true' }, '×')),
      h('a', { class: 'voltar-cf foco-cf', href: '/code-fauna/', 'aria-label': L('Voltar para a Code Fauna', 'Back to Code Fauna') }, h('span', { 'aria-hidden': 'true' }, '<'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna')),
      h('p', { class: 'foco-trilha' }, h('b', {}, 'Tern.net'), h('span', { 'aria-hidden': 'true' }, ' / '), h('span', { class: 'visualmente-oculto' }, ' · '), trilha || ''),
      cont),
    h('div', { class: `foco-mar foco-mar-${Math.max(0, ato)}` }, ondas(64),
      h('div', { class: 'foco-rota' },
        h('span', { class: 'foco-ilha ini', 'aria-hidden': 'true' }), h('span', { class: 'foco-ilha fim', 'aria-hidden': 'true' }),
        h('div', { class: 'foco-barra', role: 'progressbar', 'aria-label': L('Progresso', 'Progress'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, barra),
        voo)),
    h('div', { class: 'foco-conteudo' }, corpo),
    paisagem,
    h('footer', { class: 'foco-rodape' }, rodape)));
  gestoDeEspera(poleiro, () => true, () => { vigia.reagir('feliz', 1200); vigia.falar(); });
  // com a vigia fora da tela (lição comprida), quem dá o oi é a Tern da barra de progresso
  const vigiaLonge = () => { const r = poleiro.getBoundingClientRect(); return r.top > innerHeight - 60 || r.bottom < 0; };
  gestoDeEspera(voo, vigiaLonge, () => { ave.reagir('feliz', 1200); ave.falar(); });
  const caixaBarra = barra.parentElement;
  let ultimo = 0;
  return {
    corpo, rodape,
    progresso(frac) {
      const p = Math.max(0, Math.min(1, frac));
      barra.style.width = `${(p * 100).toFixed(1)}%`;
      voo.style.left = `${(p * 100).toFixed(1)}%`;
      voo.classList.toggle('no-fim', p > 0.7);
      if (p > ultimo) ave.reagir('feliz', 900);
      ultimo = p;
      caixaBarra.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    },
    contador(txt) { cont.textContent = txt; },
  };
}

export function fecharFoco() { document.body.classList.remove('em-foco'); }
