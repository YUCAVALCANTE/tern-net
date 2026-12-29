import { M, redeEx, campoSel, rodarProva } from './ajuda.js';
import { inteiro } from '../sim/base.js';
import { lerPrefixo, contem, lerIp } from '../sim/ip.js';

const TAB = [['0.0.0.0/0', 'leste'], ['10.0.0.0/8', 'oeste'], ['10.20.0.0/16', 'norte'], ['10.20.48.0/20', 'sul'], ['10.20.48.64/26', 'blackhole'], ['172.16.0.0/12', 'oeste'], ['172.16.99.0/24', 'norte']];
const no = ip => TAB.map(([p, v]) => [lerPrefixo(p), v, p]).filter(([p]) => contem(p, lerIp(ip))).sort((a, b) => b[0].p - a[0].p);
const no3 = (x, y, r) => ({ x, y, tipo: r });
const cB = { nos: { vila: no3(60, 170, 'host'), porto: no3(210, 170, 'router'), leste: no3(400, 70, 'router'), oeste: no3(400, 270, 'router'), internet: no3(560, 40, 'host'), acervo: no3(560, 210, 'host'), museu: no3(560, 310, 'host') },
  cabos: [['vila:e0', 'porto:lan'], ['porto:e1', 'leste:e1'], ['porto:e2', 'oeste:e1'], ['leste:e2', 'internet:e0'], ['leste:e3', 'museu:e0'], ['oeste:e2', 'acervo:e0']], meus: ['porto'],
  fixo: `host vila
 address 10.10.0.5/24
 gateway 10.10.0.1
router leste
 interface e1 address 192.0.2.2/30
 interface e2 address 198.51.100.1/24
 interface e3 address 10.20.30.1/24
 route 10.10.0.0/16 via 192.0.2.1
router oeste
 interface e1 address 192.0.2.6/30
 interface e2 address 10.20.1.1/24
 route 10.10.0.0/16 via 192.0.2.5
host internet
 address 198.51.100.9/24
 gateway 198.51.100.1
 service tcp 443
host acervo
 address 10.20.1.9/24
 gateway 10.20.1.1
 service tcp 443
host museu
 address 10.20.30.9/24
 gateway 10.20.30.1
 service tcp 443` };
const cC = { nos: { vila: no3(60, 180, 'host'), porto: no3(210, 180, 'router'), tronco: no3(390, 180, 'router'), internet: no3(550, 180, 'host') }, meus: ['porto', 'tronco'],
  cabos: [['vila:e0', 'porto:lan'], ['porto:wan', 'tronco:e1'], ['tronco:e2', 'internet:e0']], fixo: 'host vila\n address 10.10.0.5/24\n gateway 10.10.0.1\nhost internet\n address 198.51.100.9/24\n gateway 198.51.100.1\n service tcp 443' };
const cD = { nos: { vila: no3(60, 180, 'host'), porto: no3(200, 180, 'router'), fibra: no3(370, 80, 'router'), radio: no3(370, 280, 'router'), farol: no3(500, 180, 'router'), servidor: no3(600, 180, 'host') }, meus: ['porto', 'farol'],
  cabos: [['vila:e0', 'porto:lan'], ['porto:e1', 'fibra:e1'], ['porto:e2', 'radio:e1'], ['fibra:e2', 'farol:e1'], ['radio:e2', 'farol:e2'], ['farol:lan', 'servidor:e0']],
  fixo: `host vila
 address 10.10.0.5/24
 gateway 10.10.0.1
host servidor
 address 10.30.0.9/24
 gateway 10.30.0.1
 service tcp 443
router fibra
 interface e1 address 192.0.2.2/30
 interface e2 address 192.0.2.9/30
 route 10.10.0.0/24 via 192.0.2.1
 route 10.30.0.0/24 via 192.0.2.10
router radio
 interface e1 address 192.0.2.6/30
 interface e2 address 192.0.2.13/30
 route 10.10.0.0/24 via 192.0.2.5
 route 10.30.0.0/24 via 192.0.2.14` };
