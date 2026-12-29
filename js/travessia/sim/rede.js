// O simulador de rede da Travessia. Recebe a cena (aparelhos e cabos) e a configuração lida, e calcula de verdade:
// VLAN e spanning tree, ARP, prefixo mais longo, OSPF, NAT com rastreio de conexões, firewall com estado, MTU e ICMP.
// Simplificações: uma árvore de spanning tree só, uma área de OSPF por adjacência, tempos fora da conta.
import { M } from './base.js';
import { lerIp, escrever, contem, igual, mesmoIp, txtPrefixo, lerPrefixo, eui64, fim } from './ip.js';
import { lerConfig, novoAparelho } from './config.js';

const CUSTO_STP = { 100: 19, 1000: 4, 10000: 2 }; // IEEE 802.1D-1998, por velocidade em Mb/s
const portaDe = nome => { const m = nome.match(/^(.+)\.(\d+)$/); return m ? { porta: m[1], tag: +m[2] } : { porta: nome, tag: null }; };

export class Rede {
  // topo: { nos: {nome:{tipo, mac?}}, cabos: [['a:e1','b:e1',{mtu, vel}]] }; disp: aparelhos configurados
  constructor(topo, disp, { caidos = [] } = {}) {
    this.topo = topo; this.d = {}; this.avisos = []; this.conex = {}; this.sport = 40000;
    const nomes = Object.keys(topo.nos);
    nomes.forEach((n, i) => { this.d[n] = { ...novoAparelho(topo.nos[n].tipo), ...(disp[n] || {}), nome: n, mac: topo.nos[n].mac || `02:00:00:00:00:${(i + 16).toString(16)}` }; });
    this.cabos = topo.cabos.map(([a, b, o = {}], k) => { const [da, pa] = a.split(':'), [db, pb] = b.split(':'); return { k, a: { d: da, p: pa }, b: { d: db, p: pb }, mtu: o.mtu || 9216, vel: o.vel || 1000, caido: caidos.some(c => c === `${da}-${db}` || c === `${db}-${da}` || c === da || c === db) }; });
    this.pontas = {};
    for (const c of this.cabos) { this.pontas[`${c.a.d}:${c.a.p}`] = { c, eu: c.a, outro: c.b }; this.pontas[`${c.b.d}:${c.b.p}`] = { c, eu: c.b, outro: c.a }; }
    this.fora = new Set(caidos.filter(c => topo.nos[c]));
    this.arvore();
    this.enderecar();
    for (const n of nomes) if (this.d[n].tipo === 'router') this.conex[n] = [];
    this.ospf();
    this.tabelas = {};
  }

  portaSw(d, p) { return this.d[d].portas[p] || { modo: 'access', vlan: 1, nativa: 1 }; }
  viva(d, p) { const x = this.pontas[`${d}:${p}`]; return x && !x.c.caido && !this.portaSw(d, p).desligada && !(this.d[x.outro.d].tipo === 'switch' && this.portaSw(x.outro.d, x.outro.p).desligada) ? x : null; }

  // Spanning tree: raiz = menor (prioridade, MAC); cada switch fica com a porta de menor custo até ela; o resto bloqueia
  arvore() {
    const sw = Object.values(this.d).filter(x => x.tipo === 'switch' && !this.fora.has(x.nome)), id = x => [x.prioridade, x.mac];
    const menor = (a, b) => { for (let i = 0; i < a.length; i++) { if (a[i] === b[i]) continue; return a[i] < b[i]; } return false; };
    this.stp = { bloqueadas: new Set(), raiz: {}, portaRaiz: {}, custo: {} };
    const on = sw.filter(x => x.stp);
    const entre = this.cabos.filter(c => !c.caido && this.d[c.a.d].tipo === 'switch' && this.d[c.b.d].tipo === 'switch' && this.d[c.a.d].stp && this.d[c.b.d].stp && this.viva(c.a.d, c.a.p));
    const visao = Object.fromEntries(on.map(x => [x.nome, { raiz: id(x), custo: 0, via: null }]));
    const custoP = (d, p, c) => this.portaSw(d, p).custo ?? CUSTO_STP[c.vel] ?? 4;
    for (let volta = 0; volta <= on.length + 1; volta++) for (const c of entre) for (const [eu, ou] of [[c.a, c.b], [c.b, c.a]]) {
      const v = visao[ou.d], m = visao[eu.d];
      const cand = [...v.raiz, v.custo + custoP(eu.d, eu.p, c), ...id(this.d[ou.d]), String(ou.p).padStart(4, '0')];
      const meu = m.via ? m.via.chave : [...id(this.d[eu.d]), 0, 0, '', ''];
      const chMeu = m.via ? meu : [...id(this.d[eu.d]), 0, -1, '', ''];
      if (menor(cand, chMeu)) visao[eu.d] = { raiz: v.raiz, custo: cand[2], via: { porta: eu.p, chave: cand } };
    }
    for (const x of on) { const v = visao[x.nome]; this.stp.raiz[x.nome] = on.find(y => y.mac === v.raiz[1] && y.prioridade === v.raiz[0])?.nome; this.stp.portaRaiz[x.nome] = v.via?.porta || null; this.stp.custo[x.nome] = v.custo; }
    for (const c of entre) {
      const A = [visao[c.a.d].custo, ...id(this.d[c.a.d]), String(c.a.p).padStart(4, '0')], B = [visao[c.b.d].custo, ...id(this.d[c.b.d]), String(c.b.p).padStart(4, '0')];
      const des = menor(A, B) ? c.a : c.b, ou = des === c.a ? c.b : c.a;
      if (this.stp.portaRaiz[ou.d] !== ou.p) this.stp.bloqueadas.add(`${ou.d}:${ou.p}`);
    }
  }

