// Tern.net: mapa animado do arquipélago.
// Cada ilha é um mundo; mensagens percorrem os enlaces escolhendo, a cada ilha, o caminho
// com menos saltos (busca em largura). De tempos em tempos um enlace cai e as rotas mudam.
// Tudo é simulado e didático: não há medição real aqui.

import { tern } from './arte.js';

const NS = 'http://www.w3.org/2000/svg';

// Posições num viewBox de 1000 x 640 (mesma ordem dos mundos).
const POS_LARGO = [
  [110, 430], [225, 235], [355, 420], [465, 205], [590, 395],
  [705, 190], [820, 390], [915, 205], [860, 560], [520, 560],
];
// No jogo, em tela estreita, o mapa fica em pé (560 x 940) para as ilhas aparecerem grandes.
const POS_ALTO = [
  [135, 95], [420, 105], [140, 290], [425, 290], [420, 480],
  [440, 670], [268, 700], [420, 850], [120, 800], [135, 500],
];
export const ENLACES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [6, 8], [8, 9],
  [9, 2], [9, 4], [1, 3], [5, 7], [0, 2], [4, 6],
];
const R = 38;
const R_TRI = 46; // o triângulo precisa ser maior para caber o número
const VELOCIDADE = 150; // unidades do viewBox por segundo

function el(nome, attrs = {}, pai) {
  const e = document.createElementNS(NS, nome);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (pai) pai.appendChild(e);
  return e;
}

