// Tern.net, a Grande Travessia: peças comuns dos simuladores (sem tela; rodam no navegador e no Node).
export const M = (pt, en) => ({ pt, en });
// Mensagem com partes variáveis nas duas línguas: J(['a', x], ['b', x])
export const junta = (sep, itens) => ({ pt: itens.map(i => i.pt ?? i).join(sep), en: itens.map(i => i.en ?? i).join(sep) });

export function rng(semente = 1) { // mulberry32
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const inteiro = (r, a, b) => a + Math.floor(r() * (b - a + 1));
export const um = (r, l) => l[Math.floor(r() * l.length)];

export function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
export function parecida(palavra, lista) {
  let melhor = null, m = 3;
  for (const x of lista) { const d = distancia(palavra.toLowerCase(), x.toLowerCase()); if (d < m) { m = d; melhor = x; } }
  return melhor;
}

export const LIMITE_LINHAS = 200;
// Texto → [{ n, p: [palavras], txt }], sem comentários nem linhas vazias
export function linhas(texto) {
  return String(texto ?? '').replace(/\t/g, ' ').split('\n').map((t, i) => ({ n: i + 1, txt: t.replace(/#.*$/, '').trim() }))
    .filter(l => l.txt).slice(0, LIMITE_LINHAS).map(l => ({ ...l, p: l.txt.split(/\s+/) }));
}
export const erro = (linha, pt, en) => ({ linha, msg: M(pt, en) });
export function desconhecido(l, lista) {
  const s = parecida(l.p[0], lista);
  return erro(l.n, `não conheço “${l.p[0]}”.${s ? ` Você quis dizer **${s}**?` : ` Aqui valem: ${lista.join(', ')}.`}`, `I don't know “${l.p[0]}”.${s ? ` Did you mean **${s}**?` : ` Allowed here: ${lista.join(', ')}.`}`);
}
export const prova = (nome, ok, dica, extra = {}) => ({ nome, ok: !!ok, dica: ok ? null : dica, ...extra });
export const num = (txt, min, max) => (/^\d+$/.test(txt ?? '') && +txt >= min && +txt <= max ? +txt : null);
// Todas as leituras possíveis de um número escrito à mão. “65,535” é 65535 para quem usa vírgula de milhar e 65,535 para nós:
// a primeira leitura vale para as dicas; a segunda evita recusar uma resposta certa pelo jeito de escrever.
export function lerNumeros(txt) {
  const s = String(txt ?? '').trim().replace(/[\s_]/g, ''), l = [];
  const p = v => { if (v != null && !Number.isNaN(v) && !l.includes(v)) l.push(v); };
  if (/^\d{1,3}(,\d{3}){2,}(\.\d+)?$/.test(s) || /^\d{1,3}(,\d{3})+\.\d+$/.test(s)) p(Number(s.replace(/,/g, '')));
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(s)) p(Number(s.replace(/\./g, '').replace(',', '.')));
  p(lerDecimal(s));
  if (/^\d{1,3}[.,]\d{3}$/.test(s)) { p(Number(s.replace(',', '.'))); if (!/^0/.test(s)) p(Number(s.replace(/[.,]/, ''))); }
  return l;
}
export function lerDecimal(txt) {
  let s = String(txt ?? '').trim().replace(/\s/g, '');
  if (/^\d{1,3}(\.\d{3})+$/.test(s) && !/^0/.test(s)) s = s.replace(/\./g, ''); // 65.535 no jeito brasileiro
  s = s.replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
