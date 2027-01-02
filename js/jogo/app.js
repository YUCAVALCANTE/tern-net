// Tern.net: entrada do jogo. Carrega o conteúdo, aplica os ajustes e troca de tela pelo endereço:
// #/ (início: o arquipélago vivo, a jornada e os 10 mundos), #/diagnostico, #/diario, #/revisao, #/certificado,
// #/projeto (projeto final), #/travessia e #/travessia/<estação> (nível avançado), #/licao/<missao> e #/missao/<missao> (tela focada). #/mapa e #/antes, de versões antigas, abrem o início.
import { recado } from './cuidados.js';
import { nomeDoMundo, nomeDoAto } from './nomes.js';
import { t, tx, L, setLang, getLang } from './i18n.js';
import { h, anunciar, limpar, rico, retorno, icone, cliqueSeparado } from './ui.js';
import { ternAnimada, retratoVivo, sincronizarMovimento, reagirTodos } from './mascote.js';
import { ligarSons, somLigado, vozLigada, som, vozDoBicho } from './sons.js';
import { andarNoMapa } from './caminho.js';
import { cenaArquipelago, ilhaMundo, bichosAto, rotaEntre, LUGARES } from './arquipelago.js';
import { abrirFoco, fecharFoco } from './foco.js';
import { xpTotal, nivelAtual, sequencia, liberada, proxima, feita } from './jornada.js';
import * as E from './estado.js';
import { mostrarLicao, abrirMissao } from './motor.js';
import { nivel, xp, calibracao } from './logica.js';
import { cartaoRevisao, telaRevisao } from './revisao.js';
import { secaoConquistas } from './conquistas.js';
import { iniciarConta, botaoConta, usuario, telaDeConsulta } from './conta.js';
import { iniciarMetricas } from './metricas.js';
import { telaCertificado, cursoCompleto } from './certificado.js';
import { telaProjeto, carregarProjeto, projetoAprovado } from './projeto.js';
import { ordemNaTela } from './ordem.js';
import { telaMapa, faixaInicio } from '../travessia/mapa.js';
import { telaEstacao } from '../travessia/estacao.js';
import { ESTACOES } from '../travessia/progresso.js';

const raiz = document.getElementById('app');
const CHAVE_IDIOMA = 'code-fauna-idioma'; // a mesma da ementa e do hub: o idioma acompanha a pessoa
let C = null, encerrarTela = null;

async function carregarConteudo() {
  const base = new URL('../../conteudo/', import.meta.url);
  const j = await (await fetch(new URL('mundos.json', base))).json();
  const ids = j.mundos.flatMap(m => m.missoes);
  const missoes = Object.fromEntries(await Promise.all(ids.map(async id => [id, await (await fetch(new URL(`missoes/${id}.json`, base))).json()])));
  const projeto = await carregarProjeto().catch(() => null);
  return { mundos: j.mundos, missoes, ordem: ids, atos: j.atos, futuros: j.futuros, projeto };
}

document.addEventListener('click', e => { if (e.target.closest?.('.tern-viva')) { reagirTodos('feliz'); vozDoBicho(); } });

function aplicarAjustes() {
  const a = E.estado().ajustes;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  ligarSons(a.sons !== false, a.somBicho !== false);
  document.documentElement.classList.toggle('texto-maior', !!a.textoMaior);
  document.documentElement.classList.toggle('alto-contraste', !!a.contraste);
  document.documentElement.classList.toggle('sem-movimento', a.animacoes === false || (a.animacoes == null && reduz));
  sincronizarMovimento();
  dispatchEvent(new Event('cf-movimento'));
}

function idiomaInicial() {
  const url = new URLSearchParams(location.search).get('lang');
  if (url === 'pt' || url === 'en') return url;
  const a = E.estado().ajustes.idioma;
  if (a) return a;
  try { const v = localStorage.getItem(CHAVE_IDIOMA); if (v === 'pt' || v === 'en') return v; } catch { /* sem armazenamento */ }
  return /^pt/i.test(navigator.language || '') ? 'pt' : 'en';
}

function trocarIdioma(l) {
  setLang(l);
  E.ajustar('idioma', l);
  try { localStorage.setItem(CHAVE_IDIOMA, l); } catch { /* sem armazenamento */ }
  montarTopo();
  rota();
}

