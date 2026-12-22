// Tern.net: revisão espaçada e meta semanal.
// As perguntas saem das missões já concluídas: o "Confira" da lição, as perguntas de revisão de cada missão
// (o mesmo conceito num contexto novo, como pede o GDD) e as etapas que não dependem da bancada.
// Caixas de Leitner: acertar empurra a pergunta para mais longe (1, 3, 7, 16 e 35 dias); errar a traz de volta.
import { t, tx, L } from './i18n.js';
import { h, anunciar, limpar, fala, retorno, escolha, rico } from './ui.js';
import * as E from './estado.js';
import { criarBancada } from './bancadas.js';
import { conferirNumero } from './logica.js';
import { ev } from './metricas.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';

export const INTERV = [1, 1, 3, 7, 16, 35];
const POR_SESSAO = 5;
const diaDe = ms => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / 86400000);

function semente(str) { let x = 0; for (const c of str) x = (x * 31 + c.charCodeAt(0)) >>> 0; return () => ((x = (x * 1103515245 + 12345) >>> 0) / 2 ** 32); }
const embaralhar = (lista, chave) => { const r = semente(chave); return lista.map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]); };

export function itensDisponiveis(C) {
  const st = E.estado();
  const itens = [];
  for (const mid of C.ordem) {
    const def = C.missoes[mid], reg = st.missoes[mid];
    if (!def || !reg?.concluida) continue;
    const desde = reg.concluidaEm ? diaDe(reg.concluidaEm) : E.hoje() - 1;
    const base = { mid, def, desde };
    if (def.licao?.confira) itens.push({ ...base, id: `conf:${mid}`, quem: def.quem, pergunta: def.licao.confira.pergunta, resposta: { tipo: 'escolha', opcoes: def.licao.confira.opcoes } });
    (def.revisao || []).forEach((rv, k) => itens.push({ ...base, id: `rev:${mid}:${k}`, quem: rv.quem || def.quem, pergunta: rv.pergunta, dados: rv.dados, resposta: rv.resposta }));
    [...def.etapas, def.transferencia].forEach((et, i) => {
      if (!et || et.bancada || et.previsao || !et.resposta || !['escolha', 'numero'].includes(et.resposta.tipo)) return;
      itens.push({ ...base, id: `et:${mid}:${i}`, quem: et.quem || def.quem, pergunta: et.pergunta, dados: et.dados, resposta: et.resposta, pistas: et.pistas });
    });
  }
  return itens;
}

export function itensDevidos(C) {
  const d = E.hoje(), rev = E.estado().revisao || {};
  return itensDisponiveis(C)
    .filter(i => { const r = rev[i.id]; return r ? d - r.t >= INTERV[r.b] : d - i.desde >= 1; })
    .sort((a, b) => ((rev[a.id]?.b ?? -1) - (rev[b.id]?.b ?? -1)) || ((rev[a.id]?.t ?? a.desde) - (rev[b.id]?.t ?? b.desde)));
}

export function proximaRevisaoEm(C) {
  const d = E.hoje(), rev = E.estado().revisao || {};
  const prazos = itensDisponiveis(C).map(i => { const r = rev[i.id]; return r ? r.t + INTERV[r.b] - d : i.desde + 1 - d; });
  return prazos.length ? Math.max(0, Math.min(...prazos)) : null;
}

function montarSessao(C) {
  const dev = itensDevidos(C);
  if (dev.length) return { fila: dev.slice(0, POR_SESSAO), treino: false };
  return { fila: embaralhar(itensDisponiveis(C), String(Date.now())).slice(0, POR_SESSAO), treino: true };
}

// ---------- cartão do mapa: revisão do dia + meta semanal ----------
const textoMeta = (meta, feitos) => meta
  ? L(`Esta semana: ${Math.min(feitos, meta)} de ${meta} dias`, `This week: ${Math.min(feitos, meta)} of ${meta} days`) + (feitos >= meta ? L(' · meta batida!', ' · goal reached!') : '')
  : L('Sem meta. Se quiser, escolha quantos dias por semana pretende jogar; ninguém cobra.', 'No goal. If you like, pick how many days a week you plan to play; nobody keeps score.');

