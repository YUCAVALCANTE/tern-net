// A língua de configuração dos aparelhos da Travessia: uma linha por comando, em blocos "router", "switch" e "host".
// É uma versão enxuta das línguas de verdade (Cisco, VyOS, nftables, Linux). A leitura só confere a forma; o efeito
// quem calcula é js/travessia/sim/rede.js.
import { linhas, erro, desconhecido, num, parecida } from './base.js';
import { lerIp, lerPrefixo, txtPrefixo } from './ip.js';

const COMANDOS = {
  router: ['interface', 'route', 'ospf', 'nat', 'firewall', 'dhcp-relay', 'mss-clamp'],
  switch: ['port', 'priority', 'stp'],
  host: ['address', 'gateway', 'service', 'dhcp-server', 'mtu'],
};
export const novoAparelho = tipo => ({
  tipo, ifaces: {}, rotas: [], ospf: {}, nat: [], regras: [], padrao: 'accept', relay: [], clamp: {}, portas: {}, prioridade: 32768, stp: true, enderecos: [], gateways: [], servicos: [], dhcp: null, mtu: 1500, mexido: false,
});
const usos = {
  interface: 'interface e1 address 10.0.0.1/24', route: 'route 10.0.0.0/8 via 192.0.2.1', ospf: 'ospf e1 cost 10', nat: 'nat masquerade out e1', firewall: 'firewall accept tcp to 10.0.0.5 port 443', 'dhcp-relay': 'dhcp-relay e1.10 to 10.0.0.5', 'mss-clamp': 'mss-clamp e1 1360',
  port: 'port 1 access 10', priority: 'priority 4096', stp: 'stp on', address: 'address 10.0.0.10/24', gateway: 'gateway 10.0.0.1', service: 'service tcp 443', 'dhcp-server': 'dhcp-server pool 10.0.0.100-10.0.0.199/24 gateway 10.0.0.1', mtu: 'mtu 1400',
};
const forma = (l, cmd, pt, en) => erro(l.n, `${pt || 'faltou alguma parte do comando'}. O formato é: ${usos[cmd]}`, `${en || 'part of the command is missing'}. The format is: ${usos[cmd]}`);

function lerPortas(txt) { // 443 | 80,443 | 1000-2000
  const faixas = [];
  for (const x of String(txt ?? '').split(',')) { const m = x.match(/^(\d+)(?:-(\d+))?$/); if (!m) return null; const a = +m[1], b = +(m[2] ?? m[1]); if (a < 1 || b > 65535 || a > b) return null; faixas.push([a, b]); }
  return faixas;
}
const lerAlvo = txt => (txt === 'any' ? { todos: true } : lerPrefixo(txt) || (lerIp(txt) ? lerPrefixo(`${txt}/${lerIp(txt).f === 4 ? 32 : 128}`) : null));

function regra(l) {
  const [, acao, ...r] = l.p, R = { acao, n: l.n, txt: l.txt };
  for (let i = 0; i < r.length; i++) {
    const k = r[i], v = r[i + 1];
    if (['tcp', 'udp', 'icmp', 'icmpv6'].includes(k)) R.proto = k;
    else if (k === 'state') { const e = (v || '').split(','); if (!v || e.some(x => !['new', 'established', 'related', 'invalid'].includes(x))) return forma(l, 'firewall', '“state” aceita new, established, related e invalid, separados por vírgula', '“state” takes new, established, related and invalid, separated by commas'); R.estado = e; i++; }
    else if (k === 'in' || k === 'out') { if (!v) return forma(l, 'firewall'); R[k] = v; i++; }
    else if (k === 'from' || k === 'to') { const p = lerAlvo(v); if (!p) return forma(l, 'firewall', `“${v ?? ''}” não é um endereço nem um bloco`, `“${v ?? ''}” is not an address or a block`); if (!p.todos) R[k] = p; i++; }
    else if (k === 'port') { const p = lerPortas(v); if (!p) return forma(l, 'firewall', '“port” precisa de um número de 1 a 65535, uma lista (80,443) ou uma faixa (8000-8010)', '“port” needs a number from 1 to 65535, a list (80,443) or a range (8000-8010)'); R.portas = p; i++; }
    else return forma(l, 'firewall', `não entendi “${k}” nesta regra`, `I don't understand “${k}” in this rule`);
  }
  if (R.portas && !['tcp', 'udp'].includes(R.proto)) return forma(l, 'firewall', 'porta só existe em tcp ou udp: diga qual dos dois', 'ports only exist in tcp or udp: say which one');
  return R;
}

