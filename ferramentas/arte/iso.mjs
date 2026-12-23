// Tern.net: desenho das ilhas em vetor. Minimalismo geométrico (GDD): sólidos simples vistos do alto, três luzes por
// sólido (topo, lado claro, lado escuro) e sombra comprida no chão. Tudo sai de poucas funções, sem biblioteca.
export const C = { mar: '#234C66', fundo: '#1B3D53', noite: '#132C3D', ceu: '#679CC4', sol: '#E5BB57', recife: '#6CA8A7', mata: '#3F7F7A', mata2: '#2D6766', areia: '#EFE3BF', espuma: '#F2F4EF', coral: '#D9694F', pedra: '#A9BAC4', madeira: '#9A6B45' };
const L = (([x, y, z]) => { const m = Math.hypot(x, y, z); return [x / m, y / m, z / m]; })([-0.35, 0.62, 0.95]);
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const hex = v => '#' + v.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
export const mistura = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
export const P = ([x, y, z = 0]) => [(x - y) * 0.866, (x + y) * 0.5 - z];
const f1 = n => (Math.round(n * 10) / 10).toString();
const pts = ps => ps.map(p => P(p).map(f1).join(' ')).join('L');
const nor = f => { const [a, b, c] = f, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = Math.hypot(...n) || 1; return n.map(v => v / m); };
// luz de uma face: sombra azulada, luz quente
const luz = (c, n) => { const d = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]); return d > 0.72 ? mistura(c, '#FFFFFF', (d - 0.72) * 0.55) : mistura(c, '#10283A', (0.72 - d) * 0.62); };
export const pol = (n, r, giro = 0, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => { const a = (giro + 360 / n * i) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
export const ret = (cx, cy, w, d) => [[cx - w / 2, cy - d / 2], [cx + w / 2, cy - d / 2], [cx + w / 2, cy + d / 2], [cx - w / 2, cy + d / 2]];
const casco = ps => { ps = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const m = l => { const o = []; for (const p of l) { while (o.length > 1 && c(o.at(-2), o.at(-1), p) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...m(ps), ...m([...ps].reverse())]; };

export class Ilha {
  constructor() { this.chao = []; this.obj = []; this.mar = []; this.ar = []; this.raso = [[], [], []]; }
  raw(s, d = 0) { this.obj.push([d, s]); return this; }
  // sólido convexo: só as faces viradas para quem olha
  solido(faces, cor, d, topo) {
    const todos = faces.flat(), g = [0, 1, 2].map(i => todos.reduce((s, p) => s + p[i], 0) / todos.length);
    let s = '';
    for (const f of faces) { let n = nor(f); const c = [0, 1, 2].map(i => f.reduce((q, p) => q + p[i], 0) / f.length); if (n.reduce((q, v, i) => q + v * (c[i] - g[i]), 0) < 0) n = n.map(v => -v); if (n[0] + n[1] + n[2] <= 0.001) continue; const k = luz(n[2] > 0.95 && topo ? topo : cor, n); s += `<path d="M${pts(f)}Z" fill="${k}" stroke="${k}" stroke-width=".5"/>`; }
    return this.raw(s, d ?? g[0] + g[1]);
  }
  tronco(poli, z0, z1, k, cor, { topo, d, sombra = true, cx, cy } = {}) { // k = escala do topo (0 = ponta)
    cx ??= poli.reduce((s, p) => s + p[0], 0) / poli.length; cy ??= poli.reduce((s, p) => s + p[1], 0) / poli.length;
    const b = poli.map(p => [...p, z0]), t = poli.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k, z1]), F = [];
    b.forEach((p, i) => { const j = (i + 1) % b.length; F.push(k ? [p, b[j], t[j], t[i]] : [p, b[j], t[i]]); }); if (k) F.push(t);
    if (sombra) this.sombra(poli, z1 - (this.z || 0), k, cx, cy);
    return this.solido(F, cor, d ?? cx + cy, topo);
  }
  prisma(poli, z0, z1, cor, o) { return this.tronco(poli, z0, z1, 1, cor, o); }
  sombra(poli, h, k = 1, cx = 0, cy = 0) { const z = this.z || 0, dx = h * 0.62, dy = -h * 0.16, b = [...poli, ...poli.map(([x, y]) => [cx + (x - cx) * k + dx, cy + (y - cy) * k + dy])]; this.chao.push(`<path d="M${pts(casco(b).map(p => [...p, z]))}Z" fill="#0E2636" opacity=".26"/>`); return this; }
  caixa(x, y, z, w, p, h, cor, o) { return this.prisma(ret(x, y, w, p), z, z + h, cor, o); }
  telhado(x, y, z, w, p, h, cor, d) { const a = x - w / 2, b = x + w / 2, c = y - p / 2, e = y + p / 2; return this.solido([[[a, c, z], [b, c, z], [b, y, z + h], [a, y, z + h]], [[a, e, z], [b, e, z], [b, y, z + h], [a, y, z + h]], [[b, c, z], [b, e, z], [b, y, z + h]], [[a, c, z], [a, e, z], [a, y, z + h]]], cor, d ?? x + y + 0.5); }
  face(ps, cor, d, op = 1) { return this.raw(`<path d="M${pts(ps)}Z" fill="${cor}"${op < 1 ? ` opacity="${op}"` : ''}/>`, d); }
  linha(ps, cor, w, d, ex = '') { return this.raw(`<path d="M${pts(ps)}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`, d); }
  piso(ps, cor, op = 1) { this.chao.push(`<path d="M${pts(ps.map(p => [p[0], p[1], p[2] ?? this.z ?? 0]))}Z" fill="${cor}" opacity="${op}"/>`); return this; }
  via(ps, cor, w, ex = '') { this.chao.push(`<path d="M${pts(ps.map(p => [p[0], p[1], p[2] ?? this.z ?? 0]))}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`); return this; }
  casa(x, y, w, p, h, tel, cor = C.espuma) { const z = this.z || 0; this.caixa(x, y, z, w, p, h, cor); this.telhado(x, y, z + h, w + 3, p + 4, p * 0.42, tel, x + y + 1); const e = y + p / 2 + 0.1, D = x + y + 2; this.face([[x - 2.5, e, z], [x + 2.5, e, z], [x + 2.5, e, z + h * 0.62], [x - 2.5, e, z + h * 0.62]], C.mar, D); const r = x + w / 2 + 0.1; return this.face([[r, y - 2.4, z + h * 0.35], [r, y + 2.4, z + h * 0.35], [r, y + 2.4, z + h * 0.8], [r, y - 2.4, z + h * 0.8]], C.sol, D); }
  bola(x, y, r, cor = C.mata, h = r * 1.3) { const z = this.z || 0, [a, b] = P([x, y, z]), cy = b - h - r * 0.6; this.sombra(pol(10, r * 0.8, 0, x, y), h + r); return this.raw(`<path d="M${f1(a)} ${f1(b)}V${f1(cy)}" stroke="${C.madeira}" stroke-width="2"/><circle cx="${f1(a)}" cy="${f1(cy)}" r="${r}" fill="${cor}"/><path d="M${f1(a)} ${f1(cy - r)}A${r} ${r} 0 0 1 ${f1(a)} ${f1(cy + r)}Z" fill="${mistura(cor, '#10283A', 0.3)}"/><path d="M${f1(a)} ${f1(cy + r)}V${f1(cy - r * 0.35)}M${f1(a)} ${f1(cy + r * 0.45)}l${f1(-r * 0.42)} ${f1(-r * 0.42)}M${f1(a)} ${f1(cy + r * 0.2)}l${f1(r * 0.38)} ${f1(-r * 0.38)}" stroke="${mistura(cor, '#FFFFFF', 0.32)}" stroke-width="1" stroke-linecap="round"/>`, x + y); }
  pinho(x, y, r, h, cor = C.mata2) { const z = this.z || 0; this.tronco(pol(6, r, 0, x, y), z + h * 0.12, z + h * 0.62, 0.35, cor); return this.tronco(pol(6, r * 0.72, 0, x, y), z + h * 0.45, z + h, 0, cor, { sombra: false, d: x + y + 0.2 }); }
  coqueiro(x, y, h = 30, e = 1) { const z = this.z || 0, [a, b] = P([x, y, z]), tx = a + 6 * e, ty = b - h; this.sombra(pol(8, 8, 0, x, y), h * 0.9); let s = `<path d="M${f1(a)} ${f1(b)}Q${f1(a - 2 * e)} ${f1(b - h * 0.6)} ${f1(tx)} ${f1(ty)}" fill="none" stroke="${C.madeira}" stroke-width="2.4" stroke-linecap="round"/>`; [[-17, 5], [-14, -6], [-3, -13], [10, -10], [17, 1], [11, 9]].forEach(([dx, dy], i) => { s += `<path d="M${f1(tx)} ${f1(ty)}Q${f1(tx + dx * 0.5 - dy * 0.35)} ${f1(ty + dy * 0.5 - 6)} ${f1(tx + dx)} ${f1(ty + dy)}Q${f1(tx + dx * 0.5)} ${f1(ty + dy * 0.5 + 1)} ${f1(tx)} ${f1(ty)}Z" fill="${i % 2 ? C.mata2 : C.mata}"/>`; }); return this.raw(s, x + y); }
  barco(x, y, giro, cor = C.espuma, carga, k = 1) { const z0 = this.z, g = giro * Math.PI / 180, R = ps => ps.map(([a, b]) => [x + (a * Math.cos(g) - b * Math.sin(g)) * k, y + (a * Math.sin(g) + b * Math.cos(g)) * k]); this.z = -12; const zz = -12; this.mar.push(`<path d="M${pts(R([[-15, -7], [-34, -13], [-28, 0], [-34, 13], [-15, 7]]).map(p => [...p, zz]))}Z" fill="${C.espuma}" opacity=".22"/>`); this.prisma(R([[-14, -5.5], [7, -5.5], [17, 0], [7, 5.5], [-14, 5.5]]), zz, zz + 5 * k, cor, { sombra: false, d: x + y }); if (carga === 'vela') { const [a, b] = P([x, y, zz + 5 * k]); this.raw(`<path d="M${f1(a)} ${f1(b)}V${f1(b - 32 * k)}" stroke="${C.madeira}" stroke-width="1.6"/><path d="M${f1(a + 1.5)} ${f1(b - 31 * k)}L${f1(a + 17 * k)} ${f1(b - 5 * k)}H${f1(a + 1.5)}Z" fill="${C.espuma}"/><path d="M${f1(a - 1.5)} ${f1(b - 26 * k)}L${f1(a - 11 * k)} ${f1(b - 5 * k)}H${f1(a - 1.5)}Z" fill="${C.sol}"/>`, x + y + 0.5); } else if (carga) carga.forEach((c, i) => this.prisma(R(ret(-8 + i * 7.6, 0, 6.6, 8)), zz + 5 * k, zz + 12 * k, c, { sombra: false, d: x + y + 0.3 + i * 0.01 * Math.cos(g) })); this.z = z0; return this; }
  // terra: água rasa em anéis, praia e campo. poli irregular = recorte da costa
  terra(poli, { campo = C.recife, alto = 9, praia = 10 } = {}) {
    const c = [0, 1].map(i => poli.reduce((s, p) => s + p[i], 0) / poli.length), e = (k, m = 0) => poli.map(([x, y]) => { const u = x - c[0], v = y - c[1], q = Math.hypot(u, v); return [c[0] + u * k + u / q * m, c[1] + v * k + v / q * m]; });
    [46, 29, 14].forEach((m, k) => this.raso[k].push(`<path d="M${pts(e(1, m).map(p => [...p, -12]))}Z"/>`));
    this.mar.push(`<path d="M${pts(e(1, 6).map(p => [...p, -12]))}Z" fill="none" stroke="${C.espuma}" stroke-width="2" stroke-dasharray="16 7 5 7" stroke-linejoin="round" opacity=".8"/>`);
    const T = new Ilha(); T.prisma(poli, -12, 0, C.areia, { sombra: false, d: -1e4 }); if (campo) T.prisma(e(1, -praia), 0, alto, campo, { sombra: false, d: -9999 });
    this.base = (this.base || '') + T.obj.map(o => o[1]).join(''); this.z = campo ? alto : 0; return this;
  }
  svg(vb) { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${this.miolo()}</svg>\n`; }
  miolo() { return `${this.raso.map((r, k) => `<g fill="${['#2E6283', '#4486A6', '#7FBFC6'][k]}" opacity="${[0.6, 0.65, 0.8][k]}">${r.join('')}</g>`).join('')}${this.mar.join('')}${this.base || ''}${this.chao.join('')}${this.obj.sort((a, b) => a[0] - b[0]).map(o => o[1]).join('')}${this.ar.join('')}`; }
}
