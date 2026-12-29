// BGP entre sistemas autônomos: cada AS recebe anúncios, escolhe o melhor caminho e repassa conforme a relação comercial.
// Ordem de escolha: prefixo mais longo, preferência local, caminho de AS mais curto e, no empate, o menor número de AS vizinho.
// Os outros AS seguem a política usual: cliente antes de parceiro antes de provedor (local-pref 300/200/100), e só repassam
// a parceiros e provedores o que é deles ou de clientes.
import { linhas, erro, desconhecido, num, M } from './base.js';
import { lerPrefixo, txtPrefixo, dentro, contem, igual, lerIp } from './ip.js';

const PREF = { cliente: 300, parceiro: 200, provedor: 100 };
export function lerBgp(texto, eu, vizinhos) {
  const c = { redes: [], viz: Object.fromEntries(vizinhos.map(v => [v, { pref: null, prepend: 0, exporta: 'all', recusaInvalido: false, soRedes: null }])), roas: [] }, erros = [];
  for (const l of linhas(texto)) {
    const [k, a, b, d] = l.p;
    if (k === 'network') { const p = lerPrefixo(a); if (!p || !p.limpo) erros.push(erro(l.n, 'o formato é: network 203.0.113.0/24, no endereço da rede', 'the format is: network 203.0.113.0/24, on the network address')); else if (p.p > 24 && p.f === 4) erros.push(erro(l.n, 'a internet costuma descartar anúncios IPv4 mais longos que /24.', 'the internet usually drops IPv4 announcements longer than /24.')); else c.redes.push(p); }
    else if (k === 'neighbor') {
      const v = c.viz[a];
      if (!v) { erros.push(erro(l.n, `“${a ?? ''}” não é seu vizinho. Os seus são: ${vizinhos.join(', ')}.`, `“${a ?? ''}” is not your neighbour. Yours are: ${vizinhos.join(', ')}.`)); continue; }
      if (b === 'local-preference' && num(d, 0, 1000) != null) v.pref = +d;
      else if (b === 'prepend' && num(d, 1, 10)) v.prepend = +d;
      else if (b === 'export' && ['own', 'all', 'none'].includes(d)) v.exporta = d;
      else if (b === 'announce' && lerPrefixo(d)?.limpo) (v.soRedes ||= []).push(lerPrefixo(d));
      else if (b === 'reject-rpki-invalid') v.recusaInvalido = true;
      else erros.push(erro(l.n, 'para um vizinho valem: local-preference (0 a 1000), prepend (1 a 10), export own|all|none, announce BLOCO e reject-rpki-invalid.', 'for a neighbour, these work: local-preference (0 to 1000), prepend (1 to 10), export own|all|none, announce BLOCK and reject-rpki-invalid.'));
    } else if (k === 'roa') { // roa 203.0.113.0/24 max 24 origin 64500
      const p = lerPrefixo(a), mx = num(d, 0, 32), og = l.p[4] === 'origin' ? num(l.p[5], 1, 4294967295) : null;
      if (!p || b !== 'max' || mx == null || !og) erros.push(erro(l.n, 'o formato é: roa 203.0.113.0/24 max 24 origin 64500', 'the format is: roa 203.0.113.0/24 max 24 origin 64500'));
      else if (mx < p.p) erros.push(erro(l.n, 'o tamanho máximo não pode ser menor que o do próprio bloco.', 'the maximum length cannot be shorter than the block itself.'));
      else c.roas.push({ p, max: mx, asn: og });
    } else erros.push(desconhecido(l, ['network', 'neighbor', 'roa']));
  }
  for (const [v, q] of Object.entries(c.viz)) for (const p of q.soRedes || []) if (!erros.length && !c.redes.some(x => igual(x, p))) erros.push(erro(null, `“neighbor ${v} announce ${txtPrefixo(p)}” não anuncia nada: falta a linha “network ${txtPrefixo(p)}”.`, `“neighbor ${v} announce ${txtPrefixo(p)}” announces nothing: the line “network ${txtPrefixo(p)}” is missing.`));
  return { c, erros };
}
// Validação de origem (RFC 6811): valid, invalid ou notfound
export function validar(roas, p, origem) {
  const cobre = roas.filter(r => dentro(p, r.p));
  if (!cobre.length) return 'notfound';
  return cobre.some(r => r.asn === origem && p.p <= r.max) ? 'valid' : 'invalid';
}