function comando(a, l) {
  const [c, x, y, z, w] = l.p;
  a.mexido = true;
  const iface = nome => (a.ifaces[nome] ||= { nome, enderecos: [], mtu: null, ra: false, desligada: false });
  switch (c) {
    case 'interface': {
      if (!x) return forma(l, c);
      const i = iface(x);
      if (y === 'address') { const p = lerPrefixo(z); if (!p) return forma(l, c, `“${z ?? ''}” não é um endereço com prefixo, como 10.0.0.1/24`, `“${z ?? ''}” is not an address with a prefix, such as 10.0.0.1/24`); i.enderecos.push({ ...p, linha: l.n }); }
      else if (y === 'mtu') { const m = num(z, 576, 9216); if (!m) return forma(l, c, 'a MTU vai de 576 a 9216', 'the MTU goes from 576 to 9216'); i.mtu = m; }
      else if (y === 'advertise') i.ra = true;
      else if (y === 'down') i.desligada = true;
      else return forma(l, c, 'depois do nome vem address, mtu, advertise ou down', 'after the name comes address, mtu, advertise or down');
      return null;
    }
    case 'route': {
      const p = lerPrefixo(x);
      if (!p) return forma(l, c, `“${x ?? ''}” não é um bloco`, `“${x ?? ''}” is not a block`);
      if (!p.limpo) return erro(l.n, `${x} tem bits de aparelho ligados. O endereço da rede desse /${p.p} é ${txtPrefixo(p)}.`, `${x} has host bits set. The network address of that /${p.p} is ${txtPrefixo(p)}.`);
      if (y === 'blackhole') { a.rotas.push({ p, buraco: true, metrica: 0, n: l.n }); return null; }
      const v = y === 'via' && lerIp(z);
      if (!v || v.f !== p.f) return forma(l, c, 'o próximo salto é um endereço da mesma família do bloco', 'the next hop is an address of the same family as the block');
      let metrica = 0;
      if (w) { metrica = w === 'metric' ? num(l.p[5], 1, 255) : null; if (metrica == null) return forma(l, c, 'depois do próximo salto só cabe “metric” e um número de 1 a 255', 'after the next hop only “metric” and a number from 1 to 255 fit'); }
      a.rotas.push({ p, via: v, metrica, n: l.n });
      return null;
    }
    case 'ospf': {
      if (!x || !y) return forma(l, c);
      const o = (a.ospf[x] ||= { custo: 10, area: 0, passiva: false, hello: 10, n: l.n });
      for (let i = 2; i < l.p.length; i++) {
        const k = l.p[i];
        if (k === 'passive') { o.passiva = true; continue; }
        const v = k === 'cost' ? num(l.p[i + 1], 1, 65535) : k === 'area' ? num(l.p[i + 1], 0, 999) : k === 'hello' ? num(l.p[i + 1], 1, 120) : null;
        if (v == null) return forma(l, c, 'o OSPF aceita cost (1 a 65535), area, hello e passive', 'OSPF takes cost (1 to 65535), area, hello and passive');
        o[{ cost: 'custo', area: 'area', hello: 'hello' }[k]] = v; i++;
      }
      return null;
    }
    case 'nat': {
      if (x === 'masquerade' && y === 'out' && z) {
        const r = { tipo: 'saida', out: z, n: l.n };
        for (let i = 4; i < l.p.length; i += 2) { const p = ['from', 'to'].includes(l.p[i]) && lerAlvo(l.p[i + 1]); if (!p) return forma(l, c, 'depois da interface só cabem “from” e “to” com um bloco', 'after the interface only “from” and “to” with a block fit'); if (!p.todos) r[l.p[i]] = p; }
        a.nat.push(r); return null;
      }
      if (x === 'forward') { // nat forward tcp 443 to 192.168.0.10:443
        const porta = num(z, 1, 65535), m = (l.p[5] || '').match(/^([\d.]+):(\d+)$/), ip = m && lerIp(m[1]), pd = m && num(m[2], 1, 65535);
        if (!['tcp', 'udp'].includes(y) || !porta || w !== 'to' || !ip || !pd) return erro(l.n, 'o encaminhamento de porta é assim: nat forward tcp 443 to 192.168.0.10:443', 'port forwarding looks like this: nat forward tcp 443 to 192.168.0.10:443');
        a.nat.push({ tipo: 'entrada', proto: y, porta, ip, pd, n: l.n }); return null;
      }
      return forma(l, c, 'o NAT aceita “masquerade out” e “forward”', 'NAT takes “masquerade out” and “forward”');
    }
    case 'firewall': {
      if (x === 'default') { if (!['accept', 'drop', 'reject'].includes(y)) return forma(l, c, 'o padrão é accept, drop ou reject', 'the default is accept, drop or reject'); a.padrao = y; return null; }
      if (!['accept', 'drop', 'reject'].includes(x)) return forma(l, c, 'a regra começa com accept, drop, reject ou default', 'the rule starts with accept, drop, reject or default');
      const r = regra(l);
      if (r.msg) return r;
      a.regras.push(r); return null;
    }
    case 'dhcp-relay': { const ip = y === 'to' && lerIp(z); if (!x || !ip) return forma(l, c); a.relay.push({ iface: x, para: ip }); return null; }
    case 'mss-clamp': { const m = num(y, 536, 8960); if (!x || !m) return forma(l, c, 'o MSS vai de 536 a 8960', 'the MSS goes from 536 to 8960'); a.clamp[x] = m; return null; }
    case 'port': {
      if (!x || !y) return forma(l, c);
      const p = (a.portas[x] ||= { modo: 'access', vlan: 1, nativa: 1, custo: null, desligada: false });
      if (y === 'access') { const v = num(z, 1, 4094); if (!v) return forma(l, c, 'a VLAN vai de 1 a 4094', 'the VLAN goes from 1 to 4094'); Object.assign(p, { modo: 'access', vlan: v, n: l.n }); }
      else if (y === 'trunk') {
        const vs = (z || '').split(',').map(v => num(v, 1, 4094));
        if (!z || vs.includes(null)) return erro(l.n, 'o tronco pede a lista de VLANs, assim: port 8 trunk 10,20', 'the trunk needs the VLAN list, like this: port 8 trunk 10,20');
        Object.assign(p, { modo: 'trunk', vlans: vs, n: l.n });
        if (w) { const v = w === 'native' ? num(l.p[5], 1, 4094) : null; if (!v) return erro(l.n, 'depois da lista só cabe “native” e um número de VLAN', 'after the list only “native” and a VLAN number fit'); p.nativa = v; }
      } else if (y === 'cost') { const v = num(z, 1, 65535); if (!v) return forma(l, c, 'o custo vai de 1 a 65535', 'the cost goes from 1 to 65535'); p.custo = v; }
      else if (y === 'down') p.desligada = true;
      else return forma(l, c, 'a porta aceita access, trunk, cost ou down', 'a port takes access, trunk, cost or down');
      return null;
    }
    case 'priority': { const v = num(x, 0, 61440); if (v == null || v % 4096) return erro(l.n, 'a prioridade vai de 0 a 61440, de 4096 em 4096', 'the priority goes from 0 to 61440, in steps of 4096'); a.prioridade = v; return null; }
    case 'stp': if (!['on', 'off'].includes(x)) return forma(l, c); a.stp = x === 'on'; return null;
    case 'address': {
      if (x === 'dhcp' || x === 'auto') { a.enderecos.push({ modo: x }); return null; }
      const p = lerPrefixo(x); if (!p) return forma(l, c, `“${x ?? ''}” não é um endereço com prefixo`, `“${x ?? ''}” is not an address with a prefix`);
      a.enderecos.push({ ...p, linha: l.n }); return null;
    }
    case 'gateway': { const ip = lerIp(x); if (!ip) return forma(l, c); a.gateways.push(ip); return null; }
    case 'service': { const p = num(y, 1, 65535); if (!['tcp', 'udp'].includes(x) || !p) return forma(l, c); a.servicos.push({ proto: x, porta: p }); return null; }
    case 'mtu': { const m = num(x, 576, 9216); if (!m) return forma(l, c); a.mtu = m; return null; }
    case 'dhcp-server': {
      const m = (y || '').match(/^([\d.]+)-([\d.]+)\/(\d+)$/), de = m && lerIp(m[1]), ate = m && lerIp(m[2]), rede = m && lerPrefixo(`${m[1]}/${m[3]}`), gw = z === 'gateway' && lerIp(w);
      if (x !== 'pool' || !de || !ate || !rede || !gw || ate.n < de.n) return forma(l, c);
      (a.dhcp ||= []).push({ de, ate, rede, gw }); return null;
    }
    default: return desconhecido(l, COMANDOS[a.tipo]);
  }
}

