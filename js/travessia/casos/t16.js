import { M, prova, campoNum } from './ajuda.js';
import { um, inteiro } from '../sim/base.js';
import { montar, explicar } from '../sim/rede.js';
import { lerPrefixo, dentro, sobrepoe, uteis, escrever } from '../sim/ip.js';
import { bdp } from '../sim/tcp.js';
const n = (x, y, tipo) => ({ x, y, tipo });
const cena = { nos: { pesquisa: n(50, 60, 'host'), visita: n(50, 180, 'host'), sensor: n(50, 300, 'host'), s1: n(160, 180, 'switch'), norte: n(270, 180, 'router'), sul: n(410, 300, 'router'), borda: n(430, 80, 'router'), acervo: n(590, 330, 'host'), site: n(590, 220, 'host'), mundo: n(590, 60, 'host') }, meus: ['pesquisa', 'visita', 'sensor', 's1', 'norte', 'sul', 'borda', 'acervo', 'site'],
  cabos: [['pesquisa:e0', 's1:1'], ['visita:e0', 's1:2'], ['sensor:e0', 's1:3'], ['s1:8', 'norte:e1'], ['norte:cabo', 'borda:n'], ['norte:radio', 'sul:radio', { mtu: 1400 }], ['sul:cabo', 'borda:s'], ['sul:lan', 'acervo:e0'], ['sul:dmz', 'site:e0'], ['borda:wan', 'mundo:e0']],
  fixo: 'host pesquisa\n service tcp 443\nhost visita\n service tcp 443\nhost sensor\n service tcp 443\nhost acervo\n service tcp 443\n service tcp 22\nhost site\n service tcp 443\n service tcp 22\nhost mundo\n address 198.51.100.9/24\n service tcp 443\nrouter borda\n interface wan address 198.51.100.2/24' };
