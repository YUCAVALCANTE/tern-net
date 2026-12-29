// Tern.net, a Grande Travessia: a tela de uma estação: o caso, a explicação com um exemplo, a bancada e como isso aparece no trabalho.
import { L, tx } from '../jogo/i18n.js';
import { h, s, icone, limpar, fala } from '../jogo/ui.js';
import { ternAnimada } from '../jogo/mascote.js';
import { ev } from '../jogo/metricas.js';
import * as E from '../jogo/estado.js';
import { ESTACOES, aberta, mundoDe } from './progresso.js';
import { ARTE, latitude } from './mapa.js';
import { bancada, codigo, paragrafos } from './exercicio.js';

const zona = k => (k < 4 ? 'artico' : k < 8 ? 'norte' : k < 13 ? 'tropico' : k < 15 ? 'sul' : 'antartida');
const encosta = lado => s('svg', { viewBox: '0 0 1440 46', preserveAspectRatio: 'none', class: `tv-encosta ${lado}`, 'aria-hidden': 'true', focusable: 'false' }, s('path', { d: 'M0 46V20L120 6L300 26L470 10L690 30L880 12L1080 28L1270 8L1440 22V46Z' }));

// O mar continua por baixo da bancada: o desenho se repete na altura que ela tiver
const ondas = () => s('svg', { class: 'tv-lab-mar', width: '100%', height: '100%', 'aria-hidden': 'true', focusable: 'false' },
  s('defs', {}, s('pattern', { id: 'tv-mar-p', width: 620, height: 380, patternUnits: 'userSpaceOnUse' }, [[40, 60], [360, 30], [210, 170], [500, 210], [60, 300], [330, 330]].map(([x, y]) => s('path', { d: `M${x} ${y}l18 -6l18 6l18 -6l18 6`, class: 'tv-onda' })))),
  s('rect', { width: '100%', height: '100%', fill: 'url(#tv-mar-p)' }));