// ---------- topo ----------
function montarTopo() {
  const topo = document.getElementById('topo');
  limpar(topo).append(h('div', { class: 'envelope topo-linha' },
    h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': L('Voltar para a Code Fauna', 'Back to Code Fauna') }, h('span', { 'aria-hidden': 'true' }, '<'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna')),
    h('a', { class: 'marca', href: '#/' }, h('img', { src: new URL('../../img/icone.svg', import.meta.url).href, alt: '', width: 34, height: 34, class: 'marca-icone' }), h('span', {}, 'Tern', h('b', {}, '.'), 'net')),
    h('nav', { class: 'menu', 'aria-label': L('Jogo', 'Game') },
      h('a', { href: '#/' }, L('Início', 'Home')), h('a', { href: '#/diario' }, t('diario')), h('a', { href: '#/revisao' }, L('Revisão', 'Review'))),
    h('div', { class: 'controles' },
      botaoConta(),
      h('button', { class: 'botao-icone', type: 'button', onclick: abrirAjustes }, t('ajustes')),
      h('div', { class: 'idioma', role: 'group', 'aria-label': 'Idioma / Language' },
        ['pt', 'en'].map(l => h('button', { type: 'button', 'aria-pressed': String(getLang() === l), onclick: () => trocarIdioma(l) }, l.toUpperCase())))),
    menuCelular()));
  marcarMenu();
}
// Em tela estreita o topo é uma linha só: marca, "Menu" e idioma. O resto abre por aqui.
function menuCelular() {
  const lista = h('div', { class: 'menu-lista', id: 'menu-lista', hidden: true });
  const abre = v => { lista.hidden = !v; bt.setAttribute('aria-expanded', String(v)); };
  const bt = h('button', { class: 'botao-icone', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'menu-lista', onclick: () => abre(lista.hidden) }, 'Menu');
  const caixa = h('div', { class: 'menu-cel' }, bt, lista);
  lista.append(h('a', { href: '#/' }, L('Início', 'Home')), h('a', { href: '#/diario' }, t('diario')), h('a', { href: '#/revisao' }, L('Revisão', 'Review')), h('a', { href: '#/travessia' }, L('Grande Travessia', 'Great Crossing')),
    botaoConta(), h('button', { type: 'button', class: 'botao-icone', onclick: abrirAjustes }, t('ajustes')), h('a', { href: '/code-fauna/' }, '← Code Fauna'));
  lista.addEventListener('click', e => { if (e.target.closest('a, button')) abre(false); });
  caixa.addEventListener('keydown', e => { if (e.key === 'Escape' && !lista.hidden) { abre(false); bt.focus(); } });
  caixa.addEventListener('focusout', e => { if (e.relatedTarget && !caixa.contains(e.relatedTarget)) abre(false); });
  document.addEventListener('pointerdown', e => { if (!caixa.contains(e.target)) abre(false); });
  return caixa;
}
function marcarMenu() {
  const tela = (location.hash.match(/^#\/([\w-]+)/) || [])[1] || '';
  const alvo = ['', 'inicio', 'mapa', 'antes'].includes(tela) ? '#/' : `#/${tela}`;
  document.querySelectorAll('.menu a, .menu-lista a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === alvo));
}

function abrirAjustes() {
  const a = E.estado().ajustes;
  const voltar = document.activeElement;
  const caixa = (rotulo, valor, aoMudar) => h('label', { class: 'ajuste' },
    h('input', { type: 'checkbox', checked: valor, onchange: e => { aoMudar(e.target.checked); aplicarAjustes(); } }), h('span', {}, rotulo));
  let confirmar = false; const separado = cliqueSeparado();
  const apagar = h('button', { class: 'btn perigo mini', type: 'button', onclick: e => {
    if (!separado(e)) return;
    if (!confirmar) { confirmar = true; apagar.textContent = t('apagarQ'); return; }
    E.limparProgresso(usuario()?.id); anunciar(t('apagado')); fechar(); rota();
  } }, usuario() ? L('Apagar meu progresso neste aparelho e na conta', 'Delete my progress on this device and in the account') : t('apagarProgresso'));
  const fechar = () => { dlg.close(); dlg.remove(); voltar?.focus?.(); };
  const dlg = h('dialog', { class: 'ajustes', 'aria-labelledby': 'aj-t' },
    h('div', { class: 'aj-cab' }, h('h2', { id: 'aj-t' }, t('ajustes')), h('button', { class: 'botao-icone', type: 'button', 'aria-label': t('fechar'), onclick: () => fechar() }, '✕')),
    caixa(L('Sons do jogo', 'Game sounds'), somLigado(), v => { E.ajustar('sons', v); if (v) { ligarSons(true, vozLigada()); som('certo'); } }),
    caixa(L('Som do bicho', 'Animal sounds'), vozLigada(), v => { E.ajustar('somBicho', v); if (v) { ligarSons(somLigado(), true); vozDoBicho(); } }),
    caixa(t('textoMaior'), !!a.textoMaior, v => E.ajustar('textoMaior', v)),
    caixa(t('contraste'), !!a.contraste, v => E.ajustar('contraste', v)),
    caixa(t('animacoes'), !document.documentElement.classList.contains('sem-movimento'), v => E.ajustar('animacoes', v)),
    caixa(L('Métricas anônimas', 'Anonymous metrics'), a.metricas !== false, v => E.ajustar('metricas', v)),
    h('p', { class: 'small aj-nota' }, L('Contam, sem nome nem conta, em que etapa as pessoas param e que erro mais confunde, para melhorar as missões. Nada do que você digita é enviado. Com “Não rastrear” ligado no navegador, nada sai.', 'They count, with no name or account, where people stop and which mistake confuses most, to improve the missions. Nothing you type is sent. With “Do Not Track” on in your browser, nothing is sent.')),
    h('hr'), apagar);
  dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  document.body.append(dlg);
  dlg.showModal();
}

// ---------- telas ----------
const EMENTA = new URL('../../ementa/', import.meta.url).href;

function destinoMissao(id) {
  const st = E.estado();
  return st.licoes[id] || st.missoes[id] ? `#/missao/${id}` : `#/licao/${id}`;
}

function statusMissao(id) {
  const st = E.estado();
  const r = st.missoes[id];
  const total = C.missoes[id].etapas.length;
  if (r?.concluida) return { classe: 'concluida', texto: `${t('concluida')} · ${t(`nivel${nivel(r, total) || 1}`)}`, icone: 'visto' };
  if (!liberada(C, st, id)) return { classe: 'travada', texto: L('Conclua a missão anterior', 'Finish the previous mission'), icone: 'cadeado' };
  if (r?.pulada && !(r.passo > 0)) return { classe: 'pulada', texto: L('Você já sabe · pode jogar quando quiser', 'You already know it · play any time'), icone: 'visto' };
  if (r && (r.passo > 0 || Object.keys(r.etapas || {}).length)) return { classe: 'andamento', texto: t('emAndamento'), icone: 'seguir' };
  return { classe: 'nova', texto: t('nova'), icone: 'seguir' };
}

const minutos = def => 6 + def.etapas.length * 4 + 4; // lição curta + etapas + caso novo

function telaInicio() {
  const st = E.estado();
  const id = proxima(C, st);
  const total = xpTotal(st);
  const nv = nivelAtual(total);
  const concluidas = C.ordem.filter(x => st.missoes[x]?.concluida).length;
  const seq = sequencia(st.dias, E.hoje());
  const primeiraVez = !Object.keys(st.missoes).length && !Object.keys(st.licoes).length;
  const def = id ? C.missoes[id] : null;
  const mundo = def ? C.mundos.find(m => m.missoes.includes(id)) : null;
  const faltam = mundo ? mundo.missoes.filter(x => !feita(st, x)).length : 0;
  const TOTAL_MUNDOS = (C.atos || []).reduce((n, a) => n + a.mundos.length, 0) || C.mundos.length;

  let fala;
  const ultimo = C.mundos[C.mundos.length - 1].numero, todos = C.mundos.length >= TOTAL_MUNDOS;
  const comProjeto = todos && C.projeto, projetoOk = projetoAprovado();
  if (!def && comProjeto && !projetoOk) fala = L(`Você conectou os ${TOTAL_MUNDOS} mundos! Falta o projeto final: desenhar a rede do arquipélago inteiro.`, `You connected all ${TOTAL_MUNDOS} worlds! The final project is left: design the whole archipelago's network.`);
  else if (!def) fala = todos ? L(`Você concluiu os ${TOTAL_MUNDOS} mundos e o projeto final! O certificado já está pronto.`, `You completed all ${TOTAL_MUNDOS} worlds and the final project! Your certificate is ready.`)
    : L(`Você concluiu os mundos 01 a ${ultimo}! O certificado já está pronto, e os próximos mundos chegam aos poucos.`, `You completed worlds 01 to ${ultimo}! Your certificate is ready, and the next worlds arrive gradually.`);
  else if (primeiraVez) fala = L('Oi! Eu sou a Tern. Levo mensagens entre as ilhas do arquipélago, mas as rotas vivem caindo e ninguém sabe direito por quê. Me ajuda? Aqui a gente aprende mexendo na rede: você prevê, testa e vê se acertou.', 'Hi! I\'m Tern. I carry messages between the islands of the archipelago, but the routes keep failing and nobody really knows why. Will you help? Here we learn by working the network: you predict, test and see if you were right.');
  else fala = faltam > 1 ? L(`Faltam ${faltam} missões para fechar o mundo ${mundo.numero}.`, `${faltam} missions left to close world ${mundo.numero}.`) : L(`Última missão do mundo ${mundo.numero}. Vamos?`, `Last mission of world ${mundo.numero}. Shall we?`);

  const ave = retratoVivo('inicio-ave');
  const botao = def
    ? h('a', { class: 'btn primario btn-jornada', href: destinoMissao(id), onclick: () => E.marcarAntes() }, icone('seguir'), primeiraVez ? L('Começar a jornada', 'Start the journey') : L('Continuar a jornada', 'Continue the journey'))
    : comProjeto && !projetoOk
      ? h('a', { class: 'btn primario btn-jornada', href: '#/projeto' }, icone('seguir'), L('Fazer o projeto final', 'Do the final project'))
      : h('a', { class: 'btn primario btn-jornada', href: '#/certificado' }, L('Ver o certificado', 'See the certificate'));
  const fracNivel = nv.prox ? (total - nv.base) / (nv.prox - nv.base) : 1;

  const painel = h('section', { class: 'painel-jornada', 'aria-labelledby': 'jornada-t' },
    h('p', { class: 'ficha-bordo' }, L(`Diário de bordo · entrada ${concluidas + 1}`, `Logbook · entry ${concluidas + 1}`)),
    h('div', { class: 'jornada-fala' }, ave,
      h('div', { class: 'jornada-balao' },
        def ? h('p', { class: 'sobre' }, `${t('mundo', { n: mundo.numero })} · `, nomeDoMundo(mundo.nome)) : null,
        def ? h('p', { class: 'jornada-tempo' }, primeiraVez ? L(`1ª pergunta em 1 min · missão de uns ${minutos(def)} min`, `1st question in 1 min · about ${minutos(def)} min in all`) : L(`Uns ${minutos(def)} minutos`, `About ${minutos(def)} minutes`)) : h('p', { class: 'sobre' }, L('Jornada concluída', 'Journey complete')),
        h('h2', { id: 'jornada-t' }, def ? tx(def.titulo) : L(`Mundos 01 a ${ultimo} conectados`, `Worlds 01 to ${ultimo} connected`)),
        h('p', {}, fala))),
    botao,
    h('div', { class: 'nivel-linha' }, h('span', { class: 'nivel-pilula' }, L(`Nível ${nv.numero}`, `Level ${nv.numero}`)), h('b', {}, nv.nome)),
    h('div', { class: 'barra-nivel', role: 'progressbar', 'aria-label': L('Progresso até o próximo nível', 'Progress to the next level'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(fracNivel * 100)) }, h('span', { class: 'barra-nivel-int' })),
    h('p', { class: 'placar' },
      nv.prox ? L(`${total}/${nv.prox} XP · próximo: ${nv.proxNome}`, `${total}/${nv.prox} XP · next: ${nv.proxNome}`) : `${total} XP`,
      ` · ${L(`${concluidas}/${C.ordem.length} missões`, `${concluidas}/${C.ordem.length} missions`)} · `,
      h('span', { class: 'sequencia' }, icone('chama'), seq === 1 ? L('1 dia seguido', '1 day in a row') : L(`${seq} dias seguidos`, `${seq} days in a row`))),
    h('div', { class: 'jornada-botoes' },
      def ? h('a', { class: 'btn alt', href: '#/diagnostico' }, L('Já sei um pouco: diagnóstico', 'I know a bit: diagnostic')) : null,
      h('a', { class: 'btn alt', href: '#/diario' }, t('diario')),
      h('a', { class: 'btn alt', href: '#/revisao' }, L('Revisão', 'Review')),
      h('a', { class: 'btn alt', href: '#/travessia' }, L('Nível avançado', 'Advanced level')),
      cursoCompleto(C) && def ? h('a', { class: 'btn alt', href: '#/certificado' }, L('Certificado', 'Certificate')) : null));

  // O arquipélago da ementa, vivo: cada ilha leva à próxima missão do seu mundo
  const jogaveis = Object.fromEntries(C.mundos.map(m => [m.numero, m]));
  const futuros = Object.fromEntries((C.futuros || []).map(m => [m.numero, m]));
  const mundoAtual = id ? C.mundos.find(m => m.missoes.includes(id))?.numero : null;
  const conectados = C.mundos.filter(m => m.missoes.every(x => st.missoes[x]?.concluida)).length;
  const cena = cenaArquipelago({
    href: m => {
      const w = jogaveis[m.n];
      if (!w) return `#mundo-${m.n}`;
      const alvo = w.missoes.find(x => !st.missoes[x]?.concluida) || w.missoes[0];
      return liberada(C, st, alvo) ? destinoMissao(alvo) : `#mundo-${m.n}`;
    },
    estado: m => {
      const w = jogaveis[m.n];
      if (!w) return 'travado';
      if (w.missoes.every(x => st.missoes[x]?.concluida)) return 'feito';
      return m.n === mundoAtual ? 'atual' : w.missoes.some(x => liberada(C, st, x)) ? '' : 'travado';
    },
    legenda: [h('b', {}, L('Arquipélago Tern.net', 'Tern.net archipelago')), ' · ', L(`${conectados} de ${TOTAL_MUNDOS} mundos conectados. Toque numa ilha para ir à missão dela.`, `${conectados} of ${TOTAL_MUNDOS} worlds connected. Tap an island to go to its mission.`)],
  });
  encerrarTela = cena.encerrar;

  const blocoMundo = (numero, k, lista) => {
    // as ilhas alternam de lado e a rota pontilhada vai de uma à outra
    const ilha = classe => h('div', { class: 'mundo-ilha', 'aria-hidden': 'true' }, k < lista.length - 1 ? rotaEntre(k % 2 === 1) : null, ilhaMundo(numero, classe), numero === mundoAtual ? h('span', { class: 'marco-anda' }, ternAnimada({ tamanho: 'medio' }).el) : null);
    const n = h('span', { class: 'mundo-num', 'aria-hidden': 'true' }, numero);
    const m = jogaveis[numero];
    if (!m) {
      const f = futuros[numero];
      return h('li', { class: 'mundo mundo-futuro', id: `mundo-${numero}` },
        ilha('apagada'), h('div', { class: 'mundo-info' }, n,
          h('div', {}, h('h3', {}, h('span', { class: 'visualmente-oculto' }, `${t('mundo', { n: numero })}: `), nomeDoMundo(f.nome)),
            h('p', { class: 'mundo-tema' }, tx(f.tema)), h('p', { class: 'em-breve' }, icone('cadeado'), t('emBreve')))));
    }
    const feitos = m.missoes.filter(x => st.missoes[x]?.concluida).length;
    const completo = feitos === m.missoes.length;
    return h('li', { class: `mundo${completo ? ' mundo-completo' : ''}${numero === mundoAtual ? ' mundo-atual' : ''}`, id: `mundo-${numero}` },
      ilha(completo ? 'completa' : m.missoes.some(x => liberada(C, st, x)) ? '' : 'apagada'),
      h('div', { class: 'mundo-info' }, n,
        h('div', {}, h('h3', {}, h('span', { class: 'visualmente-oculto' }, `${t('mundo', { n: numero })}: `), nomeDoMundo(m.nome)), h('p', { class: 'mundo-tema' }, `${tx(m.tema)} `, h('span', { class: 'mundo-feitos' }, `· ${feitos}/${m.missoes.length}`))),
      h('ol', { class: 'trilha-missoes' }, m.missoes.map(x => {
        const sm = statusMissao(x);
        const atual = x === id;
        const conteudo = [h('span', { class: 'no-icone', 'aria-hidden': 'true' }, icone(sm.icone)), h('span', { class: 'no-texto' }, h('b', {}, tx(C.missoes[x].titulo)), h('span', { class: 'ml-status' }, atual ? L('Próxima da jornada', 'Next on the journey') : sm.texto))];
        return h('li', {}, sm.classe === 'travada'
          ? h('span', { class: `missao-link ${sm.classe}`, 'aria-disabled': 'true' }, ...conteudo)
          : h('a', { class: `missao-link ${sm.classe}${atual ? ' atual' : ''}`, href: destinoMissao(x), 'aria-current': atual ? 'step' : null }, ...conteudo));
      }))));
  };
  const lugares = LUGARES();

  limpar(raiz).append(h('article', { class: 'inicio' },
    h('h1', { class: 'visualmente-oculto', tabindex: '-1' }, L('Tern.net: sua jornada pelo arquipélago', 'Tern.net: your journey across the archipelago')),
    h('div', { class: 'inicio-topo envelope' }, cena.el, painel),
    h('div', { class: 'envelope faixa-mar' }, cartaoRevisao(C)),
    h('section', { class: 'jornada-mapa envelope faixa-mar', 'aria-labelledby': 'mundos-t' },
      h('h2', { id: 'mundos-t' }, L(`Os ${TOTAL_MUNDOS} mundos do arquipélago`, `The archipelago's ${TOTAL_MUNDOS} worlds`)),
      h('p', { class: 'mapa-lead' }, L('Quatro mares, um por ato. Cada ilha é um mundo; cada mensagem, uma missão.', 'Four seas, one per act. Each island is a world; each message, a mission.')),
      (C.atos || []).map((a, k) => h('section', { class: `ato ato-${k}` },
        h('div', { class: 'ato-cab' }, bichosAto(k),
          h('div', {}, h('h3', { class: 'ato-tit' }, h('span', { class: 'sobre' }, tx(a.no)), ' ', nomeDoAto(a.nome, tx(a.sub)).nome, h('span', { class: 'ato-sub' }, nomeDoAto(a.nome, tx(a.sub)).sub)),
          h('p', { class: 'ato-lugar' }, lugares[k] || '', h('span', { class: 'ato-conta' }, ` · ${L(`${a.mundos.filter(n => jogaveis[n]?.missoes.every(x => st.missoes[x]?.concluida)).length} de ${a.mundos.length} ilhas conectadas`, `${a.mundos.filter(n => jogaveis[n]?.missoes.every(x => st.missoes[x]?.concluida)).length} of ${a.mundos.length} islands connected`)}`)))),
        h('ol', { class: 'mundos' }, a.mundos.map(blocoMundo))))),
    C.projeto ? h('div', { class: 'envelope' }, h('section', { class: `cartao projeto-cartao${projetoOk ? ' feito' : ''}`, 'aria-labelledby': 'projeto-t' },
      h('h2', { id: 'projeto-t' }, L('Projeto final', 'Final project'), ': ', tx(C.projeto.titulo)),
      h('p', {}, projetoOk
        ? L(`Aprovado com ${st.missoes['projeto-final'].nota} de 100.`, `Passed with ${st.missoes['projeto-final'].nota} out of 100.`)
        : L(`O plano da rede do arquipélago inteiro, avaliado numa rubrica de 100 pontos (aprovação com ${C.projeto.minimo}). Abre depois das ${C.ordem.length} missões.`, `The network plan for the whole archipelago, marked on a 100-point rubric (pass mark ${C.projeto.minimo}). It opens after the ${C.ordem.length} missions.`)),
      cursoCompleto(C) || C.ordem.every(x => st.missoes[x]?.concluida)
        ? h('div', { class: 'acoes esq' }, h('a', { class: 'btn alt', href: '#/projeto' }, projetoOk ? L('Rever o projeto', 'Review the project') : L('Abrir o projeto final', 'Open the final project')))
        : h('p', { class: 'em-breve' }, icone('cadeado'), L(`${concluidas} de ${C.ordem.length} missões concluídas`, `${concluidas} of ${C.ordem.length} missions complete`)))) : null,
    faixaInicio(C),
    h('div', { class: 'envelope' }, secaoConquistas(C, st)),
    h('div', { class: 'envelope' }, h('details', { class: 'cartao como-funciona' }, h('summary', {}, t('antesComo')),
      h('ol', { class: 'ciclo-lista' }, ['antes1', 'antes2', 'antes3', 'antes4', 'antes5'].map(n => h('li', {}, t(n)))),
      h('ul', { class: 'dicas-lista' }, ['antesD1', 'antesD2', 'antesD3', 'antesD4'].map(n => h('li', {}, t(n)))))),
    h('p', { class: 'rodape-jogo envelope' }, t('rodape'), ' ', h('a', { href: EMENTA }, L('Ementa completa', 'Full syllabus')), ' · ',
      h('a', { href: '/code-fauna/privacidade/' + L('', '#en') }, L('Privacidade', 'Privacy')), ' · ',
      h('a', { href: '/code-fauna/termos/' + L('', '#en') }, L('Termos de uso', 'Terms of use')), ' · ',
      h('a', { href: 'https://github.com/YUCAVALCANTE/tern-net' }, L('Código-fonte', 'Source code')))));
  const int = raiz.querySelector('.barra-nivel-int');
  int.style.width = `${(fracNivel * 100).toFixed(1)}%`;
  // os lugares do mapa estão na ordem dos mundos
  const numeros = (C.atos || []).flatMap(a => a.mundos);
  andarNoMapa(raiz.querySelector('.mundo-ilha .marco-anda'), [...raiz.querySelectorAll('.mundos > .mundo')].map((el, i) => ({ id: numeros[i], el: el.querySelector('.mundo-ilha') })), mundoAtual);
}

// Diagnóstico "Já sei um pouco": uma pergunta por missão, em tela focada. Quem acerta libera a missão.
// Adaptativo por ato: se a pessoa erra 2 ou mais perguntas de um ato, o diagnóstico para ali (o resto se aprende jogando).
function telaDiagnostico() {
  const atoDe = id => { const m = C.mundos.find(x => x.missoes.includes(id)); return (C.atos || []).findIndex(a => a.mundos.includes(m.numero)); };
  const perguntas = C.ordem.map(id => {
    const def = C.missoes[id];
    const rv = (def.revisao || []).find(r => r.resposta?.tipo === 'escolha');
    return { ato: atoDe(id), ...(rv ? { id, pergunta: rv.pergunta, opcoes: rv.resposta.opcoes } : { id, pergunta: def.licao.confira.pergunta, opcoes: def.licao.confira.opcoes }) };
  });
  const acertos = {};
  let parouNoAto = null;
  const errosNoAto = k => perguntas.filter(q => q.ato === k && acertos[q.id] === false).length;
  const f = abrirFoco(raiz, { trilha: L('Diagnóstico', 'Diagnostic'), fechar: '#/' });
  function mostrar(i) {
    const q = perguntas[i], def = C.missoes[q.id];
    const mundo = C.mundos.find(m => m.missoes.includes(q.id));
    f.contador(L(`Pergunta ${i + 1}/${perguntas.length}`, `Question ${i + 1}/${perguntas.length}`));
    f.progresso(i / perguntas.length);
    let escolhida = null;
    const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
    const grupo = h('div', { class: 'opcoes', role: 'radiogroup', 'aria-label': tx(q.pergunta) });
    const ordem = ordemNaTela(q.opcoes);
    const botoes = q.opcoes.map((o, k) => {
      const b = h('button', { class: 'opcao', type: 'button', role: 'radio', 'data-op': k, 'aria-checked': 'false', onclick: () => {
        if (verificado) return;
        escolhida = k; botoes.forEach((x, j) => x.setAttribute('aria-checked', String(j === k))); verificar.disabled = false;
      } }, h('span', { class: 'opcao-letra', 'aria-hidden': 'true' }, 'ABCDE'[ordem.indexOf(k)]), rico(o.texto, 'span'));
      return b;
    });
    grupo.append(...ordem.map(k => botoes[k]));
    let verificado = false;
    const verificar = h('button', { class: 'btn primario btn-largo', type: 'button', disabled: true, onclick: () => {
      if (!verificado) {
        if (escolhida == null) return;
        verificado = true;
        const o = q.opcoes[escolhida];
        acertos[q.id] = !!o.ok;
        botoes[escolhida].classList.add(o.ok ? 'certa' : 'errada');
        botoes.forEach(b => b.setAttribute('aria-disabled', 'true'));
        limpar(ret).append(retorno(o.ok ? 'ok' : 'nao', o.ok ? t('ok') : L('Essa fica para a missão', 'This one is for the mission'), o.fb));
        verificar.textContent = i + 1 < perguntas.length ? L('Continuar', 'Continue') : L('Ver o resultado', 'See the result');
        verificar.focus();
      } else if (i + 1 < perguntas.length && perguntas[i + 1].ato !== q.ato && errosNoAto(q.ato) >= 2) { parouNoAto = q.ato; resultado(); }
      else if (i + 1 < perguntas.length) mostrar(i + 1);
      else resultado();
    } }, L('Verificar', 'Check'));
    limpar(f.corpo).append(
      h('p', { class: 'kicker-foco' }, `${t('mundo', { n: mundo.numero })} · ${tx(def.titulo)}`),
      h('h1', { tabindex: '-1' }, L('Já sei um pouco', 'I know a bit')),
      rico(q.pergunta, 'p', { class: 'pergunta-diag' }), grupo, ret);
    limpar(f.rodape).append(verificar);
    f.corpo.querySelector('h1').focus({ preventScroll: true });
    scrollTo(0, 0);
  }
  function resultado() {
    f.progresso(1);
    f.contador('');
    // libera, em ordem, as missões acertadas
    const sabe = C.ordem.filter(id => acertos[id]);
    const respondidas = Object.keys(acertos).length;
    sabe.forEach(id => { if (!E.estado().missoes[id]?.concluida) E.marcarPulada(id); });
    const comeco = proxima(C, E.estado());
    const ave = ternAnimada({ tamanho: 'medio', chegar: true });
    setTimeout(() => ave.reagir(sabe.length ? 'feliz' : 'pensa', 1400), 950);
    limpar(f.corpo).append(h('div', { class: 'resultado-diag' }, ave.el,
      h('div', {},
        h('p', { class: 'kicker-foco' }, L('Diagnóstico concluído', 'Diagnostic complete')),
        h('h1', { tabindex: '-1' }, L(`Você já sabe ${sabe.length} de ${respondidas}`, `You already know ${sabe.length} of ${respondidas}`)),
        parouNoAto != null ? h('p', {}, L(`Paramos no ${tx(C.atos[parouNoAto].no)}: a partir dali, as missões ensinam o que faltou.`, `We stopped at ${tx(C.atos[parouNoAto].no)}: from there on, the missions teach what was missing.`)) : null,
        h('p', {}, sabe.length
          ? L('As missões que você acertou ficaram liberadas: dá para pular ou jogar mesmo assim. O certificado conta as missões concluídas.', 'The missions you got right are unlocked: skip them or play anyway. The certificate counts completed missions.')
          : L('Sem problema: a jornada começa do começo, com uma lição curta antes de cada missão.', 'No problem: the journey starts from the beginning, with a short lesson before each mission.')),
        comeco ? h('p', {}, L('Vamos começar por: ', 'We\'ll start with: '), h('b', {}, tx(C.missoes[comeco].titulo)), '.') : null)));
    limpar(f.rodape).append(h('a', { class: 'btn primario btn-largo', href: comeco ? destinoMissao(comeco) : '#/' }, comeco ? L('Continuar a jornada', 'Continue the journey') : L('Voltar ao início', 'Back home')));
    f.corpo.querySelector('h1').focus({ preventScroll: true });
    E.registrarAtividade(); E.salvar();
  }
  mostrar(0);
}

// Diário de bordo: as regras de cada missão concluída e a calibração das previsões
function telaDiario() {
  const st = E.estado();
  const prevs = Object.values(st.missoes).flatMap(r => Object.values(r.previsoes || {})).filter(p => p && typeof p === 'object');
  const cal = calibracao(prevs);
  const nomes = [t('certeza1'), t('certeza2'), t('certeza3')];
  let leitura = L('Faça previsões nas missões: aqui aparece o quanto a sua certeza combina com os acertos.', 'Make predictions in the missions: this is where you see how well your confidence matches your hits.');
  const [n1, , n3] = cal.niveis;
  if (cal.total >= 4) {
    const taxa = n => n.total ? n.certas / n.total : null;
    if (n3.total >= 2 && taxa(n3) < 0.6) leitura = L('Quando você diz “tenho certeza”, ainda erra bastante. Normal: a estatística vive de intuições que enganam. Antes de cravar, procure o que poderia puxar o resultado para o outro lado.', 'When you say “I\'m sure”, you still miss quite often. That\'s normal: statistics is full of misleading intuitions. Before committing, look for what could pull the result the other way.');
    else if (n3.total >= 2 && n1.total >= 1 && taxa(n3) > taxa(n1)) leitura = L('Sua certeza está bem calibrada: você acerta mais quando diz que tem certeza. É isso que se espera de quem investiga.', 'Your confidence is well calibrated: you get more right when you say you\'re sure. That\'s what we expect from an investigator.');
    else leitura = L('Ainda poucas previsões para dizer muito. Continue registrando a sua certeza com honestidade.', 'Still too few predictions to say much. Keep recording your confidence honestly.');
  }
  const blocosRegras = C.mundos.map(m => h('section', { class: 'diario-mundo' },
    h('h2', {}, `${t('mundo', { n: m.numero })} · `, nomeDoMundo(m.nome)),
    m.missoes.map(id => {
      const def = C.missoes[id], r = st.missoes[id];
      const regras = [...def.etapas, def.transferencia].map((et, i) => (r?.etapas?.[i] || (et === def.transferencia && r?.transf)) && et.regra ? et.regra : null).filter(Boolean);
      return h('div', { class: `pagina-diario ${r?.concluida ? '' : 'vazia'}` },
        h('h3', {}, tx(def.titulo)),
        r?.concluida && def.diario ? rico(def.diario, 'p', { class: 'diario-regra' }) : h('p', { class: 'small' }, L('Página em branco: conclua a missão para escrever aqui.', 'Blank page: complete the mission to write here.')),
        regras.length ? h('ul', { class: 'diario-notas' }, regras.map(rg => rico(rg, 'li'))) : null);
    })));
  limpar(raiz).append(h('article', { class: 'diario envelope' },
    h('a', { class: 'voltar', href: '#/' }, '← ', t('voltarMapa')),
    h('p', { class: 'sobre' }, 'Tern.net'),
    h('h1', { tabindex: '-1' }, t('diario')),
    h('p', { class: 'lead' }, L('O que você descobriu sobre a rede, com as palavras certas. Volte aqui antes de uma missão nova.', 'What you found out about the network, in the right words. Come back here before a new mission.')),
    h('section', { class: 'cartao calibracao', 'aria-labelledby': 'cal-t' },
      h('h2', { id: 'cal-t' }, L('Suas previsões', 'Your predictions')),
      h('div', { class: 'tabela-rola', tabindex: '0', role: 'region', 'aria-labelledby': 'cal-cap' }, h('table', { class: 'tab-dados tab-mini' },
        h('caption', { id: 'cal-cap' }, L('Acertos por grau de certeza', 'Hits by level of confidence')),
        h('thead', {}, h('tr', {}, [L('Certeza', 'Confidence'), L('Previsões', 'Predictions'), L('Certas', 'Right'), L('Proporção', 'Share')].map(c => h('th', { scope: 'col' }, c)))),
        h('tbody', {}, cal.niveis.map((n, k) => h('tr', {}, h('th', { scope: 'row' }, nomes[k]), h('td', { class: 'num' }, n.total), h('td', { class: 'num' }, n.certas),
          h('td', {}, n.total ? h('progress', { max: n.total, value: n.certas, 'aria-label': L(`${n.certas} de ${n.total}`, `${n.certas} of ${n.total}`) }) : '—')))))),
      h('p', {}, leitura),
      cal.surpresas ? h('p', { class: 'small' }, L(`Surpresas que ensinaram (tinha certeza e não era): ${cal.surpresas}.`, `Surprises that taught you (sure, but it wasn't so): ${cal.surpresas}.`)) : null),
    ...blocosRegras));
}

// ---------- rotas ----------
function rota() {
  encerrarTela?.(); encerrarTela = null;
  fecharFoco();
  document.body.classList.remove('na-travessia');
  const [, tela, id] = (location.hash || '').match(/^#\/([\w-]+)(?:\/([\w-]+))?/) || [];
  const st = E.estado();
  document.title = t('titulo');
  if ((tela === 'licao' || tela === 'missao') && C.missoes[id] && !liberada(C, st, id)) {
    location.replace('#/');
    recado(L('Essa missão abre quando você concluir a anterior ou acertá-la no diagnóstico.', 'This mission opens when you finish the previous one or get it right in the diagnostic.'));
    return;
  }
  if (tela === 'licao' && C.missoes[id]) {
    document.title = `${tx(C.missoes[id].titulo)} · Tern.net`;
    encerrarTela = mostrarLicao(C, id, raiz, { aoComecar: () => { location.hash = `#/missao/${id}`; } });
  } else if (tela === 'missao' && C.missoes[id]) {
    if (!st.licoes[id] && !st.missoes[id]) { location.replace(`#/licao/${id}`); return; }
    document.title = `${tx(C.missoes[id].titulo)} · Tern.net`;
    const prox = C.ordem[C.ordem.indexOf(id) + 1];
    encerrarTela = abrirMissao(C, id, raiz, {
      aoTerminar: () => { location.hash = '#/'; },
      aoProxima: prox ? () => { location.hash = destinoMissao(prox); } : null,
    });
  } else if (tela === 'diagnostico') {
    document.title = `${L('Diagnóstico', 'Diagnostic')} · Tern.net`;
    telaDiagnostico();
  } else if (tela === 'projeto' && C.projeto) {
    document.title = `${L('Projeto final', 'Final project')} · Tern.net`;
    telaProjeto(C, C.projeto, raiz);
  } else if (tela === 'travessia') {
    document.title = `${L('A Grande Travessia', 'The Great Crossing')} · Tern.net`;
    document.body.classList.add('na-travessia');
    if (ESTACOES.some(e => e.id === id)) { const h0 = location.hash; telaEstacao(C, raiz, id, () => location.hash === h0).then(mostrarTela); return; }
    encerrarTela = telaMapa(C, raiz);
  } else if (tela === 'certificado') {
    document.title = `${L('Certificado', 'Certificate')} · Tern.net`;
    telaCertificado(C, raiz);
  } else if (tela === 'revisao') {
    document.title = `${L('Revisão', 'Review')} · Tern.net`;
    encerrarTela = telaRevisao(C, raiz);
  } else if (tela === 'diario') {
    document.title = `${t('diario')} · Tern.net`;
    telaDiario();
  } else telaInicio();
  mostrarTela();
}
function mostrarTela() {
  marcarMenu();
  virarPagina();
  const h1 = raiz.querySelector('h1');
  const ancora = /^#mundo-\d\d$/.test(location.hash) && document.getElementById(location.hash.slice(1));
  if (ancora) { ancora.setAttribute('tabindex', '-1'); ancora.focus({ preventScroll: true }); ancora.scrollIntoView({ block: 'start' }); return; }
  if (h1) h1.focus({ preventScroll: true });
  scrollTo(0, 0);
}

// Troca de tela como quem vira a página do caderno (o CSS desliga com "reduzir movimento").
// Na tela focada só o miolo vira: o rodapé fixo não pode ganhar transform.
function virarPagina() {
  const alvo = raiz.querySelector('.foco-conteudo') || raiz.firstElementChild;
  if (!alvo) return;
  alvo.classList.remove('pagina-vira');
  void alvo.offsetWidth;
  alvo.classList.add('pagina-vira');
  alvo.addEventListener('animationend', () => alvo.classList.remove('pagina-vira'), { once: true });
}

async function iniciar() {
  E.carregar();
  setLang(idiomaInicial());
  aplicarAjustes();
  montarTopo();
  try { C = await carregarConteudo(); }
  catch { limpar(raiz).append(h('p', { class: 'envelope' }, t('erroCarregar'))); return; }
  addEventListener('hashchange', rota);
  rota();
  iniciarMetricas();
  const aoMudarConta = () => {
    montarTopo();
    const tela = (location.hash.match(/^#\/([\w-]+)/) || [])[1];
    if (tela !== 'missao' && tela !== 'revisao' && !/^#\/travessia\/t/.test(location.hash)) rota();
  };
  // Chegou progresso da conta ou de outra aba: a tela não é refeita por baixo de quem está respondendo, escrevendo ou navegando nela.
  let quem = usuario()?.id;
  const semAtrapalhar = () => {
    const trocou = quem !== usuario()?.id, foco = document.activeElement, campos = 'input, textarea, select, [contenteditable="true"]';
    quem = usuario()?.id;
    const ocupada = raiz.contains(foco) && (trocou ? foco.matches(campos) : foco !== raiz && !foco.matches('h1'));
    if (ocupada || (!trocou && (!telaDeConsulta() || raiz.querySelector('input[type="text"], textarea, [contenteditable="true"]')))) { montarTopo(); return; }
    const y = scrollY; aoMudarConta(); if (!trocou) scrollTo(0, y);
  };
  E.quandoVierDeFora(() => { aplicarAjustes(); semAtrapalhar(); });
  iniciarConta(semAtrapalhar);
}
iniciar();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(new URL('../../sw.js', import.meta.url)).catch(() => {});