export function cartaoRevisao(C) {
  const disp = itensDisponiveis(C);
  const dev = itensDevidos(C);
  const st = E.estado();
  const meta = st.meta?.porSemana || 0;
  const feitos = E.diasNaSemana();
  const pontos = h('span', { class: 'meta-pontos', 'aria-hidden': 'true' });
  const txt = h('span', { class: 'meta-txt' });
  const desenharMeta = m => {
    txt.textContent = textoMeta(m, feitos);
    limpar(pontos).append(...Array.from({ length: m }, (_, i) => h('i', { class: i < feitos ? 'on' : '' })));
  };
  const sel = h('select', { id: 'meta-semana' },
    [0, 1, 2, 3, 5].map(n => h('option', { value: n, selected: n === meta }, n ? L(`${n} ${n === 1 ? 'dia' : 'dias'} por semana`, `${n} ${n === 1 ? 'day' : 'days'} a week`) : L('Sem meta', 'No goal'))));
  sel.addEventListener('change', () => { const m = Number(sel.value); E.definirMeta(m); desenharMeta(m); anunciar(txt.textContent); });
  desenharMeta(meta);

  let corpo;
  if (dev.length) {
    const n = Math.min(dev.length, POR_SESSAO);
    corpo = [h('p', {}, h('b', {}, L(`${n} ${n === 1 ? 'pergunta' : 'perguntas'} para hoje.`, `${n} ${n === 1 ? 'question' : 'questions'} for today.`)), ' ',
      L('Lembrar depois de alguns dias é o que faz a ideia ficar.', 'Remembering after a few days is what makes an idea stick.')),
    h('a', { class: 'btn primario', href: '#/revisao' }, L('Começar a revisão', 'Start the review'))];
  } else if (disp.length) {
    const em = proximaRevisaoEm(C);
    corpo = [h('p', {}, em > 0 ? L(`Nada vence hoje. A próxima pergunta volta em ${em} ${em === 1 ? 'dia' : 'dias'}.`, `Nothing is due today. The next question comes back in ${em} ${em === 1 ? 'day' : 'days'}.`) : L('Nada vence hoje.', 'Nothing is due today.')),
      h('a', { class: 'btn alt mini', href: '#/revisao' }, L('Treinar mesmo assim', 'Practise anyway'))];
  } else {
    corpo = [h('p', {}, L('Conclua uma missão: as perguntas dela voltam aqui a partir de amanhã, em intervalos cada vez maiores.', 'Complete a mission: its questions come back here from tomorrow, at growing intervals.'))];
  }
  return h('section', { class: 'revisao-cartao', 'aria-labelledby': 'rev-t' },
    h('div', { class: 'rev-corpo' }, h('h2', { id: 'rev-t' }, L('Revisão do dia', 'Daily review')), ...corpo),
    h('div', { class: 'meta-semana' }, h('label', { for: 'meta-semana' }, L('Meta semanal (opcional)', 'Weekly goal (optional)')), sel, pontos, txt));
}