const cE = { nos: { aldeia: no3(60, 90, 'host'), escola: no3(60, 270, 'host'), a: no3(210, 90, 'router'), b: no3(210, 270, 'router'), c: no3(410, 180, 'router'), arquivo: no3(560, 90, 'host'), mundo: no3(560, 270, 'host') }, meus: ['a', 'b', 'c'],
  cabos: [['aldeia:e0', 'a:lan'], ['escola:e0', 'b:lan'], ['a:ab', 'b:ab'], ['a:ac', 'c:ac'], ['b:bc', 'c:bc'], ['c:lan', 'arquivo:e0'], ['c:wan', 'mundo:e0']],
  fixo: 'host aldeia\n address 10.1.0.5/24\n gateway 10.1.0.1\nhost escola\n address 10.2.0.5/24\n gateway 10.2.0.1\n service tcp 443\nhost arquivo\n address 10.3.0.5/24\n gateway 10.3.0.1\n service tcp 443\nhost mundo\n address 198.51.100.9/24\n gateway 198.51.100.1\n service tcp 443' };
const baseB = 'router porto\n  interface lan address 10.10.0.1/24\n  interface e1 address 192.0.2.1/30\n  interface e2 address 192.0.2.5/30\n';
const baseC = 'router porto\n  interface lan address 10.10.0.1/24\n  interface wan address 192.0.2.1/30\n  route 0.0.0.0/0 via 192.0.2.2\n\nrouter tronco\n  interface e1 address 192.0.2.2/30\n  interface e2 address 198.51.100.1/24\n  route 10.10.0.0/16 via 192.0.2.1\n';
const baseD = 'router porto\n  interface lan address 10.10.0.1/24\n  interface e1 address 192.0.2.1/30\n  interface e2 address 192.0.2.5/30\n  route 10.30.0.0/24 via 192.0.2.2\n  route 10.30.0.0/24 via 192.0.2.6\n\nrouter farol\n  interface lan address 10.30.0.1/24\n  interface e1 address 192.0.2.10/30\n  interface e2 address 192.0.2.14/30\n  route 10.10.0.0/24 via 192.0.2.9\n';
const baseE = 'router a\n  interface lan address 10.1.0.1/24\n  interface ab address 192.0.2.1/30\n  interface ac address 192.0.2.5/30\n\nrouter b\n  interface lan address 10.2.0.1/24\n  interface ab address 192.0.2.2/30\n  interface bc address 192.0.2.9/30\n\nrouter c\n  interface lan address 10.3.0.1/24\n  interface ac address 192.0.2.6/30\n  interface bc address 192.0.2.10/30\n  interface wan address 198.51.100.1/24\n';

