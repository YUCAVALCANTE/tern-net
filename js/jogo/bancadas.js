// Tern.net: as bancadas interativas das missões. Cada uma devolve { el, pronta(), resumo() }:
// - pronta(): a meta da bancada foi cumprida (bancadas só de observar já nascem prontas);
// - ctx.aoMeta() é chamado quando a meta é cumprida pela primeira vez; ctx.aoErro(detalhe) a cada tentativa errada.
// Tudo funciona com teclado e leitor de tela: o desenho é decorativo e os controles são botões de verdade.
import { t, tx, L, getLang } from './i18n.js';
import { h, s, anunciar, limpar, rico, tabelaDados } from './ui.js';
import * as M from './logica.js';
import { TIPOS_TRAFEGO } from './bancadas-trafego.js';

export const COR = { oceano: '#234C66', oceano2: '#1B3D53', oceano3: '#132C3D', ceu: '#679CC4', sol: '#E5BB57', solEsc: '#C9962F', recife: '#6CA8A7', espuma: '#F2F4EF', erro: '#E07A6A' };
export const f = (x, c = 1) => M.fmt(x, c, getLang());
let serial = 0;
export const novoId = p => `${p}${++serial}`;

// Rótulo de simulação (nenhuma rede do jogo é medida de verdade)
export const seloSim = () => h('p', { class: 'selo-sim' }, h('span', { 'aria-hidden': 'true' }, '◇ '), L('Simulação: rede inventada para ensinar.', 'Simulation: a made-up network for teaching.'));
export const nomeNo = n => tx(n.nome) || n.id;

