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

// =====================================================================
// Transporte: mandar N pacotes por um enlace que perde alguns. UDP segue em frente; TCP espera o
// recibo (ACK) e reenvia o que se perdeu. Mostra o que chegou, o que se perdeu e quanto tempo levou.
//   def: { pacotes, perda (0–1), semente, rtt (ms), protocolos?: ['udp','tcp'] }
// =====================================================================
function transporte(def, ctx) {
  const n = def.pacotes || 20, perda = def.perda ?? 0.2, rtt = def.rtt ?? 40;
  const protos = def.protocolos || ['udp', 'tcp'];
  let enviado = false;
  const raias = {};
  const resumo = h('dl', { class: 'tr-resumo' });
  const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
  // os mesmos sorteios para os dois: a diferença é só o protocolo
  const sorteio = M.rng(def.semente || 7);
  const tentativas = [];
  for (let i = 0; i < n; i++) { let k = 1; while (sorteio() < perda && k < 6) k++; tentativas.push(k); }
  const perdidosUdp = tentativas.filter(k => k > 1).length;
  const reenvios = tentativas.reduce((a, k) => a + k - 1, 0);
  const NOME = { udp: 'UDP', tcp: 'TCP' };
  const SUB = { udp: L('manda e não confere', 'sends and never checks'), tcp: L('confere o recibo e reenvia', 'checks the receipt and resends') };
  protos.forEach(pr => {
    const fila = h('ol', { class: 'tr-pacotes', 'aria-hidden': 'true' }, tentativas.map((k, i) => h('li', { class: 'tr-p' }, h('span', {}, String(i + 1)))));
    raias[pr] = { fila, el: h('div', { class: `tr-raia tr-${pr}` }, h('p', { class: 'tr-nome' }, h('b', {}, NOME[pr]), ` · ${SUB[pr]}`), fila) };
  });
  const enviar = h('button', { class: 'btn primario', type: 'button', onclick: () => {
    if (enviado) return;
    enviado = true; enviar.disabled = true;
    const lento = !document.documentElement.classList.contains('sem-movimento') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    protos.forEach(pr => [...raias[pr].fila.children].forEach((li, i) => {
      const k = tentativas[i];
      const marcar = () => {
        if (pr === 'udp') li.classList.add(k > 1 ? 'perdido' : 'chegou');
        else { li.classList.add('chegou'); if (k > 1) { li.classList.add('reenviado'); li.dataset.vezes = `×${k}`; } }
      };
      if (lento) setTimeout(marcar, 60 * i + (pr === 'tcp' ? 120 * (k - 1) : 0)); else marcar();
    }));
    const tempoUdp = Math.round(rtt / 2 + n * 2), tempoTcp = Math.round(rtt / 2 + n * 2 + reenvios * rtt);
    const linhas = [];
    if (raias.udp) linhas.push([L('UDP: chegaram', 'UDP: arrived'), `${n - perdidosUdp} ${L('de', 'of')} ${n}`], [L('UDP: tempo', 'UDP: time'), `${tempoUdp} ms`]);
    if (raias.tcp) linhas.push([L('TCP: chegaram', 'TCP: arrived'), `${n} ${L('de', 'of')} ${n}`], [L('TCP: reenvios', 'TCP: resends'), String(reenvios)], [L('TCP: tempo', 'TCP: time'), `${tempoTcp} ms`]);
    limpar(resumo).append(...linhas.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
    limpar(ret).append(h('p', { class: 'ok' }, L(`Com ${Math.round(perda * 100)}% de perda: o UDP perdeu ${perdidosUdp} pacotes e terminou rápido; o TCP entregou todos, mas precisou de ${reenvios} reenvios.`, `With ${Math.round(perda * 100)}% loss: UDP lost ${perdidosUdp} packets and finished fast; TCP delivered them all, but needed ${reenvios} resends.`)));
    anunciar(L(`Envio concluído. UDP perdeu ${perdidosUdp}; TCP reenviou ${reenvios}.`, `Sending done. UDP lost ${perdidosUdp}; TCP resent ${reenvios}.`));
    ctx.aoMeta();
  } }, L(`Enviar ${n} pacotes`, `Send ${n} packets`));
  return {
    el: h('div', { class: 'bancada-transporte' }, seloSim(),
      h('p', { class: 'small' }, L(`Enlace com ${Math.round(perda * 100)}% de perda e ida e volta de ${rtt} ms.`, `Link with ${Math.round(perda * 100)}% loss and a ${rtt} ms round trip.`)),
      h('div', { class: 'tr-mar' }, ...protos.map(pr => raias[pr].el)),
      h('div', { class: 'acoes esq' }, enviar), resumo, ret),
    pronta: () => enviado,
  };
}

// =====================================================================
// Fila: pedidos chegando a um porto com capacidade de atender X por segundo. Quanto mais perto da
// capacidade, mais a fila cresce (modelo M/M/1). Arraste a capacidade até a espera caber na meta.
//   def: { chegadas (por s), capacidade, min, max, passo, meta: { tipo: 'espera', maxMs } | { tipo: 'observar' } }
// =====================================================================
function filaB(def, ctx) {
  let cap = def.capacidade;
  const tipo = def.meta?.tipo || 'observar';
  let feita = tipo === 'observar';
  const id = novoId('fi');
  const barcos = h('div', { class: 'fi-porto', 'aria-hidden': 'true' });
  const info = h('dl', { class: 'tr-resumo fi-info' });
  const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
  const saida = h('output', { class: 'sr-pref', for: `${id}-c` });
  function desenhar() {
    const { rho, tempo } = M.fila(def.chegadas, cap);
    const ms = tempo === Infinity ? Infinity : tempo * 1000;
    const naFila = rho >= 1 ? 24 : Math.min(24, Math.round(rho * rho / (1 - rho)));
    limpar(barcos).append(
      h('div', { class: 'fi-cais' }, h('span', { class: 'fi-servidor' }), h('span', { class: 'fi-rot' }, L('cais', 'dock'))),
      h('ol', { class: `fi-fila${rho >= 1 ? ' transborda' : rho > .85 ? ' cheia' : ''}` }, Array.from({ length: naFila }, (_, i) => h('li', { class: 'fi-pac' }))),
      h('div', { class: 'fi-medidor' }, h('span', { class: 'fi-uso' })));
    barcos.querySelector('.fi-uso').style.width = `${Math.min(100, rho * 100).toFixed(0)}%`;
    limpar(info).append(...[[L('Chegam', 'Arriving'), `${f(def.chegadas, 0)}/s`], [L('Capacidade', 'Capacity'), `${f(cap, 0)}/s`],
      [L('Ocupação', 'Utilisation'), `${f(Math.min(rho, 9.99) * 100, 0)}%`], [L('Tempo no porto', 'Time at port'), ms === Infinity ? L('sem fim (fila cresce)', 'endless (queue grows)') : `${f(ms, 0)} ms`],
      [L('Na fila (média)', 'Queued (average)'), rho >= 1 ? '∞' : f(rho * rho / (1 - rho), 1)]].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
    saida.textContent = `${f(cap, 0)}/s`;
  }
  const controle = h('div', { class: 'sr-controle' },
    h('label', { for: `${id}-c` }, L('Capacidade do porto (pedidos por segundo)', 'Port capacity (requests per second)')),
    h('input', { id: `${id}-c`, type: 'range', min: def.min ?? def.chegadas, max: def.max ?? def.chegadas * 3, step: def.passo ?? 5, value: cap, oninput: e => { cap = Number(e.target.value); desenhar(); limpar(ret); } }),
    saida);
  const conferir = tipo === 'observar' ? null : h('button', { class: 'btn alt', type: 'button', onclick: () => {
    if (feita) return;
    const ms = M.fila(def.chegadas, cap).tempo * 1000;
    if (ms <= def.meta.maxMs + 1e-9) { feita = true; limpar(ret).append(h('p', { class: 'ok' }, L(`Com ${f(cap, 0)}/s, cada pedido passa ${f(ms, 0)} ms no porto: dentro da meta de ${def.meta.maxMs} ms.`, `At ${f(cap, 0)}/s, each request spends ${f(ms, 0)} ms at the port: within the ${def.meta.maxMs} ms goal.`))); ctx.aoMeta(); }
    else { limpar(ret).append(h('p', {}, L(`Ainda ${ms === Infinity ? 'sem fim' : `${f(ms, 0)} ms`}: a meta é ${def.meta.maxMs} ms. Aumente a capacidade.`, `Still ${ms === Infinity ? 'endless' : `${f(ms, 0)} ms`}: the goal is ${def.meta.maxMs} ms. Raise the capacity.`))); ctx.aoErro?.('fila:lenta'); }
  } }, t('conferir'));
  desenhar();
  return {
    el: h('div', { class: 'bancada-fila' }, seloSim(), barcos, controle, info,
      def.meta?.maxMs ? h('p', { class: 'small' }, L(`Meta: cada pedido passa no máximo ${def.meta.maxMs} ms no porto.`, `Goal: each request spends at most ${def.meta.maxMs} ms at the port.`)) : null,
      conferir ? h('div', { class: 'acoes esq' }, conferir) : null, ret),
    pronta: () => feita,
  };
}

// =====================================================================
// Balancear: um balanceador reparte os pedidos entre servidores pelos pesos. Cada servidor tem uma
// capacidade; passou dela, transborda (fica vermelho). Um servidor pode estar fora do ar.
//   def: { total (pedidos/s), servidores: [{ nome, capacidade, peso, fora? }], meta: { tipo: 'sem-estouro' | 'observar', folga? (0–1) } }
// =====================================================================
function balancear(def, ctx) {
  const sv = def.servidores.map(x => ({ ...x, peso: x.fora ? 0 : x.peso ?? 1 }));
  const tipo = def.meta?.tipo || 'observar';
  let feita = tipo === 'observar';
  const id = novoId('bl');
  const linhas = h('div', { class: 'bl-servidores' });
  const ret = h('div', { class: 'retorno-area', 'aria-live': 'polite' });
  const limite = c => c * (1 - (def.meta?.folga || 0));
  const contas = () => M.dividir(def.total, sv.map(x => x.peso), sv.map(x => limite(x.capacidade)));
  function desenhar() {
    const { cargas, estouros } = contas();
    sv.forEach((x, i) => {
      const r = x._el;
      const uso = cargas[i] / x.capacidade;
      r.barra.style.width = `${Math.min(100, uso * 100).toFixed(1)}%`;
      r.linha.classList.toggle('estoura', estouros[i]);
      r.carga.textContent = x.fora ? L('fora do ar', 'down') : `${f(cargas[i], 0)} / ${f(x.capacidade, 0)} ${L('por s', 'per s')}`;
      if (r.saida) r.saida.textContent = String(x.peso);
    });
  }
  sv.forEach((x, i) => {
    const saida = x.fora ? null : h('output', { class: 'bl-peso', for: `${id}-${i}` });
    const barra = h('span', { class: 'bl-uso' });
    const carga = h('span', { class: 'bl-carga' });
    const linha = h('div', { class: `bl-linha${x.fora ? ' fora' : ''}` },
      h('span', { class: 'bl-ilha', 'aria-hidden': 'true' }),
      h('div', { class: 'bl-meio' },
        h('p', { class: 'bl-nome' }, h('b', {}, tx(x.nome)), ' ', carga),
        h('div', { class: 'bl-trilho', 'aria-hidden': 'true' }, barra, h('span', { class: 'bl-limite', 'aria-hidden': 'true' })),
        x.fora ? null : h('div', { class: 'bl-controle' },
          h('label', { for: `${id}-${i}` }, L(`Peso de ${tx(x.nome)}`, `${tx(x.nome)} weight`)),
          h('input', { id: `${id}-${i}`, type: 'range', min: 0, max: 10, step: 1, value: x.peso, oninput: e => { x.peso = Number(e.target.value); desenhar(); limpar(ret); } }),
          saida)));
    x._el = { linha, barra, carga, saida };
    linhas.append(linha);
  });
  const conferir = tipo === 'observar' ? null : h('button', { class: 'btn alt', type: 'button', onclick: () => {
    if (feita) return;
    const { cargas, estouros } = contas();
    const ruins = sv.filter((_, i) => estouros[i]).map(x => tx(x.nome));
    if (sv.every(x => x.peso === 0)) { limpar(ret).append(h('p', {}, L('Com todos os pesos em zero, ninguém atende.', 'With every weight at zero, nobody serves.'))); return; }
    if (!ruins.length) {
      feita = true;
      limpar(ret).append(h('p', { class: 'ok' }, L(`Ninguém transborda: ${sv.filter(x => !x.fora).map((x, k) => `${tx(x.nome)} ${f(cargas[sv.indexOf(x)], 0)}/s`).join(', ')}.`, `Nobody overflows: ${sv.filter(x => !x.fora).map(x => `${tx(x.nome)} ${f(cargas[sv.indexOf(x)], 0)}/s`).join(', ')}.`)));
      ctx.aoMeta();
    } else { limpar(ret).append(h('p', {}, L(`Transbordando: ${ruins.join(', ')}. Tire peso de quem passou e dê a quem tem sobra.`, `Overflowing: ${ruins.join(', ')}. Take weight from whoever is over and give it to whoever has room.`))); ctx.aoErro?.('balancear:estouro'); }
  } }, t('conferir'));
  desenhar();
  return {
    el: h('div', { class: 'bancada-balancear' }, seloSim(),
      h('div', { class: 'bl-mar' },
        h('p', { class: 'bl-chegada' }, h('span', { class: 'bl-farol', 'aria-hidden': 'true' }), L(`Chegam ${f(def.total, 0)} pedidos por segundo ao balanceador`, `${f(def.total, 0)} requests per second reach the load balancer`)),
        linhas),
      def.meta?.folga ? h('p', { class: 'small' }, L(`Meta: cada servidor usa no máximo ${Math.round((1 - def.meta.folga) * 100)}% da capacidade (a linha tracejada).`, `Goal: each server uses at most ${Math.round((1 - def.meta.folga) * 100)}% of capacity (the dashed line).`)) : null,
      conferir ? h('div', { class: 'acoes esq' }, conferir) : null, ret),
    pronta: () => feita,
  };
}

export const TIPOS_TRAFEGO = { subrede, rotas, transporte, fila: filaB, balancear };