  // Quem escuta um quadro que sai de (aparelho, interface)? Atravessa switches respeitando VLAN, etiqueta e portas bloqueadas.
  dominio(d, iface) {
    const { porta, tag } = portaDe(iface), ini = this.viva(d, porta), achados = [];
    let laco = false;
    if (!ini || this.fora.has(d)) return { achados, laco };
    const entrega = (dev, p, t, cam, mtu) => { for (const n of this.nomesIface(dev)) { const q = portaDe(n); if (q.porta === p && q.tag === t) achados.push({ d: dev, iface: n, cam: [...cam, dev], mtu }); } };
    const vlanEntrada = (s, p, t) => { const q = this.portaSw(s, p); if (q.modo === 'access') return t == null ? q.vlan : null; if (t == null) return q.nativa; return q.vlans.includes(t) && t !== q.nativa ? t : q.vlans.includes(t) ? t : null; };
    if (this.d[ini.outro.d].tipo !== 'switch') { entrega(ini.outro.d, ini.outro.p, tag, [d], ini.c.mtu); return { achados, laco }; }
    const v0 = vlanEntrada(ini.outro.d, ini.outro.p, tag);
    if (v0 == null || this.fora.has(ini.outro.d)) return { achados, laco };
    const vistos = new Set([`${ini.outro.d}|${v0}`]), fila = [{ s: ini.outro.d, v: v0, de: ini.outro.p, cam: [d, ini.outro.d], mtu: ini.c.mtu }];
    while (fila.length) {
      const { s, v, de, cam, mtu } = fila.shift();
      for (const c of this.cabos) for (const eu of [c.a, c.b]) {
        if (eu.d !== s || eu.p === de) continue;
        const x = this.viva(s, eu.p);
        if (!x || this.fora.has(x.outro.d) || this.stp.bloqueadas.has(`${s}:${eu.p}`) || this.stp.bloqueadas.has(`${x.outro.d}:${x.outro.p}`)) continue;
        const q = this.portaSw(s, eu.p);
        if (q.modo === 'access' ? q.vlan !== v : !(q.vlans.includes(v))) continue;
        const t = q.modo === 'access' || q.nativa === v ? null : v, m = Math.min(mtu, c.mtu);
        if (this.d[x.outro.d].tipo !== 'switch') { entrega(x.outro.d, x.outro.p, t, cam, m); continue; }
        const v2 = vlanEntrada(x.outro.d, x.outro.p, t);
        if (v2 == null) continue;
        const ch = `${x.outro.d}|${v2}`;
        if (vistos.has(ch)) { laco = true; continue; }
        vistos.add(ch); fila.push({ s: x.outro.d, v: v2, de: x.outro.p, cam: [...cam, x.outro.d], mtu: m });
      }
    }
    return { achados, laco };
  }
  tempestade() { // laço de camada 2 sem spanning tree: o broadcast nunca para
    return Object.values(this.d).filter(x => x.tipo !== 'switch').some(x => this.nomesIface(x.nome).some(i => this.dominio(x.nome, i).laco));
  }

  nomesIface(d) { const x = this.d[d]; if (x.tipo === 'switch') return []; if (x.tipo === 'router') return Object.keys(x.ifaces).filter(i => !x.ifaces[i].desligada); return Object.keys(this.pontas).filter(k => k.startsWith(`${d}:`)).map(k => k.split(':')[1]); }
  mtuIface(d, i) { const x = this.d[d]; return x.tipo === 'router' ? x.ifaces[i]?.mtu ?? 1500 : x.mtu; }

