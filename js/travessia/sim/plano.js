// Plano de endereços: cortar um bloco em sub-redes de tamanhos diferentes (VLSM, RFC 4632) e resumir blocos vizinhos.
import { linhas, erro, desconhecido, M, prova } from './base.js';
import { lerPrefixo, txtPrefixo, dentro, sobrepoe, uteis, escrever, fim, tamanho } from './ip.js';

// "subnet cais 10.0.8.0/25" e "summary 10.0.8.0/22"
export function lerPlano(texto) {
  const subs = [], resumos = [], erros = [];
  for (const l of linhas(texto)) {
    const [c, a, b] = l.p;
    if (c !== 'subnet' && c !== 'summary') { erros.push(desconhecido(l, ['subnet', 'summary'])); continue; }
    const txt = c === 'subnet' ? b : a, p = lerPrefixo(txt);
    if (!p) { erros.push(erro(l.n, c === 'subnet' ? 'o formato é: subnet nome 10.0.0.0/24' : 'o formato é: summary 10.0.0.0/22', c === 'subnet' ? 'the format is: subnet name 10.0.0.0/24' : 'the format is: summary 10.0.0.0/22')); continue; }
    if (!p.limpo) { erros.push(erro(l.n, `${txt} não começa num limite de /${p.p}. Um bloco desse tamanho começa em múltiplos de ${tamanho(p.f, p.p)}: o que contém esse endereço é ${txtPrefixo(p)}.`, `${txt} does not start on a /${p.p} boundary. A block of that size starts at multiples of ${tamanho(p.f, p.p)}: the one holding that address is ${txtPrefixo(p)}.`)); continue; }
    if (c === 'subnet') { if (subs.some(s => s.nome === a)) erros.push(erro(l.n, `“${a}” aparece duas vezes.`, `“${a}” appears twice.`)); else subs.push({ nome: a, ...p }); } else resumos.push(p);
  }
  return { subs, resumos, erros };
}
const faixa = p => `${escrever({ f: p.f, n: p.n })} – ${escrever(fim(p))}`;

// pedidos: { nome: aparelhos }; ptp: nomes de enlaces entre dois roteadores (aceitam /31); ocupados: blocos já em uso
export function avaliarPlano(texto, { bloco, pedidos, ptp = [], ocupados = [], sobra = null }) {
  const { subs, erros } = lerPlano(texto), B = lerPrefixo(bloco), oc = ocupados.map(([n, p]) => ({ nome: n, ...lerPrefixo(p) }));
  const provas = [];
  if (erros.length) return { erros, provas };
  for (const [nome, n] of Object.entries(pedidos)) {
    const s = subs.find(x => x.nome === nome), q = M(`**${nome}**: cabem ${n} ${ptp.includes(nome) ? 'pontas' : 'aparelhos'}, dentro de ${bloco}`, `**${nome}**: fits ${n} ${ptp.includes(nome) ? 'ends' : 'devices'}, inside ${bloco}`);
    if (!s) { provas.push(prova(q, false, M(`Falta a linha “subnet ${nome} …”.`, `The line “subnet ${nome} …” is missing.`))); continue; }
    if (!dentro(s, B)) { provas.push(prova(q, false, M(`${txtPrefixo(s)} fica fora do bloco que você recebeu (${faixa(B)}).`, `${txtPrefixo(s)} is outside the block you were given (${faixa(B)}).`))); continue; }
    const cabe = s.p === 31 && !ptp.includes(nome) ? 0 : uteis(s.p);
    provas.push(prova(q, cabe >= n, s.p === 31 ? M('/31 só serve para enlace entre dois roteadores (RFC 3021). Uma rede com aparelhos precisa de rede e broadcast.', '/31 only works for a link between two routers (RFC 3021). A network with devices needs its network and broadcast addresses.')
      : M(`Um /${s.p} tem ${2 ** (32 - s.p)} endereços, mas o primeiro é da rede e o último é do broadcast: sobram ${cabe}.`, `A /${s.p} has ${2 ** (32 - s.p)} addresses, but the first is the network and the last is the broadcast: ${cabe} are left.`)));
  }
  const extra = subs.find(s => !(s.nome in pedidos));
  if (extra) provas.push(prova(M('só as redes pedidas', 'only the requested networks'), false, M(`Ninguém pediu “${extra.nome}”. Confira o nome.`, `Nobody asked for “${extra.nome}”. Check the name.`)));
  let par = null;
  const todos = [...subs, ...oc];
  for (let i = 0; i < todos.length && !par; i++) for (let j = i + 1; j < todos.length; j++) if (sobrepoe(todos[i], todos[j]) && !(oc.includes(todos[i]) && oc.includes(todos[j]))) { par = [todos[i], todos[j]]; break; }
  provas.push(prova(M('nenhum endereço em duas redes', 'no address in two networks'), !par && subs.length > 0, par ? M(`${par[0].nome} (${faixa(par[0])}) e ${par[1].nome} (${faixa(par[1])}) se sobrepõem.`, `${par[0].nome} (${faixa(par[0])}) and ${par[1].nome} (${faixa(par[1])}) overlap.`) : M('Ainda não há sub-redes.', 'There are no subnets yet.')));
  if (sobra) { // precisa restar um bloco livre inteiro deste tamanho
    const t = tamanho(4, sobra), livre = [];
    for (let n = B.n; n < B.n + tamanho(4, B.p); n += t) { const c = { f: 4, n, p: sobra }; if (!todos.some(s => sobrepoe(s, c))) livre.push(c); }
    provas.push(prova(M(`sobra um /${sobra} inteiro para crescer`, `one whole /${sobra} is left to grow`), livre.length > 0, M(`Os endereços livres ficaram picados. Encoste as redes umas nas outras, da maior para a menor, e um /${sobra} fica livre.`, `The free addresses ended up scattered. Pack the networks against each other, largest first, and a /${sobra} stays free.`)));
  }
  return { erros, provas, vista: { tipo: 'bloco', bloco: B, subs: todos.filter(s => dentro(s, B)), ocupados: oc } };
}

