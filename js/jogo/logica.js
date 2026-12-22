// Tern.net: regras puras (sem tela), testadas no Node em testes/logica.test.mjs.
// Grafos do arquipélago (conectividade, pontos únicos de falha, menor custo), endereços IPv4 e sub-redes,
// tempo de transferência, fila de um porto, conferência de números, calibração das previsões e níveis.

// ---------- sorteio reproduzível (mulberry32) ----------
export function rng(semente = 1) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- números ----------
export function fmt(x, casas = 1, lang = 'pt') {
  if (x == null || Number.isNaN(x)) return '—';
  const s = (Math.round(x * 10 ** casas) / 10 ** casas).toFixed(casas).replace(/\.0+$|(\.\d*?)0+$/, '$1');
  return lang === 'en' ? s : s.replace('.', ',');
}
export function lerNumero(txt) {
  const s = String(txt ?? '').trim().replace(/\s/g, '').replace(',', '.');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  return Number(s);
}
export const valorEsperado = resp => (resp.valor != null ? resp.valor : NaN);
export function conferirNumero(txt, resp) {
  const x = lerNumero(txt);
  if (x == null) return { ok: false, motivo: 'invalido' };
  const alvo = valorEsperado(resp);
  const tol = resp.tol ?? 0.05;
  if (Math.abs(x - alvo) <= tol + 1e-9) return { ok: true, x, alvo };
  const erro = (resp.erros || []).find(e => Math.abs(x - e.valor) <= (e.tol ?? tol) + 1e-9);
  return { ok: false, motivo: erro ? 'conhecido' : 'longe', erro, x, alvo };
}

// ---------- grafos ----------
// nos: lista de ids; enlaces: [{ a, b, custo? }] (só os que estão no ar)
export const chaveEnlace = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
function vizinhos(nos, enlaces) {
  const v = Object.fromEntries(nos.map(n => [n, []]));
  for (const e of enlaces) { v[e.a]?.push(e.b); v[e.b]?.push(e.a); }
  return v;
}
export function alcancaveis(de, nos, enlaces) {
  const v = vizinhos(nos, enlaces), vistos = new Set([de]), fila = [de];
  while (fila.length) for (const x of v[fila.shift()] || []) if (!vistos.has(x)) { vistos.add(x); fila.push(x); }
  return vistos;
}
export const conectados = (nos, enlaces) => !nos.length || alcancaveis(nos[0], nos, enlaces).size === nos.length;
// Enlaces cuja queda separa a rede (pontos únicos de falha). Força bruta: as redes do jogo são pequenas.
export function pontosUnicos(nos, enlaces) {
  if (!conectados(nos, enlaces)) return [];
  return enlaces.filter(e => !conectados(nos, enlaces.filter(x => x !== e)));
}
export const redundante = (nos, enlaces) => conectados(nos, enlaces) && pontosUnicos(nos, enlaces).length === 0;
// Menor caminho por custo (Dijkstra). Devolve { custo, caminho } ou null sem rota.
export function menorCaminho(de, para, nos, enlaces) {
  const dist = Object.fromEntries(nos.map(n => [n, Infinity])), ant = {};
  dist[de] = 0;
  const aberto = new Set(nos);
  while (aberto.size) {
    let u = null;
    for (const n of aberto) if (u == null || dist[n] < dist[u]) u = n;
    if (dist[u] === Infinity) break;
    aberto.delete(u);
    if (u === para) break;
    for (const e of enlaces) {
      if (e.a !== u && e.b !== u) continue;
      const v = e.a === u ? e.b : e.a;
      const d = dist[u] + (e.custo ?? 1);
      if (d < dist[v]) { dist[v] = d; ant[v] = u; }
    }
  }
  if (dist[para] === Infinity) return null;
  const caminho = [para];
  while (caminho[0] !== de) caminho.unshift(ant[caminho[0]]);
  return { custo: dist[para], caminho };
}
// Custo de um caminho dado (lista de nós); null se algum salto não tem enlace no ar
export function custoCaminho(caminho, enlaces) {
  let total = 0;
  for (let i = 1; i < caminho.length; i++) {
    const e = enlaces.find(x => chaveEnlace(x.a, x.b) === chaveEnlace(caminho[i - 1], caminho[i]));
    if (!e) return null;
    total += e.custo ?? 1;
  }
  return total;
}