  enderecar() {
    this.l3 = {}; // d → [{ iface, ...prefixo }]
    for (const x of Object.values(this.d)) {
      if (x.tipo === 'router') this.l3[x.nome] = Object.values(x.ifaces).filter(i => !i.desligada).flatMap(i => i.enderecos.map(e => ({ iface: i.nome, ...e })));
      else this.l3[x.nome] = [];
    }
    const hosts = Object.values(this.d).filter(x => x.tipo === 'host');
    for (const h of hosts) { h.gw = [...h.gateways]; const i = this.nomesIface(h.nome)[0]; for (const e of h.enderecos) if (!e.modo) this.l3[h.nome].push({ iface: i, ...e }); }
    for (const h of hosts) for (const e of h.enderecos) {
      const i = this.nomesIface(h.nome)[0];
      if (!e.modo || !i) continue;
      const viz = this.dominio(h.nome, i).achados;
      if (e.modo === 'auto') { // SLAAC (RFC 4862): prefixo /64 anunciado + identificador da interface
        for (const v of viz) { const r = this.d[v.d]; if (r.tipo !== 'router' || !r.ifaces[v.iface].ra) continue; const p = r.ifaces[v.iface].enderecos.find(q => q.f === 6 && q.p === 64); if (!p) continue; const ip = { f: 6, n: p.n + eui64(h.mac) }; this.l3[h.nome].push({ iface: i, f: 6, n: p.n, p: 64, ip, limpo: false }); h.gw.push(p.ip); break; }
      } else {
        const oferta = this.dhcp(viz);
        if (oferta) { this.l3[h.nome].push({ iface: i, ...oferta.pref, porDhcp: true }); h.gw.push(oferta.gw); }
        else { const p = lerPrefixo('169.254.0.0/16'); this.l3[h.nome].push({ iface: i, ...p, ip: { f: 4, n: p.n + BigInt(parseInt(h.mac.slice(-2), 16) + 256) }, semDhcp: true }); }
      }
    }
  }
  dhcp(viz) {
    const da = (srv, rede) => { const pool = this.d[srv].dhcp.find(q => igual(q.rede, rede)); if (!pool) return null; pool.usados = pool.usados || 0; const ip = { f: 4, n: pool.de.n + BigInt(this[`dhcp_${srv}_${txtPrefixo(rede)}`] = (this[`dhcp_${srv}_${txtPrefixo(rede)}`] ?? -1) + 1) }; return ip.n > pool.ate.n ? null : { pref: { ...rede, ip }, gw: pool.gw }; };
    for (const v of viz) if (this.d[v.d].dhcp) { const r = this.l3[v.d][0]; const o = r && da(v.d, { f: 4, n: r.n, p: r.p }); if (o) return o; }
    for (const v of viz) if (this.d[v.d].tipo === 'router') for (const rl of this.d[v.d].relay) {
      if (rl.iface !== v.iface) continue;
      const eu = this.l3[v.d].find(q => q.iface === v.iface && q.f === 4), srv = Object.keys(this.d).find(n => this.d[n].dhcp && this.l3[n].some(q => mesmoIp(q.ip, rl.para)));
      if (eu && srv) { const o = da(srv, { f: 4, n: eu.n, p: eu.p }); if (o) return o; } // o relé diz de qual rede veio o pedido (giaddr)
    }
    return null;
  }

