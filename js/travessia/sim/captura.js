// Texto e exercícios de captura: a mesma lista de pacotes vira tabela na tela e bloco monoespaçado no enunciado.
import { M, prova } from './base.js';
import { filtrar } from './filtro.js';
export const bandeiras = p => (p.proto !== 'tcp' ? '' : ({ S: 'SYN', A: 'ACK', P: 'PSH', F: 'FIN', R: 'RST' }[p.f[0]] || '') + p.f.slice(1).split('').map(x => `,${{ S: 'SYN', A: 'ACK', P: 'PSH', F: 'FIN', R: 'RST' }[x]}`).join(''));
export const infoDe = p => (p.proto === 'udp' ? (p.nome ? `DNS ${p.sport === 53 ? `resposta ${['NOERROR', 'FORMERR', 'SERVFAIL', 'NXDOMAIN'][p.rcode]}` : 'pergunta'} ${p.nome}` : `UDP len=${p.len}`) : `[${bandeiras(p)}] seq=${p.seq}${/A/.test(p.f) ? ` ack=${p.ack}` : ''} len=${p.len}`);
export const txtCaptura = (P, { lados = false } = {}) => P.map(p => `${String(p.n).padStart(2)} ${(p.t / 1000).toFixed(3).padStart(7)}  ${lados ? (p.dport === 443 ? 'cli > srv' : 'srv > cli') : `${p.src}:${p.sport} > ${p.dst}:${p.dport}`}  ${infoDe(p)}`).join('\n');
// Um filtro é conferido na captura da tela e em outras duas que a pessoa não vê
export function avaliarFiltro(txt, captura, quer, semente = 1, extra = null) {
  const P = captura(semente), r = filtrar(txt, P);
  if (!r.ok) return { erros: [{ linha: null, msg: r.msg }], provas: [], vista: { tipo: 'captura', P } };
  const certos = P.filter(quer).map(p => p.n), falta = certos.filter(n => !r.linhas.includes(n)), sobra = r.linhas.filter(n => !certos.includes(n)), l = a => a.slice(0, 6).join(', ') + (a.length > 6 ? '…' : '');
  const provas = [prova(M(`mostra os ${certos.length} pacotes que interessam`, `shows the ${certos.length} packets that matter`), !falta.length, M(`Ficaram de fora os pacotes ${l(falta)}. Olhe o que eles têm em comum.`, `Packets ${l(falta)} were left out. Look at what they have in common.`)),
    prova(M('não mostra nada além deles', 'shows nothing else'), !sobra.length, M(`Também apareceram os pacotes ${l(sobra)}, que não deviam. O que os separa dos certos?`, `Packets ${l(sobra)} also showed up and should not. What sets them apart from the right ones?`))];
  const outra = [semente + 101, semente + 202].every(s => { const Q = captura(s), a = filtrar(txt, Q).linhas; return a.join() === Q.filter(quer).map(p => p.n).join(); });
  provas.push(prova(M('funciona em outras duas capturas da mesma rede', 'works on two other captures of the same network'), outra && !falta.length && !sobra.length, falta.length || sobra.length ? M('Primeiro acerte nesta captura.', 'First get this capture right.') : M('Aqui deu certo, mas por um detalhe desta captura (um número de pacote, uma porta ou um horário). Filtre pela característica, não pela coincidência.', 'It worked here, but thanks to a detail of this capture (a packet number, a port or a time). Filter by the trait, not the coincidence.')));
  const x = extra?.(txt); if (x) provas.push(x);
  return { erros: [], provas, vista: { tipo: 'captura', P, linhas: r.linhas } };
}
