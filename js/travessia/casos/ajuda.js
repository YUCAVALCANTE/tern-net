// Peças que as estações usam para montar exercícios: provas sobre a rede simulada e campos conferidos por conta.
import { M, prova, lerNumeros } from '../sim/base.js';
import { montar, explicar } from '../sim/rede.js';
export { M, prova, lerDecimal } from '../sim/base.js';

const nomeP = p => p.n || (p.ping ? M(`${p.de} alcança ${p.para}`, `${p.de} reaches ${p.para}`) : M(`${p.de} abre ${p.udp ? 'udp' : 'tcp'} ${p.udp || p.tcp} em ${p.para}`, `${p.de} opens ${p.udp ? 'udp' : 'tcp'} ${p.udp || p.tcp} on ${p.para}`));
// p: { n?, de, para, tcp|udp|ping, espera: 'ok'|'barra', caidos?, por?: [aparelhos no caminho], evita?: [], extra?: (r, rede) => null|M }
export function rodarProva(cena, m, p) {
  const rede = p.caidos ? m.com({ caidos: p.caidos }) : (m.rede = m.com({})), quer = p.espera || 'ok';
  if (p.f) { const r = p.f(rede, m); return prova(p.n, r === true, r === true ? null : r, { caidos: p.caidos }); }
  if (rede.tempestade()) return prova(nomeP(p), false, M('Há um laço entre os switches e nenhum deles bloqueia uma porta: o broadcast se multiplica até a rede parar.', 'There is a loop between the switches and none of them blocks a port: broadcast multiplies until the network stops.'), { de: p.de, cam: [p.de], queda: p.de, caidos: p.caidos });
  const r = p.ping ? rede.ping(p.de, p.para) : rede.conectar(p.de, p.para, { proto: p.udp ? 'udp' : 'tcp', porta: p.udp || p.tcp });
  const vis = { cam: r.camIda || r.cam, volta: r.camVolta, queda: r.ok ? null : r.onde, caidos: p.caidos };
  if (quer === 'barra') {
    if (!r.ok && r.motivo !== 'recusada') return prova(nomeP(p), true, null, { ...vis, barrou: true });
    const pass = r.passos?.findLast?.(x => x.regra);
    return prova(nomeP(p), false, r.ok || !pass ? M(`Passou, e não devia.${pass ? ` Em ${pass.d}, quem deixou foi a regra “${pass.regra.txt}”.` : ' Nenhuma regra o parou.'}`, `It got through, and it should not have.${pass ? ` On ${pass.d}, the rule that let it in was “${pass.regra.txt}”.` : ' No rule stopped it.'}`) : M('O pacote chegou ao servidor: só não havia serviço nessa porta. O firewall não o segurou.', 'The packet reached the server: there was just no service on that port. The firewall did not hold it.'), vis);
  }
  if (!r.ok) return prova(nomeP(p), false, explicar(r, rede), vis);
  const falta = (p.por || []).find(x => !r.cam.includes(x)), sobra = (p.evita || []).find(x => r.cam.includes(x));
  if (falta || sobra) return prova(nomeP(p), false, falta ? M(`Chegou, mas por ${r.cam.join(' → ')}. Devia passar por **${falta}**.`, `It arrived, but via ${r.cam.join(' → ')}. It should go through **${falta}**.`) : M(`Chegou, mas por ${r.cam.join(' → ')}. Não devia passar por **${sobra}**.`, `It arrived, but via ${r.cam.join(' → ')}. It should not go through **${sobra}**.`), vis);
  const x = p.extra?.(r, rede, m);
  return prova(nomeP(p), !x, x || null, vis);
}
// Exercício de configuração sobre uma rede: devolve a função que avalia o texto do aluno
export const redeEx = (cena, provas) => ({
  tipo: 'config', cena,
  avalia(txt) {
    const m = montar(cena, txt);
    if (m.erros.length) return { erros: m.erros, provas: [] };
    return { erros: [], provas: provas.map(p => rodarProva(cena, m, p)), rede: m.rede };
  },
});
// Campo numérico. erros: [[valor, dica]] para enganos conhecidos
export const campoNum = (id, rotulo, certo, { tol = 0, un = '', erros = [], dica } = {}) => ({
  id, rotulo, un, certo: String(Math.round(certo * 1000) / 1000).replace('.', ','),
  confere(txt) {
    const l = lerNumeros(txt), v = l[0];
    if (v == null) return M('Escreva só o número.', 'Write just the number.');
    if (l.some(x => Math.abs(x - certo) <= tol + 1e-9)) return null;
    const e = erros.find(([x]) => Math.abs(v - x) <= Math.max(tol, Math.abs(x) * 0.004) + 1e-9);
    return e ? e[1] : dica || (v > certo ? M('Passou do valor. Refaça a conta com calma.', 'Too high. Redo the calculation slowly.') : M('Ficou abaixo. Refaça a conta com calma.', 'Too low. Redo the calculation slowly.'));
  },
});
export const campoSel = (id, rotulo, opcoes, certo, dica) => ({ id, rotulo, opcoes, certo, confere: v => (v === certo ? null : !v ? M('Escolha uma opção.', 'Choose an option.') : typeof dica === 'function' ? dica(v) : dica) });
export const campoTxt = (id, rotulo, certo, confere, extra = {}) => ({ id, rotulo, certo, confere, largo: true, ...extra });
export const n1 = (x, c = 1) => M(x.toFixed(c).replace('.', ','), x.toFixed(c));