// ---------- tela de revisão: uma pergunta por vez ----------
export function telaRevisao(C, raiz) {
  const { fila, treino } = montarSessao(C);
  const total = fila.length;
  const antes = idsGanhas(C, E.estado());
  let i = 0, deprimeira = 0;
  const palco = h('div', { class: 'rev-palco' });
  limpar(raiz).append(h('article', { class: 'revisao envelope' },
    h('a', { class: 'voltar', href: '#/' }, '← ', t('voltarMapa')),
    h('p', { class: 'sobre' }, !total ? 'Tern.net' : treino ? L('Treino livre', 'Free practice') : L('Revisão espaçada', 'Spaced review')),
    h('h1', { tabindex: '-1' }, !total ? L('Revisão espaçada', 'Spaced review') : treino ? L('Treinar o que já foi visto', 'Practise what you have seen') : L('Revisão do dia', 'Daily review')),
    h('p', { class: 'lead' }, !total
      ? L('A revisão começa depois da primeira missão. As perguntas voltam em dias espaçados, na hora em que você estaria esquecendo.', 'Review starts after your first mission. Questions come back on spaced days, right when you would start to forget.')
      : treino
      ? L('Nada vence hoje, então este treino não mexe nos intervalos. Perguntas sorteadas das missões concluídas.', 'Nothing is due today, so this practice does not change the intervals. Random questions from completed missions.')
      : L('Perguntas de missões que você já concluiu, às vezes num lugar novo. Acertar de primeira empurra a pergunta para mais longe; errar a traz de volta logo.', 'Questions from missions you have completed, sometimes in a new setting. Getting it right first time pushes the question further away; a miss brings it back soon.')),
    palco));
  if (!total) {
    palco.append(h('a', { class: 'btn primario', href: '#/' }, L('Seguir a jornada', 'Continue the journey')));
    return () => {};
  }
  const registrar = (it, ok) => { if (ok) deprimeira++; if (!treino) E.responderRevisao(it.id, ok); };

  function mostrar() {
    const it = fila[i];
    const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
    const seguir = h('button', { class: 'btn primario', type: 'button', hidden: true, onclick: () => { i++; if (i < total) mostrar(); else fim(); } }, i + 1 < total ? L('Próxima pergunta', 'Next question') : L('Ver como foi', 'See how it went'));
    const cab = h('p', { class: 'rev-prog' }, L(`Pergunta ${i + 1} de ${total}`, `Question ${i + 1} of ${total}`), ' · ', h('span', {}, tx(it.def.titulo)));
    let primeira = true, feita = false;
    const certo = fb => { feita = true; registrar(it, primeira); limpar(ret).append(retorno('ok', t('ok'), fb)); seguir.hidden = false; seguir.focus(); };
    const errado = fb => { if (primeira) registrar(it, false); primeira = false; limpar(ret).append(retorno('nao', t('nao'), fb)); };
    let resp;
    if (it.resposta.tipo === 'numero') {
      const inp = h('input', { id: `rev-num-${i}`, type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'campo-num' });
      const enviar = () => {
        if (feita) return;
        const c = conferirNumero(inp.value, it.resposta);
        if (c.motivo === 'invalido') { limpar(ret).append(retorno('aviso', t('quase'), t('numeroInvalido'))); return; }
        if (c.ok) certo(null); else errado(c.erro?.fb || it.resposta.fb || L('Ainda não. Refaça a conta com calma.', 'Not yet. Redo the calculation calmly.'));
      };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); enviar(); } });
      resp = h('div', {}, it.resposta.pergunta ? rico(it.resposta.pergunta) : null,
        h('p', { class: 'campo' }, h('label', { for: inp.id }, t('suaResposta')), inp, it.resposta.unidade ? h('span', { class: 'unidade' }, tx(it.resposta.unidade)) : null,
          h('button', { class: 'btn primario', type: 'button', onclick: enviar }, t('responder'))));
    } else {
      const grupo = escolha(it.resposta.opcoes, (o, k, b) => {
        if (b.classList.contains('errada') || feita) return;
        if (o.ok) { b.classList.add('certa'); grupo.querySelectorAll('button').forEach(x => x.setAttribute('aria-disabled', 'true')); certo(o.fb); }
        else { b.classList.add('errada'); b.setAttribute('aria-disabled', 'true'); errado(o.fb); }
      });
      resp = h('div', {}, it.resposta.pergunta ? rico(it.resposta.pergunta) : null, grupo);
    }
    limpar(palco).append(h('div', { class: 'rev-item', 'data-item': it.id }, cab, fala(it.quem, ...[].concat(it.pergunta).map(p => rico(p))),
      it.dados ? criarBancada({ tipo: 'tabela', ...it.dados }).el : null, resp, ret, h('div', { class: 'acoes' }, seguir)));
    palco.querySelector('.opcao, input')?.focus();
  }

  function fim() {
    if (!treino) E.concluirRevisao(); else { E.registrarAtividade(); E.salvar(); }
    ev('treino', { acertou: deprimeira === total, detalhe: `${deprimeira}/${total}${treino ? ':livre' : ''}` });
    const novas = novasDesde(C, E.estado(), antes);
    const em = proximaRevisaoEm(C);
    limpar(palco).append(h('div', { class: 'resultado' },
      h('h2', { tabindex: '-1' }, L('Revisão feita', 'Review done')),
      h('p', { class: 'nivel' }, L(`De primeira: ${deprimeira} de ${total}`, `First time: ${deprimeira} of ${total}`)),
      h('p', {}, deprimeira === total
        ? L('Tudo de primeira. As próximas voltas ficam mais espaçadas.', 'All first time. The next rounds will be further apart.')
        : L('O que escapou volta amanhã. Não é castigo: é assim que a memória firma.', 'What slipped comes back tomorrow. It is not a penalty: that is how memory sets.')),
      em != null ? h('p', { class: 'small' }, em > 0 ? L(`Próxima revisão em ${em} ${em === 1 ? 'dia' : 'dias'}.`, `Next review in ${em} ${em === 1 ? 'day' : 'days'}.`) : L('Ainda há perguntas vencidas para hoje.', 'There are still questions due today.')) : null,
      avisoNovas(novas),
      h('div', { class: 'acoes' }, h('a', { class: 'btn primario', href: '#/' }, t('voltarMapa')))));
    palco.querySelector('h2').focus();
    anunciar(L('Revisão feita', 'Review done'));
  }
  mostrar();
  return () => {};
}