// ---------- IPv4 ----------
export function ipNum(ip) {
  const p = String(ip).trim().split('.');
  if (p.length !== 4 || p.some(x => !/^\d{1,3}$/.test(x) || +x > 255)) return null;
  return p.reduce((n, x) => n * 256 + Number(x), 0);
}
export const numIp = n => [24, 16, 8, 0].map(k => Math.floor(n / 2 ** k) % 256).join('.');
export const mascara = prefixo => numIp(prefixo ? (2 ** 32 - 2 ** (32 - prefixo)) : 0);
export const rede = (ip, prefixo) => { const n = ipNum(ip); const bloco = 2 ** (32 - prefixo); return n == null ? null : numIp(Math.floor(n / bloco) * bloco); };
export const mesmaRede = (a, b, prefixo) => rede(a, prefixo) === rede(b, prefixo);
// Endereços utilizáveis por hosts (tira o da rede e o de broadcast; /31 e /32 são casos especiais fora do jogo)
export const hostsUteis = prefixo => Math.max(0, 2 ** (32 - prefixo) - 2);
export const broadcast = (ip, prefixo) => numIp(ipNum(rede(ip, prefixo)) + 2 ** (32 - prefixo) - 1);
export const binario = ip => String(ip).split('.').map(x => Number(x).toString(2).padStart(8, '0'));
// Menor bloco (maior prefixo) que cabe n hosts
export function prefixoPara(n) { for (let p = 30; p >= 1; p--) if (hostsUteis(p) >= n) return p; return 0; }

// ---------- tráfego ----------
// Tempo para entregar um arquivo: latência (ida) + tamanho / vazão. Tamanho em MB (megabytes), vazão em Mb/s (megabits).
export const tempoEntrega = ({ latenciaMs, tamanhoMB, vazaoMbps }) => latenciaMs / 1000 + (tamanhoMB * 8) / vazaoMbps;
// Porto com uma fila (modelo M/M/1): chegadas λ por segundo, atendimento μ por segundo.
// Utilização ρ = λ/μ; tempo médio no sistema W = 1/(μ − λ) (infinito quando λ ≥ μ).
export function fila(chegadas, capacidade) {
  const rho = chegadas / capacidade;
  return { rho, tempo: chegadas >= capacidade ? Infinity : 1 / (capacidade - chegadas) };
}
// Divisão de carga: pesos (%) por servidor, total de pedidos; devolve a carga de cada um e quem passou da capacidade
export function dividir(total, pesos, capacidades) {
  const soma = pesos.reduce((a, b) => a + b, 0) || 1;
  const cargas = pesos.map(p => total * p / soma);
  return { cargas, estouros: cargas.map((c, i) => c > capacidades[i] + 1e-9) };
}

// ---------- calibração das previsões ----------
export function calibracao(previsoes) {
  const niveis = [1, 2, 3].map(conf => {
    const l = previsoes.filter(p => p.conf === conf);
    return { conf, total: l.length, certas: l.filter(p => p.certa).length };
  });
  const surpresas = previsoes.filter(p => p.conf === 3 && !p.certa).length;
  return { niveis, surpresas, total: previsoes.length };
}

// ---------- nível e XP ----------
// 1 Reconhecer: concluiu, mas abriu algum exemplo resolvido; 2 Aplicar: sem exemplo; 3 Transferir: e resolveu o caso novo sem exemplo.
export function nivel(reg, totalEtapas) {
  if (!reg || !reg.concluida) return 0;
  const etapas = Object.values(reg.etapas || {});
  if (etapas.length < totalEtapas) return 0;
  if (etapas.some(e => e.demo)) return 1;
  return reg.transf && !reg.transf.demo ? 3 : 2;
}
export function xp(reg) {
  if (!reg) return 0;
  return Object.keys(reg.etapas || {}).length * 10 + (reg.transf ? 20 : 0);
}