// mundo: { as: {nome:{asn, redes:[], valida?:bool}}, lig: [[a, b, 'cliente'|'parceiro']] } (a é cliente de b, ou os dois são parceiros)
export function propagar(mundo, eu, cfg, { caidos = [], roas = [], extras = [] } = {}) {
  const nomes = Object.keys(mundo.as), viz = Object.fromEntries(nomes.map(n => [n, []]));
  for (const [a, b, r] of mundo.lig) { if (caidos.includes(`${a}-${b}`) || caidos.includes(`${b}-${a}`)) continue; viz[a].push({ n: b, rel: r === 'cliente' ? 'provedor' : 'parceiro' }); viz[b].push({ n: a, rel: r === 'cliente' ? 'cliente' : 'parceiro' }); }
  const R = [...(cfg?.roas || []), ...roas], asn = n => mundo.as[n].asn;
  const origina = [];
  for (const n of nomes) for (const p of n === eu ? cfg.redes : (mundo.as[n].redes || []).map(lerPrefixo)) origina.push({ n, p });
  for (const x of extras) origina.push({ n: x.de, p: lerPrefixo(x.p) });
  const prefs = [...new Set(origina.map(o => txtPrefixo(o.p)))], tab = Object.fromEntries(nomes.map(n => [n, {}]));
  for (const k of prefs) {
    const p = lerPrefixo(k);
    for (const o of origina) if (txtPrefixo(o.p) === k) tab[o.n][k] = { p, via: null, cam: [], rel: 'proprio', lp: 1000 };
    for (let volta = 0; volta < nomes.length * 2 + 2; volta++) {
      let mudou = false;
      for (const n of nomes) {
        if (tab[n][k]?.rel === 'proprio') continue;
        let melhor = null;
        for (const v of viz[n]) {
          const r = tab[v.n][k];
          if (!r || r.cam.includes(asn(n)) || r.via === n) continue;
          const relDele = v.rel === 'provedor' ? 'cliente' : v.rel === 'cliente' ? 'provedor' : 'parceiro'; // o que eu sou para o vizinho
          let pre = 0;
          if (v.n === eu) { const q = cfg.viz[n]; if (q.exporta === 'none') continue; if (q.exporta === 'own' && r.rel !== 'proprio') continue; if (q.soRedes && !q.soRedes.some(z => txtPrefixo(z) === k)) continue; pre = q.prepend; }
          else if (relDele !== 'cliente' && !['proprio', 'cliente'].includes(r.rel)) continue;
          const cam = [...Array(1 + pre).fill(asn(v.n)), ...r.cam], origem = cam[cam.length - 1];
          const inval = validar(R, p, origem) === 'invalid';
          if (n === eu ? cfg.viz[v.n].recusaInvalido && inval : mundo.as[n].valida && inval) continue;
          const lp = n === eu ? cfg.viz[v.n].pref ?? 100 : PREF[v.rel];
          const c = { p, via: v.n, cam, rel: v.rel, lp };
          if (!melhor || lp > melhor.lp || (lp === melhor.lp && (cam.length < melhor.cam.length || (cam.length === melhor.cam.length && asn(v.n) < asn(melhor.via))))) melhor = c;
        }
        const antes = tab[n][k];
        if (JSON.stringify(melhor && [melhor.via, melhor.cam, melhor.lp]) !== JSON.stringify(antes ? [antes.via, antes.cam, antes.lp] : null)) { if (melhor) tab[n][k] = melhor; else delete tab[n][k]; mudou = true; }
      }
      if (!mudou) break;
    }
  }
  const rota = (n, ip) => Object.values(tab[n]).filter(r => contem(r.p, ip)).sort((a, b) => b.p.p - a.p.p)[0] || null;
  // Por onde passa o tráfego de um AS até um endereço
  const caminho = (de, ipTxt) => { const ip = lerIp(ipTxt), cam = [de]; let n = de; for (let i = 0; i < 20; i++) { const r = rota(n, ip); if (!r) return { ok: false, cam }; if (r.rel === 'proprio') return { ok: true, cam, fim: n }; n = r.via; cam.push(n); if (cam.indexOf(n) < cam.length - 1) return { ok: false, cam, laco: true }; } return { ok: false, cam }; };
  return { tab, rota, caminho };
}
export const caidoTxt = c => M(`com o enlace ${c} fora do ar`, `with the ${c} link down`);
