// Nível avançado (a Grande Travessia): soluções, caminhos alternativos, erros típicos, fatos de RFC e progresso separado.
// Rode com: node --test testes/travessia.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESTACOES } from '../js/travessia/indice.js';
import { rng } from '../js/travessia/sim/base.js';
import { ordemNaTela } from '../js/jogo/ordem.js';

const CASOS = Object.fromEntries(await Promise.all(ESTACOES.map(async e => [e.id, (await import(`../js/travessia/casos/${e.id}.js`)).default])));
const ex = (est, id) => CASOS[est].exs.find(e => e.id === id);
const passa = r => r.erros.length === 0 && r.provas.length > 0 && r.provas.every(p => p.ok);
const motivos = r => [...r.erros.map(e => e.msg.pt), ...r.provas.filter(p => !p.ok).map(p => `${p.nome.pt}: ${p.dica?.pt}`)].join(' | ');
const todos = f => ESTACOES.forEach(e => CASOS[e.id].exs.forEach(x => f(x, `${e.id}.${x.id}`)));

test('dezesseis estações, com três a seis exercícios e tudo nas duas línguas', () => {
  assert.equal(ESTACOES.length, 16);
  assert.ok(CASOS.t16.projeto);
  const olhar = (o, onde) => {
    if (!o || typeof o !== 'object') return;
    if ('pt' in o || 'en' in o) { for (const l of ['pt', 'en']) { assert.ok(typeof o[l] === 'string' && o[l].trim(), `${onde}.${l}`); assert.ok(!o[l].includes('—'), `${onde}.${l}: travessão`); } return; }
    for (const [k, v] of Object.entries(o)) if (k !== 'cena') olhar(v, `${onde}.${k}`);
  };
  for (const e of ESTACOES) { const c = CASOS[e.id]; assert.ok(c.exs.length >= 3 && c.exs.length <= 6, e.id); assert.ok(c.fontes.length && c.ideia.length && c.exemplo.passos.length); assert.ok(c.exs.every(x => x.dicas.length >= 2)); olhar(c, e.id); }
});

test('solução oficial passa; texto inicial não passa e explica o motivo', () => todos((x, onde) => {
  if (x.tipo !== 'config' && x.tipo !== 'filtro') return;
  for (const s of x.tipo === 'filtro' ? [1, 2, 3, 40, 999] : [1]) {
    const bom = x.avalia(x.solucao, s), ini = x.avalia(x.inicial, s);
    assert.ok(passa(bom), `${onde}: ${motivos(bom)}`);
    assert.ok(!passa(ini), `${onde}: o texto inicial já passa`);
    for (const p of ini.provas.filter(q => !q.ok)) assert.ok(p.dica?.pt && p.dica?.en, `${onde}: falha sem explicação em "${p.nome.pt}"`);
    assert.ok(!passa(x.avalia('', s)), `${onde}: vazio passa`);
  }
}));

test('exercícios de conta: o certo passa e o vazio não, em 60 sorteios', () => todos((x, onde) => {
  if (x.tipo !== 'campos') return;
  for (let s = 1; s <= 60; s++) for (const c of x.gera(rng(s)).campos) {
    assert.equal(c.confere(String(c.certo)), null, `${onde}.${c.id} semente ${s}`);
    for (const ruim of ['', '99999999']) { const m = c.confere(ruim); assert.ok(m?.pt && m?.en, `${onde}.${c.id} aceitou "${ruim}"`); }
    if (c.opcoes) for (const [v] of c.opcoes) if (String(v) !== String(c.certo)) assert.ok(c.confere(v)?.pt, `${onde}.${c.id}: opção errada sem explicação`);
  }
}));

test('escolhas: uma certa, retorno em todas, a certa não se entrega pelo tamanho nem pela posição', () => {
  let n = 0;
  todos((x, onde) => {
    if (x.tipo !== 'escolha') return; n++;
    assert.equal(x.opcoes.filter(o => o.ok).length, 1, onde);
    assert.ok(x.opcoes.every(o => o.fb.pt && o.fb.en), onde);
    for (const l of ['pt', 'en']) { const t = x.opcoes.map(o => o.t[l].length), certa = t[x.opcoes.findIndex(o => o.ok)], outras = t.filter((_, i) => !x.opcoes[i].ok); assert.ok(certa <= Math.max(...outras) * 1.15 && certa >= Math.min(...outras) * 0.7, `${onde}.${l}: tamanho entrega a certa`); }
  });
  assert.ok(n >= 1);
  // listas de seleção: a posição da certa na tela se espalha
  const pos = {}; let total = 0;
  todos((x) => { if (x.tipo === 'campos') for (let s = 1; s <= 40; s++) for (const c of x.gera(rng(s)).campos) if (c.opcoes && c.opcoes.length === 3) { const i = ordemNaTela(c.opcoes.map(o => [o[0], s, c.id])).findIndex(k => String(c.opcoes[k][0]) === String(c.certo)); pos[i] = (pos[i] || 0) + 1; total++; } });
  for (const k of [0, 1, 2]) assert.ok(pos[k] / total > 0.22, `posição ${k}: ${pos[k]} de ${total}`);
});