  // ---------- OSPF: vizinhanças e menor custo ----------
  vizinhosOspf(d) {
    const x = this.d[d], l = [];
    if (x.tipo !== 'router') return l;
    for (const [i, o] of Object.entries(x.ospf)) {
      if (!x.ifaces[i] || x.ifaces[i].desligada) continue;
      for (const v of this.dominio(d, i).achados) {
        const y = this.d[v.d], o2 = y.tipo === 'router' && y.ospf[v.iface];
        if (!o2) continue;
        const a = this.l3[d].filter(q => q.iface === i), b = this.l3[v.d].filter(q => q.iface === v.iface);
        const par = a.map(p => [p, b.find(q => q.f === p.f && q.n === p.n && q.p === p.p)]).find(q => q[1]);
        const mtuDif = this.mtuIface(d, i) !== this.mtuIface(v.d, v.iface), motivo = o.passiva || o2.passiva ? M('interface passiva não forma vizinhança', 'a passive interface forms no adjacency') : !par ? M('os dois lados não estão na mesma sub-rede', 'the two sides are not on the same subnet') : o.area !== o2.area ? M(`área diferente (${o.area} e ${o2.area})`, `different area (${o.area} and ${o2.area})`) : o.hello !== o2.hello ? M(`intervalo de hello diferente (${o.hello} s e ${o2.hello} s)`, `different hello interval (${o.hello} s and ${o2.hello} s)`) : mtuDif ? M(`MTU diferente (${this.mtuIface(d, i)} e ${this.mtuIface(v.d, v.iface)}): a troca do mapa trava`, `different MTU (${this.mtuIface(d, i)} and ${this.mtuIface(v.d, v.iface)}): the map exchange gets stuck`) : null;
        l.push({ d: v.d, iface: i, custo: o.custo, via: par?.[1].ip, estado: !motivo ? 'full' : par && mtuDif && o.area === o2.area && o.hello === o2.hello && !o.passiva && !o2.passiva ? 'exstart' : 'down', motivo });
      }
    }
    return l;
  }
  ospf() {
    this.rotasOspf = {};
    const R = Object.values(this.d).filter(x => x.tipo === 'router' && Object.keys(x.ospf).length && !this.fora.has(x.nome)).map(x => x.nome);
    const viz = Object.fromEntries(R.map(r => [r, this.vizinhosOspf(r).filter(v => v.estado === 'full')]));
    this.viz = viz;
    for (const r of R) {
      const dist = { [r]: 0 }, saltos = { [r]: [] }, aberto = new Set(R);
      while (aberto.size) {
        let u = null;
        for (const n of aberto) if (dist[n] != null && (u == null || dist[n] < dist[u])) u = n;
        if (u == null) break;
        aberto.delete(u);
        for (const v of viz[u]) {
          const c = dist[u] + v.custo, pri = u === r ? [{ via: v.via, iface: v.iface }] : saltos[u];
          if (dist[v.d] == null || c < dist[v.d]) { dist[v.d] = c; saltos[v.d] = [...pri]; }
          else if (c === dist[v.d]) for (const s of pri) if (!saltos[v.d].some(q => mesmoIp(q.via, s.via))) saltos[v.d].push(s);
        }
      }
      const rotas = {};
      for (const n of R) if (n !== r && dist[n] != null) for (const q of this.l3[n]) {
        const o = this.d[n].ospf[q.iface]; if (!o) continue;
        const k = txtPrefixo(q), c = dist[n] + o.custo;
        if (!rotas[k] || c < rotas[k].custo) rotas[k] = { p: { f: q.f, n: q.n, p: q.p }, custo: c, saltos: [...saltos[n]] };
        else if (c === rotas[k].custo) for (const s of saltos[n]) if (!rotas[k].saltos.some(z => mesmoIp(z.via, s.via))) rotas[k].saltos.push(s);
      }
      this.rotasOspf[r] = Object.values(rotas);
    }
  }

  // ---------- tabela de rotas: prefixo mais longo; no empate, a origem mais confiável (conectada, estática, OSPF) ----------
  tabela(d) {
    if (this.tabelas[d]) return this.tabelas[d];
    const x = this.d[d], t = [];
    for (const q of this.l3[d]) if (this.viva(d, portaDe(q.iface).porta)) t.push({ p: { f: q.f, n: q.n, p: q.p }, origem: 'connected', dist: 0, custo: 0, saltos: [{ iface: q.iface, via: null }] });
    const ligada = via => this.l3[d].find(q => contem(q, via) && this.viva(d, portaDe(q.iface).porta));
    if (x.tipo === 'host') for (const g of x.gw) { const l = ligada(g); if (l) t.push({ p: lerPrefixo(g.f === 4 ? '0.0.0.0/0' : '::/0'), origem: 'static', dist: 1, custo: 0, saltos: [{ iface: l.iface, via: g }] }); }
    else {
      for (const r of x.rotas) { if (r.buraco) { t.push({ p: r.p, origem: 'static', dist: 1, custo: 0, buraco: true, saltos: [], n: r.n }); continue; } const l = ligada(r.via); if (l) t.push({ p: r.p, origem: 'static', dist: Math.max(1, r.metrica), custo: 0, saltos: [{ iface: l.iface, via: r.via }], n: r.n }); }
      for (const r of this.rotasOspf[d] || []) t.push({ p: r.p, origem: 'ospf', dist: 110, custo: r.custo, saltos: r.saltos });
    }
    const melhores = [];
    for (const r of t) { const i = melhores.findIndex(m => igual(m.p, r.p)); if (i < 0) melhores.push(r); else if (r.dist < melhores[i].dist || (r.dist === melhores[i].dist && r.custo < melhores[i].custo)) melhores[i] = r; else if (r.origem === 'static' && r.dist === melhores[i].dist && !r.buraco && !melhores[i].buraco) melhores[i] = { ...melhores[i], saltos: [...melhores[i].saltos, ...r.saltos] }; }
    return (this.tabelas[d] = melhores.sort((a, b) => a.p.f - b.p.f || b.p.p - a.p.p || (a.p.n < b.p.n ? -1 : 1)));
  }
  rotaPara(d, ip) { return this.tabela(d).find(r => contem(r.p, ip)) || null; }
  dono(ip) { return Object.keys(this.l3).filter(d => this.l3[d].some(q => mesmoIp(q.ip, ip))); }
  tem(d, ip) { return this.l3[d].some(q => mesmoIp(q.ip, ip)); }

