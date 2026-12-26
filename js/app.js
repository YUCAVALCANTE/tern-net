// Tern.net: página inicial com a ementa do curso.
import { MUNDOS, ATOS, CICLO, PERSONAGENS } from './ementa.js';
import { UI, fmt } from './i18n.js';
import { criarMapa } from './mapa.js';
import { ESTACOES } from './travessia/indice.js';
import { retratoTern, retratoBeacon, retratoGale } from './arte.js';

document.documentElement.classList.add('js');

const CHAVE_IDIOMA = 'tern-net:idioma';
const CHAVE_MOVIMENTO = 'tern-net:movimento';

function ler(chave) { try { return localStorage.getItem(chave); } catch { return null; } }
function gravar(chave, v) { try { localStorage.setItem(chave, v); } catch { /* navegação privada */ } }

function idiomaInicial() {
  const daUrl = new URLSearchParams(location.search).get('lang');
  if (daUrl === 'en' || daUrl === 'pt') return daUrl;
  const salvo = ler(CHAVE_IDIOMA);
  if (salvo === 'en' || salvo === 'pt') return salvo;
  return (navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

let lang = idiomaInicial();
const t = () => ({ ...UI[lang], _lang: lang });

const $ = (s, r = document) => r.querySelector(s);
function h(tag, attrs = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v);
  }
  for (const f of filhos) if (f != null) e.append(f);
  return e;
}

// ---------- retratos dos personagens (arte.js) ----------
const NS = 'http://www.w3.org/2000/svg';
const RETRATOS = { tern: retratoTern, beacon: retratoBeacon, gale: retratoGale };
function retrato(id) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 160 160');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('class', 'retrato');
  s.innerHTML = RETRATOS[id]();
  return s;
}

// ---------- renderização ----------
function renderAtos() {
  const tx = t();
  const lista = $('#atos');
  lista.replaceChildren(...ATOS.map((a) => {
    const nums = MUNDOS.filter((m) => m.ato === a.n).map((m) => m.n).join(', ');
    return h('li', { class: `ato ato-${a.n}` },
      h('span', { class: 'ato-num', text: fmt(tx.ato, { n: a.n }) }),
      h('h3', { text: a.nome[lang] }),
      h('p', { text: a.texto[lang] }),
      h('p', { class: 'ato-mundos', text: fmt(tx.mundosDoAto, { lista: nums }) }),
    );
  }));
}

function renderMundos() {
  const tx = t();
  const lista = $('#mundos');
  lista.replaceChildren(...MUNDOS.map((m) => {
    const temas = h('ul', { class: 'temas', 'aria-label': tx.temas }, ...m.temas[lang].map((x) => h('li', { text: x })));
    return h('li', { class: `mundo ato-${m.ato}`, id: `mundo-${m.id}`, 'data-ato': m.ato, tabindex: '-1' },
      h('div', { class: 'mundo-topo' },
        h('span', { class: `mundo-forma forma-${m.forma}`, 'aria-hidden': 'true' }),
        h('span', { class: 'mundo-num', text: `${tx.mundo} ${m.n}` }),
        h('span', { class: 'mundo-ato', text: fmt(tx.ato, { n: m.ato }) }),
      ),
      h('h3', { lang: 'en', text: m.nome }),
      h('p', { class: 'mundo-comp', text: m.competencia[lang] }),
      h('dl', {},
        h('dt', { text: tx.missaoRot }), h('dd', { text: m.missao[lang] }),
        h('dt', { text: tx.evidencia }), h('dd', { text: m.evidencia[lang] }),
      ),
      temas,
    );
  }));
  aplicarFiltro(filtroAtual, false);
}

// Nível avançado: as estações vêm do índice gerado, com o mundo que abre cada uma
function renderAvancado() {
  const tx = t(), horas = Math.round(ESTACOES.reduce((n, e) => n + e.min, 0) / 60);
  $('#avancado-conta').textContent = fmt(tx.avancadoConta, { n: ESTACOES.length, ex: ESTACOES.reduce((n, e) => n + e.exs.length, 0), h: horas });
  $('#lista-avancado').replaceChildren(...ESTACOES.map((e) => h('li', {},
    h('h3', {}, h('a', { href: `../#/travessia/${e.id}`, text: e.titulo[lang] })),
    h('p', { text: e.resumo[lang] }),
    h('p', { class: 'avancado-mundo', text: `${e.estacao[lang]} · ${tx.mundo} ${e.mundo}` }))));
}

function renderCiclo() {
  $('#ciclo').replaceChildren(...CICLO.map((c, i) => h('li', { class: 'etapa' },
    h('span', { class: 'etapa-num', 'aria-hidden': 'true', text: String(i + 1).padStart(2, '0') }),
    h('span', { class: 'etapa-txt', text: c[lang] }),
  )));
}

function renderPersonagens() {
  $('#lista-personagens').replaceChildren(...PERSONAGENS.map((p) => h('li', { class: `personagem p-${p.id}` },
    retrato(p.id),
    h('h3', { lang: 'en', text: p.nome }),
    h('p', { text: p.papel[lang] }),
  )));
}

