// Tern.net, a Grande Travessia: a bancada de um exercício. O texto do aluno vai para o simulador, e a tela mostra o que aconteceu.
import { L, tx } from '../jogo/i18n.js';
import { h, rico, limpar, icone, anunciar, escolha } from '../jogo/ui.js';
import { ternAnimada } from '../jogo/mascote.js';
import { ordemNaTela } from '../jogo/ordem.js';
import { ev } from '../jogo/metricas.js';
import * as E from '../jogo/estado.js';
import { rng } from './sim/base.js';
import { rodar, AJUDA } from './sim/terminal.js';
import { mapaRede, vista, captura } from './vistas.js';

export const paragrafos = o => (Array.isArray(o) ? o : [o]).map(p => rico(p));
// Comentário de configuração escrito nas duas línguas: "# português / english" mostra só a da tela
export const naLingua = txt => txt.replace(/# (.+?) \/ (.+)$/gm, (_, pt, en) => `# ${L(pt, en)}`);
// Bloco monoespaçado que rola dentro dele mesmo
export const codigo = (txt, rotulo, classe = '') => h('pre', { class: `tv-cod ${classe}`, tabindex: '0', role: 'region', 'aria-label': rotulo }, h('code', {}, naLingua(typeof txt === 'string' ? txt : tx(txt))));

export function editor(valor, { rotulo, titulo, minimo = 8, aoMudar }) {
  const regua = h('div', { class: 'tv-regua', 'aria-hidden': 'true' }), espelho = h('div', { class: 'tv-espelho', 'aria-hidden': 'true' }), abas = h('div', { class: 'tv-abas' });
  const ta = h('textarea', { class: 'tv-texto', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'soft', 'aria-label': rotulo });
  const folha = h('div', { class: 'tv-folha' }, regua, espelho, ta);
  let erradas = new Set();
  // Linha comprida quebra em vez de rolar de lado. O espelho tem o mesmo texto e a mesma largura: dele sai a altura de cada linha para a régua.
  const mede = () => { const l = [...espelho.children].map(x => x.getBoundingClientRect().height); if (!l[0]) return; [...regua.children].forEach((x, i) => { x.style.height = `${l[i]}px`; }); ta.style.height = `${espelho.offsetHeight}px`; };
  const topoDe = n => { const x = espelho.children[n - 1]; return x ? x.offsetTop - espelho.offsetTop : 0; };
  const irPara = n => { folha.scrollTop = Math.max(0, topoDe(n) - 6); };
  const pinta = () => {
    const l = ta.value.split('\n'), n = Math.max(minimo, l.length); ta.rows = n;
    regua.replaceChildren(...Array.from({ length: n }, (_, i) => h('span', { class: erradas.has(i + 1) ? 'ruim' : null }, i + 1)));
    espelho.replaceChildren(...Array.from({ length: n }, (_, i) => h('div', {}, l[i] || '\u200b')));
    // uma aba por aparelho: numa configuração longa, ninguém precisa procurar rolando
    const secoes = l.map((x, i) => [x.match(/^\s*(?:router|switch|host|site|link)\s+(\S+)/)?.[1], i + 1]).filter(x => x[0]), nomes = secoes.map(x => x.join(':')).join('|');
    if (abas.dataset.nomes !== nomes) { abas.dataset.nomes = nomes; abas.replaceChildren(...(secoes.length > 1 ? secoes.map(([nome, i]) => h('button', { type: 'button', 'aria-label': L(`Ir para ${nome}, linha ${i}`, `Go to ${nome}, line ${i}`), onclick: () => { irPara(i); const p = ta.value.split('\n').slice(0, i - 1).join('\n').length + (i > 1 ? 1 : 0); ta.setSelectionRange(p, p); } }, nome)) : [])); }
    mede();
  };
  new ResizeObserver(mede).observe(espelho);
  ta.value = valor; pinta();
  ta.addEventListener('input', () => { erradas = new Set(); pinta(); aoMudar?.(ta.value); });
  return { el: h('div', { class: 'tv-editor' }, h('div', { class: 'tv-lombada' }, h('p', {}, titulo), abas), folha), ta, texto: () => ta.value, por(v) { ta.value = v; erradas = new Set(); pinta(); aoMudar?.(v); }, erros(l) { erradas = new Set(l); pinta(); const p = Math.min(...l.filter(Boolean)); if (Number.isFinite(p)) irPara(Math.max(1, p - 2)); } };
}
const linhaProva = (p, clicar) => {
  const cont = [h('span', { class: 'tv-sinal', 'aria-hidden': 'true' }, p.ok ? icone('visto') : '×'), h('span', { class: 'visualmente-oculto' }, p.ok ? L('Passou: ', 'Passed: ') : L('Falhou: ', 'Failed: ')), h('span', { class: 'tv-prova-txt' }, rico(p.nome, 'b'), p.ok || !p.dica ? null : rico(p.dica, 'span'))];
  return h('li', { class: p.ok ? 'ok' : 'nao' }, clicar ? h('button', { type: 'button', class: 'tv-prova', 'aria-pressed': 'false', onclick: clicar }, ...cont) : h('div', { class: 'tv-prova' }, ...cont));
};

function terminal(ex, texto) {
  const nos = Object.keys(ex.cena.nos), tipo = d => ex.cena.nos[d].tipo;
  const sel = h('select', { 'aria-label': L('Rodar a partir de', 'Run from') }, nos.map(d => h('option', { value: d, selected: d === ex.terminal }, d)));
  const inp = h('input', { type: 'text', 'aria-label': L('Comando', 'Command'), spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', placeholder: 'ping 10.0.0.1' });
  const log = h('div', { class: 'tv-log', role: 'log', tabindex: '0', 'aria-label': L('Saída do terminal', 'Terminal output') }), chips = h('div', { class: 'tv-chips' });
  const sugere = () => chips.replaceChildren(...AJUDA[tipo(sel.value)].map(c => h('button', { type: 'button', onclick: () => { inp.value = /^(ping|traceroute|curl|ip route get)$/.test(c) ? `${c} ` : c; if (inp.value.endsWith(' ')) inp.focus(); else roda(); } }, c)));
  const roda = () => {
    const cmd = inp.value.trim(); if (!cmd) return;
    const r = ex.avalia(texto()); let s;
    if (r.erros.length) s = [L(`A configuração tem erro na linha ${r.erros[0].linha ?? '?'}. Corrija antes de testar.`, `The configuration has an error on line ${r.erros[0].linha ?? '?'}. Fix it before testing.`)];
    else s = rodar(r.rede, sel.value, cmd).map(tx);
    log.append(h('p', { class: 'cmd' }, `${sel.value}$ ${cmd}`), ...s.map(x => h('p', {}, x || ' ')));
    while (log.children.length > 80) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight; inp.select();
  };
  sel.addEventListener('change', sugere); sugere();
  return h('div', { class: 'tv-terminal' }, h('h4', {}, L('Terminal', 'Terminal')), chips,
    h('form', { onsubmit: e => { e.preventDefault(); roda(); } }, sel, inp, h('button', { type: 'submit' }, L('Rodar', 'Run'))), log);
}

// Devolve o elemento da bancada. aoResolver(acabouEstacao) avisa a página para atualizar as boias.
export function bancada(est, ex, { indice, aoResolver, proximo }) {
  const chave = `${est.id}.${ex.id}`, todos = est.exs.map(e => e.id);
  let pistas = 0, tentativas = 0, demo = false, semente = 1 + Math.floor(Math.random() * 1e6), pronto = !!E.avancado(est.id).ex[ex.id];
  const res = h('div', { class: 'tv-res', tabindex: '-1' }), lado = h('div', { class: 'tv-lado' }), acoes = h('div', { class: 'tv-acoes' }), pistasEl = h('ol', { class: 'tv-pistas' });
  const btPista = h('button', { type: 'button', class: 'btn tv-vazado', onclick: () => pista() }), btSol = h('button', { type: 'button', class: 'btn tv-vazado', hidden: true, onclick: () => solucao() }, L('Mostrar uma solução', 'Show a solution'));
  const rotuloPista = () => { btPista.textContent = pistas < ex.dicas.length ? L(`Pista ${pistas + 1} de ${ex.dicas.length}`, `Hint ${pistas + 1} of ${ex.dicas.length}`) : L('Sem mais pistas', 'No more hints'); btPista.toggleAttribute('disabled', pistas >= ex.dicas.length); };
  const pista = () => { if (pistas >= ex.dicas.length) return; pistasEl.append(rico(ex.dicas[pistas++], 'li')); rotuloPista(); pistasEl.lastElementChild.setAttribute('tabindex', '-1'); pistasEl.lastElementChild.focus({ preventScroll: true }); libera(); };
  const libera = () => { btSol.hidden = !(ex.solucao && pistas >= ex.dicas.length && tentativas >= 2 && !pronto); };
  const comentada = () => h('details', { class: 'tv-solucao' }, h('summary', {}, L('Comparar com uma solução possível', 'Compare with one possible solution')), codigo(ex.solucao, L('Uma solução possível', 'One possible solution')));
  const solucao = () => { demo = true; btSol.hidden = true; pistasEl.after(h('div', { class: 'tv-solucao' }, h('p', { class: 'sobre' }, L('Uma solução possível', 'One possible solution')), codigo(ex.solucao, L('Uma solução possível', 'One possible solution')), h('p', {}, L('Leia linha por linha, feche e escreva a sua. Este exercício fica anotado como resolvido com a solução aberta.', 'Read it line by line, look away and write your own. This exercise is noted as solved with the solution open.')))); };
  rotuloPista();

  function resultado(ok, titulo, corpo) {
    const ave = ternAnimada({ tamanho: 'mini' }); requestAnimationFrame(() => ave.reagir(ok ? 'feliz' : 'pensa'));
    setTimeout(() => { if (matchMedia('(max-width: 1000px)').matches && ex.tipo !== 'campos') res.scrollIntoView({ block: 'start' }); }, 0);
    limpar(res).append(h('div', { class: `tv-veredito ${ok ? 'ok' : 'nao'}`, role: ok ? 'status' : 'alert' }, ave.el, h('p', {}, titulo)), corpo);
  }
  function resolveu(corpo) {
    pronto = true;
    const acabou = E.resolverAvancado(est.id, ex.id, todos, { pista: pistas, demo });
    ev('resposta', { licao: est.id, exercicio: chave, acertou: true });
    const prox = proximo();
    resultado(true, acabou ? L('Estação ligada! O cabo segue para o próximo trecho.', 'Station connected! The cable runs on to the next stretch.') : L('Resolvido.', 'Solved.'), [corpo, ex.solucao && !demo ? comentada() : null, h('div', { class: 'acoes esq' }, prox ? h('button', { type: 'button', class: 'btn tv-ouro', onclick: prox.ir }, prox.texto) : h('a', { class: 'btn tv-ouro', href: '#/travessia' }, L('Voltar ao mapa da travessia', 'Back to the crossing map')))]);
    btSol.hidden = true; aoResolver(acabou);
  }
  const falhou = (titulo, corpo) => { tentativas++; ev('resposta', { licao: est.id, exercicio: chave, acertou: false }); resultado(false, titulo, corpo); libera(); };

  const cab = h('div', { class: 'tv-ex-cab' }, h('p', { class: 'sobre' }, L(`Exercício ${indice + 1} de ${est.exs.length}`, `Exercise ${indice + 1} of ${est.exs.length}`)), h('h3', { tabindex: '-1' }, tx(ex.titulo)), ...paragrafos(ex.pede), ex.cod ? codigo(ex.cod, L('Dados do exercício', 'Exercise data'), 'dados') : null);
  const principal = h('div', { class: 'tv-principal' });

  if (ex.tipo === 'config' || ex.tipo === 'filtro') {
    const inicial = naLingua(ex.inicial), filtro = ex.tipo === 'filtro';
    const ed = editor(E.rascunho(chave) ?? inicial, { rotulo: filtro ? L('Filtro de exibição', 'Display filter') : L('Configuração', 'Configuration'), titulo: filtro ? L('Seu filtro', 'Your filter') : L('Sua configuração', 'Your configuration'), minimo: filtro ? 2 : 8, aoMudar: v => E.guardarRascunho(chave, v === inicial ? null : v) });
    const mapa = ex.cena ? mapaRede(ex.cena) : null, painel = h('div', { class: 'tv-painel' });
    if (mapa) lado.append(mapa.el);
    if (filtro) painel.append(captura(ex.captura(semente)));
    lado.append(painel);
    if (ex.terminal) lado.append(terminal(ex, ed.texto));
    const testar = () => {
      const r = ex.avalia(ed.texto(), semente);
      if (r.vista) limpar(painel).append(vista(r.vista));
      if (r.erros.length) {
        ed.erros(r.erros.map(e => e.linha)); mapa?.focar(null);
        return falhou(L('Ainda não dá para testar.', 'It cannot be tested yet.'), h('ul', { class: 'tv-provas' }, r.erros.slice(0, 6).map(e => h('li', { class: 'nao' }, h('div', { class: 'tv-prova' }, h('span', { class: 'tv-sinal', 'aria-hidden': 'true' }, '×'), h('span', { class: 'tv-prova-txt' }, e.linha ? h('b', {}, L(`Linha ${e.linha}`, `Line ${e.linha}`)) : null, rico(e.msg, 'span')))))));
      }
      const bts = [], lista = h('ul', { class: 'tv-provas' }, r.provas.map((p, k) => { const li = linhaProva(p, mapa && p.cam?.length ? () => { mostra(k); if (matchMedia('(max-width: 1000px)').matches) mapa.el.scrollIntoView({ block: 'center' }); } : null); bts.push(li.querySelector('button')); return li; }));
      const mostra = k => { const p = r.provas[k]; bts.forEach((b, j) => b?.setAttribute('aria-pressed', String(j === k))); mapa.focar({ cam: p.cam, queda: p.queda, caidos: p.caidos, ok: p.ok }); };
      const bom = r.provas.filter(p => p.ok).length, ok = r.provas.length > 0 && bom === r.provas.length;
      if (ok) resolveu(lista); else falhou(L(`${bom} de ${r.provas.length} testes passaram.`, `${bom} of ${r.provas.length} tests passed.`), lista);
      if (mapa) { const k = r.provas.findIndex(p => !p.ok && p.cam?.length), q = k >= 0 ? k : r.provas.findIndex(p => p.cam?.length); if (q >= 0) mostra(q); else mapa.focar(null); }
    };
    ed.ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); testar(); } });
    let certeza = false;
    const zera = h('button', { type: 'button', class: 'btn tv-vazado', onclick: () => { if (!certeza) { certeza = true; zera.textContent = L('Apagar o que escrevi?', 'Discard what I wrote?'); return; } certeza = false; zera.textContent = L('Recomeçar', 'Start over'); ed.por(inicial); } }, L('Recomeçar', 'Start over'));
    acoes.append(h('button', { type: 'button', class: 'btn tv-ouro', onclick: testar }, icone('seguir'), filtro ? L('Filtrar', 'Filter') : L('Testar na rede', 'Test it')), btPista, zera, btSol);
    principal.append(ed.el, acoes, pistasEl, res);
  } else if (ex.tipo === 'campos') {
    const corpo = h('div', { class: 'tv-campos' }), cod = h('div', {});
    let g = null, els = [];
    const monta = () => {
      g = ex.gera(rng(semente)); els = [];
      limpar(cod).append(g.cod ? codigo(g.cod, L('Dados do exercício', 'Exercise data'), 'dados') : null);
      limpar(corpo).append(g.campos.map((c, k) => {
        const id = `tv-${est.id}-${ex.id}-${k}`; let ctl;
        if (c.opcoes) { const op = c.opcoes, ord = op.every(([v]) => /^\d+$/.test(v)) ? op.map((_, i) => i) : ordemNaTela(op.map(o => [o[0], semente, c.id])); ctl = h('select', { id }, h('option', { value: '' }, L('Escolha', 'Choose')), ord.map(i => h('option', { value: op[i][0] }, tx(op[i][1])))); } else ctl = h('input', { id, type: 'text', inputmode: c.largo ? 'text' : 'decimal', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
        const msg = h('p', { class: 'tv-campo-msg', id: `${id}-m` }); els.push({ c, ctl, msg });
        return h('div', { class: `tv-campo${c.largo ? ' largo' : ''}${c.mono ? ' mono' : ''}` }, h('label', { for: id }, tx(c.rotulo)), h('div', { class: 'tv-campo-ctl' }, ctl, c.un ? h('span', {}, c.un) : null), msg);
      }));
    };
    const conferir = () => {
      let certos = 0;
      for (const { c, ctl, msg } of els) { const e = c.confere(ctl.value); ctl.setAttribute('aria-invalid', String(!!e)); ctl.setAttribute('aria-describedby', msg.id); ctl.closest('.tv-campo').classList.toggle('ok', !e); ctl.closest('.tv-campo').classList.toggle('nao', !!e); limpar(msg).append(e ? rico(e, 'span') : h('span', {}, L('Certo.', 'Right.'))); if (!e) certos++; }
      if (certos === els.length) { const ja = pronto; resolveu(null); if (!ja) anunciar(L('Resolvido.', 'Solved.')); } else { falhou(L(`${certos} de ${els.length} certos.`, `${certos} of ${els.length} right.`), null); els.find(x => x.ctl.getAttribute('aria-invalid') === 'true')?.ctl.focus(); }
    };
    monta();
    acoes.append(h('button', { type: 'submit', class: 'btn tv-ouro' }, L('Conferir', 'Check')), btPista, h('button', { type: 'button', class: 'btn tv-vazado', onclick: () => { semente = 1 + Math.floor(Math.random() * 1e6); res.replaceChildren(); monta(); } }, L('Outros números', 'Other numbers')));
    lado.append(cod);
    principal.append(h('form', { onsubmit: e => { e.preventDefault(); conferir(); }, novalidate: true }, corpo, acoes), pistasEl, res);
  } else {
    const ops = ex.opcoes.map(o => ({ texto: o.t, ok: o.ok, fb: o.fb }));
    const gr = escolha(ops, (o, i, b) => { gr.querySelectorAll('.opcao').forEach(x => x.classList.remove('certa', 'errada')); b.classList.add(o.ok ? 'certa' : 'errada'); if (o.ok) resolveu(rico(o.fb)); else falhou(L('A evidência não sustenta isso.', 'The evidence does not support that.'), rico(o.fb)); }, tx(ex.titulo));
    acoes.append(btPista); principal.append(gr, acoes, pistasEl, res);
  }
  return h('div', { class: `tv-bancada tipo-${ex.tipo}${lado.childElementCount ? '' : ' so'}` }, cab, h('div', { class: 'tv-duas' }, principal, lado.childElementCount ? lado : null));
}