// Outros caminhos certos e erros que a pessoa costuma cometer
const troca = (x, ...pares) => pares.reduce((t, [a, b]) => { assert.ok(t.includes(a), `"${a}" não está no texto`); return t.replaceAll(a, b); }, x);
const CERTAS = [
  ['t01', 'b', () => 'subnet enlace 10.0.8.0/30\nsubnet vigia 10.0.8.32/27\nsubnet oficina 10.0.8.64/26\nsubnet bercario 10.0.8.128/25', 'mesmos tamanhos em outra ordem'],
  ['t01', 'b', () => 'subnet bercario 10.0.8.128/25\nsubnet oficina 10.0.8.0/26\nsubnet vigia 10.0.8.64/27\nsubnet enlace 10.0.8.96/31', 'enlace com /31 (RFC 3021)'],
  ['t02', 'c', x => troca(x.solucao, ['route 10.10.0.0/16 blackhole', 'route 10.10.64.0/18 blackhole\n  route 10.10.128.0/17 blackhole\n  route 10.10.0.0/18 blackhole']), 'o buraco em três pedaços'],
  ['t05', 'b', x => troca(x.solucao, ['local-preference 200', 'local-preference 300'], ['prepend 2', 'prepend 3']), 'outros valores de preferência'],
  ['t08', 'a', x => troca(x.solucao, ['  firewall accept state established,related\n', '']) + '  firewall accept state established,related\n', 'conexões existentes no fim da lista'],
  ['t09', 'b', x => troca(x.solucao, ['2097152', '1500000']), 'outro tamanho entre o BDP e a memória'],
  ['t12', 'f', () => 'at 0h add ds new\nat 60h add dnskey new\nat 60h remove dnskey old\nat 84h remove ds old', 'troca pelo DS duplo (RFC 6781, 4.1.2)'],
  ['t15', 'b', () => 'algorithm round-robin\nweight cais1 4\nweight cais2 4\nweight velho 1', 'pesos no lugar de menos conexões'],
];
const ERRADAS = [
  ['t01', 'b', () => 'subnet bercario 10.0.8.0/25\nsubnet oficina 10.0.8.64/26\nsubnet vigia 10.0.8.192/27\nsubnet enlace 10.0.8.224/30', 'sobrepor dois blocos'],
  ['t01', 'b', () => 'subnet bercario 10.0.8.0/25\nsubnet oficina 10.0.8.130/26\nsubnet vigia 10.0.8.192/27\nsubnet enlace 10.0.8.224/30', 'começar no meio do bloco'],
  ['t02', 'c', x => troca(x.solucao, ['  route 0.0.0.0/0 via 192.0.2.2\n', '']), 'tirar a rota padrão'],
  ['t05', 'b', x => troca(x.solucao, ['neighbor austral export own', 'neighbor austral export all']), 'virar corredor entre as operadoras'],
  ['t07', 'b', x => troca(x.solucao, ['192.168.0.80:22', '192.168.0.80:2222']), 'encaminhar para a porta errada'],
  ['t08', 'a', x => troca(x.solucao, ['default drop', 'default accept']), 'padrão aberto'],
  ['t09', 'b', x => troca(x.solucao, ['2097152', '16777216']), 'buffer que estoura a memória'],
  ['t09', 'b', x => troca(x.solucao, ['window-scaling on', 'window-scaling off']), 'buffer grande sem escala de janela'],
  ['t12', 'f', () => 'at 0h add dnskey new\nat 0h remove dnskey old\nat 0h add ds new\nat 0h remove ds old', 'trocar tudo na mesma hora'],
  ['t13', 'b', x => troca(x.solucao, ['curinga.pem intermediaria.pem', 'curinga.pem']), 'esquecer a intermediária'],
];
for (const [e, i, f, nome] of CERTAS) test(`${e}.${i} aceita: ${nome}`, () => { const x = ex(e, i), r = x.avalia(f(x)); assert.ok(passa(r), motivos(r)); });
for (const [e, i, f, nome] of ERRADAS) test(`${e}.${i} recusa: ${nome}`, () => { const x = ex(e, i), r = x.avalia(f(x)); assert.ok(!passa(r)); assert.ok(motivos(r).length > 20); });

