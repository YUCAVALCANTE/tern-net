// Nível avançado (a Grande Travessia): soluções, caminhos alternativos, erros típicos, fatos de RFC e progresso separado.
// Rode com: node --test testes/travessia.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESTACOES } from '../js/travessia/indice.js';
import { rng } from '../js/travessia/sim/base.js';
import { campoNum } from '../js/travessia/casos/ajuda.js';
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
  // pelo menos duas soluções diferentes por estação, para o Corretor não exigir a do autor
  ['t01', 'c', () => 'subnet pouso 172.20.66.0/23\nsubnet escola 172.20.65.128/25\nsubnet cozinha 172.20.65.64/26\nsubnet clinica 172.20.64.128/26\nsubnet rota1 172.20.64.192/30\nsubnet rota2 172.20.64.196/30', 'outro lugar para a escola, enlaces com /30'],
  ['t01', 'd', () => 'summary 10.40.12.0/23\nsummary 10.40.8.0/22', 'resumos em outra ordem'],
  ['t01', 'e', () => 'subnet sul-aulas 10.64.0.0/23\nsubnet sul-wifi 10.64.2.0/23\nsubnet sul-cameras 10.64.4.0/25\nsubnet norte-aulas 10.64.8.0/22\nsubnet norte-wifi 10.64.12.0/23\nsubnet norte-cameras 10.64.14.0/24\nsummary 10.64.0.0/21\nsummary 10.64.8.0/21', 'as costas trocadas de lugar'],
  ['t02', 'b', x => x.inicial + '  route 10.20.30.0/24 via 192.0.2.2\n  route 10.20.0.0/17 via 192.0.2.6\n  route 10.20.128.0/17 via 192.0.2.6\n  route 0.0.0.0/0 via 192.0.2.2\n', 'o /16 em duas metades, em outra ordem'],
  ['t02', 'd', x => troca(x.solucao, ['metric 200', 'metric 10']), 'outra metric para a reserva'],
  ['t03', 'a', x => troca(x.solucao, ['trunk 10,20,30', 'trunk 30,20,10 native 99']), 'nativa sem uso, igual nos dois lados'],
  ['t03', 'b', x => troca(x.solucao, ['port 8 trunk 10,20,30', 'port 8 trunk 10,20,30 native 20']), 'nativa 20 nos dois lados do cabo'],
  ['t03', 'c', x => troca(x.solucao, ['priority 4096', 'priority 0']), 'prioridade 0 no núcleo'],
  ['t03', 'c', () => 'switch acesso1\n  stp on\n  priority 36864\nswitch acesso2\n  stp on\n  priority 36864\nswitch nucleo\n  stp on\n', 'subir a prioridade dos outros dois'],
  ['t03', 'e', x => troca(x.solucao, ['firewall drop from 10.0.40.0/24 to 10.0.0.0/8', 'firewall drop from 10.0.40.0/24 to 10.0.10.0/24\n  firewall reject from 10.0.40.0/24 to 10.0.30.0/24']), 'uma regra por rede, com reject'],
  ['t03', 'e', x => troca(x.solucao, ['firewall drop from 10.0.40.0/24 to 10.0.0.0/8', 'firewall default drop\n  firewall accept state established\n  firewall accept in e1.10\n  firewall accept in e1.30\n  firewall accept in e1.40 out wan']), 'negar por padrão e liberar só a saída'],
  ['t04', 'b', x => troca(x.solucao, [' cost 10', ' cost 10 area 0 hello 5']), 'mesmos intervalos novos em todos'],
  ['t04', 'c', x => troca(x.inicial, ['router crista\n  interface e1 address 10.255.0.2/30\n  interface e2 address 10.255.0.9/30\n  ospf e1 cost 10\n  ospf e2 cost 10', 'router crista\n  interface e1 address 10.255.0.2/30\n  interface e2 address 10.255.0.9/30\n  ospf e1 cost 1\n  ospf e2 cost 1']), 'baratear a fibra em vez de encarecer o rádio'],
  ['t04', 'e', x => troca(x.solucao, ['65535', '1000']), 'drenar com custo 1000'],
  ['t04', 'd', x => troca(x.solucao, ['cost 10', 'cost 20']), 'custos iguais, outro valor'],
  ['t05', 'a', () => 'network 203.0.112.0/23\nneighbor boreal announce 203.0.112.0/23\nneighbor austral announce 203.0.112.0/23', 'filtro por lista de blocos no lugar de export own'],
  ['t05', 'a', () => 'network 203.0.112.0/24\nnetwork 203.0.113.0/24\nneighbor boreal export own\nneighbor austral export own', 'os dois /24 no lugar do /23'],
  ['t05', 'b', () => 'network 203.0.112.0/23\nnetwork 203.0.112.0/24\nnetwork 203.0.113.0/24\nneighbor boreal export own\nneighbor boreal local-preference 200\nneighbor austral export own\nneighbor austral announce 203.0.112.0/23', 'blocos mais específicos só para boreal, sem prepend'],
  ['t05', 'b', x => troca(x.solucao, ['boreal local-preference 200', 'austral local-preference 50']), 'baixar a preferência de austral'],
  ['t05', 'c', x => troca(x.solucao, ['neighbor boreal export own\n', ''], ['neighbor austral export own\n', '']), 'só as listas de blocos'],
  ['t05', 'd', x => x.solucao + 'roa 203.0.112.0/23 max 23 origin 64511\n', 'um segundo ROA para outro AS'],
  ['t05', 'e', x => troca(x.solucao, ['roa 203.0.112.0/23 max 24 origin 64500', 'roa 203.0.112.0/23 max 23 origin 64500\nroa 203.0.112.0/24 max 24 origin 64500\nroa 203.0.113.0/24 max 24 origin 64500'], ['austral local-preference 200', 'boreal local-preference 50']), 'um ROA por bloco'],
  ['t06', 'b', x => troca(x.solucao, ['2001:db8:40:1::', '2001:db8:40:a0::'], ['2001:db8:40:2::', '2001:db8:40:ff::']), 'outros /64 do bloco'],
  ['t06', 'c', x => troca(x.solucao, ['  firewall accept in lan\n', '  firewall accept in lan out wan\n'], ['established,related', 'established\n  firewall accept state related']), 'duas regras de estado'],
  ['t06', 'd', x => troca(x.solucao, ['route 2001:db8:50:1::/64 via', 'route 2001:db8:50:0::/60 via']), 'rota mais larga, que contém a loja'],
  ['t06', 'e', x => troca(x.solucao, ['firewall default accept', 'firewall default drop'], ['  firewall drop in wan\n', '  firewall accept in o\n  firewall accept in l\n']), 'negar por padrão em centro'],
  ['t06', 'e', x => troca(x.solucao, ['2001:db8:77:1::1/64', '2001:db8:77:1::0/127'], ['2001:db8:77:1::2/64', '2001:db8:77:1::1/127'], ['route ::/0 via 2001:db8:77:1::1', 'route ::/0 via 2001:db8:77:1::'], ['via 2001:db8:77:1::2', 'via 2001:db8:77:1::1']), 'enlace com /127 (RFC 6164)'],
  ['t07', 'a', x => troca(x.solucao, ['masquerade out wan', 'masquerade out wan from 192.168.0.0/24']), 'com a origem escrita'],
  ['t07', 'c', x => troca(x.solucao, [' to 192.168.0.80\n', '\n']), 'hairpin sem limitar o destino'],
  ['t07', 'e', x => troca(x.solucao, ['firewall default drop', 'firewall default accept'], ['port 443\n', 'port 443\n  firewall drop in wan\n']), 'padrão aberto com a wan fechada no fim'],
  ['t08', 'b', x => troca(x.solucao, ['firewall accept in sala\n', 'firewall accept in sala out wan\n  firewall accept in sala out dmz\n'], ['  firewall drop to 10.0.3.0/24\n', '']), 'sala só para fora e para a dmz'],
  ['t08', 'd', x => troca(x.solucao, ['firewall accept from 10.0.8.22 tcp to 10.0.3.9 port 22\n  firewall accept from 10.0.8.22 tcp to 10.0.9.80 port 22', 'firewall accept in ponte out cofre tcp port 22\n  firewall accept in ponte out dmz tcp port 22']), 'a ponte por interface'],
  ['t08', 'd', x => troca(x.solucao, ['state established,related\n', 'state established,related\n  firewall reject in dmz out wan\n'], ['in dmz from 10.0.9.80 tcp', 'in dmz tcp']), 'recusar na hora a saída do site'],
  ['t09', 'b', x => troca(x.solucao, ['congestion cubic', 'congestion cubic\ninitial-window 20']), 'janela inicial maior'],
  ['t09', 'e', x => troca(x.solucao, ['2097152', '3000000'], ['receive-buffer 524288\n  congestion cubic', 'receive-buffer 520000\n  congestion reno']), 'outros buffers, reno no metro'],
  ['t10', 'b', x => troca(x.solucao, ['established,related', 'established\n  firewall accept state related icmp']), 'aceitar só o aviso ligado à conversa'],
  ['t10', 'c', x => troca(x.solucao, ['mss-clamp wan', 'mss-clamp lan']), 'ajustar na interface de dentro'],
  ['t10', 'd', x => troca(x.solucao, ['  mss-clamp tun 1360\n', '']).replace(/(router norte[\s\S]*ospf tun cost 10\n)/, '$1  mss-clamp tun 1360\n'), 'ajustar do lado de norte'],
  ['t11', 'a', () => 'tcp.flags == 0x002', 'as bandeiras em número'],
  ['t11', 'a', () => 'tcp.connection.syn', 'o campo pronto do Wireshark'],
  ['t11', 'a', () => 'tcp.flags.syn == 1 && !(tcp.flags.ack == 1)', 'negar o ACK'],
  ['t11', 'b', () => 'tcp.flags.reset == 1 and not tcp.seq > 0', 'operadores por extenso'],
  ['t11', 'e', () => 'ip.src != 10.0.20.99 && ip.dst != 10.0.20.99 && (tcp.analysis.retransmission or tcp.flags.reset == 1 or dns.flags.rcode > 0)', 'origem e destino em separado'],
  ['t12', 'a', x => troca(x.solucao, ['www   CNAME farol.example.', 'www   A 203.0.113.80'], ['@     MX', 'farol.example. MX']), 'www com A e nome completo no MX'],
  ['t12', 'a', x => troca(x.solucao, ['CNAME farol.example.', 'CNAME @']), 'www apontando para @'],
  ['t12', 'b', x => troca(x.solucao, ['lab   NS   ns1.lab\n', 'lab.farol.example. NS ns1.lab.farol.example.\n']), 'nomes completos'],
  ['t12', 'd', () => 'at 0h ttl 600\nat 30h set 203.0.113.80\nat 40h stop old\nat 41h ttl 86400', 'outros horários e outro TTL'],
  ['t12', 'f', () => 'at 0h add dnskey new\nat 30h add ds new\nat 40h remove ds old\nat 110h remove dnskey old', 'as duas chaves com folga'],
  ['t13', 'a', x => troca(x.solucao, ['  key site.key\n', '  key site.key\n  protocols TLSv1.3 TLSv1.2\n']), 'com os protocolos escritos'],
  ['t13', 'b', x => troca(x.solucao, ['site *.farol.example\n  chain curinga.pem', 'site www.farol.example\n  chain raiz-e-www.pem intermediaria.pem\n  key raiz-e-www.key\n\nsite *.farol.example\n  chain curinga.pem']), 'um bloco só para www'],
  ['t13', 'c', () => 'check-every 6h\nrenew-before 40%\nreload-server on', 'renovar com 40% da vida'],
  ['t13', 'd', x => troca(x.solucao, ['TLSv1.2 TLSv1.3', 'TLSv1.3 TLSv1.2'], ['  chain site.pem inter.pem\n', '  chain site.pem inter.pem x1-cruzada.pem\n']), 'a mesma cadeia nos dois sites'],
  ['t14', 'a', x => troca(x.solucao, ['public, max-age=60', 'no-cache']), 'HTML sempre confirmado'],
  ['t14', 'b', x => troca(x.solucao, ['max-age=20, s-maxage=90', 'max-age=0, s-maxage=110'], ['private, no-cache', 'no-store']), 'só a borda guarda o preço'],
  ['t14', 'd', x => troca(x.solucao, ['split 30', 'split 45']), 'mais pedaços'],
  ['t15', 'a', x => troca(x.solucao, ['every 1s fall 2', 'every 1500ms fall 2']), 'outro intervalo'],
  ['t15', 'd', x => troca(x.solucao, ['drain 30s', 'drain 90s']), 'espera mais longa'],
  ['t15', 'e', x => troca(x.solucao, ['algorithm least-connections', 'algorithm round-robin\nweight cais1 3\nweight cais2 3\nweight cais4 3\nweight cais3 1'], ['drain 30s', 'drain 60s']), 'rodízio com pesos'],
  ['t16', 'c', x => troca(x.solucao, ['e1.10', 'e1.110'], ['e1.20', 'e1.120'], ['e1.30', 'e1.130'], ['access 10', 'access 110'], ['access 20', 'access 120'], ['access 30', 'access 130'], ['trunk 10,20,30', 'trunk 110,120,130']), 'outros números de VLAN'],
  ['t16', 'c', x => troca(x.solucao.replace(/^  ospf .*\n/gm, ''),
    ['  route 0.0.0.0/0 via 10.40.15.6 metric 50\n', '  route 0.0.0.0/0 via 10.40.15.6 metric 50\n  route 10.40.4.0/23 via 10.40.15.6\n  route 10.40.4.0/23 via 10.40.15.2 metric 50\n'],
    ['  route 0.0.0.0/0 via 10.40.15.5 metric 50\n', '  route 0.0.0.0/0 via 10.40.15.5 metric 50\n  route 10.40.0.0/22 via 10.40.15.5\n  route 10.40.0.0/22 via 10.40.15.10 metric 50\n'],
    ['  nat masquerade out wan\n', '  route 10.40.0.0/22 via 10.40.15.1\n  route 10.40.0.0/22 via 10.40.15.9 metric 50\n  route 10.40.4.0/23 via 10.40.15.9\n  route 10.40.4.0/23 via 10.40.15.1 metric 50\n  nat masquerade out wan\n']), 'tudo com rota estática e metric'],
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
  ['t02', 'd', x => troca(x.solucao, [' metric 200\n\nrouter farol', '\n\nrouter farol']), 'reserva com o mesmo peso', /divid|r[áa]dio/i],
  ['t03', 'a', x => troca(x.solucao, ['switch s2\n  port 1 access 10\n  port 2 access 20\n  port 3 access 30\n  port 8 trunk 10,20,30', 'switch s2\n  port 1 access 10\n  port 2 access 20\n  port 3 access 30\n  port 8 trunk 10,20']), 'VLAN só de um lado do tronco', /gravador|ningu[ée]m respondeu/i],
  ['t03', 'c', x => troca(x.solucao, ['  priority 4096\n', '']), 'esquecer a prioridade', /raiz/i],
  ['t03', 'e', x => troca(x.solucao, ['  dhcp-relay e1.40 to 10.0.30.5\n', '']), 'esquecer o relé', /DHCP/],
  ['t04', 'c', x => x.inicial.replace('ospf e2 cost 10', 'ospf e2 cost 100'), 'mexer só na ida', /volta/],
  ['t05', 'b', x => troca(x.solucao, ['neighbor austral prepend 2\n', '']), 'cuidar só da saída', /prepend/],
  ['t05', 'c', x => troca(x.solucao, ['network 203.0.112.0/24\n', '']), 'announce sem network', /falta a linha/],
  ['t05', 'd', x => troca(x.inicial, ['max 24 origin 64504', 'max 23 origin 64504']), 'ROA com o AS do jornal', /64500/],
  ['t06', 'b', x => troca(x.solucao, ['  route 2001:db8:40::/56 blackhole\n', '']), 'sem o blackhole do bloco', /vai e volta/],
  ['t06', 'c', x => troca(x.solucao, ['established,related', 'established']), 'calar o aviso de MTU', /ICMP/],
  ['t07', 'c', x => troca(x.solucao, [' from 192.168.0.0/24', '']), 'mascarar também quem vem de fora', /servidor viu/],
  ['t10', 'c', x => troca(x.solucao, ['1432', '1452']), 'MSS que só serve ao IPv4', /cabem|MTU/],
  ['t10', 'd', x => troca(x.solucao, ['  mss-clamp tun 1360\n', '']), 'acertar a MTU e parar aí', /ICMP/],
  ['t11', 'a', () => 'tcp.flags.syn == 1', 'esquecer a resposta SYN,ACK', /n[ãa]o deviam/],
  ['t11', 'e', () => 'tcp.analysis.retransmission || tcp.flags.reset == 1 || dns.flags.rcode != 0 && !(ip.addr == 10.0.20.99)', 'sem parênteses', /n[ãa]o deviam/],
  ['t11', 'e', () => '(tcp.analysis.retransmission || tcp.flags.reset == 1 || dns.flags.rcode == 3) && !(ip.addr == 10.0.20.99)', 'só um dos erros de DNS', /de fora/],
  ['t12', 'd', () => 'at 0h ttl 300\nat 6h set 203.0.113.80\nat 30h stop old\nat 31h ttl 3600', 'não esperar o TTL antigo', /TTL/],
  ['t14', 'a', x => troca(x.solucao, ['no-store', 'no-cache']), 'confundir no-cache com no-store', /no-cache/],
  ['t14', 'b', x => troca(x.solucao, ['/precos Vary: Accept-Language\n', '']), 'esquecer o Vary', /duas respostas/],
  ['t14', 'd', x => troca(x.solucao, ['https-record', 'alt-svc']), 'anunciar tarde o HTTP/3', /primeira visita/],
  ['t15', 'e', x => troca(x.solucao, ['retry idempotent', 'retry all']), 'repetir compras', /duas vezes/],
  ['t15', 'd', x => troca(x.solucao, ['consistent-hash', 'source-hash']), 'resto da divisão', /Mudaram/],
  ['t16', 'c', x => troca(x.solucao, ['  route 0.0.0.0/0 via 10.40.15.6 metric 50\n', '']), 'sem reserva para a internet', /rota/],
  ['t16', 'c', x => troca(x.solucao, ['  interface radio mtu 1400\n', '']), 'esquecer a MTU do rádio', /1400|trava/],
  ['t16', 'c', x => troca(x.solucao, ['  firewall drop in e1.20 to 10.40.0.0/20\n', '']), 'visita sem fronteira', /n[ãa]o devia/],
];
for (const [e, i, f, nome] of CERTAS) test(`${e}.${i} aceita: ${nome}`, () => { const x = ex(e, i), r = x.avalia(f(x)); assert.ok(passa(r), motivos(r)); });
for (const [e, i, f, nome, dica] of ERRADAS) test(`${e}.${i} recusa: ${nome}`, () => { const x = ex(e, i), r = x.avalia(f(x)); assert.ok(!passa(r)); assert.ok(motivos(r).length > 20); if (dica) assert.match(motivos(r), dica); });
test('cada estação tem pelo menos duas soluções alternativas aceitas', () => ESTACOES.forEach(e => assert.ok(CERTAS.filter(c => c[0] === e.id).length >= 2, e.id)));

test('número escrito de outro jeito também vale, sem aceitar valor errado', () => {
  const casos = { 65535: ['65535', '65.535', '65,535', '65 535'], 1000000: ['1000000', '1.000.000', '1,000,000', '1 000 000'], 6.554: ['6,554', '6.554'], 1500.5: ['1500,5', '1.500,5', '1,500.5'] };
  for (const [v, l] of Object.entries(casos)) for (const t of l) { const c = campoNum('x', { pt: 'x', en: 'x' }, Number(v)); assert.equal(c.confere(t), null, `${t} = ${v}`); assert.ok(c.confere(String(Number(v) + 1))); }
  assert.ok(campoNum('x', { pt: 'x', en: 'x' }, 100).confere('0,100'));
});

test('OSPF: MTU diferente para em EXSTART, área diferente em DOWN', async () => {
  const { montar } = await import('../js/travessia/sim/rede.js'), { rodar } = await import('../js/travessia/sim/terminal.js');
  const x = ex('t04', 'd'), rede = montar(x.cena, x.inicial).com({}), l = rodar(rede, 'crista', 'show ospf neighbor').map(m => m.pt).join('\n');
  assert.match(l, /farol.*EXSTART/); assert.match(l, /cais.*DOWN/);
});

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