  // ---------- firewall e NAT ----------
  estado(d, p) {
    const c = this.conex[d];
    if (p.erroDe) { const q = p.erroDe; return c.some(e => (casa(e.ida, q) || casa(e.volta, q) || casa(e.ida, vira(q)) || casa(e.volta, vira(q)))) ? 'related' : 'invalid'; }
    if (c.some(e => casa(e.ida, p) || casa(e.volta, p))) return 'established';
    if (p.proto === 'tcp' && p.flags !== 'S') return 'invalid';
    return 'new';
  }
  filtro(d, p, est, dentroI, foraI, regras = this.d[d].regras) {
    const x = this.d[d];
    for (const r of regras) {
      if (r.proto && r.proto !== p.proto) continue;
      if (r.estado && !r.estado.includes(est)) continue;
      if (r.in && r.in !== dentroI) continue;
      if (r.out && r.out !== foraI) continue;
      if (r.from && !contem(r.from, p.src)) continue;
      if (r.to && !contem(r.to, p.dst)) continue;
      if (r.portas && !r.portas.some(([a, b]) => p.dport >= a && p.dport <= b)) continue;
      return { acao: r.acao, regra: r };
    }
    return { acao: x.padrao, regra: null };
  }

  // Leva um pacote até o fim: { chegou, p, passos, motivo, onde }
  levar(origem, pacote) {
    let p = { ttl: 64, len: 60, df: true, ...pacote }, d = origem, entrou = null;
    const passos = [{ d }], cam = [d];
    const fim_ = (motivo, extra = {}) => ({ chegou: false, motivo, onde: d, p, passos, cam, ...extra });
    if (this.fora.has(d)) return fim_('desligado');
    for (let k = 0; k < 40; k++) {
      const x = this.d[d], rot = x.tipo === 'router', local = k === 0;
      let ent = null, novo = false, lado = null, est = null;
      if (rot && !local) {
        est = this.estado(d, p);
        ent = this.conex[d].find(e => casa(e.ida, p)); lado = ent ? 'ida' : null;
        if (!ent) { ent = this.conex[d].find(e => casa(e.volta, p)); if (ent) lado = 'volta'; }
        if (ent) { if (lado === 'ida') { if (ent.dnat) p = { ...p, dst: ent.dnat.ip, dport: ent.dnat.porta }; } else { if (ent.snat) p = { ...p, dst: ent.ida.src, dport: ent.ida.sport }; } }
        else if (p.erroDe) { const e = this.conex[d].find(q => q.snat && casa(q.volta, vira(p.erroDe))); if (e) p = { ...p, dst: e.ida.src, erroDe: { ...p.erroDe, src: e.ida.src, sport: e.ida.sport } }; }
        else if (est === 'new') {
          novo = true; ent = { ida: tupla(p), volta: null, dnat: null, snat: null };
          const r = this.tem(d, p.dst) && x.nat.find(q => q.tipo === 'entrada' && q.proto === p.proto && q.porta === p.dport);
          if (r) { ent.dnat = { ip: r.ip, porta: r.pd }; p = { ...p, dst: r.ip, dport: r.pd }; }
        }
      }
      if (this.tem(d, p.dst)) return { chegou: true, onde: d, p, passos, cam };
      if (!rot && !local) return fim_('nao-e-meu');
      if (rot && !local && --p.ttl <= 0) return fim_('ttl');
      const r = this.rotaPara(d, p.dst);
      if (!r) return fim_('sem-rota');
      if (r.buraco) return fim_('buraco', { rota: r });
      const s = r.saltos[r.saltos.length > 1 ? hash(p) % r.saltos.length : 0], alvo = s.via || p.dst;
      if (rot && !local) {
        const f = this.filtro(d, p, est, entrou, s.iface);
        passos[passos.length - 1].regra = f.regra; passos[passos.length - 1].estado = est;
        if (f.acao !== 'accept') return fim_(f.acao === 'reject' ? 'rejeitado' : 'barrado', { regra: f.regra, estado: est });
      }
      if (rot && local && p.erroDe) { // aviso ICMP que o próprio roteador gera: só as regras de saída (“out”, sem “in”) o alcançam
        const f = this.filtro(d, p, 'related', null, s.iface, x.regras.filter(q => q.out && !q.in));
        if (f.regra && f.acao !== 'accept') return fim_('barrado', { regra: f.regra, estado: 'related' });
      }
      if (rot && !local && ent) {
        if (novo) {
          const m = x.nat.find(q => q.tipo === 'saida' && q.out === s.iface && (!q.from || contem(q.from, p.src)) && (!q.to || contem(q.to, p.dst)));
          if (m) { const e = this.l3[d].find(q => q.iface === s.iface && q.f === p.src.f); if (e) { let porta = p.sport; while (this.conex[d].some(q => q.volta.dport === porta && mesmoIp(q.volta.dst, e.ip))) porta = 20000 + ((porta * 7 + 13) % 40000); ent.snat = { ip: e.ip, porta }; } }
          ent.volta = { proto: p.proto, src: p.dst, sport: p.dport, dst: ent.snat?.ip || p.src, dport: ent.snat?.porta ?? p.sport };
          this.conex[d].push(ent);
        }
        if (lado !== 'volta' && ent.snat) p = { ...p, src: ent.snat.ip, sport: ent.snat.porta };
        if (lado === 'volta' && ent.dnat) p = { ...p, src: ent.ida.dst, sport: ent.ida.dport };
        if (p.flags && p.flags.includes('S')) for (const i of [entrou, s.iface]) if (x.clamp[i]) p = { ...p, mss: Math.min(p.mss, x.clamp[i]) };
      }
      const dom = this.dominio(d, s.iface), quem = dom.achados.filter(a => !this.fora.has(a.d) && this.l3[a.d].some(q => q.iface === a.iface && mesmoIp(q.ip, alvo)));
      if (dom.laco) return fim_('tempestade');
      if (!quem.length) return fim_('sem-arp', { alvo });
      const mtu = Math.min(this.mtuIface(d, s.iface), quem[0].mtu);
      if (p.len > mtu) {
        if (p.len <= this.mtuIface(d, s.iface)) return fim_('grande', { mtu, enlace: [d, quem[0].d], calado: true }); // o roteador acha que cabe: some no enlace, sem aviso
        if (p.df || p.src.f === 6) return fim_('grande', { mtu, enlace: [d, quem[0].d], pLocal: local });
        passos[passos.length - 1].fragmentou = true;
      }
      passos[passos.length - 1].rota = r; passos[passos.length - 1].salto = s;
      cam.push(...quem[0].cam.slice(1));
      if (quem.length > 1) passos[passos.length - 1].duplicado = quem.map(q => q.d);
      d = quem[0].d; entrou = quem[0].iface; passos.push({ d, iface: entrou });
    }
    return fim_('laco');
  }