test('fatos de referência: DS da RFC 4509, EUI-64, menor forma do IPv6, produto banda x atraso', async () => {
  const { dsDe } = await import('../js/travessia/sim/dns.js');
  const k = { flags: 256, prot: 3, alg: 5, chave: 'AQOeiiR0GOMYkDshWoSKz9XzfwJr1AYtsmx3TGkJaNXVbfi/2pHm822aJ5iI9BMzNXxeYCmZDRD99WYwYqUSdjMmmAphXdvxegXd/M5+X7OrzKBaMbCVdFLUUh6DhweJBjEVv5f2wwjM9XzcnOf+EPbtG9DMBmADjFDc2w/rljwvFw==' };
  const d = dsDe('dskey.example.com', k);
  assert.equal(d.tag, 60485);
  assert.equal(d.hash, 'D4B7D520E7BB5F0F67674A0CCEB1E3E0614B93C4F9E99B8383F6A1E4469DA50A');
  const ip = await import('../js/travessia/sim/ip.js');
  assert.equal(ip.escrever(ip.lerIp('2001:db8:0:0:1:0:0:1')), '2001:db8::1:0:0:1'); // RFC 5952, 4.2.3
  assert.equal(ip.uteis(31), 2);
  const tcp = await import('../js/travessia/sim/tcp.js');
  assert.equal(tcp.bdp(100, 80), 1e6);
  assert.ok(Math.abs(tcp.vazaoJanela(65535, 80) - 6.5535) < 1e-9);
});

// ---------- progresso ----------
const guardado = {}; globalThis.localStorage = { getItem: k => guardado[k] ?? null, setItem: (k, v) => { guardado[k] = String(v); }, removeItem: k => { delete guardado[k]; } };
const E = await import('../js/jogo/estado.js');
const { aberta, resumo } = await import('../js/travessia/progresso.js');
const { cursoCompleto } = await import('../js/jogo/certificado.js');
const { CONQUISTAS, calcularConquistas, seloTravessia } = await import('../js/jogo/conquistas.js');
const J = f => JSON.parse(readFileSync(new URL(`../conteudo/${f}`, import.meta.url), 'utf8'));
const mundos = J('mundos.json').mundos, ordem = mundos.flatMap(m => m.missoes), C = { mundos, ordem, projeto: { id: J('projeto.json').id } };
const antigo = (ids, extra = {}) => { guardado['tern-net:v1'] = JSON.stringify({ v: 1, ajustes: { idioma: 'pt' }, missoes: Object.fromEntries(ids.map(i => [i, { etapas: {}, concluida: true, concluidaEm: 5, passo: 0, previsoes: {}, erros: [], ...extra }])), licoes: { [ids[0]]: true }, dias: [1, 2], revisoes: [1] }); return E.carregar(); };

test('estado antigo de quem terminou tudo: certificado, projeto e selos ficam, e as 16 estações abrem', () => {
  const st = antigo([...ordem, C.projeto.id], { nota: 90 });
  assert.equal(cursoCompleto(C), true);
  assert.equal(calcularConquistas(C, st).filter(c => c.ganha && c.id.startsWith('mundo-')).length, 10);
  assert.equal(st.missoes[C.projeto.id].nota, 90);
  const r = resumo(C); assert.equal(r.abertas, 16); assert.equal(r.prontas, 0);
  assert.equal(CONQUISTAS.some(c => c.id === 'travessia'), false, 'o selo avançado não entra na conta do curso');
});

test('estado antigo no meio do curso: nada muda, e só abrem as estações dos mundos concluídos', () => {
  const st = antigo(ordem.slice(0, 6)); // mundos 01, 02 e 03
  assert.equal(cursoCompleto(C), false);
  assert.deepEqual(Object.keys(st.missoes).sort(), ordem.slice(0, 6).sort());
  for (const e of ESTACOES) assert.equal(aberta(C, e), Number(e.mundo) <= 3, e.id);
});

test('resolver o nível avançado não toca em missões, certificado ou conquistas do curso', () => {
  const st = antigo(ordem.slice(0, 6)), antes = JSON.stringify(st.missoes), conq = JSON.stringify(calcularConquistas(C, st).map(c => c.feitos));
  for (const e of ESTACOES) e.exs.forEach((x, i) => assert.equal(E.resolverAvancado(e.id, x, e.exs), i === e.exs.length - 1));
  assert.equal(JSON.stringify(E.estado().missoes), antes);
  assert.equal(JSON.stringify(calcularConquistas(C, E.estado()).map(c => c.feitos)), conq);
  assert.equal(cursoCompleto(C), false);
  assert.equal(seloTravessia(E.estado()).ganha, true);
});

test('a chave separada vai para a conta e volta somada', () => {
  antigo(ordem.slice(0, 6)); E.resolverAvancado('t01', 'a', ['a', 'b']);
  const nuvem = JSON.parse(JSON.stringify(E.progresso())); assert.ok(nuvem.avancado.t01.ex.a);
  antigo(ordem.slice(0, 6)); E.resolverAvancado('t03', 'b', ['a', 'b']);
  E.juntarProgresso(nuvem);
  assert.ok(E.avancado('t01').ex.a && E.avancado('t03').ex.b);
  const semChave = { ...nuvem }; delete semChave.avancado; E.juntarProgresso(semChave); // conta salva por uma versão antiga
  assert.ok(E.avancado('t01').ex.a);
  guardado['tern-net:v1'] = JSON.stringify(E.estado()); assert.ok(E.carregar().avancado.t01.ex.a);
});
