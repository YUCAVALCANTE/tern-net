// Tern.net, a Grande Travessia: o que está aberto, o que falta e quanto já foi feito. Nada daqui muda o curso.
import * as E from '../jogo/estado.js';
import { ESTACOES } from './indice.js';
export { ESTACOES };
const feitas = (C, m) => m.missoes.every(x => E.estado().missoes[x]?.concluida);
export const mundoDe = (C, est) => C.mundos.find(m => m.numero === est.mundo);
// Abre com o mundo ligado concluído, com o curso inteiro feito ou se a pessoa já tinha progresso ali
export const aberta = (C, est) => { const m = mundoDe(C, est); return !m || feitas(C, m) || C.ordem.every(x => E.estado().missoes[x]?.concluida) || Object.keys(E.avancado(est.id).ex).length > 0; };
export const contar = est => est.exs.filter(x => E.avancado(est.id).ex[x]).length;
export const concluida = est => !!E.avancado(est.id).concluida;
export function resumo(C) {
  const abertas = ESTACOES.filter(e => aberta(C, e)), prontas = ESTACOES.filter(concluida);
  const seguinte = abertas.find(e => !concluida(e) && contar(e)) || abertas.find(e => !concluida(e)) || null;
  const exercicios = ESTACOES.reduce((n, e) => n + e.exs.length, 0), feitos = ESTACOES.reduce((n, e) => n + contar(e), 0);
  return { total: ESTACOES.length, abertas: abertas.length, prontas: prontas.length, seguinte, exercicios, feitos, completa: prontas.length === ESTACOES.length, horas: Math.round(ESTACOES.reduce((n, e) => n + e.min, 0) / 60) };
}