// Lê o texto. "aparelhos" = { nome: tipo } da cena; "meus" = nomes que o aluno pode configurar (null = todos)
export function lerConfig(texto, aparelhos, meus = null, base = {}) {
  const disp = base, erros = [];
  let atual = null;
  for (const l of linhas(texto)) {
    const [c, nome] = l.p;
    if (['router', 'switch', 'host'].includes(c) && l.p.length === 2) {
      atual = null;
      if (!aparelhos[nome]) { const s = parecida(nome, Object.keys(aparelhos)); erros.push(erro(l.n, `não há aparelho chamado “${nome}” nesta rede.${s ? ` Seria **${s}**?` : ''}`, `there is no device called “${nome}” in this network.${s ? ` Could it be **${s}**?` : ''}`)); continue; }
      if (aparelhos[nome] !== c) { erros.push(erro(l.n, `${nome} é um ${aparelhos[nome]}, não um ${c}.`, `${nome} is a ${aparelhos[nome]}, not a ${c}.`)); continue; }
      if (meus && !meus.includes(nome)) { erros.push(erro(l.n, `${nome} é de outra equipe: aqui você só mexe em ${meus.join(', ')}.`, `${nome} belongs to another team: here you only touch ${meus.join(', ')}.`)); continue; }
      atual = disp[nome] ||= novoAparelho(c);
      continue;
    }
    if (!atual) { if (!erros.length) erros.push(erro(l.n, 'este comando está fora de um bloco. Antes dele, diga o aparelho: router, switch ou host e o nome.', 'this command is outside a block. Name the device before it: router, switch or host and the name.')); continue; }
    const e = comando(atual, l);
    if (e) erros.push(e);
  }
  return { disp, erros };
}