// ---------- filtro por ato ----------
let filtroAtual = 0;
function aplicarFiltro(ato, anunciar = true) {
  filtroAtual = ato;
  const tx = t();
  document.querySelectorAll('.filtro').forEach((b) => {
    const n = Number(b.dataset.ato);
    b.setAttribute('aria-pressed', String(n === ato));
    if (n > 0) { b.textContent = fmt(tx.filtroAto, { n }); }
  });
  let q = 0;
  document.querySelectorAll('.mundo').forEach((li) => {
    const mostra = ato === 0 || Number(li.dataset.ato) === ato;
    li.hidden = !mostra;
    if (mostra) q++;
  });
  if (anunciar) $('#filtro-anuncio').textContent = ato === 0 ? tx.filtroTodos : fmt(tx.filtroAnuncio, { q });
}

// ---------- textos fixos e idioma ----------
function aplicarIdioma() {
  const tx = t();
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.title = tx.tituloPagina;
  $('meta[name="description"]').setAttribute('content', tx.descricao);
  document.querySelectorAll('[data-t]').forEach((e) => {
    const v = tx[e.dataset.t];
    if (v == null) return;
    if (v.includes('<strong>')) e.innerHTML = v; else e.textContent = v;
  });
  document.querySelectorAll('[data-t-aria]').forEach((e) => e.setAttribute('aria-label', tx[e.dataset.tAria]));
  const bi = $('#btn-idioma');
  bi.textContent = tx.trocaIdiomaCurto;
  bi.setAttribute('aria-label', tx.trocaIdioma);
  bi.setAttribute('lang', tx.trocaIdiomaLang);
  atualizarBotaoMovimento();
  renderAtos(); renderMundos(); renderCiclo(); renderAvancado(); renderPersonagens();
  pausarSmil();
  if (mapa) mapa.atualizarTextos();
}

// ---------- rastro do mapa ----------
function registrar(chave, vars) {
  const ol = $('#rastro-lista');
  const li = h('li', { class: `r-${chave}`, text: fmt(t()[chave], vars) });
  li.dataset.chave = chave;
  li.dataset.vars = JSON.stringify(vars);
  ol.prepend(li);
  while (ol.children.length > 5) ol.lastElementChild.remove();
}
function retraduzirRastro() {
  document.querySelectorAll('#rastro-lista li').forEach((li) => {
    li.textContent = fmt(t()[li.dataset.chave], JSON.parse(li.dataset.vars));
  });
}

// ---------- movimento ----------
const prefereMenos = matchMedia('(prefers-reduced-motion: reduce)');
let querMovimento = (() => {
  const s = ler(CHAVE_MOVIMENTO);
  if (s === 'sim') return true;
  if (s === 'nao') return false;
  return !prefereMenos.matches;
})();
let mapaVisivel = true;

function atualizarBotaoMovimento() {
  const b = $('#btn-movimento');
  b.setAttribute('aria-pressed', String(!querMovimento));
  b.querySelector('span').textContent = querMovimento ? t().pausar : t().retomar;
  document.documentElement.classList.toggle('sem-movimento', !querMovimento);
  pausarSmil();
}
// As animações SMIL (asas, farol, sinais) não obedecem ao CSS: pausa cada SVG.
function pausarSmil() {
  document.querySelectorAll('.retrato').forEach((s) => {
    if (querMovimento) s.unpauseAnimations(); else { s.pauseAnimations(); s.setCurrentTime(0); } // parado com as asas abertas
  });
}
function sincronizarMapa() {
  if (!mapa) return;
  if (querMovimento && mapaVisivel && !document.hidden) mapa.iniciar(); else mapa.parar();
}

// ---------- início ----------
let mapa = null;
aplicarIdioma();
mapa = criarMapa($('#mapa'), { mundos: MUNDOS, textos: t, registrar });
sincronizarMapa();

$('#btn-idioma').addEventListener('click', () => {
  lang = lang === 'pt' ? 'en' : 'pt';
  gravar(CHAVE_IDIOMA, lang);
  aplicarIdioma();
  retraduzirRastro();
});
$('#btn-movimento').addEventListener('click', () => {
  querMovimento = !querMovimento;
  gravar(CHAVE_MOVIMENTO, querMovimento ? 'sim' : 'nao');
  atualizarBotaoMovimento();
  sincronizarMapa();
});
document.querySelectorAll('.filtro').forEach((b) => b.addEventListener('click', () => aplicarFiltro(Number(b.dataset.ato))));
document.addEventListener('visibilitychange', sincronizarMapa);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => { mapaVisivel = e.isIntersecting; sincronizarMapa(); }).observe($('#mapa'));
}

// Ao tocar numa ilha (ou abrir um link #mundo-...), mostra o mundo mesmo se o filtro o escondia.
function irParaMundo() {
  const alvo = location.hash.startsWith('#mundo-') && document.getElementById(location.hash.slice(1));
  if (!alvo) return;
  if (alvo.hidden) aplicarFiltro(0, false);
  alvo.focus({ preventScroll: true });
  alvo.scrollIntoView({ behavior: querMovimento ? 'smooth' : 'auto', block: 'center' });
  alvo.classList.remove('destaque'); void alvo.offsetWidth; alvo.classList.add('destaque');
}
window.addEventListener('hashchange', irParaMundo);
irParaMundo();

// Revela as seções ao rolar (só quando há movimento).
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.secao').forEach((s) => io.observe(s));
} else {
  document.querySelectorAll('.secao').forEach((s) => s.classList.add('visivel'));
}

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