// Polígono regular (ilhas facetadas como as da ementa)
export function poligono(cx, cy, r, lados = 6, giro = 30) {
  return Array.from({ length: lados }, (_, i) => {
    const a = ((giro + 360 / lados * i) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}
const FORMA = { ilha: [6, 30], servidor: [4, 0], roteador: [8, 22.5], casa: [5, -90], farol: [3, -90] };
// Ilha desenhada num SVG de bancada: raso tracejado, base escura, face clara e um ícone do tipo de nó
export function desenharIlha(g, n, { r = 24, classe = '' } = {}) {
  const [lados, giro] = FORMA[n.tipo] || FORMA.ilha;
  const grupo = s('g', { class: `b-ilha b-${n.tipo || 'ilha'} ${classe}`, transform: `translate(${n.x} ${n.y})` },
    s('polygon', { points: poligono(0, 0, r + 9, lados, giro), class: 'raso' }),
    s('polygon', { points: poligono(0, 5, r, lados, giro), class: 'base' }),
    s('polygon', { points: poligono(0, 0, r, lados, giro), class: 'face' }));
  if (n.tipo === 'servidor') grupo.append(s('path', { d: 'M-8 -8h16v5h-16zM-8 1h16v5h-16z', class: 'icone' }));
  else if (n.tipo === 'roteador') grupo.append(s('path', { d: 'M-9 0h18M0 -9v18M-5 -5l10 10M5 -5l-10 10', class: 'icone' }));
  else if (n.tipo === 'casa') grupo.append(s('path', { d: 'M-8 2l8-8 8 8M-6 1v7h12v-7', class: 'icone' }));
  else grupo.append(s('polygon', { points: poligono(0, 0, r * 0.42, lados, giro), class: 'miolo' }));
  grupo.append(s('text', { y: r + 22, class: 'b-nome' }, nomeNo(n)));
  g.append(grupo);
  return grupo;
}

// =====================================================================
// 1. Tabela (só leitura)
// =====================================================================
function tabela(def) {
  return { el: h('div', { class: 'bancada-tabela' }, tabelaDados(def)), pronta: () => true };
}

// =====================================================================
// 2. Classificar: cada item recebe uma categoria (botões de opção nativos)
// =====================================================================
function classificar(def, ctx) {
  const id = novoId('cl');
  let feita = false;
  const linhas = def.itens.map((it, i) => {
    const nome = `${id}-${i}`;
    const fb = h('p', { class: 'cl-fb', 'aria-live': 'polite' });
    const fs = h('fieldset', { class: 'cl-item' },
      h('legend', {}, rico(it.texto, 'span')),
      h('div', { class: 'cl-opcoes' }, def.categorias.map(c => h('label', { class: 'cl-op' },
        h('input', { type: 'radio', name: nome, value: c.id }), h('span', {}, tx(c.texto))))),
      fb);
    return { it, fs, fb, nome };
  });
  const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
  const conferir = h('button', { class: 'btn alt', type: 'button', onclick: () => {
    let certas = 0, vazias = 0;
    linhas.forEach(({ it, fs, fb, nome }) => {
      const v = fs.querySelector(`input[name="${nome}"]:checked`)?.value;
      fs.classList.remove('certo', 'errado');
      fb.textContent = '';
      if (!v) { vazias++; return; }
      if (v === it.certa) { certas++; fs.classList.add('certo'); }
      else { fs.classList.add('errado'); fb.textContent = tx(it.fb) || L('Releia o que cada categoria quer dizer no caderno.', 'Reread what each category means in the notebook.'); }
    });
    const total = linhas.length;
    if (certas === total) {
      limpar(ret).append(h('p', { class: 'ok' }, L(`Todas as ${total} certas.`, `All ${total} correct.`)));
      if (!feita) { feita = true; ctx.aoMeta(); }
    } else {
      const msg = vazias ? L(`${certas} de ${total} certas; faltam ${vazias} sem resposta.`, `${certas} of ${total} correct; ${vazias} still unanswered.`)
        : L(`${certas} de ${total} certas. As marcadas têm uma explicação embaixo.`, `${certas} of ${total} correct. The marked ones have an explanation underneath.`);
      limpar(ret).append(h('p', {}, msg));
      ctx.aoErro?.(`classificar:${certas}/${total}`);
    }
  } }, t('conferir'));
  return { el: h('div', { class: 'bancada-classificar' }, def.legenda ? rico(def.legenda, 'p', { class: 'small' }) : null, ...linhas.map(l => l.fs), h('div', { class: 'acoes esq' }, conferir), ret), pronta: () => feita };
}

// =====================================================================
// 3. Ordenar: blocos empilhados que sobem e descem (camadas, etapas de uma requisição)
// =====================================================================
function ordenar(def, ctx) {
  const n = def.itens.length;
  let ordem = def.inicial ? [...def.inicial] : [...Array(n).keys()].reverse();
  let feita = false;
  const lista = h('ol', { class: `ord-lista ${def.estilo === 'camadas' ? 'ord-camadas' : ''}` });
  const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
  const mover = (pos, d) => {
    const alvo = pos + d;
    if (alvo < 0 || alvo >= n || feita) return;
    [ordem[pos], ordem[alvo]] = [ordem[alvo], ordem[pos]];
    desenhar(ordem[alvo], d);
    anunciar(L(`${tx(def.itens[ordem[alvo]].texto)} agora é o ${alvo + 1}º de ${n}.`, `${tx(def.itens[ordem[alvo]].texto)} is now ${alvo + 1} of ${n}.`).replace(/\*\*/g, ''));
  };
  function desenhar(focar = null, dir = 0) {
    limpar(lista).append(ordem.map((k, pos) => {
      const it = def.itens[k];
      const nome = tx(it.texto).replace(/\*\*/g, '');
      const sobe = h('button', { class: 'ord-btn', type: 'button', disabled: pos === 0 || feita, 'aria-label': L(`Subir: ${nome}`, `Move up: ${nome}`), onclick: () => mover(pos, -1) }, h('span', { 'aria-hidden': 'true' }, '▲'));
      const desce = h('button', { class: 'ord-btn', type: 'button', disabled: pos === n - 1 || feita, 'aria-label': L(`Descer: ${nome}`, `Move down: ${nome}`), onclick: () => mover(pos, 1) }, h('span', { 'aria-hidden': 'true' }, '▼'));
      const li = h('li', { class: `ord-item ord-c${k % 5}` }, h('span', { class: 'ord-pos', 'aria-hidden': 'true' }, String(pos + 1)), rico(it.texto, 'span', { class: 'ord-txt' }), h('span', { class: 'ord-btns' }, sobe, desce));
      if (k === focar) requestAnimationFrame(() => (dir < 0 ? (sobe.disabled ? desce : sobe) : (desce.disabled ? sobe : desce)).focus());
      return li;
    }));
  }
  desenhar();
  const conferir = h('button', { class: 'btn alt', type: 'button', onclick: () => {
    const certas = ordem.filter((k, pos) => k === pos).length;
    lista.querySelectorAll('.ord-item').forEach((li, pos) => { li.classList.toggle('certo', ordem[pos] === pos); li.classList.toggle('errado', ordem[pos] !== pos); });
    if (certas === n) {
      feita = true; desenhar();
      lista.querySelectorAll('.ord-item').forEach(li => li.classList.add('certo'));
      limpar(ret).append(h('p', { class: 'ok' }, L('Ordem certa.', 'Right order.')));
      conferir.disabled = true;
      ctx.aoMeta();
    } else {
      const primeira = ordem.findIndex((k, pos) => k !== pos);
      const dica = def.itens[ordem[primeira]].fb;
      limpar(ret).append(h('p', {}, L(`${certas} de ${n} no lugar certo.`, `${certas} of ${n} in the right place.`), dica ? ' ' : '', dica ? rico(dica, 'span') : null));
      ctx.aoErro?.(`ordenar:${certas}/${n}`);
    }
  } }, t('conferir'));
  return {
    el: h('div', { class: 'bancada-ordenar' },
      def.topo ? h('p', { class: 'ord-ponta' }, tx(def.topo)) : null, lista, def.base ? h('p', { class: 'ord-ponta' }, tx(def.base)) : null,
      h('div', { class: 'acoes esq' }, conferir), ret),
    pronta: () => feita,
  };
}

// =====================================================================
// 4. Rede: o arquipélago em miniatura. Ligar e desligar enlaces e ver o que acontece com as rotas.
//    modo 'construir' (enlaces começam desligados) ou 'derrubar' (começam no ar; derrubar simula uma falha).
//    meta.tipo: conectar | redundante | caminho (de → para) | isolar (uma queda que deixa alvo sem rota) | observar
// =====================================================================
function redeB(def, ctx) {
  const derrubar = def.modo === 'derrubar';
  const nos = def.nos.map(n => n.id);
  const porId = Object.fromEntries(def.nos.map(n => [n.id, n]));
  const est = def.enlaces.map(e => ({ ...e, no: e.ligado ?? (derrubar || !!e.fixo) }));
  const meta = def.meta || { tipo: 'observar' };
  let feita = meta.tipo === 'observar';
  const W = def.largura || 640, H = def.altura || 380;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'b-mar', 'aria-hidden': 'true', focusable: 'false' });
  const gEnl = s('g', { class: 'b-enlaces' }), gIlhas = s('g'), gPac = s('g', { class: 'b-pacotes' });
  svg.append(s('rect', { width: W, height: H, class: 'b-fundo' }), gEnl, gIlhas, gPac);
  def.nos.forEach(n => desenharIlha(gIlhas, n, { classe: n.id === meta.alvo ? 'alvo' : n.id === meta.de ? 'origem' : '' }));
  const linhas = est.map(e => {
    const A = porId[e.a], B = porId[e.b];
    const g = s('g', { class: 'b-enlace' }, s('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'b-linha' }), s('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'b-toque' }));
    if (e.custo != null && def.mostrarCusto) g.append(s('text', { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 - 8, class: 'b-custo' }, String(e.custo)));
    if (!e.fixo) g.addEventListener('click', () => alternar(est.indexOf(e)));
    gEnl.append(g);
    return g;
  });
  const botoes = est.map((e, i) => e.fixo ? null : h('button', { class: 'chip enlace-chip', type: 'button', onclick: () => alternar(i) }));
  const painel = h('div', { class: 'b-painel', 'aria-live': 'polite' });
  const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
  const ativos = () => est.filter(e => e.no);
  const desligados = () => est.filter(e => !e.no && !e.fixo).length;

  function alternar(i) {
    if (feita && meta.tipo !== 'observar' && !def.livre) return;
    est[i].no = !est[i].no;
    atualizar(true);
  }
  function cumpre() {
    const at = ativos(), orc = meta.orcamento ?? Infinity;
    if (at.length > orc) return false;
    if (meta.tipo === 'conectar') return M.conectados(nos, at);
    if (meta.tipo === 'redundante') return M.redundante(nos, at);
    if (meta.tipo === 'caminho') return M.alcancaveis(meta.de, nos, at).has(meta.para);
    if (meta.tipo === 'isolar') return desligados() === 1 && !M.alcancaveis(meta.de, nos, at).has(meta.alvo);
    return true;
  }
  function pacote(at) {
    limpar(gPac);
    if (!def.pacote) return;
    const r = M.menorCaminho(def.pacote.de, def.pacote.para, nos, at);
    if (!r) return;
    const d = r.caminho.map((id, k) => `${k ? 'L' : 'M'}${porId[id].x} ${porId[id].y}`).join(' ');
    const dur = Math.max(1.6, r.caminho.length * 0.9);
    gPac.append(s('path', { d, class: 'b-rota' }),
      s('rect', { x: -6, y: -6, width: 12, height: 12, class: 'b-pacote', transform: 'rotate(45)' },
        s('animateMotion', { path: d, dur: `${dur}s`, repeatCount: 'indefinite', rotate: '0' })));
  }
  function atualizar(mexeu = false) {
    const at = ativos();
    const unicos = new Set(M.pontosUnicos(nos, at).map(e => M.chaveEnlace(e.a, e.b)));
    est.forEach((e, i) => {
      linhas[i].classList.toggle('no-ar', e.no);
      linhas[i].classList.toggle('unico', e.no && unicos.has(M.chaveEnlace(e.a, e.b)) && def.mostrarUnicos !== false);
      const b = botoes[i];
      if (b) {
        b.setAttribute('aria-pressed', String(e.no));
        b.textContent = `${nomeNo(porId[e.a])} ↔ ${nomeNo(porId[e.b])}${e.custo != null && def.mostrarCusto ? ` (${e.custo})` : ''}`;
        b.setAttribute('aria-label', `${nomeNo(porId[e.a])} – ${nomeNo(porId[e.b])}: ${e.no ? L('no ar', 'up') : L('fora do ar', 'down')}`);
      }
    });
    def.nos.forEach((n, k) => gIlhas.children[k].classList.toggle('sem-rota', meta.de ? !M.alcancaveis(meta.de, nos, at).has(n.id) : false));
    const conect = M.conectados(nos, at);
    const linhasPainel = [
      h('li', {}, L(`Enlaces no ar: ${at.length}`, `Links up: ${at.length}`), meta.orcamento != null ? L(` de no máximo ${meta.orcamento}`, ` of at most ${meta.orcamento}`) : ''),
      h('li', { class: conect ? 'ok' : 'nao' }, conect ? L('Todas as ilhas se alcançam.', 'Every island can reach every other.') : L('Há ilhas sem rota umas para as outras.', 'Some islands have no route to each other.')),
    ];
    if (conect && def.mostrarUnicos !== false) linhasPainel.push(h('li', { class: unicos.size ? 'nao' : 'ok' }, unicos.size
      ? L(`Pontos únicos de falha: ${unicos.size} (se um deles cair, a rede se parte; aparecem tracejados).`, `Single points of failure: ${unicos.size} (if one fails, the network splits; shown dashed).`)
      : L('Nenhum ponto único de falha: qualquer enlace pode cair sem separar a rede.', 'No single point of failure: any link can fail without splitting the network.')));
    if (meta.de && meta.alvo) linhasPainel.push(h('li', {}, M.alcancaveis(meta.de, nos, at).has(meta.alvo) ? L(`${nomeNo(porId[meta.alvo])} ainda recebe mensagens.`, `${nomeNo(porId[meta.alvo])} still gets messages.`) : L(`${nomeNo(porId[meta.alvo])} ficou sem rota.`, `${nomeNo(porId[meta.alvo])} has no route.`)));
    limpar(painel).append(h('ul', { class: 'b-estado' }, linhasPainel));
    pacote(at);
    if (mexeu && !feita) {
      if (cumpre()) { feita = true; limpar(ret).append(h('p', { class: 'ok' }, tx(meta.ok) || L('Meta cumprida.', 'Goal reached.'))); ctx.aoMeta(); }
      else if (meta.tipo === 'isolar' && desligados() >= 1) {
        limpar(ret).append(h('p', {}, desligados() > 1 ? L('Uma queda por vez: religue os outros enlaces e procure o que, sozinho, isola a ilha.', 'One failure at a time: bring the other links back and look for the one that, alone, isolates the island.') : L('Essa queda não isolou a ilha: as mensagens acharam outro caminho.', 'That failure didn\'t isolate the island: messages found another way.')));
        ctx.aoErro?.('rede:isolar');
      } else limpar(ret);
    }
  }
  atualizar();
  const legenda = h('p', { class: 'small' }, derrubar
    ? L('Toque num enlace para derrubá-lo (simular uma falha) ou trazê-lo de volta.', 'Tap a link to bring it down (simulate a failure) or back up.')
    : L('Toque num enlace para ligá-lo ou desligá-lo.', 'Tap a link to switch it on or off.'));
  return {
    el: h('div', { class: 'bancada-rede' }, seloSim(), h('div', { class: 'b-mapa' }, svg), legenda,
      h('div', { class: 'enlaces-chips', role: 'group', 'aria-label': L('Enlaces', 'Links') }, botoes.filter(Boolean)), painel, ret),
    pronta: () => feita,
    resumo: () => ({ ativos: ativos().length }),
  };
}

