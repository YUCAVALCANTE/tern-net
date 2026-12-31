// Tern.net: os sons do jogo, calculados na hora com Web Audio, sem nenhum arquivo. Sinos de boia, onda e buzina de barco.
// Dois controles nos ajustes: os sons do jogo e a voz do bicho. Nada toca antes do primeiro toque da pessoa.
let ligado = true, voz = true, a = null, ultimo = 0;
export const somLigado = () => ligado;
export const vozLigada = () => voz;
export function ligarSons(sons, bicho) { ligado = !!sons; voz = !!bicho; }

const METAL = [[1, 1, 1], [2.32, .5, .6], [4.25, .3, .35], [6.63, .15, .2]];
const mesa = (a, saida) => {
  const tom = (f, t, d, v, tipo = 'sine', { ate = f, ataque = 0.006, meio = 0 } = {}) => {
    const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t);
    if (meio) o.frequency.exponentialRampToValueAtTime(meio, t + d * 0.4);
    o.frequency.exponentialRampToValueAtTime(ate, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(saida); o.start(t); o.stop(t + d + 0.03);
  };
  const sopro = (t, d, v, f, { ate = f, q = 1, ataque = 0.01, tipo = 'bandpass' } = {}) => {
    const n = Math.ceil(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource(), k = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; k.type = tipo; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(ate, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(k).connect(g).connect(saida); s.start(t);
  };
  const sino = (f, t, d, v, p = [[1, 1, 1], [2, .4, .7], [3.01, .22, .45]], tipo = 'sine') => p.forEach(([m, w, e]) => tom(f * m, t, d * e, v * w, tipo));
  const voz = (t, d, v, alt, formas, { tremor = 0, q = 5, ataque = 0.04, solta = 0.35, tipo = 'sawtooth', ar = 0 } = {}) => {
    const o = a.createOscillator(), g = a.createGain(), linha = (p, L) => L.forEach((x, i) => i ? p.linearRampToValueAtTime(x, t + d * i / (L.length - 1)) : p.setValueAtTime(x, t));
    o.type = tipo; linha(o.frequency, alt.length > 1 ? alt : [alt[0], alt[0]]);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.setValueAtTime(v, t + Math.max(ataque, d * (1 - solta))); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let fim = g; if (tremor) { const m = a.createGain(), l = a.createOscillator(), p = a.createGain(); m.gain.value = 0.55; p.gain.value = 0.45; l.frequency.value = tremor; l.connect(p).connect(m.gain); g.connect(m); fim = m; l.start(t); l.stop(t + d); }
    formas.forEach(([L, w]) => { const k = a.createBiquadFilter(), z = a.createGain(); k.type = 'bandpass'; k.Q.value = q; linha(k.frequency, L.length > 1 ? L : [L[0], L[0]]); z.gain.value = w; o.connect(k).connect(z).connect(g); if (ar) sopro(t, d, v * w * ar, L[0], { ate: L.at(-1), q, ataque }); });
    fim.connect(saida); o.start(t); o.stop(t + d + 0.05);
  };
  const eco = (atraso, volta) => { const e = a.createDelay(1), r = a.createGain(), e0 = a.createGain(); e.delayTime.value = atraso; r.gain.value = volta; e0.connect(saida); e0.connect(e); e.connect(r); r.connect(e); r.connect(saida); return mesa(a, e0); };
  return { tom, sopro, sino, voz, eco, a, saida };
};
const VOLUME = {certo: 0.22, erro: 0.32, pagina: 0.43, fim: 0.22, bicho: 0.46};
const SONS = {
  pagina: ({ sopro }, t) => { sopro(t, .42, .4, 700, { ate: 2400, ataque: .18, q: .7 }); return .45; },
  certo: ({ eco, sopro }, t) => { sopro(t, .4, .14, 900, { ate: 1800, ataque: .1 }); const m = eco(.17, .35); m.sino(740, t, .7, .4, METAL); m.sino(1109, t + .17, .9, .35, METAL); return 1.6; },
  erro: ({ voz }, t) => { voz(t, .7, .9, [147, 139], [[[420], 1], [[900], .5]], { q: 2, ataque: .08 }); return .8; },
  fim: ({ sino, sopro }, t) => { [[740, 0], [740, .18], [1109, .5], [988, .68], [1109, 1], [1480, 1.18]].forEach(([f, d]) => sino(f, t + d, .9, .34, METAL)); sopro(t + .4, 1.7, .25, 500, { ate: 1700, ataque: .8, q: .6 }); return 2.4; },
  bicho: ({ voz, sopro }, t) => { [0, .62].forEach(d => { voz(t + d, .16, .5, [1500, 2300], [[[3000, 3900], 1]], { q: 2, ataque: .02 }); voz(t + d + .16, .36, .5, [2200, 1300], [[[3900, 2600], 1], [[5200], .4]], { q: 2, tremor: 62, ataque: .02 }); }); sopro(t + 1.1, .5, .15, 700, { ate: 1500, ataque: .2 }); return 1.6; } 
};
function tocar(nome) {
  if (document.hidden || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
  try {
    a ||= new (window.AudioContext || window.webkitAudioContext)();
    if (a.state === 'suspended') a.resume();
    const g = a.createGain(); g.gain.value = VOLUME[nome]; g.connect(a.destination);
    SONS[nome](mesa(a, g), a.currentTime + 0.02);
  } catch { /* sem áudio, sem problema */ }
}
/** certo, erro, pagina ou fim. Dois sons no mesmo instante viram um só. */
export function som(nome) {
  if (!ligado || performance.now() - ultimo < 250) return;
  ultimo = performance.now(); tocar(nome);
}
let falou = 0;
export function vozDoBicho() {
  if (!voz || performance.now() - falou < 900) return;
  falou = performance.now(); tocar('bicho');
}