  origemIp(d, dst) { const r = this.rotaPara(d, dst); if (!r || !r.saltos.length) return null; return this.l3[d].find(q => q.iface === r.saltos[0].iface && q.f === dst.f && !q.semDhcp)?.ip || null; }

  ping(de, ipTxt, { len = 84 } = {}) {
    const dst = typeof ipTxt === 'string' ? lerIp(ipTxt) : ipTxt, src = this.origemIp(de, dst);
    if (!src) return { ok: false, motivo: this.rotaPara(de, dst) ? 'sem-endereco' : 'sem-rota', onde: de, cam: [de], passos: [{ d: de }] };
    const proto = dst.f === 4 ? 'icmp' : 'icmpv6', q = { proto, src, dst, sport: this.sport++ % 60000, dport: 8, len };
    const ida = this.levar(de, q);
    if (!ida.chegou) return { ...ida, ok: false };
    const volta = this.levar(ida.onde, { ...vira(ida.p), len });
    return volta.chegou && volta.onde === de ? { ok: true, onde: ida.onde, cam: ida.cam, passos: ida.passos, volta } : { ...volta, ok: false, naVolta: true, camIda: ida.cam };
  }

  // Abre uma conexão de verdade: SYN, SYN-ACK, ACK e um download com segmentos cheios
  conectar(de, ipTxt, { proto = 'tcp', porta = 443, baixar = true } = {}) {
    const dst = typeof ipTxt === 'string' ? lerIp(ipTxt) : ipTxt, src = this.origemIp(de, dst);
    if (!src) return { ok: false, motivo: this.rotaPara(de, dst) ? 'sem-endereco' : 'sem-rota', onde: de, cam: [de], passos: [{ d: de }] };
    const cab = dst.f === 4 ? 40 : 60, sport = 32768 + (this.sport++ % 28000);
    const p0 = { proto, src, dst, sport, dport: porta, flags: proto === 'tcp' ? 'S' : undefined, len: cab + 20, mss: this.d[de].mtu - cab };
    const ida = this.levar(de, p0);
    if (!ida.chegou) return { ...ida, ok: false };
    const srv = ida.onde, base = { servidor: srv, visto: ida.p.src, cam: ida.cam, passos: ida.passos };
    if (this.d[srv].tipo === 'router' || !this.d[srv].servicos.some(s => s.proto === proto && s.porta === ida.p.dport)) return { ...base, ok: false, motivo: 'recusada', onde: srv };
    const volta = this.levar(srv, { ...vira(ida.p), flags: proto === 'tcp' ? 'SA' : undefined, len: cab + 20, mss: Math.min(this.mtuSaida(srv, ida.p.src) - cab, 65535) });
    if (!volta.chegou || volta.onde !== de) return { ...volta, ...base, ok: false, naVolta: true, onde: volta.onde, camVolta: volta.cam, motivo: volta.chegou ? 'trocado' : volta.motivo };
    if (!mesmoIp(volta.p.src, dst) || volta.p.sport !== porta) return { ...base, ok: false, naVolta: true, motivo: 'trocado', onde: de, recebeu: volta.p.src, camVolta: volta.cam };
    if (proto === 'udp') return { ...base, ok: true, camVolta: volta.cam };
    const ack = this.levar(de, { ...p0, flags: 'A', len: cab });
    if (!ack.chegou) return { ...ack, ...base, ok: false, motivo: ack.motivo };
    if (!baixar) return { ...base, ok: true, camVolta: volta.cam };
    // dados do servidor para o cliente, com "não fragmentar" ligado; se não couber, depende do aviso ICMP voltar
    let mss = Math.min(volta.p.mss, this.mtuSaida(srv, ida.p.src) - cab, ida.p.mss), ajustes = 0;
    for (let k = 0; k < 6; k++) {
      const seg = this.levar(srv, { ...vira(ida.p), flags: 'A', len: mss + cab });
      if (seg.chegou) return { ...base, ok: true, mss, ajustes, camVolta: seg.cam };
      if (seg.motivo !== 'grande') return { ...seg, ...base, ok: false, naVolta: true, motivo: seg.motivo, onde: seg.onde };
      if (seg.calado) return { ...base, ok: false, naVolta: true, motivo: 'calado', onde: seg.onde, mtu: seg.mtu, mss };
      if (!seg.pLocal) {
        const eu = this.l3[seg.onde].find(q => q.f === dst.f);
        const aviso = this.levar(seg.onde, { proto: dst.f === 4 ? 'icmp' : 'icmpv6', src: eu.ip, dst: seg.p.src, sport: 3, dport: 4, len: 68, erroDe: tupla(seg.p) });
        if (!aviso.chegou || aviso.onde !== srv) return { ...base, ok: false, naVolta: true, motivo: 'mudo', onde: seg.onde, mtu: seg.mtu, mss, avisoParou: aviso.onde, regraAviso: aviso.regra };
      }
      mss = seg.mtu - cab; ajustes++;
    }
    return { ...base, ok: false, motivo: 'mudo' };
  }
  mtuSaida(d, dst) { const r = this.rotaPara(d, dst); return r?.saltos[0] ? this.mtuIface(d, r.saltos[0].iface) : 1500; }

