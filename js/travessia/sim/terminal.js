// O terminal da Travessia: ping, traceroute, curl e os "show" que se usam para diagnosticar, sobre a rede simulada.
import { M } from './base.js';
import { lerIp, escrever, txtPrefixo } from './ip.js';
import { explicar } from './rede.js';

const limpo = m => ({ pt: m.pt.replaceAll('**', ''), en: m.en.replaceAll('**', '') });
export const AJUDA = { host: ['ping', 'traceroute', 'curl', 'ip addr', 'ip route', 'ip neigh'], router: ['ping', 'traceroute', 'ip addr', 'ip route', 'ip route get', 'show ospf neighbor', 'show nat', 'show firewall'], switch: ['show vlan', 'show spanning-tree'] };

const linhaRota = r => {
  const orig = { connected: 'connected', static: 'static', ospf: `ospf  [110/${r.custo}]` }[r.origem];
  return `${txtPrefixo(r.p).padEnd(20)} ${r.buraco ? 'blackhole' : r.saltos.map(s => (s.via ? `via ${escrever(s.via)} dev ${s.iface}` : `dev ${s.iface}`)).join('  |  ')}   ${orig}`;
};

export function rodar(rede, de, texto) {
  const p = texto.trim().split(/\s+/), a = rede.d[de], cmd = p[0], eh = (...x) => x.every((y, i) => p[i] === y);
  const alvo = t => lerIp(t) || null;
  if (!texto.trim()) return [];
  if (cmd === 'help' || cmd === '?') return [AJUDA[a.tipo].join(' · ')];
  if (a.tipo === 'switch') {
    if (eh('show', 'vlan')) return Object.entries(a.portas).sort((x, y) => x[0].localeCompare(y[0], 'en', { numeric: true })).map(([n, q]) => (q.modo === 'access' ? `port ${n}  access  vlan ${q.vlan}` : `port ${n}  trunk   vlans ${q.vlans.join(',')}  native ${q.nativa}`));
    if (eh('show', 'spanning-tree')) {
      if (!a.stp) return [M('spanning tree desligado neste switch', 'spanning tree is off on this switch')];
      const l = [`bridge ${de}  priority ${a.prioridade}  mac ${a.mac}`, `root   ${rede.stp.raiz[de]}  cost ${rede.stp.custo[de]}`];
      for (const c of rede.cabos) for (const [eu, ou] of [[c.a, c.b], [c.b, c.a]]) if (eu.d === de && rede.d[ou.d].tipo === 'switch') l.push(`port ${eu.p} (${ou.d})  ${c.caido ? 'down' : rede.stp.portaRaiz[de] === eu.p ? 'root        forwarding' : rede.stp.bloqueadas.has(`${de}:${eu.p}`) ? 'alternate   BLOCKING' : 'designated  forwarding'}`);
      return l;
    }
  }
  if (eh('ip', 'addr') || eh('ip', 'a')) return rede.l3[de].length ? rede.l3[de].map(q => `${q.iface}  ${escrever(q.ip)}/${q.p}${q.semDhcp ? '   (link-local, no DHCP answer)' : q.porDhcp ? '   (dhcp)' : ''}`) : [M('nenhum endereço', 'no address')];
  if (eh('ip', 'route', 'get') || eh('ip', 'r', 'get')) { const ip = alvo(p[3]); if (!ip) return [M('uso: ip route get 10.0.0.1', 'usage: ip route get 10.0.0.1')]; const r = rede.rotaPara(de, ip); return [r ? linhaRota(r) : M('sem rota para esse destino', 'no route to that destination')]; }
  if (eh('ip', 'route') || eh('ip', 'r') || eh('show', 'ip', 'route')) { const t = rede.tabela(de); return t.length ? t.map(linhaRota) : [M('tabela vazia', 'empty table')]; }
  if (eh('ip', 'neigh')) { const l = []; for (const i of rede.nomesIface(de)) for (const v of rede.dominio(de, i).achados) for (const q of rede.l3[v.d].filter(z => z.iface === v.iface)) l.push(`${escrever(q.ip)}  dev ${i}  lladdr ${rede.d[v.d].mac}`); return l.length ? l : [M('ninguém responde nesta rede local', 'nobody answers on this local network')]; }
  if (cmd === 'ping' || cmd === 'traceroute' || cmd === 'curl') {
    const bruto = (p.find((x, i) => i && !x.startsWith('-')) || '').replace(/^https?:\/\//, '');
    let host = bruto, porta = /^http:/.test(p.at(-1)) ? 80 : 443;
    const m = bruto.match(/^\[([^\]]+)\](?::(\d+))?$/) || (bruto.split(':').length === 2 ? bruto.match(/^([^:]+):(\d+)/) : null);
    if (m) { host = m[1]; if (m[2]) porta = +m[2]; }
    const ip = alvo(host.replace(/\/.*$/, ''));
    if (!ip) return [M(`uso: ${cmd} e um endereço IP`, `usage: ${cmd} and an IP address`)];
    if (cmd === 'ping') { const r = rede.ping(de, ip); return r.ok ? [M(`resposta de ${escrever(ip)}`, `reply from ${escrever(ip)}`)] : [M('sem resposta', 'no reply'), limpo(explicar(r))]; }
    if (cmd === 'curl') { const r = rede.conectar(de, ip, { porta }); return r.ok ? [M(`conectado a ${escrever(ip)}:${porta}, download completo${r.mss ? `, MSS ${r.mss}` : ''}`, `connected to ${escrever(ip)}:${porta}, download complete${r.mss ? `, MSS ${r.mss}` : ''}`)] : [r.motivo === 'recusada' ? M('conexão recusada', 'connection refused') : ['mudo', 'calado'].includes(r.motivo) ? M('conectou, mas o download travou', 'connected, but the download hung') : M('tempo esgotado', 'timed out'), limpo(explicar(r))]; }
    const r = rede.traceroute(de, ip);
    return [...r.saltos.map((s, i) => (s.mudo ? ` ${i + 1}  * * *` : ` ${i + 1}  ${s.ip ? escrever(s.ip) : '*'}  (${s.d})`)), ...(r.ok ? [] : [r.motivo === 'laco' ? M('o caminho anda em círculos', 'the path goes in circles') : M('parou aqui', 'stopped here')])];
  }
  if (eh('show', 'ospf', 'neighbor') || eh('show', 'ospf')) { const v = rede.vizinhosOspf(de); return v.length ? v.map(q => { const e = q.motivo; return M(`${q.d}  dev ${q.iface}  ${q.estado.toUpperCase()}${e ? `  (${e.pt})` : ''}`, `${q.d}  dev ${q.iface}  ${q.estado.toUpperCase()}${e ? `  (${e.en})` : ''}`); }) : [M('nenhum vizinho OSPF', 'no OSPF neighbour')]; }
  if (eh('show', 'nat')) return rede.conex[de].length ? rede.conex[de].map(e => `${e.ida.proto}  ${escrever(e.ida.src)}:${e.ida.sport} -> ${escrever(e.ida.dst)}:${e.ida.dport}   ${e.snat ? `src=>${escrever(e.snat.ip)}:${e.snat.porta}` : ''}${e.dnat ? ` dst=>${escrever(e.dnat.ip)}:${e.dnat.porta}` : ''}`) : [M('tabela de conexões vazia', 'connection table is empty')];
  if (eh('show', 'firewall')) return [...a.regras.map((r, i) => `${i + 1}  ${r.txt.replace(/^firewall /, '')}`), `default ${a.padrao}`];
  return [M(`comando desconhecido aqui. Valem: ${AJUDA[a.tipo].join(', ')}`, `unknown command here. Allowed: ${AJUDA[a.tipo].join(', ')}`)];
}
