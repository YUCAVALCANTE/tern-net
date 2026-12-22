// Tern.net: a jornada como nos primeiros jogos da coleção: XP, nível com nome, sequência de dias,
// missões em ordem (a próxima libera quando a anterior termina ou quando o diagnóstico mostra que você já sabe).
import { xp } from './logica.js';
import { L } from './i18n.js';

export const NIVEIS = [
  { xp: 0, pt: 'Ovo na areia', en: 'Egg on the sand' },
  { xp: 30, pt: 'Primeiro voo', en: 'First flight' },
  { xp: 80, pt: 'Primeiro enlace', en: 'First link' },
  { xp: 150, pt: 'Rota aberta', en: 'Open route' },
  { xp: 240, pt: 'Mapa das rotas', en: 'Route map' },
  { xp: 340, pt: 'Arquipélago conectado', en: 'Connected archipelago' },
];

export const xpTotal = st => Object.values(st.missoes).reduce((n, r) => n + xp(r), 0);

export function nivelAtual(total) {
  let k = 0;
  NIVEIS.forEach((n, i) => { if (total >= n.xp) k = i; });
  const prox = NIVEIS[k + 1] || null;
  return { numero: k + 1, nome: L(NIVEIS[k].pt, NIVEIS[k].en), base: NIVEIS[k].xp, prox: prox ? prox.xp : null, proxNome: prox ? L(prox.pt, prox.en) : null };
}

// Dias seguidos com atividade, terminando hoje ou ontem
export function sequencia(dias, hoje) {
  const set = new Set(dias || []);
  let d = set.has(hoje) ? hoje : set.has(hoje - 1) ? hoje - 1 : null;
  let n = 0;
  while (d != null && set.has(d)) { n++; d--; }
  return n;
}

export const feita = (st, id) => !!(st.missoes[id]?.concluida || st.missoes[id]?.pulada);

export function liberada(C, st, id) {
  const i = C.ordem.indexOf(id);
  if (i <= 0) return true;
  if (st.missoes[id]?.concluida || st.missoes[id]?.pulada || st.missoes[id]?.passo > 0) return true;
  return feita(st, C.ordem[i - 1]);
}

// Próxima missão da jornada: a primeira que nem foi concluída nem dispensada pelo diagnóstico
export const proxima = (C, st) => C.ordem.find(id => !feita(st, id)) || null;