  traceroute(de, ipTxt, max = 12) {
    const dst = typeof ipTxt === 'string' ? lerIp(ipTxt) : ipTxt, src = this.origemIp(de, dst), l = [];
    if (!src) return { saltos: l, ok: false };
    for (let t = 1; t <= max; t++) {
      const r = this.levar(de, { proto: 'udp', src, dst, sport: 50000 + t, dport: 33434 + t, ttl: t, len: 60 });
      if (r.chegou) { l.push({ d: r.onde, ip: dst }); return { saltos: l, ok: true }; }
      if (r.motivo === 'ttl') { const pas = r.passos[r.passos.length - 1], q = this.l3[r.onde].find(z => z.iface === pas.iface && z.f === dst.f); l.push({ d: r.onde, ip: q?.ip }); }
      else { l.push({ d: r.onde, mudo: true, motivo: r.motivo }); return { saltos: l, ok: false, motivo: r.motivo }; }
    }
    return { saltos: l, ok: false, motivo: 'laco' };
  }
}
const tupla = p => ({ proto: p.proto, src: p.src, sport: p.sport, dst: p.dst, dport: p.dport });
const casa = (t, p) => t && t.proto === p.proto && mesmoIp(t.src, p.src) && mesmoIp(t.dst, p.dst) && (t.proto.startsWith('icmp') ? !p.erroDe && (t.sport === p.sport || t.dport === p.dport) : t.sport === p.sport && t.dport === p.dport);
const vira = p => ({ proto: p.proto, src: p.dst, sport: p.dport, dst: p.src, dport: p.sport });
const hash = p => Number((p.src.n ^ (p.dst.n * 31n)) % 9973n) + p.sport * 7 + p.dport * 13;