function poligono(cx, cy, r, forma) {
  const lados = { tri: 3, dia: 4, pent: 5, hex: 6, oct: 8 }[forma] || 6;
  const giro = { tri: -90, dia: 0, pent: -90, hex: 30, oct: 22.5 }[forma] || 0;
  const pts = [];
  for (let i = 0; i < lados; i++) {
    const a = ((giro + (360 / lados) * i) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

// Menor número de saltos de "de" até "para", ignorando enlaces fora do ar.
export function rota(de, para, fora = new Set(), n = POS_LARGO.length, enlaces = ENLACES) {
  if (de === para) return [de];
  const viz = Array.from({ length: n }, () => []);
  for (const [a, b] of enlaces) {
    if (fora.has(chave(a, b))) continue;
    viz[a].push(b); viz[b].push(a);
  }
  const ant = new Array(n).fill(-1);
  ant[de] = de;
  const fila = [de];
  while (fila.length) {
    const u = fila.shift();
    for (const v of viz[u]) {
      if (ant[v] !== -1) continue;
      ant[v] = u;
      if (v === para) {
        const caminho = [v];
        let x = v;
        while (x !== de) { x = ant[x]; caminho.unshift(x); }
        return caminho;
      }
      fila.push(v);
    }
  }
  return null;
}

export function chave(a, b) { return a < b ? `${a}-${b}` : `${b}-${a}`; }

// arte(m) devolve o desenho da ilha (img/ilhas/NN.svg) no lugar do polígono; alto = mapa em pé.
// Opções do jogo: href(m, i) troca o link de cada ilha; estado(m, i) devolve 'feito' | 'atual' | 'travado' | '' (classe da ilha).
export function criarMapa(alvo, { mundos, textos, registrar, href, estado, arte, alto = false, nomes = null }) {
  const POS = alto ? POS_ALTO : POS_LARGO;
  const [W, H] = alto ? [560, 940] : [1000, 640];
  const svg = el('svg', { viewBox: arte ? (alto ? '0 -34 560 996' : '-6 70 1032 606') : `0 0 ${W} ${H}`, role: 'group', 'aria-labelledby': 'mapa-t mapa-d', class: 'arquipelago' });
  const titulo = el('title', { id: 'mapa-t' }, svg);
  const desc = el('desc', { id: 'mapa-d' }, svg);

  const defs = el('defs', {}, svg);
  const pad = el('pattern', { id: 'grade', width: 40, height: 40, patternUnits: 'userSpaceOnUse' }, defs);
  el('circle', { cx: 2, cy: 2, r: 1.2, class: 'grade-ponto' }, pad);
  el('rect', { x: -40, y: -40, width: W + 80, height: H + 80, fill: 'url(#grade)', class: 'grade' }, svg);

  // Ondas: linhas geométricas que derivam devagar.
  const ondas = el('g', { class: 'ondas', 'aria-hidden': 'true' }, svg);
  for (let i = 0; i < H / 90 - 0.2; i++) {
    const y = 60 + i * 90;
    let d = `M -200 ${y}`;
    for (let x = -200; x < 1200; x += 80) d += ` l 40 -10 l 40 10`;
    el('path', { d, class: `onda onda-${i % 3}` }, ondas);
  }

  const gEnlaces = el('g', { class: 'enlaces', 'aria-hidden': 'true' }, svg);
  const linhas = new Map();
  for (const [a, b] of ENLACES) {
    const [x1, y1] = POS[a]; const [x2, y2] = POS[b];
    const g = el('g', { class: 'enlace' }, gEnlaces);
    el('line', { x1, y1, x2, y2 }, g);
    const mx = (x1 + x2) / 2; const my = (y1 + y2) / 2;
    const x = el('g', { class: 'enlace-x', transform: `translate(${mx} ${my})` }, g);
    el('circle', { r: 11 }, x);
    el('path', { d: 'M -5 -5 L 5 5 M 5 -5 L -5 5' }, x);
    linhas.set(chave(a, b), g);
  }

  // as mensagens passam por baixo das ilhas e dos nomes
  const gPacotes = el('g', { class: 'pacotes', 'aria-hidden': 'true' }, svg);
  const gIlhas = el('g', { class: 'ilhas' }, svg);
  const ilhas = mundos.map((m, i) => {
    const [cx, cy] = POS[i];
    const a = el('a', { href: href ? href(m, i) : `#mundo-${m.id}`, class: `ilha ato-${m.ato} ${estado ? estado(m, i) : ''}`.trim(), 'data-i': i }, gIlhas);
    const g = el('g', { class: 'ilha-corpo' }, a);
    const r = m.forma === 'tri' ? R_TRI : R;
    if (arte) {
      const l = alto ? 226 : 213;
      el('image', { href: arte(m), x: cx - l / 2, y: cy - l * 0.388, width: l, height: l * 0.7184, class: 'desenho' }, g);
      el('ellipse', { cx, cy: cy + 6, rx: l * 0.395, ry: l * 0.248, class: 'pulso' }, g);
      if (estado && estado(m, i) === 'feito') { el('circle', { cx: cx + l * 0.303, cy: cy - l * 0.184, r: 13, class: 'visto-fundo' }, g); el('path', { d: `M${cx + l * 0.303 - 6} ${cy - l * 0.184}l4 5 8-9`, class: 'visto' }, g); }
    } else {
      el('polygon', { points: poligono(cx, cy, r + 16, m.forma), class: 'raso' }, g);
      el('polygon', { points: poligono(cx, cy + 9, r, m.forma), class: 'base' }, g);
      el('polygon', { points: poligono(cx, cy, r, m.forma), class: 'face' }, g);
      if (m.forma !== 'tri') el('polygon', { points: poligono(cx, cy, R * 0.45, m.forma), class: 'miolo' }, g);
      el('circle', { cx, cy, r: R + 20, class: 'pulso' }, g);
      if (estado && estado(m, i) === 'feito') el('path', { d: `M${cx + 22} ${cy - 40}l6 6 12-13`, class: 'visto' }, g);
      const num = el('text', { x: cx, y: cy + (m.forma === 'tri' ? 12 : 5), class: 'num', 'aria-hidden': 'true' }, g);
      num.textContent = m.n;
    }
    const nome = el('text', { x: cx, y: arte ? cy + (alto ? 88 : 80) : cy + R + 36, class: 'nome', ...(nomes ? {} : { lang: 'en' }) }, a);
    if (arte) el('tspan', { class: 'nome-n' }, nome).textContent = `${m.n} `;
    nome.append(nomes ? nomes(m.nome) : m.nome);
    return a;
  });

  // A andorinha (arte facetada de arte.js), com as asas batendo.
  const ave = el('g', { class: 'tern', 'aria-hidden': 'true' }, svg);
  const aveInt = el('g', { class: 'tern-int' }, ave);
  aveInt.innerHTML = `<g transform="scale(.5)">${tern({ bater: 0.62 })}</g>`;

  alvo.appendChild(svg);
  // Descrição de cada ilha (mundo e competência), lida depois do nome por leitores de tela.
  const caixa = document.createElement('div');
  caixa.hidden = true;
  const descricoes = mundos.map((m, i) => {
    const d = document.createElement('span');
    d.id = `ilha-desc-${m.id}`;
    caixa.appendChild(d);
    ilhas[i].setAttribute('aria-describedby', d.id);
    return d;
  });
  alvo.appendChild(caixa);

  // ---------- estado da simulação ----------
  const fora = new Set();
  let pacotes = [];
  let contador = 0;
  let rodando = false;
  let raf = 0;
  let ultimo = 0;
  let proxPacote = 0;
  let proxEvento = 4000;
  let quedaAtual = null;
  let aveDe = null; // pacote seguido pela andorinha
  let aveX = POS[0][0] - 60; let aveY = POS[0][1] - 70; let aveAng = 0;

  function idiomaAtual() { return textos(); }

  function atualizarTextos() {
    const t = idiomaAtual();
    titulo.textContent = t.mapaTitulo;
    desc.textContent = t.mapaDesc;
    ilhas.forEach((a, i) => {
      const m = mundos[i];
      descricoes[i].textContent = t.ilhaAria.replace('{n}', m.n).replace('{comp}', m.competencia[t._lang]);
    });
  }

  function novoPacote() {
    const de = Math.floor(Math.random() * POS.length);
    let para = Math.floor(Math.random() * (POS.length - 1));
    if (para >= de) para++;
    const caminho = rota(de, para, fora);
    contador++;
    const id = String(contador).padStart(2, '0');
    if (!caminho) {
      registrar('rastroSemRota', { id, de: mundos[de].n, para: mundos[para].n });
      return;
    }
    const forma = el('rect', { x: -5, y: -5, width: 10, height: 10, class: 'pacote' }, gPacotes);
    const p = { id, de, para, atual: de, prox: caminho[1], t: 0, saltos: 0, forma, caminho };
    posicionar(p);
    pacotes.push(p);
    if (!aveDe) aveDe = p;
  }

  function pos(p) {
    const [x1, y1] = POS[p.atual]; const [x2, y2] = POS[p.prox];
    const dx = x2 - x1; const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const k = Math.min(1, p.t / len);
    return { x: x1 + dx * k, y: y1 + dy * k, ang: Math.atan2(dy, dx), len };
  }

  function posicionar(p) {
    const { x, y, ang } = pos(p);
    p.forma.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((ang * 180) / Math.PI + 45).toFixed(0)})`);
  }

  function chegou(p) {
    p.saltos++;
    p.atual = p.prox;
    p.t = 0;
    if (p.atual === p.para) {
      registrar(p.saltos === 1 ? 'rastroMsg1' : 'rastroMsg', { id: p.id, de: mundos[p.de].n, para: mundos[p.para].n, saltos: p.saltos });
      piscar(p.para);
      p.forma.remove();
      return false;
    }
    // Decide o próximo salto a cada ilha: se um enlace caiu, a rota muda aqui.
    const caminho = rota(p.atual, p.para, fora);
    if (!caminho) {
      registrar('rastroSemRota', { id: p.id, de: mundos[p.de].n, para: mundos[p.para].n });
      p.forma.remove();
      return false;
    }
    p.prox = caminho[1];
    return true;
  }

  function piscar(i) {
    const a = ilhas[i];
    a.classList.remove('recebe');
    void a.getBBox();
    a.classList.add('recebe');
  }

  function conectadoSem(k) {
    const teste = new Set(fora); teste.add(k);
    for (let i = 1; i < POS.length; i++) if (!rota(0, i, teste)) return false;
    return true;
  }

  function evento() {
    if (quedaAtual) {
      fora.delete(quedaAtual);
      linhas.get(quedaAtual).classList.remove('fora');
      const [a, b] = quedaAtual.split('-').map(Number);
      registrar('rastroVolta', { a: mundos[a].n, b: mundos[b].n });
      quedaAtual = null;
      proxEvento = 5000 + Math.random() * 3000;
      return;
    }
    const candidatos = ENLACES.map(([a, b]) => chave(a, b)).filter(conectadoSem);
    quedaAtual = candidatos[Math.floor(Math.random() * candidatos.length)];
    fora.add(quedaAtual);
    linhas.get(quedaAtual).classList.add('fora');
    const [a, b] = quedaAtual.split('-').map(Number);
    registrar('rastroCai', { a: mundos[a].n, b: mundos[b].n });
    proxEvento = 6000;
  }

  function passo(agora) {
    if (!rodando) return;
    const dt = Math.min(0.05, (agora - (ultimo || agora)) / 1000);
    ultimo = agora;

    proxPacote -= dt * 1000;
    if (proxPacote <= 0 && pacotes.length < 6) { novoPacote(); proxPacote = 900 + Math.random() * 700; }
    proxEvento -= dt * 1000;
    if (proxEvento <= 0) evento();

    pacotes = pacotes.filter((p) => {
      p.t += VELOCIDADE * dt;
      if (p.t >= pos(p).len) {
        if (!chegou(p)) { if (aveDe === p) aveDe = null; return false; }
      }
      posicionar(p);
      return true;
    });
    if (!aveDe && pacotes.length) aveDe = pacotes[pacotes.length - 1];

    // A andorinha acompanha uma mensagem, um pouco acima dela, com suavidade.
    if (aveDe) {
      const { x, y } = pos(aveDe);
      const alvoX = x - 4; const alvoY = y - 40;
      const dx = alvoX - aveX; const dy = alvoY - aveY;
      aveX += dx * Math.min(1, dt * 3.2);
      aveY += dy * Math.min(1, dt * 3.2);
      if (Math.hypot(dx, dy) > 2) {
        const alvoAng = Math.atan2(dy, dx);
        let d = alvoAng - aveAng;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        aveAng += d * Math.min(1, dt * 4);
      }
    }
    desenharAve();
    raf = requestAnimationFrame(passo);
  }

  function desenharAve() {
    // Vira para o lado do voo e inclina no máximo 22°, como uma ave de verdade (não gira de cabeça para baixo).
    const graus = (aveAng * 180) / Math.PI;
    const espelho = Math.abs(graus) > 90 ? -1 : 1;
    // Com o espelho, o ângulo visual é 180° - θ; sem ele, é θ.
    let teta = espelho < 0 ? 180 - graus : graus;
    while (teta > 180) teta -= 360;
    while (teta < -180) teta += 360;
    teta = Math.max(-22, Math.min(22, teta));
    ave.setAttribute('transform', `translate(${aveX.toFixed(1)} ${aveY.toFixed(1)}) scale(${espelho} 1) rotate(${teta.toFixed(0)})`);
  }

  function cenaParada() {
    // Sem animação: algumas mensagens no meio dos enlaces e a andorinha sobre a primeira ilha.
    if (pacotes.length) return;
    for (const [a, b] of [[0, 1], [3, 4], [6, 8], [9, 2]]) {
      const forma = el('rect', { x: -5, y: -5, width: 10, height: 10, class: 'pacote' }, gPacotes);
      const p = { atual: a, prox: b, t: 0, forma };
      p.t = pos(p).len / 2;
      posicionar(p);
      pacotes.push(p);
    }
    pacotes.forEach((p) => { p.parado = true; });
    aveX = POS[0][0] + 6; aveY = POS[0][1] - 70; aveAng = 0;
    desenharAve();
  }

  function iniciar() {
    if (rodando) return;
    if (pacotes.some((p) => p.parado)) { pacotes.forEach((p) => p.forma.remove()); pacotes = []; aveDe = null; }
    rodando = true; ultimo = 0;
    svg.classList.remove('parado');
    if (svg.unpauseAnimations) svg.unpauseAnimations();
    raf = requestAnimationFrame(passo);
  }
  function parar() {
    rodando = false;
    cancelAnimationFrame(raf);
    svg.classList.add('parado');
    if (svg.pauseAnimations) { svg.pauseAnimations(); svg.setCurrentTime(0); }
    cenaParada();
  }

  atualizarTextos();
  desenharAve();
  return { iniciar, parar, atualizarTextos, get rodando() { return rodando; } };
}