export default {
  id: 't02', mundo: '05', quem: 'tern', min: 45,
  estacao: M('Fiorde das Trilhas', 'Trail Fjord'), titulo: M('A rota mais específica vence', 'The most specific route wins'),
  resumo: M('Ler e escrever tabelas de rotas, com rota reserva e buraco negro de propósito.', 'Reading and writing routing tables, with backup routes and deliberate black holes.'),
  caso: [M('No fiorde, cada bifurcação tem uma pilha de placas: “sul”, “sul, vale 20”, “sul, vale 20, casa 30”. Quem segue a primeira placa que serve se perde. **Vale a mais detalhada.**', 'In the fjord every fork has a pile of signs: “south”, “south, valley 20”, “south, valley 20, house 30”. Whoever follows the first sign that fits gets lost. **The most detailed one counts.**'),
    M('Um roteador faz isso com todo pacote. Esta estação tem três chamados abertos: um museu que mudou de prédio, um pacote que anda em círculos e um enlace de rádio que ninguém usa quando a fibra cai.', 'A router does this with every packet. This station has three open tickets: a museum that moved buildings, a packet going round in circles, and a radio link nobody uses when the fibre fails.')],
  ideia: [
    { h: M('Prefixo mais longo', 'Longest prefix'), p: M('A tabela guarda blocos e próximos saltos. Para um destino, o roteador separa todas as linhas que o contêm e fica com **a de prefixo mais longo**. A ordem das linhas não importa, e o custo só desempata linhas com o mesmo bloco. 0.0.0.0/0 contém tudo e tem prefixo zero: é a rota padrão, a última opção.', 'The table holds blocks and next hops. For a destination, the router takes every line containing it and keeps **the one with the longest prefix**. Line order does not matter, and cost only breaks ties between lines with the same block. 0.0.0.0/0 contains everything and has prefix zero: it is the default route, the last resort.') },
    { h: M('Cada roteador decide sozinho', 'Each router decides alone'), p: M('Nenhum roteador conhece o caminho inteiro. Ele entrega ao próximo salto e esquece. Por isso a **volta** precisa de rota tanto quanto a ida: metade dos “não pinga” é a resposta que não sabe voltar.', 'No router knows the whole path. It hands the packet to the next hop and forgets it. So the **way back** needs routes just as much as the way out: half of all “ping fails” cases are the reply that does not know how to return.') },
    { h: M('O círculo e o buraco', 'The loop and the hole'), p: M('Se o tronco aponta um /16 para você, mas você só usa um /24 dele, um pacote para o resto do /16 chega, não acha linha específica, cai na sua rota padrão e volta para o tronco. Ele roda até o TTL acabar. A cura é uma rota **blackhole** para o bloco inteiro: as redes que existem têm prefixo mais longo e ganham; o resto morre ali, em silêncio e sem gastar enlace.', 'If the trunk points a /16 at you but you only use a /24 of it, a packet for the rest of the /16 arrives, finds no specific line, falls into your default route and goes back to the trunk. It spins until the TTL runs out. The cure is a **blackhole** route for the whole block: existing networks have a longer prefix and win; the rest dies there, silently and without wasting the link.') },
    { h: M('Reserva que só aparece quando precisa', 'A backup that only shows when needed'), p: M('Duas rotas estáticas para o mesmo bloco dividem o tráfego. Com **metric** maior, a segunda fica guardada e só entra na tabela quando a primeira some. É a rota estática flutuante.', 'Two static routes to the same block share the traffic. With a higher **metric**, the second is kept aside and only enters the table when the first disappears. This is the floating static route.') }],
  exemplo: { titulo: M('Para onde vai 10.5.7.20?', 'Where does 10.5.7.20 go?'), cod: '0.0.0.0/0      via A\n10.0.0.0/8     via B\n10.5.0.0/16    via C\n10.5.7.128/25  via D', passos: [
    M('0.0.0.0/0 contém. 10.0.0.0/8 contém. 10.5.0.0/16 contém.', '0.0.0.0/0 contains it. 10.0.0.0/8 contains it. 10.5.0.0/16 contains it.'),
    M('10.5.7.128/25 vai de .128 a .255. O .20 **não** está nela, por mais parecida que seja.', '10.5.7.128/25 runs from .128 to .255. The .20 is **not** in it, however similar it looks.'),
    M('Entre /0, /8 e /16, o mais longo é /16: sai por C.', 'Among /0, /8 and /16, the longest is /16: it leaves via C.')] },
  trabalho: M('No Linux, “ip route get 10.5.7.20” responde exatamente isto para a tabela da máquina. Rota estática com metric só percebe a queda do enlace **direto**: se a falha for dois saltos adiante, ela continua valendo. Para isso existem os protocolos da estação do vulcão e testes como BFD. Aqui os endereços 10.x chegam à internet sem tradução, para o assunto ser só rota: numa rede de verdade a saída ainda pede o NAT da Vila dos Muros Brancos.', 'On Linux, “ip route get 10.5.7.20” answers exactly this for the machine\'s table. A static route with a metric only notices the **direct** link going down: if the failure is two hops ahead, it still stands. That is what the protocols in the volcano station, and checks such as BFD, are for. Here 10.x addresses reach the internet untranslated, so that routing is the only subject: on a real network the way out also needs the NAT from White-Wall Village.'),
  fontes: [['RFC 1812, 5.2.4.3', 'https://www.rfc-editor.org/rfc/rfc1812'], ['RFC 4632, 5.1', 'https://www.rfc-editor.org/rfc/rfc4632'], ['ip-route(8)', 'https://man7.org/linux/man-pages/man8/ip-route.8.html']],
  exs: [
    { id: 'a', titulo: M('Ler as placas', 'Read the signs'), tipo: 'campos', pede: M('Esta é a tabela do roteador. Diga por onde sai cada destino. Uma das linhas é um buraco: “blackhole” joga fora.', 'This is the router\'s table. Say where each destination leaves. One line is a hole: “blackhole” throws the packet away.'),
      gera(r) {
        const l = [`10.20.${inteiro(r, 48, 63)}.${inteiro(r, 130, 250)}`, `10.20.48.${inteiro(r, 65, 126)}`, `10.20.${inteiro(r, 64, 200)}.${inteiro(r, 65, 126)}`, `172.${inteiro(r, 17, 31)}.99.${inteiro(r, 2, 250)}`, `172.${inteiro(r, 32, 60)}.99.${inteiro(r, 2, 250)}`];
        for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
        const ops = ['leste', 'oeste', 'norte', 'sul', 'blackhole'];
        return { cod: TAB.map(([p, v]) => `${p.padEnd(18)}${v === 'blackhole' ? v : `via ${v}`}`).join('\n'), campos: l.map((ip, i) => campoSel(`d${i}`, M(ip, ip), ops.map(o => [o, M(o, o)]), no(ip)[0][1], v => { const c = no(ip), q = c.find(x => x[1] === v); return q ? M(`${q[2]} contém ${ip}, mas há uma linha mais longa que também contém.`, `${q[2]} contains ${ip}, but a longer line contains it too.`) : M(`Nenhuma linha “${v}” contém ${ip}. Confira onde cada bloco começa e termina.`, `No “${v}” line contains ${ip}. Check where each block starts and ends.`); })) };
      },
      dicas: [M('Para cada destino, risque as linhas que não o contêm.', 'For each destination, strike out the lines that do not contain it.'), M('Um /20 que começa em 48 cobre 16 valores no terceiro número: de 48 a 63. Um /12 que começa em 172.16 vai até 172.31.', 'A /20 starting at 48 covers 16 values in the third number: 48 to 63. A /12 starting at 172.16 runs to 172.31.'), M('Exemplo: 10.20.48.10 está em /0, /8, /16 e /20, mas não no /26 (que vai de .64 a .127). Vence o /20.', 'Example: 10.20.48.10 is in the /0, /8, /16 and /20, but not in the /26 (which runs from .64 to .127). The /20 wins.')] },
    { id: 'b', titulo: M('O museu mudou de prédio', 'The museum moved'), ...redeEx(cB, [
      { de: 'vila', para: '198.51.100.9', tcp: 443, por: ['leste'] }, { de: 'vila', para: '10.20.1.9', tcp: 443, por: ['oeste'] }, { de: 'vila', para: '10.20.30.9', tcp: 443, por: ['leste'] },
      { n: M('uma rede nova em 10.20.77.0/24 já sairia por oeste', 'a new network in 10.20.77.0/24 would already leave via oeste'), f: r => { const x = r.rotaPara('porto', lerIp('10.20.77.9')); return x?.saltos[0]?.iface === 'e2' || M('10.20.77.9 não sai por e2. O acordo é que todo o 10.20.0.0/16 fica a oeste; só o museu é exceção.', '10.20.77.9 does not leave via e2. The agreement is that all of 10.20.0.0/16 is to the west; only the museum is an exception.'); } }]),
      pede: [M('Escreva as rotas de **porto**. A internet fica atrás de leste (192.0.2.2). Todo o acervo, 10.20.0.0/16, fica atrás de oeste (192.0.2.6).', 'Write the routes for **porto**. The internet is behind leste (192.0.2.2). The whole archive, 10.20.0.0/16, is behind oeste (192.0.2.6).'), M('A exceção: o museu, 10.20.30.0/24, mudou para o prédio de leste.', 'The exception: the museum, 10.20.30.0/24, moved to the leste building.')],
      inicial: baseB, solucao: baseB + '  route 0.0.0.0/0 via 192.0.2.2\n  route 10.20.0.0/16 via 192.0.2.6\n  route 10.20.30.0/24 via 192.0.2.2\n',
      dicas: [M('São três frases no pedido e três linhas de rota.', 'There are three sentences in the request and three route lines.'), M('Não é preciso cortar o /16 para tirar o museu: uma linha mais longa já ganha dele.', 'You do not need to cut the /16 to take the museum out: a longer line already beats it.'), M('Exemplo de exceção: “route 10.50.0.0/16 via X” e “route 10.50.9.0/24 via Y”. Só o 9 vai por Y.', 'Example of an exception: “route 10.50.0.0/16 via X” and “route 10.50.9.0/24 via Y”. Only 9 goes via Y.')] },
    { id: 'c', titulo: M('O pacote que anda em círculos', 'The packet going round in circles'), ...redeEx(cC, [
      { de: 'vila', para: '198.51.100.9', tcp: 443 },
      { n: M('um pacote para 10.10.77.7, que não existe, morre em porto sem dar voltas', 'a packet to 10.10.77.7, which does not exist, dies at porto without looping'), f: r => { const t = r.traceroute('internet', '10.10.77.7'); return t.motivo === 'buraco' && t.saltos.at(-1).d === 'porto' ? true : t.motivo === 'laco' ? M('Continua: porto devolve ao tronco pela rota padrão, e o tronco manda de novo a porto.', 'Still looping: porto returns it to tronco through the default route, and tronco sends it to porto again.') : M(`Parou em ${t.saltos.at(-1)?.d} por outro motivo (${t.motivo}). O bloco 10.10.0.0/16 é de porto: quem descarta o que sobra é ele.`, `It stopped at ${t.saltos.at(-1)?.d} for another reason (${t.motivo}). The block 10.10.0.0/16 belongs to porto: porto should discard the leftovers.`); } },
      { n: M('o tronco continua com uma linha só para a estação', 'tronco still has a single line for the station'), f: (r, m) => m.disp.tronco.rotas.filter(x => !x.buraco && x.p.f === 4 && x.p.n >= lerPrefixo('10.10.0.0/16').n && x.p.p >= 16).length === 1 && r.rotaPara('tronco', lerIp('10.10.200.1'))?.saltos.length === 1 || M('O tronco tem de seguir apontando o 10.10.0.0/16 inteiro para porto, numa linha: a estação vai criar outras redes nele.', 'Tronco must keep pointing the whole 10.10.0.0/16 at porto, in one line: the station will create more networks in it.') }]),
      pede: [M('No terminal, escolha **internet** e rode “traceroute 10.10.77.7”. O tronco aponta 10.10.0.0/16 para porto, mas só existe a rede 10.10.0.0/24.', 'In the terminal, choose **internet** and run “traceroute 10.10.77.7”. Tronco points 10.10.0.0/16 at porto, but only the network 10.10.0.0/24 exists.'), M('Acabe com o círculo sem mexer no resumo do tronco.', 'End the loop without touching tronco\'s summary.')],
      inicial: baseC, terminal: 'internet', solucao: baseC.replace('via 192.0.2.2\n\n', 'via 192.0.2.2\n  route 10.10.0.0/16 blackhole\n\n'),
      dicas: [M('Quando 10.10.77.7 chega a porto, que linha da tabela dele serve?', 'When 10.10.77.7 reaches porto, which line of its table fits?'), M('Só a 0.0.0.0/0, que aponta de volta. Falta uma linha mais longa que a padrão e mais curta que o /24 em uso.', 'Only 0.0.0.0/0, which points back. A line longer than the default and shorter than the /24 in use is missing.'), M('O comando tem o formato “route BLOCO blackhole”. Ele não atrapalha a vila, porque /24 vence /16.', 'The command has the form “route BLOCK blackhole”. It does not disturb the village, because a /24 beats a /16.')] },
    { id: 'd', titulo: M('A reserva que ninguém usa', 'The backup nobody uses'), ...redeEx(cD, [
      { de: 'vila', para: '10.30.0.9', tcp: 443, por: ['fibra'], evita: ['radio'] },
      { n: M('dez conexões seguidas vão todas pela fibra, ida e volta', 'ten connections in a row all use the fibre, both ways'), f: r => { for (let i = 0; i < 10; i++) { const c = r.conectar('vila', '10.30.0.9'); if (!c.ok || c.cam.includes('radio') || c.camVolta.includes('radio')) return M('Parte do tráfego passa pelo rádio com a fibra de pé. Duas rotas iguais dividem a carga: a reserva precisa valer menos.', 'Part of the traffic uses the radio while the fibre is up. Two equal routes share the load: the backup must be worth less.'); } return true; } },
      { n: M('com a fibra inteira fora do ar, a vila continua ligada', 'with the whole fibre down, the village stays connected'), de: 'vila', para: '10.30.0.9', tcp: 443, caidos: ['porto-fibra', 'fibra-farol'], por: ['radio'] },
      { n: M('com a fibra fora do ar, a volta também tem reserva', 'with the fibre down, the way back has a backup too'), de: 'servidor', para: '10.10.0.5', ping: true, caidos: ['porto-fibra', 'fibra-farol'] }]),
      pede: [M('A fibra é rápida e o rádio é caro. Hoje o porto divide o tráfego entre os dois, e o farol só conhece a fibra.', 'The fibre is fast and the radio is expensive. Today porto splits traffic between them, and farol only knows the fibre.'), M('Faça o rádio valer **só quando a fibra cair**, nas duas direções.', 'Make the radio count **only when the fibre fails**, in both directions.')],
      inicial: baseD, solucao: baseD.replace('via 192.0.2.6\n', 'via 192.0.2.6 metric 200\n') + '  route 10.10.0.0/24 via 192.0.2.13 metric 200\n',
      dicas: [M('Qual número faz uma rota estática perder para a outra?', 'Which number makes one static route lose to the other?'), M('Ponha “metric” na linha do rádio em porto e crie a linha irmã em farol, apontando para 192.0.2.13.', 'Add “metric” to the radio line on porto and create its sister line on farol, pointing at 192.0.2.13.'), M('Exemplo: “route 10.99.0.0/24 via 192.0.2.50 metric 200” fica escondida enquanto houver a mesma rota sem metric.', 'Example: “route 10.99.0.0/24 via 192.0.2.50 metric 200” stays hidden while the same route without a metric exists.')] },
    { id: 'e', titulo: M('O triângulo inteiro', 'The whole triangle'), ...redeEx(cE, [
      { de: 'aldeia', para: '10.2.0.5', tcp: 443, por: ['b'], evita: ['c'] }, { de: 'aldeia', para: '10.3.0.5', tcp: 443, evita: ['b'] }, { de: 'escola', para: '10.3.0.5', tcp: 443, evita: ['a'] }, { de: 'escola', para: '198.51.100.9', tcp: 443 }, { de: 'aldeia', para: '198.51.100.9', tcp: 443 },
      ...[['a-b', 'aldeia', '10.2.0.5'], ['a-c', 'aldeia', '10.3.0.5'], ['a-c', 'aldeia', '198.51.100.9'], ['b-c', 'escola', '198.51.100.9']].map(([c, de, para]) => ({ n: M(`com ${c} partido, ${de} alcança ${para}`, `with ${c} cut, ${de} reaches ${para}`), de, para, tcp: 443, caidos: [c] })),
      { n: M('nenhum destino inexistente dentro de 10.0.0.0/8 fica em círculos', 'no non-existent destination inside 10.0.0.0/8 goes round in circles'), f: r => { for (const d of ['aldeia', 'escola', 'arquivo']) { const t = r.traceroute(d, '10.200.0.1'); if (t.motivo === 'laco') return M(`De ${d}, um pacote para 10.200.0.1 roda até o TTL acabar.`, `From ${d}, a packet to 10.200.0.1 spins until its TTL runs out.`); } return true; } }]),
      pede: [M('Sem apoio. Escreva as rotas de **a**, **b** e **c** para que todos se alcancem e cheguem à internet (que sai por c) pelo caminho direto.', 'No help this time. Write the routes for **a**, **b** and **c** so that everyone reaches everyone and the internet (which leaves via c) by the direct path.'), M('Qualquer um dos três cabos entre roteadores pode partir, e tudo tem de continuar de pé pelo outro lado.', 'Any one of the three cables between routers may be cut, and everything must keep working the other way round.')],
      inicial: baseE, solucao: baseE.replace('192.0.2.5/30\n', `192.0.2.5/30
  route 10.2.0.0/24 via 192.0.2.2
  route 10.2.0.0/24 via 192.0.2.6 metric 200
  route 0.0.0.0/0 via 192.0.2.6
  route 0.0.0.0/0 via 192.0.2.2 metric 200
`).replace('192.0.2.9/30\n', `192.0.2.9/30
  route 10.1.0.0/24 via 192.0.2.1
  route 10.1.0.0/24 via 192.0.2.10 metric 200
  route 0.0.0.0/0 via 192.0.2.10
  route 0.0.0.0/0 via 192.0.2.1 metric 200
`) + `  route 10.1.0.0/24 via 192.0.2.5
  route 10.1.0.0/24 via 192.0.2.9 metric 200
  route 10.2.0.0/24 via 192.0.2.9
  route 10.2.0.0/24 via 192.0.2.5 metric 200
`,
      dicas: [M('Faça uma lista: cada roteador, cada destino que não é dele, caminho direto e caminho reserva.', 'Make a list: each router, each destination that is not its own, direct path and backup path.'), M('Em a e b, a rota padrão já cobre a rede do arquivo e a internet. Em c, a internet é vizinha.', 'On a and b, the default route already covers the archive network and the internet. On c, the internet is next door.'), M('Em a são quatro linhas: 10.2.0.0/24 por b, a mesma por c com metric 200, 0.0.0.0/0 por c e a mesma por b com metric 200.', 'On a that is four lines: 10.2.0.0/24 via b, the same via c with metric 200, 0.0.0.0/0 via c, and the same via b with metric 200.')] },
  ],
};