// Por que não chegou, em palavras
export function explicar(r, rede) {
  const d = r.onde, ip = x => (x ? escrever(x) : '?'), v = r.naVolta ? M('Na volta, ', 'On the way back, ') : M('', '');
  const f = (pt, en) => { const c = s => s.charAt(0).toUpperCase() + s.slice(1); return M(c(v.pt + pt), c(v.en + en)); };
  switch (r.motivo) {
    case 'sem-rota': return f(`**${d}** não tem rota para esse destino e joga o pacote fora.`, `**${d}** has no route to that destination and throws the packet away.`);
    case 'buraco': return f(`em **${d}** a rota escolhida é ${txtPrefixo(r.rota.p)} blackhole: o pacote some ali.`, `on **${d}** the chosen route is ${txtPrefixo(r.rota.p)} blackhole: the packet vanishes there.`);
    case 'sem-arp': return f(`**${d}** perguntou na rede local quem tem ${ip(r.alvo)} e ninguém respondeu.`, `**${d}** asked the local network who has ${ip(r.alvo)} and nobody answered.`);
    case 'laco': return f(`o pacote ficou dando voltas entre roteadores até o TTL acabar em **${d}**.`, `the packet looped between routers until its TTL ran out at **${d}**.`);
    case 'ttl': return f(`o TTL acabou em **${d}**.`, `the TTL ran out at **${d}**.`);
    case 'barrado': case 'rejeitado': return f(`o firewall de **${d}** barrou ${r.regra ? `na regra “${r.regra.txt}”` : 'no padrão (nenhuma regra aceitou)'}${r.estado ? `; para ele o pacote era “${r.estado}”` : ''}.`, `the firewall on **${d}** blocked it ${r.regra ? `at the rule “${r.regra.txt}”` : 'by default (no rule accepted it)'}${r.estado ? `; to it, the packet was “${r.estado}”` : ''}.`);
    case 'recusada': return f(`o pacote chegou a **${d}**, mas nada escuta nessa porta: a resposta foi RST (conexão recusada).`, `the packet reached **${d}**, but nothing listens on that port: the answer was RST (connection refused).`);
    case 'trocado': return f(`a resposta chegou com outro endereço de origem${r.recebeu ? ` (${ip(r.recebeu)})` : ''}. Quem perguntou não reconhece a conversa e descarta.`, `the answer arrived with a different source address${r.recebeu ? ` (${ip(r.recebeu)})` : ''}. The asker does not recognise the conversation and drops it.`);
    case 'mudo': return f(`a conexão abre, mas os segmentos cheios não cabem depois de **${d}**${r.mtu ? ` (MTU ${r.mtu})` : ''}, e o aviso ICMP não chega a quem envia${r.avisoParou ? `: parou em **${r.avisoParou}**${r.regraAviso ? `, na regra “${r.regraAviso.txt}”` : ''}` : ''}. O download trava.`, `the connection opens, but full segments do not fit past **${d}**${r.mtu ? ` (MTU ${r.mtu})` : ''}, and the ICMP notice never reaches the sender${r.avisoParou ? `: it stopped at **${r.avisoParou}**${r.regraAviso ? `, on the rule “${r.regraAviso.txt}”` : ''}` : ''}. The download hangs.`);
    case 'calado': return f(`a conexão abre, mas os segmentos cheios somem depois de **${d}**: o enlace só leva ${r.mtu} bytes e a interface dele acredita que cabe mais. Ninguém gera aviso.`, `the connection opens, but full segments vanish past **${d}**: the link only carries ${r.mtu} bytes and its interface believes more will fit. Nobody sends a notice.`);
    case 'grande': return f(`o pacote é maior que a MTU (${r.mtu}) na saída de **${d}**.`, `the packet is larger than the MTU (${r.mtu}) leaving **${d}**.`);
    case 'tempestade': return f(`há um laço entre switches sem spanning tree: cada broadcast se multiplica e a rede local para.`, `there is a loop between switches without spanning tree: every broadcast multiplies and the local network stops.`);
    case 'sem-endereco': return f(`**${d}** não tem um endereço dessa família que sirva para sair.`, `**${d}** has no usable address of that family to send from.`);
    case 'nao-e-meu': return f(`o pacote foi parar em **${d}**, que não é o destino nem um roteador.`, `the packet ended up at **${d}**, which is neither the destination nor a router.`);
    case 'desligado': return f(`**${d}** está desligado.`, `**${d}** is powered off.`);
    default: return f('o pacote não chegou.', 'the packet did not arrive.');
  }
}

// Monta a rede a partir do texto do aluno mais a parte fixa da cena
export function montar(cena, texto, op = {}) {
  const tipos = Object.fromEntries(Object.entries(cena.nos).map(([n, x]) => [n, x.tipo]));
  const base = lerConfig(cena.fixo || '', tipos).disp;
  const { disp, erros } = lerConfig(texto, tipos, cena.meus || null, base);
  for (const [n, t] of Object.entries(tipos)) if (['host', 'router', 'switch'].includes(t)) disp[n] ||= novoAparelho(t); // aparelho sem nenhuma linha existe, só não faz nada
  if (cena.erros) erros.push(...cena.erros(disp));
  for (const [n, a] of Object.entries(disp)) if (a.tipo === 'router') for (const i of [...Object.keys(a.ifaces), ...Object.keys(a.ospf)]) {
    const p = i.replace(/\.\d+$/, '');
    if (!cena.cabos.some(([x, y]) => x === `${n}:${p}` || y === `${n}:${p}`) && !erros.length) erros.push({ linha: null, msg: M(`${n} não tem uma interface ${p} ligada a um cabo.`, `${n} has no interface ${p} connected to a cable.`) });
  }
  return { erros, disp, rede: erros.length ? null : new Rede(cena, disp, op), com: o => new Rede(cena, disp, o) };
}
export { lerIp, escrever, lerPrefixo, txtPrefixo, fim, mesmoIp };