// =====================================================================
// 5. Diagnóstico: rodar testes e juntar evidências antes de dizer onde está a falha
//    def.testes: [{ rotulo, comando?, saida, ok }]; meta: rodar pelo menos def.minimo testes (ou os marcados como chave)
// =====================================================================
function diagnostico(def, ctx) {
  const feitos = new Set();
  let feita = false;
  const saida = h('ol', { class: 'diag-saida', 'aria-live': 'polite' });
  const minimo = def.minimo ?? def.testes.length;
  const chaves = def.testes.map((x, i) => (x.chave ? i : null)).filter(i => i != null);
  const conta = h('p', { class: 'small' });
  const atualizarConta = () => { conta.textContent = L(`Testes rodados: ${feitos.size} (mínimo ${minimo} para concluir)`, `Tests run: ${feitos.size} (at least ${minimo} to conclude)`); };
  const botoes = def.testes.map((x, i) => h('button', { class: 'btn alt diag-btn', type: 'button', onclick: e => {
    feitos.add(i);
    e.currentTarget.classList.add('feito');
    saida.prepend(h('li', { class: `diag-linha ${x.ok ? 'ok' : 'nao'}` },
      x.comando ? h('code', {}, `$ ${x.comando}`) : h('b', {}, tx(x.rotulo)),
      h('span', { class: 'diag-res' }, h('span', { 'aria-hidden': 'true' }, x.ok ? '✓ ' : '✗ '), rico(x.saida, 'span'))));
    atualizarConta();
    if (!feita && feitos.size >= minimo && chaves.every(k => feitos.has(k))) { feita = true; ctx.aoMeta(); }
  } }, tx(x.rotulo)));
  atualizarConta();
  return {
    el: h('div', { class: 'bancada-diag' }, seloSim(), h('div', { class: 'diag-botoes' }, botoes), conta, h('div', { class: 'terminal' }, h('p', { class: 'terminal-tit', 'aria-hidden': 'true' }, L('Diário de testes', 'Test log')), saida)),
    pronta: () => feita,
  };
}

const TIPOS = { tabela, classificar, ordenar, rede: redeB, diagnostico, ...TIPOS_TRAFEGO };
export const tiposBancada = Object.keys(TIPOS);

export function criarBancada(def, ctx = {}) {
  const fn = TIPOS[def.tipo];
  if (!fn) throw new Error(`bancada desconhecida: ${def.tipo}`);
  const b = fn(def, { aoMeta: () => {}, ...ctx });
  b.el.classList.add('bancada-corpo');
  return b;
}