export async function telaEstacao(C, raiz, id, vale = () => true) {
  const k = ESTACOES.findIndex(e => e.id === id), info = ESTACOES[k];
  let est; try { est = (await import(`./casos/${id}.js`)).default; } catch { if (vale()) limpar(raiz).append(h('p', { class: 'envelope' }, L('Não deu para abrir a estação. Confira a conexão e tente de novo.', 'Could not open the station. Check the connection and try again.'))); return; }
  if (!vale()) return;
  document.title = `${tx(info.estacao)} · Tern.net`;
  const livre = aberta(C, info), mundo = mundoDe(C, info), ant = ESTACOES[k - 1], seg = ESTACOES[k + 1];
  ev('licao_inicio', { licao: id });
  const mesa = h('div', { class: 'tv-mesa' }), boias = h('ol', { class: 'tv-boias-nav' });
  let atual = Math.max(0, est.exs.findIndex(e => !E.avancado(id).ex[e.id]));
  const pintaBoias = () => boias.replaceChildren(...est.exs.map((e, i) => { const ok = !!E.avancado(id).ex[e.id]; return h('li', { class: `${ok ? 'ok' : ''}${i === atual ? ' atual' : ''}` }, h('button', { type: 'button', 'aria-current': i === atual ? 'step' : null, onclick: () => abrir(i, true) }, h('span', { class: 'tv-boia', 'aria-hidden': 'true' }, ok ? icone('visto') : h('b', {}, i + 1)), h('span', { class: 'tv-boia-txt' }, tx(e.titulo), h('span', { class: 'visualmente-oculto' }, ok ? L(' (resolvido)', ' (solved)') : '')))); }));
  function abrir(i, foca) {
    atual = i; pintaBoias();
    limpar(mesa).append(bancada(est, est.exs[i], { indice: i, aoResolver: acabou => { pintaBoias(); if (acabou) { ev('licao_fim', { licao: id }); ave.reagir('feliz', 2400); } },
      proximo: () => { const j = est.exs.findIndex((e, q) => q !== i && !E.avancado(id).ex[e.id] && q > i), p = j >= 0 ? j : est.exs.findIndex(e => !E.avancado(id).ex[e.id]); return p >= 0 ? { ir: () => abrir(p, true), texto: L(`Próximo: ${tx(est.exs[p].titulo)}`, `Next: ${tx(est.exs[p].titulo)}`) } : seg ? { ir: () => { location.hash = `#/travessia/${seg.id}`; }, texto: L(`Seguir para ${tx(seg.estacao)}`, `On to ${tx(seg.estacao)}`) } : null; } }));
    if (foca) { mesa.querySelector('h3').focus({ preventScroll: true }); boias.scrollIntoView({ block: 'start' }); boias.children[i].scrollIntoView({ block: 'nearest', inline: 'center' }); }
  }
  const ave = ternAnimada({ tamanho: 'medio', chegar: true });
  limpar(raiz).append(h('article', { class: `tv-estacao z-${zona(k)}` },
    h('header', { class: 'tv-cena' },
      s('svg', { viewBox: '0 0 1440 420', preserveAspectRatio: 'xMidYMid slice', class: 'tv-cena-mar', 'aria-hidden': 'true', focusable: 'false' },
        [0, 1, 2, 3, 4, 5, 6, 7].map(q => s('path', { d: `M${(q * 211) % 1300} ${60 + q * 46}l20 -6l20 6l20 -6l20 6M${(q * 397 + 500) % 1300} ${82 + q * 46}l20 -6l20 6l20 -6l20 6`, class: 'tv-onda' })), s('path', { d: 'M700 -20C760 120 820 260 1020 262S1240 200 1460 330', class: 'tv-cabo-capa' }), s('path', { d: 'M700 -20C760 120 820 260 1020 262S1240 200 1460 330', class: `tv-cabo${E.avancado(id).concluida ? ' ligado' : ''}` })),
      h('div', { class: 'envelope tv-cena-corpo' },
        h('div', { class: 'tv-cena-txt' }, h('a', { class: 'tv-volta', href: '#/travessia' }, '← ', L('Mapa da travessia', 'Crossing map')),
          h('p', { class: 'sobre' }, L(`Estação ${k + 1} de ${ESTACOES.length} · ${latitude(k)}`, `Station ${k + 1} of ${ESTACOES.length} · ${latitude(k)}`)),
          h('h1', { tabindex: '-1' }, tx(info.estacao)), h('p', { class: 'tv-cena-tit' }, tx(info.titulo)), h('p', { class: 'tv-cena-res' }, tx(info.resumo))),
        h('div', { class: 'tv-cena-ilha', 'aria-hidden': 'true' }, h('img', { src: ARTE(id), alt: '', width: 490, height: 352 }), h('span', { class: 'tv-cena-ave' }, ave.el))), encosta('baixo')),
    h('div', { class: 'tv-carta' }, h('div', { class: 'envelope' },
      h('section', { class: 'tv-caso', 'aria-label': L('O caso', 'The case') }, fala(est.quem, ...paragrafos(est.caso))),
      h('section', { class: 'tv-ideias', 'aria-labelledby': 'tv-id-t' }, h('h2', { id: 'tv-id-t' }, L('O que está por trás', 'What lies behind it')), est.ideia.map(i => h('div', { class: 'tv-ideia' }, h('h3', {}, tx(i.h)), ...paragrafos(i.p)))),
      h('section', { class: 'tv-exemplo', 'aria-labelledby': 'tv-ex-t' }, h('div', {}, h('p', { class: 'sobre' }, L('Exemplo resolvido', 'Worked example')), h('h2', { id: 'tv-ex-t' }, tx(est.exemplo.titulo)), est.exemplo.cod ? codigo(est.exemplo.cod, L('Exemplo', 'Example')) : null), h('ol', {}, est.exemplo.passos.map(p => h('li', {}, ...paragrafos(p))))))),
    h('section', { class: 'tv-lab', 'aria-labelledby': 'tv-lab-t' }, encosta('fundo'), ondas(), h('div', { class: 'envelope' }, h('h2', { id: 'tv-lab-t' }, L('Agora na rede', 'Now on the network')),
      livre ? [boias, mesa] : h('div', { class: 'tv-fechada' }, h('p', {}, icone('cadeado'), L(`A bancada abre quando você concluir o mundo ${info.mundo}, `, `The bench opens once you finish world ${info.mundo}, `), h('span', { lang: 'en' }, mundo?.nome), '.'), h('ol', {}, est.exs.map(e => h('li', {}, tx(e.titulo)))), h('a', { class: 'btn tv-ouro', href: `#mundo-${info.mundo}` }, L(`Ir ao mundo ${info.mundo}`, `Go to world ${info.mundo}`))))),
    h('div', { class: 'tv-carta fim' }, encosta('carta'), h('div', { class: 'envelope tv-fim' },
      h('section', { 'aria-labelledby': 'tv-tr-t' }, h('h2', { id: 'tv-tr-t' }, L('No trabalho, e onde o modelo para', 'At work, and where the model stops')), ...paragrafos(est.trabalho)),
      h('section', { 'aria-labelledby': 'tv-fo-t' }, h('h2', { id: 'tv-fo-t' }, L('Para conferir', 'Sources')), h('ul', { class: 'tv-fontes' }, est.fontes.map(([n, u]) => h('li', {}, h('a', { href: u, target: '_blank', rel: 'noopener' }, n, h('span', { class: 'visualmente-oculto' }, L(' (abre em outra aba)', ' (opens in a new tab)'))))))),
      h('nav', { class: 'tv-vizinhas', 'aria-label': L('Outras estações', 'Other stations') }, ant ? h('a', { href: `#/travessia/${ant.id}` }, h('span', {}, L('Ao norte', 'To the north')), '← ', tx(ant.estacao)) : h('span', {}), seg ? h('a', { class: 'sul', href: `#/travessia/${seg.id}` }, h('span', {}, L('Ao sul', 'To the south')), tx(seg.estacao), ' →') : null)))));
  if (livre) abrir(atual);
}