// Resumo: os prefixos escritos precisam cobrir todas as redes, sem anunciar o que é dos outros, com no máximo N linhas
export function avaliarResumo(texto, { redes, alheias = [], max }) {
  const { resumos, erros } = lerPlano(texto), R = redes.map(lerPrefixo), A = alheias.map(lerPrefixo), provas = [];
  if (erros.length) return { erros, provas };
  const falta = R.filter(r => !resumos.some(s => dentro(r, s)));
  provas.push(prova(M(`as ${R.length} redes estão cobertas`, `all ${R.length} networks are covered`), !falta.length, M(`Ficou de fora: ${falta.map(txtPrefixo).join(', ')}.`, `Left out: ${falta.map(txtPrefixo).join(', ')}.`)));
  const inv = A.find(a => resumos.some(s => sobrepoe(s, a)));
  provas.push(prova(M('nenhum endereço alheio no anúncio', "no one else's addresses in the announcement"), !inv && resumos.length > 0, inv ? M(`O resumo engoliu ${txtPrefixo(inv)}, que é de outra ilha: o tráfego dela viria parar aqui.`, `The summary swallowed ${txtPrefixo(inv)}, which belongs to another island: its traffic would land here.`) : M('Escreva ao menos um “summary”.', 'Write at least one “summary”.')));
  // sobra: endereços anunciados que não são de ninguém
  const soma = l => l.reduce((n, p) => n + tamanho(p.f, p.p), 0n), un = resumos.filter((s, i) => !resumos.some((q, j) => j !== i && dentro(s, q) && (q.p < s.p || j < i)));
  provas.push(prova(M('o anúncio não promete endereços que ninguém usa', 'the announcement does not promise unused addresses'), resumos.length > 0 && soma(un) === soma(R), M('O resumo cobre endereços que não estão na lista. Quem mandar para eles vai cair num buraco. Use o menor bloco que serve, mesmo que dê mais de uma linha.', 'The summary covers addresses that are not on the list. Traffic to them would fall into a hole. Use the smallest block that works, even if it takes more than one line.')));
  provas.push(prova(M(`no máximo ${max} ${max === 1 ? 'linha' : 'linhas'}`, `at most ${max} ${max === 1 ? 'line' : 'lines'}`), resumos.length <= max && resumos.length > 0, M(`São ${resumos.length} linhas. Procure pares de blocos do mesmo tamanho, vizinhos, em que o primeiro começa num múltiplo do dobro.`, `That is ${resumos.length} lines. Look for pairs of same-size neighbouring blocks where the first starts on a multiple of twice the size.`)));
  return { erros, provas };
}
