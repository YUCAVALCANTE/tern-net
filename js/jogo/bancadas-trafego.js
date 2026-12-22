// Tern.net: bancadas dos atos II a IV (endereços, rotas, transporte, filas e balanceamento).
// Ficam num arquivo à parte para o bancadas.js não crescer demais; usam os mesmos ajudantes.
import { t, tx, L } from './i18n.js';
import { h, s, anunciar, limpar, rico } from './ui.js';
import * as M from './logica.js';
import { seloSim, desenharIlha, nomeNo, f, novoId } from './bancadas.js';

// =====================================================================
// Sub-rede: o endereço em decimal e em bits, a parte da rede e a do host conforme o prefixo.
//   def: { ip, prefixo, editavel?, min?, max?, hosts?: [ip], meta: { tipo: 'mesma' | 'prefixo' | 'observar', precisa? } }
// =====================================================================
function subrede(def, ctx) {
  let prefixo = def.prefixo;
  let feita = (def.meta?.tipo || 'observar') === 'observar';
  const id = novoId('sr');
  const bits = h('div', { class: 'sr-bits', 'aria-hidden': 'true' });
  const info = h('dl', { class: 'stats sr-info' });
  const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
  const rotPref = h('output', { class: 'sr-pref', for: `${id}-r` });
  function desenhar() {
    const b = M.binario(def.ip).join('');
    limpar(bits).append(
      h('p', { class: 'sr-dec' }, def.ip.split('.').map((o, k) => h('span', { class: 'sr-octeto' }, o, k < 3 ? h('i', {}, '.') : null)), h('b', {}, ` /${prefixo}`)),
      h('p', { class: 'sr-bin' }, [0, 1, 2, 3].map(o => h('span', { class: 'sr-oct' }, [...b.slice(o * 8, o * 8 + 8)].map((x, j) => h('span', { class: o * 8 + j < prefixo ? 'rede' : 'host' }, x))))),
      h('p', { class: 'sr-leg' }, h('span', { class: 'leg rede' }, L(`${prefixo} bits de rede`, `${prefixo} network bits`)), ' ', h('span', { class: 'leg host' }, L(`${32 - prefixo} bits de host`, `${32 - prefixo} host bits`))),
      info);
    limpar(info).append(
      ...[[L('Máscara', 'Mask'), M.mascara(prefixo)], [L('Rede', 'Network'), `${M.rede(def.ip, prefixo)}/${prefixo}`], [L('Broadcast', 'Broadcast'), M.broadcast(def.ip, prefixo)],
        [L('Endereços para hosts', 'Host addresses'), f(M.hostsUteis(prefixo), 0)]].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
    rotPref.textContent = `/${prefixo}`;
  }
  const controle = def.editavel ? h('div', { class: 'sr-controle' },
    h('label', { for: `${id}-r` }, L('Prefixo (bits de rede)', 'Prefix (network bits)')),
    h('input', { id: `${id}-r`, type: 'range', min: def.min ?? 16, max: def.max ?? 30, step: 1, value: prefixo, oninput: e => { prefixo = Number(e.target.value); desenhar(); limpar(ret); } }),
    rotPref) : null;
  const caixas = (def.hosts || []).map((ip, k) => h('label', { class: 'cl-op sr-host' }, h('input', { type: 'checkbox', value: ip, id: `${id}-h${k}` }), h('span', { class: 'mono' }, ip)));
  const conferir = def.meta?.tipo === 'observar' ? null : h('button', { class: 'btn alt', type: 'button', onclick: () => {
    if (feita) return;
    if (def.meta.tipo === 'mesma') {
      const certos = def.hosts.filter(ip => M.mesmaRede(ip, def.ip, prefixo));
      const marcados = caixas.filter(c => c.querySelector('input').checked).map(c => c.querySelector('input').value);
      caixas.forEach(c => { const ip = c.querySelector('input').value; const marc = marcados.includes(ip), deve = certos.includes(ip); c.classList.toggle('certo', marc && deve); c.classList.toggle('errado', marc !== deve); });
      const errados = def.hosts.filter(ip => marcados.includes(ip) !== certos.includes(ip));
      if (!errados.length) { feita = true; limpar(ret).append(h('p', { class: 'ok' }, L(`Isso: ${certos.length} endereços na mesma rede de ${def.ip}.`, `Right: ${certos.length} addresses on the same network as ${def.ip}.`))); ctx.aoMeta(); }
      else { limpar(ret).append(h('p', {}, L(`${errados.length} ${errados.length === 1 ? 'endereço errado' : 'endereços errados'}: compare os bits de rede (os primeiros ${prefixo}) com os de ${def.ip}.`, `${errados.length} wrong: compare the network bits (the first ${prefixo}) with those of ${def.ip}.`))); ctx.aoErro?.(`subrede:mesma:${errados.length}`); }
    } else if (def.meta.tipo === 'prefixo') {
      const cabe = M.hostsUteis(prefixo) >= def.meta.precisa, ideal = M.prefixoPara(def.meta.precisa);
      if (prefixo === ideal) { feita = true; limpar(ret).append(h('p', { class: 'ok' }, L(`/${prefixo}: ${f(M.hostsUteis(prefixo), 0)} endereços para ${def.meta.precisa} hosts, o menor bloco que cabe.`, `/${prefixo}: ${f(M.hostsUteis(prefixo), 0)} addresses for ${def.meta.precisa} hosts, the smallest block that fits.`))); ctx.aoMeta(); }
      else if (!cabe) { limpar(ret).append(h('p', {}, L(`Não cabe: /${prefixo} só tem ${f(M.hostsUteis(prefixo), 0)} endereços para hosts. Tire bits da rede (prefixo menor).`, `Doesn't fit: /${prefixo} only has ${f(M.hostsUteis(prefixo), 0)} host addresses. Take bits from the network (smaller prefix).`))); ctx.aoErro?.('subrede:pequena'); }
      else { limpar(ret).append(h('p', {}, L(`Cabe, mas sobra muito: /${prefixo} tem ${f(M.hostsUteis(prefixo), 0)} endereços. Dá para usar um bloco menor (prefixo maior).`, `It fits, but there's a lot left over: /${prefixo} has ${f(M.hostsUteis(prefixo), 0)} addresses. A smaller block (bigger prefix) works.`))); ctx.aoErro?.('subrede:grande'); }
    }
  } }, t('conferir'));
  desenhar();
  return {
    el: h('div', { class: 'bancada-subrede' }, seloSim(), bits,
      h('p', { class: 'visualmente-oculto' }, L(`Endereço ${def.ip} com prefixo /${prefixo}.`, `Address ${def.ip} with prefix /${prefixo}.`)),
      controle,
      caixas.length ? h('fieldset', { class: 'cl-item sr-hosts' }, h('legend', {}, L(`Quais estão na mesma rede que ${def.ip}?`, `Which are on the same network as ${def.ip}?`)), h('div', { class: 'cl-opcoes' }, caixas)) : null,
      conferir ? h('div', { class: 'acoes esq' }, conferir) : null, ret),
    pronta: () => feita,
  };
}

// =====================================================================
// Rotas: montar o caminho de "de" até "para" salto a salto, vendo o custo de cada enlace.
//   def: { nos, enlaces: [{ a, b, custo, fora? }], de, para, meta: { tipo: 'otimo' } }
// =====================================================================
function rotas(def, ctx) {
  const nos = def.nos.map(n => n.id), porId = Object.fromEntries(def.nos.map(n => [n.id, n]));
  const noAr = def.enlaces.filter(e => !e.fora);
  const otimo = M.menorCaminho(def.de, def.para, nos, noAr);
  let caminho = [def.de], feita = false;
  const W = def.largura || 640, H = def.altura || 380;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'b-mar', 'aria-hidden': 'true', focusable: 'false' });
  const gEnl = s('g'), gRota = s('g'), gIlhas = s('g');
  svg.append(gEnl, gRota, gIlhas);
  const linhas = def.enlaces.map(e => {
    const A = porId[e.a], B = porId[e.b];
    const g = s('g', { class: `b-enlace no-ar${e.fora ? ' fora' : ''}` }, s('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'b-linha' }),
      s('text', { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 - 8, class: 'b-custo' }, e.fora ? '✕' : String(e.custo)));
    gEnl.append(g);
    return g;
  });
  def.nos.forEach(n => desenharIlha(gIlhas, n, { classe: n.id === def.para ? 'alvo' : n.id === def.de ? 'origem' : '' }));
  const trilha = h('p', { class: 'rota-trilha', 'aria-live': 'polite' });
  const botoes = h('div', { class: 'enlaces-chips', role: 'group', 'aria-label': L('Próximo salto', 'Next hop') });
  const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
  const vizinhos = x => noAr.filter(e => e.a === x || e.b === x).map(e => ({ v: e.a === x ? e.b : e.a, custo: e.custo }));
  function desenhar() {
    const custo = M.custoCaminho(caminho, noAr);
    limpar(gRota);
    if (caminho.length > 1) gRota.append(s('path', { d: caminho.map((id, k) => `${k ? 'L' : 'M'}${porId[id].x} ${porId[id].y}`).join(' '), class: 'b-rota forte' }));
    const ultimo = caminho[caminho.length - 1];
    gRota.append(s('rect', { x: -7, y: -7, width: 14, height: 14, class: 'b-pacote', transform: `translate(${porId[ultimo].x} ${porId[ultimo].y - 34}) rotate(45)` }));
    trilha.textContent = `${L('Caminho', 'Path')}: ${caminho.map(id => nomeNo(porId[id])).join(' → ')} · ${L('custo', 'cost')} ${custo}`;
    const chegou = ultimo === def.para;
    limpar(botoes).append(chegou || feita ? [] : vizinhos(ultimo).filter(x => !caminho.includes(x.v)).map(x =>
      h('button', { class: 'chip', type: 'button', onclick: () => { caminho.push(x.v); desenhar(); botoes.querySelector('button')?.focus(); } }, `→ ${nomeNo(porId[x.v])} (+${x.custo})`)),
    caminho.length > 1 && !feita ? h('button', { class: 'chip chip-voltar', type: 'button', onclick: () => { caminho.pop(); limpar(ret); desenhar(); } }, L('↶ Voltar um salto', '↶ Back one hop')) : null);
    if (chegou && !feita) {
      if (custo === otimo.custo) { feita = true; limpar(ret).append(h('p', { class: 'ok' }, L(`Chegou com custo ${custo}: o menor possível.`, `Arrived with cost ${custo}: the lowest possible.`))); ctx.aoMeta(); desenhar(); }
      else { limpar(ret).append(h('p', {}, L(`Chegou, com custo ${custo}. Existe um caminho mais barato: volte alguns saltos e tente outro.`, `Arrived, with cost ${custo}. There is a cheaper path: go back a few hops and try another.`))); ctx.aoErro?.(`rotas:${custo}`); }
    } else if (!chegou && !vizinhos(ultimo).some(x => !caminho.includes(x.v))) limpar(ret).append(h('p', {}, L('Beco sem saída: volte um salto.', 'Dead end: go back one hop.')));
  }
  desenhar();
  return {
    el: h('div', { class: 'bancada-rotas' }, seloSim(), h('div', { class: 'b-mapa' }, svg),
      h('p', { class: 'small' }, L(`De ${nomeNo(porId[def.de])} até ${nomeNo(porId[def.para])}. O número em cada enlace é o custo; ✕ é enlace fora do ar.`, `From ${nomeNo(porId[def.de])} to ${nomeNo(porId[def.para])}. The number on each link is its cost; ✕ is a link that's down.`)),
      trilha, botoes, ret),
    pronta: () => feita,
  };
}

export const TIPOS_TRAFEGO = { subrede, rotas };