const BL = lerPrefixo('10.40.0.0/20'), dentroDe = ['pesquisa', 'visita', 'sensor', 'acervo', 'site'], precisa = { pesquisa: 200, visita: 500, sensor: 60 };
const ipDe = (r, h) => r.l3[h].find(q => q.f === 4 && !q.semDhcp), pref = q => lerPrefixo(`${escrever({ f: 4, n: q.n })}/${q.p}`);
function julgar(m) {
  const r = m.rede = m.com({}), P = [], falta = dentroDe.filter(h => !ipDe(r, h));
  P.push(prova(M('os cinco aparelhos têm endereço de 10.40.0.0/20', 'all five devices have an address from 10.40.0.0/20'), !falta.length && dentroDe.every(h => dentro(ipDe(r, h), BL)), falta.length ? M(`Sem endereço: ${falta.join(', ')}.`, `Without an address: ${falta.join(', ')}.`) : M('Algum endereço está fora do bloco da estação.', 'Some address is outside the station\'s block.')));
  if (falta.length) return P;
  const pq = Object.keys(precisa).find(h => uteis(pref(ipDe(r, h))) < precisa[h] + 1), nets = dentroDe.map(h => [h, pref(ipDe(r, h))]);
  P.push(prova(M('cabem 200 na pesquisa, 500 em visita e 60 sensores, mais o roteador', '200 fit in pesquisa, 500 in visita and 60 sensors, plus the router'), !pq, pq && M(`A rede de ${pq} tem ${uteis(pref(ipDe(r, pq)))} endereços úteis.`, `The network for ${pq} has ${uteis(pref(ipDe(r, pq)))} usable addresses.`)));
  let ch = null; nets.forEach(([a, x], i) => nets.slice(i + 1).forEach(([b, y]) => { if (sobrepoe(x, y)) ch = [a, b]; }));
  P.push(prova(M('cinco redes, sem sobreposição', 'five networks, no overlap'), !ch, ch && M(`${ch[0]} e ${ch[1]} usam blocos que se cruzam.`, `${ch[0]} and ${ch[1]} use blocks that overlap.`)));
  const c = (nome, de, para, porta, ok, op) => { const R = op ? m.com(op) : r; if (R.tempestade()) return P.push(prova(nome, false, M('Há um laço entre switches.', 'There is a loop between switches.'))); const ip = para === 'mundo' ? '198.51.100.9' : para === 'publico' ? '198.51.100.2' : escrever(ipDe(r, para).ip), x = R.conectar(de, ip, { porta }), vis = { cam: x.camIda || x.cam, queda: x.ok ? null : x.onde, caidos: op?.caidos }; const bar = !x.ok && x.motivo !== 'recusada'; P.push(prova(nome, ok ? x.ok : bar, ok ? explicar(x, R) : M('Passou, e não devia.', 'It got through, and it should not have.'), vis)); };
  c(M('pesquisa abre o acervo', 'pesquisa opens acervo'), 'pesquisa', 'acervo', 443, 1); c(M('pesquisa abre o mundo', 'pesquisa opens mundo'), 'pesquisa', 'mundo', 443, 1); c(M('visita abre o mundo', 'visita opens mundo'), 'visita', 'mundo', 443, 1);
  c(M('visita não abre o acervo', 'visita does not open acervo'), 'visita', 'acervo', 443, 0); c(M('visita não alcança a pesquisa', 'visita cannot reach pesquisa'), 'visita', 'pesquisa', 443, 0);
  c(M('sensor grava no acervo (443)', 'sensor writes to acervo (443)'), 'sensor', 'acervo', 443, 1); c(M('sensor não usa o SSH do acervo', 'sensor cannot use SSH on acervo'), 'sensor', 'acervo', 22, 0); c(M('sensor não alcança o mundo', 'sensor cannot reach mundo'), 'sensor', 'mundo', 443, 0);
  c(M('mundo abre o site em 198.51.100.2', 'mundo opens the site at 198.51.100.2'), 'mundo', 'publico', 443, 1);
  { const x = r.conectar('mundo', '198.51.100.2', { porta: 22 }); P.push(prova(M('mundo não entra por SSH', 'mundo cannot get in over SSH'), !x.ok, M('O SSH ficou aberto no endereço público.', 'SSH is open on the public address.'))); }
  c(M('site não começa conversa com o acervo', 'site does not start conversations with acervo'), 'site', 'acervo', 443, 0);
  c(M('sem o cabo norte–borda, pesquisa ainda abre o mundo', 'without the norte–borda cable, pesquisa still opens mundo'), 'pesquisa', 'mundo', 443, 1, { caidos: ['norte-borda'] }); c(M('sem o cabo sul–borda, o site continua no ar', 'without the sul–borda cable, the site stays up'), 'mundo', 'publico', 443, 1, { caidos: ['sul-borda'] });
  c(M('sem o cabo norte–borda, sensor ainda grava no acervo', 'without the norte–borda cable, sensor still writes to acervo'), 'sensor', 'acervo', 443, 1, { caidos: ['norte-borda'] });
  c(M('sem o cabo norte–borda, visita ainda abre o mundo', 'without the norte–borda cable, visita still opens mundo'), 'visita', 'mundo', 443, 1, { caidos: ['norte-borda'] });
  c(M('sem o cabo norte–borda, visita continua sem abrir o acervo', 'without the norte–borda cable, visita still cannot open acervo'), 'visita', 'acervo', 443, 0, { caidos: ['norte-borda'] });
  c(M('sem o cabo sul–borda, pesquisa ainda abre o acervo', 'without the sul–borda cable, pesquisa still opens acervo'), 'pesquisa', 'acervo', 443, 1, { caidos: ['sul-borda'] });
  c(M('sem o rádio, pesquisa ainda abre o acervo', 'without the radio, pesquisa still opens acervo'), 'pesquisa', 'acervo', 443, 1, { caidos: ['norte-sul'] });
  return P;
}
const sol = `host pesquisa
  address 10.40.2.10/24
  gateway 10.40.2.1
host visita
  address 10.40.0.10/23
  gateway 10.40.0.1
host sensor
  address 10.40.3.10/25
  gateway 10.40.3.1
host acervo
  address 10.40.4.10/24
  gateway 10.40.4.1
host site
  address 10.40.5.10/24
  gateway 10.40.5.1

switch s1
  port 1 access 10
  port 2 access 20
  port 3 access 30
  port 8 trunk 10,20,30

router norte
  interface e1.10 address 10.40.2.1/24
  interface e1.20 address 10.40.0.1/23
  interface e1.30 address 10.40.3.1/25
  interface cabo address 10.40.15.1/30
  interface radio address 10.40.15.5/30
  interface radio mtu 1400
  ospf e1.10 passive
  ospf e1.20 passive
  ospf e1.30 passive
  ospf cabo cost 10
  ospf radio cost 100
  route 0.0.0.0/0 via 10.40.15.2
  route 0.0.0.0/0 via 10.40.15.6 metric 50
  firewall accept state established,related
  firewall drop in e1.20 to 10.40.0.0/20
  firewall accept in e1.30 tcp to 10.40.4.10 port 443
  firewall drop in e1.30

router sul
  interface lan address 10.40.4.1/24
  interface dmz address 10.40.5.1/24
  interface cabo address 10.40.15.9/30
  interface radio address 10.40.15.6/30
  interface radio mtu 1400
  ospf lan passive
  ospf dmz passive
  ospf cabo cost 10
  ospf radio cost 100
  route 0.0.0.0/0 via 10.40.15.10
  route 0.0.0.0/0 via 10.40.15.5 metric 50
  firewall accept state established,related
  firewall drop in dmz

router borda
  interface wan address 198.51.100.2/24
  interface n address 10.40.15.2/30
  interface s address 10.40.15.10/30
  ospf n cost 10
  ospf s cost 10
  nat masquerade out wan
  nat forward tcp 443 to 10.40.5.10:443
  firewall accept state established,related
  firewall accept in wan tcp to 10.40.5.10 port 443
  firewall drop in wan
`;
const troca = (t, l) => l.reduce((a, [x, y]) => { if (!a.includes(x)) throw new Error(x); return a.replace(x, y); }, t);
const quebrado = troca(sol, [['  port 3 access 30\n  port 8 trunk 10,20,30', '  port 3 access 30\n  port 8 trunk 10,20'], ['  firewall drop in e1.20 to 10.40.0.0/20\n  firewall accept in e1.30', '  firewall accept in e1.20\n  firewall drop in e1.20 to 10.40.0.0/20\n  firewall accept in e1.30'], ['  interface radio address 10.40.15.6/30\n  interface radio mtu 1400', '  interface radio address 10.40.15.6/30'], ['  ospf cabo cost 10\n  ospf radio cost 100\n  route 0.0.0.0/0 via 10.40.15.10', '  ospf cabo passive\n  ospf radio cost 100\n  route 0.0.0.0/0 via 10.40.15.10'], ['nat forward tcp 443 to 10.40.5.10:443', 'nat forward tcp 443 to 10.40.5.1:443']]);
const limpas = t => String(t).split('\n').map(x => x.replace(/#.*$/, '').trim().replace(/\s+/g, ' ')).filter(Boolean);
export const mudancas = (a, b) => { const f = l => l.reduce((o, x) => { o[x] = (o[x] || 0) + 1; return o; }, {}), A = f(limpas(a)), B = f(limpas(b)); let k = 0; for (const x of Object.keys(B)) k += Math.max(0, B[x] - (A[x] || 0)); let r = 0; for (const x of Object.keys(A)) r += Math.max(0, A[x] - (B[x] || 0)); return Math.max(k, r); };
const exR = extra => ({ tipo: 'config', cena, avalia: t => { const m = montar(cena, t); if (m.erros.length) return { erros: m.erros, provas: [] }; const provas = julgar(m); if (extra) provas.push(extra(t)); return { erros: [], provas, rede: m.rede }; } });
export default {
  id: 't16', mundo: '10', quem: 'tern', min: 75, projeto: true,
  estacao: M('Estação Antártica', 'Antarctic Station'), titulo: M('A rede inteira é sua', 'The whole network is yours'),
  resumo: M('Projeto aberto: medir, socorrer uma rede quebrada e desenhar a sua do zero.', 'Open project: measure, rescue a broken network and design your own from scratch.'),
  caso: [M('Fim da travessia. A estação tem uma pesquisa que não pode parar, visitantes que querem internet, sensores que gravam a cada minuto, um acervo que ninguém de fora pode tocar e um site que todos querem ver. Tem também um cabo que o gelo parte todo inverno.', 'The end of the crossing. The station has research that cannot stop, visitors who want internet, sensors that write every minute, an archive no outsider may touch and a site everyone wants to see. It also has a cable the ice snaps every winter.'), M('Não há gabarito. O simulador monta a rede que você escrever, corta os cabos, tenta entrar e diz o que aconteceu. Projetos bem diferentes passam.', 'There is no answer key. The simulator builds the network you write, cuts the cables, tries to break in and tells you what happened. Very different designs pass.')],
  ideia: [
    { h: M('Comece pelo que não pode acontecer', 'Start with what must not happen'), p: M('Escreva a lista de quem **não** fala com quem antes de escolher endereços. Cada “não” vira uma fronteira: outra VLAN, outra interface, uma regra. Rede sem fronteira não tem onde pôr a regra.', 'Write down who does **not** talk to whom before choosing addresses. Every “not” becomes a border: another VLAN, another interface, a rule. A network without borders has nowhere to put the rule.') },
    { h: M('Desenhe a falha junto', 'Draw the failure too'), p: M('Para cada cabo, pergunte: se partir agora, por onde vai cada conversa, na ida e na volta? O caminho reserva precisa de rota, de MTU certa e das mesmas regras. Reserva que nunca foi testada costuma falhar justamente no dia.', 'For each cable, ask: if it snaps now, which way does each conversation go, out and back? The backup path needs a route, the right MTU and the same rules. A backup never tested usually fails on the very day.') },
    { h: M('Diagnosticar por camadas', 'Diagnosing by layers'), p: M('Quando quebrar: tem endereço? O vizinho responde? Há rota de ida? E de volta? Que regra decidiu? Abre e trava? Uma pergunta por vez, sempre do aparelho que reclama. Mudar três coisas juntas esconde qual delas resolveu.', 'When it breaks: is there an address? Does the neighbour answer? Is there a route out? And back? Which rule decided? Does it open and then hang? One question at a time, always from the device that complains. Changing three things at once hides which one fixed it.') }],
  exemplo: { titulo: M('Uma decisão, escrita', 'One decision, written down'), cod: '# visita nunca toca a casa / visitors never touch the house\nfirewall drop in e1.20 to 10.40.0.0/20\n# reserva pelo rádio, mais cara / backup over radio, costlier\nroute 0.0.0.0/0 via 10.40.15.6 metric 50', passos: [
    M('O comentário diz o motivo. A regra diz como. Daqui a um ano, só o primeiro explica se ela ainda é necessária.', 'The comment gives the reason. The rule says how. A year from now, only the first tells whether it is still needed.'),
    M('A metric 50 deixa a rota dormindo: ela só aparece quando a principal some.', 'Metric 50 keeps the route asleep: it only appears when the main one vanishes.')] },
  trabalho: M('No trabalho este projeto vem com três papéis: o desenho da rede, a lista de provas (as mesmas que o simulador roda aqui) e o plano de volta caso a mudança dê errado. O simulador deixa de fora energia, Wi-Fi, redundância de roteador (VRRP) e o monitoramento. Leve estas provas para um laboratório com roteadores virtuais: a sintaxe muda, as perguntas não.', 'At work this project comes with three papers: the network drawing, the list of tests (the same ones the simulator runs here) and the plan to roll back if the change goes wrong. The simulator leaves out power, Wi-Fi, router redundancy (VRRP) and monitoring. Take these tests to a lab with virtual routers: the syntax changes, the questions do not.'),
  fontes: [['RFC 1812 (requisitos de roteador)', 'https://www.rfc-editor.org/rfc/rfc1812'], ['RFC 2328 (OSPF)', 'https://www.rfc-editor.org/rfc/rfc2328'], ['RFC 1918 (blocos privados)', 'https://www.rfc-editor.org/rfc/rfc1918'], ['NIST SP 800-41 rev. 1 (firewall)', 'https://csrc.nist.gov/pubs/sp/800/41/r1/final']],
  exs: [
    { id: 'a', titulo: M('O relatório de medidas', 'The measurement report'), tipo: 'campos', pede: M('Antes de mexer, meça. Estes são os números que a equipe anterior deixou. Transforme-os em decisões.', 'Before touching anything, measure. These are the numbers the previous team left. Turn them into decisions.'),
      gera(r) { const mb = um(r, [20, 30, 50]), rtt = um(r, [600, 640, 700]), mtu = um(r, [1400, 1380, 1360]), vis = um(r, [500, 700, 900]), ttl = um(r, [12, 24, 48]), h = inteiro(r, 7, 11), b = bdp(mb, rtt); let p = 32; while (2 ** (32 - p) - 2 < vis + 1) p--;
        const erra = inteiro(r, 2, 6) * 6, min = inteiro(r, 3, 9);
        return { cod: M(`satélite         ${mb} Mb/s, rtt ${rtt} ms\nrádio            mtu ${mtu}, IPv4 e IPv6\nvisitantes       ${vis} aparelhos + 1 roteador\nwww              TTL ${ttl * 3600} s, servidor novo pronto às ${h}:00\nqueda à noite    ${erra} erros por segundo durante ${min} minutos`, `satellite        ${mb} Mb/s, rtt ${rtt} ms\nradio link       mtu ${mtu}, IPv4 and IPv6\nvisitors         ${vis} devices + 1 router\nwww              TTL ${ttl * 3600} s, new server ready at ${h}:00\noutage tonight   ${erra} errors per second for ${min} minutes`), campos: [
          campoNum('bdp', M('Menor janela TCP que enche o satélite', 'Smallest TCP window that fills the satellite'), b, { un: 'bytes', tol: b * 0.005, erros: [[b * 8, M('Isso está em bits.', 'That is in bits.')]] }),
          campoNum('mss', M('Um valor de mss-clamp que sirva às duas famílias no rádio', 'One mss-clamp value that serves both families on the radio'), mtu - 60, { erros: [[mtu - 40, M('Serve ao IPv4 e estoura no IPv6.', 'It serves IPv4 and bursts IPv6.')]] }),
          campoNum('p', M('Menor bloco para os visitantes: /?', 'Smallest block for the visitors: /?'), p, { erros: [[p + 1, M('Faltam endereços: conte rede, broadcast e o roteador.', 'Too few addresses: count network, broadcast and the router.')], [p - 1, M('Cabe, mas há um menor que também serve.', 'It fits, but there is a smaller one that also works.')]] }),
          campoNum('ttl', M('Quantas horas antes da troca o TTL precisa baixar', 'How many hours before the switch the TTL must drop'), ttl, { un: 'h', dica: M('O TTL antigo, em segundos ÷ 3600.', 'The old TTL, in seconds ÷ 3600.') }),
          campoNum('err', M('Pedidos perdidos na queda desta noite', 'Requests lost in tonight\'s outage'), erra * min * 60, { erros: [[erra * min, M('Os erros são por segundo, e a queda está em minutos.', 'Errors are per second, and the outage is in minutes.')]] })] }; },
      dicas: [M('Cada linha é de uma estação que você já visitou: aqueduto, ponte baixa, colônia do gelo, faróis e docas.', 'Each line comes from a station you have visited: aqueduct, low bridge, ice colony, lighthouses and docks.'), M('Janela = Mb/s × 1 000 000 × segundos ÷ 8. MSS para as duas = MTU − 60.', 'Window = Mb/s × 1,000,000 × seconds ÷ 8. MSS for both = MTU − 60.'), M('Para 300 aparelhos: 2⁹ − 2 = 510 cabe, 2⁸ − 2 = 254 não. Seria um /23.', 'For 300 devices: 2⁹ − 2 = 510 fits, 2⁸ − 2 = 254 does not. That would be a /23.')] },
    { id: 'b', titulo: M('Chamado às três da manhã', 'A call at three in the morning'), ...exR(t => { const k = mudancas(quebrado, t); return prova(M('a janela de manutenção permite no máximo 8 linhas mudadas', 'the maintenance window allows at most 8 changed lines'), k <= 8, M(`Você mudou ${k} linhas. Refazer tudo de madrugada é outro risco: conserte só o que está quebrado.`, `You changed ${k} lines. Rebuilding everything at night is another risk: fix only what is broken.`)); }),
      pede: [M('Esta é a rede de uma estação vizinha, feita por alguém que saiu às pressas. Há **cinco** defeitos. Os sintomas: os sensores estão mudos, os visitantes leem o acervo, o site não abre de fora, e a reserva pelo rádio não segura quando um cabo parte.', 'This is a neighbouring station\'s network, built by someone who left in a hurry. There are **five** faults. The symptoms: the sensors are silent, visitors read the archive, the site does not open from outside, and the radio backup does not hold when a cable snaps.'), M('Use o terminal de qualquer aparelho. Conserte mexendo em no máximo 8 linhas.', 'Use the terminal on any device. Fix it by touching at most 8 lines.')],
      terminal: 'sensor', inicial: quebrado, solucao: sol,
      dicas: [M('Comece pelo sensor: ele alcança o próprio gateway? Se não, o problema está antes do roteador.', 'Start with the sensor: does it reach its own gateway? If not, the problem lies before the router.'), M('“show ospf neighbor” em sul e em norte conta dois defeitos de uma vez.', '“show ospf neighbor” on sul and norte tells two faults at once.'), M('Os cinco estão em: s1 (tronco), norte (ordem das regras), sul (MTU do rádio e cabo passivo) e borda (destino do encaminhamento).', 'The five are in: s1 (trunk), norte (rule order), sul (radio MTU and passive cable) and borda (forward target).')] },
    { id: 'c', titulo: M('A sua estação', 'Your station'), ...exR(null), projeto: true, pede: [M('Desenhe tudo com o bloco **10.40.0.0/20**. Pesquisa cresce até 200 aparelhos, visita até 500 e os sensores são 60; os três chegam pelo mesmo switch. O IP público é 198.51.100.2, na borda.', 'Design it all with the block **10.40.0.0/20**. Pesquisa grows to 200 devices, visita to 500 and there are 60 sensors; all three arrive through the same switch. The public IP is 198.51.100.2, on borda.'), M('Pesquisa usa o acervo e a internet. Visita, só a internet. Sensor grava no acervo por 443 e mais nada. O mundo abre o site por 443 e mais nada. O site não começa conversa com o acervo. Qualquer **um** dos três cabos entre roteadores pode partir. O rádio só leva pacotes de 1400.', 'Pesquisa uses acervo and the internet. Visita, only the internet. Sensor writes to acervo on 443 and nothing else. The world opens the site on 443 and nothing else. The site does not start conversations with acervo. Any **one** of the three cables between routers may snap. The radio only carries packets of 1400.')],
      terminal: 'pesquisa', inicial: '# 10.40.0.0/20\nhost pesquisa\n\nhost visita\n\nhost sensor\n\nhost acervo\n\nhost site\n\nswitch s1\n\nrouter norte\n\nrouter sul\n\nrouter borda\n', solucao: sol,
      dicas: [M('Ordem que funciona: endereços, VLANs, rotas entre os três roteadores, NAT, e só então as regras. Teste a cada etapa.', 'An order that works: addresses, VLANs, routes between the three routers, NAT, and only then the rules. Test at each step.'), M('A saída para a internet também precisa de reserva: rota padrão com metric maior pelo outro roteador.', 'The way out to the internet needs a backup too: a default route with a higher metric via the other router.'), M('Se a página abre e trava só quando o cabo cai, você já conhece essa ponte.', 'If the page opens and hangs only when the cable fails, you already know that bridge.')] },
  ],
};
