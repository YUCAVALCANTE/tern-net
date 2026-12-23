// Gera img/ilhas/01.svg a 10.svg (uma ilha por mundo, e cada ilha conta o assunto dele) e mar-1.svg a mar-4.svg (os bichos de cada ato).
// Uso: node ferramentas/arte/gerar_ilhas.mjs   (o CI confere com --conferir)
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { Ilha, C, pol, ret, P, mistura } from './iso.mjs';
const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'img', 'ilhas');
const VB = '-245 -190 490 352';
// costa recortada: polígono regular com os vértices puxados para dentro e para fora
const costa = (n, r, giro, puxa, cx = 0, cy = 0) => pol(n, 1, giro).map(([x, y], i) => [cx + x * r * puxa[i % puxa.length], cy + y * r * puxa[i % puxa.length]]);
const I = {};

// 01 Nodes: uma praça central com o correio e quatro ilhotas ligadas a ela por pontes
I['01'] = () => {
  const i = new Ilha(), sat = [[-96, 0], [0, -96], [100, 4], [4, 100]];
  sat.forEach(([x, y], k) => { i.terra(costa(6, 32, 15 + k * 20, [1, 1.12, 0.92], x, y), { praia: 7, alto: 6 }); });
  i.terra(costa(8, 56, 10, [1, 1.08, 0.95, 1.05])); 
  sat.forEach(([x, y]) => { const m = Math.hypot(x, y), u = [x / m, y / m], a = 50, b = m - 24, q = [-u[1] * 4, u[0] * 4]; i.chao.unshift(''); i.face([[u[0] * a + q[0], u[1] * a + q[1], 4], [u[0] * b + q[0], u[1] * b + q[1], 4], [u[0] * b - q[0], u[1] * b - q[1], 4], [u[0] * a - q[0], u[1] * a - q[1], 4]], C.espuma, x + y < 0 ? -500 : -400); for (let t = a + 5; t < b; t += 7) i.linha([[u[0] * t + q[0], u[1] * t + q[1], 4], [u[0] * t - q[0], u[1] * t - q[1], 4]], C.pedra, 1.2, -399); });
  i.z = 9; i.casa(0, -4, 34, 26, 20, C.coral); i.linha([[-12, 14, 9], [-12, 14, 44]], C.madeira, 2, 20); i.face([[-12, 14, 44], [6, 14, 39], [-12, 14, 33]], C.sol, 21);
  i.bola(34, -14, 8); i.bola(-30, 22, 7); i.bola(28, 24, 6, C.mata2);
  i.z = 6; [[-100, -2, C.ceu], [-2, -100, C.sol], [102, 0, C.ceu], [2, 102, C.sol]].forEach(([x, y, c]) => i.casa(x, y, 15, 13, 11, c)); i.bola(-84, 12, 5); i.bola(14, -88, 5); i.bola(114, 16, 5); i.bola(-10, 112, 5);
  return i;
};
// 02 Layers: quatro andares, uma camada por andar, e a escada que atravessa todos
I['02'] = () => {
  const i = new Ilha(); i.terra(costa(7, 118, 12, [1, 1.08, 0.94, 1.04]), { campo: C.recife, alto: 10 });
  const cam = [[84, C.sol, 32], [62, C.ceu, 32], [40, C.coral, 32], [19, C.espuma, 26]]; let z = 10;
  cam.forEach(([r, c, h], k) => { i.z = z; i.prisma(costa(7, r, 12, [1, 1.05, 0.97]), z, z + h, c, { topo: k < 3 ? mistura(c, C.espuma, 0.35) : c, d: -300 + k * 10 }); const p = costa(7, r, 12, [1, 1.05, 0.97]); z += h; });
  let zz = 10; cam.slice(0, 3).forEach(([r, , h], k) => { const y0 = r * 0.97; for (let q = 0; q < 6; q++) { const y = y0 + 9 - q * 2.6; i.caixa(8, y - 2, zz, 13, 3.4, (q + 1) * h / 6, C.espuma, { sombra: false, d: -299 + k * 10 + q * 0.0 - q * 0.01 }); } zz += h; });
  i.z = z; i.linha([[0, 0, z], [0, 0, z + 26]], C.madeira, 2, 1); i.face([[0, 0, z + 26], [0, 17, z + 20], [0, 0, z + 14]], C.coral, 2);
  i.z = 10; i.bola(-62, 82, 8); i.bola(88, 48, 8); i.coqueiro(98, -26, 32); i.bola(100, 26, 6, C.mata2); i.z = 42; i.bola(70, 20, 5); i.bola(-10, 70, 5, C.mata2); i.z = 74; i.bola(48, 14, 4.5);
  return i;
};
// 03 Address: duas quadras de casas, um telhado por sub-rede, e o portão entre elas
I['03'] = () => {
  const i = new Ilha(); i.terra(costa(8, 128, 22, [1, 0.94, 1.06, 0.98]));
  i.via([[0, -96], [0, 96]], C.areia, 9); i.via([[-90, 0], [90, 0]], C.areia, 6); i.via([[-54, -72], [-54, 72]], C.areia, 4); i.via([[54, -72], [54, 72]], C.areia, 4);
  [[-1, C.ceu], [1, C.coral]].forEach(([s, c]) => [[30, -56], [30, -26], [30, 28], [30, 58], [78, -28], [78, 26]].forEach(([x, y]) => i.casa(s * x, y, 19, 16, 12, c)));
  i.caixa(-9, 0, 9, 6, 7, 34, C.espuma, { d: 40 }); i.caixa(9, 0, 9, 6, 7, 34, C.espuma, { d: 41 }); i.caixa(0, 0, 43, 28, 9, 8, C.sol, { d: 42, sombra: false });
  i.bola(0, -76, 7); i.bola(0, 84, 7); i.bola(-90, 48, 6, C.mata2); i.bola(98, 50, 6, C.mata2); i.bola(100, -50, 6); return i;
};
// 04 Names: o farol e a placa de caminhos, cada seta com um nome
I['04'] = () => {
  const i = new Ilha(); i.terra(costa(9, 112, 0, [1, 1.1, 0.88, 1.04, 0.95]));
  i.prisma(costa(7, 42, 10, [1, 1.1, 0.92], -26, -26), 9, 22, C.pedra); i.z = 22; const cx = -26, cy = -26, n = 12;
  let z = 22, r = 21; [C.espuma, C.coral, C.espuma, C.coral].forEach((c, k) => { const h = 21, k2 = (r - 2.6) / r; i.tronco(pol(n, r, 0, cx, cy), z, z + h, k2, c, { d: -40 + k, sombra: k === 0 }); r *= k2; z += h; });
  i.sombra(pol(10, 13, 0, cx, cy), 84); i.prisma(pol(n, 15, 0, cx, cy), z, z + 4, C.mar, { d: -30, sombra: false }); i.prisma(pol(8, 9, 0, cx, cy), z + 4, z + 17, '#FFE9A8', { d: -29, sombra: false }); i.tronco(pol(n, 13, 0, cx, cy), z + 17, z + 30, 0, C.coral, { d: -28, sombra: false });
  const [a, b] = P([cx, cy, z + 11]); i.raw(`<defs><linearGradient id="f" gradientUnits="userSpaceOnUse" x1="-215" x2="215" y1="0" y2="0"><stop offset="0" stop-color="#FFE9A8" stop-opacity="0"/><stop offset=".48" stop-color="#FFE9A8" stop-opacity=".6"/><stop offset=".52" stop-color="#FFE9A8" stop-opacity=".6"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></linearGradient></defs><path d="M${a - 8} ${b}L-215 ${b - 26}V${b + 30}ZM${a + 8} ${b}L215 ${b - 28}V${b + 28}Z" fill="url(#f)"/>`, -41);
  i.z = 9; i.casa(-44, 44, 26, 18, 14, C.ceu);
  // placa de caminhos
  const [u, v] = P([56, 30, 9]); let s = `<path d="M${u} ${v}V${v - 62}" stroke="${C.madeira}" stroke-width="4" stroke-linecap="round"/>`; [[1, C.sol, -56], [-1, C.espuma, -43], [1, C.ceu, -30]].forEach(([d, c, y]) => { s += `<path d="M${u - 7 * d} ${v + y}h${31 * d}l${8 * d} 5.500l${-8 * d} 5.500h${-31 * d}Z" fill="${c}"/><path d="M${u + (d > 0 ? 0 : -22)} ${v + y + 5.500}h22" stroke="${C.mar}" stroke-width="2" stroke-dasharray="7 3 4 3"/>`; }); i.sombra(pol(6, 3, 0, 56, 30), 62); i.raw(s, 90);
  i.via([[-26, 44], [20, 46], [56, 34]], C.areia, 5); i.bola(72, -28, 9); i.bola(54, -52, 7, C.mata2); i.bola(6, 78, 7); i.coqueiro(82, 18, 30); return i;
};
// 05 Routes: a encruzilhada entre as montanhas: a trilha curta sobe, a comprida contorna
I['05'] = () => {
  const i = new Ilha(); i.terra(costa(10, 126, 6, [1, 0.92, 1.05, 0.97, 1.03]));
  i.via([[-86, 44], [-40, 74], [22, 80], [76, 52], [92, 2]], C.sol, 5, 'stroke-dasharray="1 9"'); i.via([[-86, 44], [-34, 20], [18, 28], [58, 14], [92, 2]], C.espuma, 5); 
  [[-34, -36, 44, 88], [34, -44, 36, 66], [0, -72, 30, 50]].forEach(([x, y, r, h]) => { i.tronco(costa(6, r, 20, [1, 1.12, 0.9], x, y), 9, 9 + h * 0.66, 0.36, C.pedra); i.tronco(costa(6, r * 0.36, 20, [1, 1.12, 0.9], x, y), 9 + h * 0.66, 9 + h, 0, '#FFFFFF', { sombra: false, d: x + y + 1 }); });
  i.casa(-88, 40, 17, 15, 11, C.coral); i.casa(94, 0, 17, 15, 11, C.ceu); i.pinho(-10, 0, 9, 30); i.pinho(-58, 4, 9, 28); i.pinho(58, -18, 8, 26); i.pinho(0, 54, 8, 26); i.pinho(30, 56, 7, 22); i.pinho(-30, 48, 7, 22);
  const [a, b] = P([-34, 21, 9]); return i;
};
// 06 Transport: o porto, com berços numerados, contêineres e o guindaste
I['06'] = () => {
  const i = new Ilha(); i.terra([[-112, -70], [-40, -104], [60, -96], [88, -70], [88, 10], [70, 22], [-104, 22], [-124, -20]], { alto: 6, praia: 8 });
  [-78, -22, 34].forEach((x, k) => { i.prisma(ret(x, 50, 18, 62), -12, 0, C.pedra, { d: 60 + x, sombra: false, topo: C.espuma }); i.linha([[x, 34, 0.5], [x, 72, 0.5]], C.sol, 2, 61 + x, 'stroke-dasharray="6 5"'); });
  i.z = 6; const cor = [C.coral, C.ceu, C.sol, C.recife, C.espuma]; [[-84, -10, 2], [-60, -10, 3], [-84, -34, 1], [-60, -34, 2]].forEach(([x, y, n], q) => { for (let k = 0; k < n; k++) i.caixa(x, y, 6 + k * 11, 21, 11, 11, cor[(q + k * 2) % 5], { d: x + y + k * 0.1, sombra: k === n - 1 }); });
  i.casa(30, -56, 46, 30, 22, C.mar); i.casa(-18, -66, 24, 22, 16, C.coral);
  // guindaste
  [[18, 0], [44, 0], [18, 14], [44, 14]].forEach(([x, y]) => i.caixa(x, y, 6, 4.500, 4.500, 52, C.sol, { d: 46 + (x + y) / 100 })); i.caixa(31, 7, 58, 32, 20, 6, C.sol, { d: 47, sombra: false }); i.caixa(31, -4, 64, 15, 13, 14, C.espuma, { d: 47.1, sombra: false }); i.caixa(31, 28, 64, 6, 104, 5, C.coral, { d: 47.2, sombra: false }); i.linha([[31, -20, 69], [31, 6, 92], [31, 78, 69]], C.espuma, 1.600, 47.3); i.linha([[31, 6, 69], [31, 6, 92]], C.sol, 3, 47.300); i.linha([[31, 62, 64], [31, 62, 34]], C.espuma, 1.400, 120); i.caixa(31, 62, 22, 19, 10, 11, C.coral, { d: 121, sombra: false });
  i.barco(4, 70, 90, C.mar, [C.sol, C.ceu, C.espuma], 1.25); i.barco(66, 78, 90, C.coral, [C.espuma, C.recife], 1.25); i.barco(-50, 72, 90, C.espuma, 'vela', 1.1); i.bola(74, -40, 7); i.bola(-96, -52, 7, C.mata2); return i;
};
// 07 Web: o pedido vai e a resposta volta: duas pontes de mão única até a torre da página, com cadeado no portão
I['07'] = () => {
  const i = new Ilha(); i.terra(costa(7, 40, 0, [1, 1.1, 0.95], -92, 62), { praia: 7, alto: 6 }); i.terra(costa(8, 86, 14, [1, 1.05, 0.95], 34, -28));
  i.z = 9; const x = 30, y = -30; i.caixa(x, y, 9, 78, 34, 74, C.espuma, { d: 0 }); const e = y + 17.2, F = (a, b, c, d, cor, q = 1) => i.face([[x + a, e, b], [x + c, e, b], [x + c, e, d], [x + a, e, d]], cor, q);
  F(-34, 40, 34, 78, C.mar); F(-34, 68, 34, 78, C.ceu, 2); [-29, -23, -17].forEach((a, k) => F(a, 71, a + 3.6, 75, [C.coral, C.sol, C.espuma][k], 3)); F(-28, 57, 4, 61, C.espuma, 3); F(-28, 49, -4, 53, C.recife, 3); F(10, 46, 28, 62, C.sol, 3);
  // portão e cadeado
  F(-11, 9, 11, 33, C.noite, 3); const [a, b] = P([x, e + 1, 20]); i.raw(`<path d="M${a - 5} ${b - 3}v-5a5 5 0 0 1 10 0v5" fill="none" stroke="${C.sol}" stroke-width="2.600"/><rect x="${a - 8}" y="${b - 4}" width="16" height="12" rx="1.500" fill="${C.sol}"/><circle cx="${a}" cy="${b + 1}" r="1.800" fill="${C.noite}"/>`, 4);
  i.telhado(x, y, 83, 82, 38, 16, C.coral, 1); 
  i.z = 6; i.casa(-96, 62, 20, 17, 13, C.ceu); i.bola(-80, 82, 5);
  // duas mãos: ida amarela, volta branca
  [[-7, C.sol, 1], [7, C.espuma, -1]].forEach(([o, c, s]) => { const p0 = [-80, 47], p1 = [10, 9], m = Math.hypot(90, 38), n = [38 / m * o, 90 / m * o]; const A = [p0[0] + n[0], p0[1] + n[1], 5], B = [p1[0] + n[0], p1[1] + n[1], 7]; [0.32, 0.5, 0.68].forEach(t => { const q = A.map((v, k) => v + (B[k] - v) * t); i.linha([[q[0], q[1], -13], q], C.pedra, 3, -391); }); i.linha([A.map((v, k) => v - (k === 2 ? 2.5 : 0)), B.map((v, k) => v - (k === 2 ? 2.5 : 0))], mistura(c, '#10283A', 0.45), 6.5, -390); i.linha([A, B], c, 5.500, -389); [0.3, 0.55, 0.8].forEach(t => { const q = A.map((v, k) => v + (B[k] - v) * t), d = [(B[0] - A[0]) / m * 4 * s, (B[1] - A[1]) / m * 4 * s], h = [32 / m * 3, 76 / m * 3]; i.linha([[q[0] - d[0] - h[0], q[1] - d[1] - h[1], q[2]], [q[0], q[1], q[2]], [q[0] - d[0] + h[0], q[1] - d[1] + h[1], q[2]]], C.mar, 1.8, -388); }); });
  i.z = 9; i.bola(84, 4, 8); i.bola(92, -34, 7, C.mata2); i.bola(64, 24, 6); return i;
};
// 08 Traffic: a eclusa: a baía larga cheia de barcos e o canal por onde passa um de cada vez
I['08'] = () => {
  const i = new Ilha(); i.terra(costa(8, 62, 10, [1, 1.12, 0.94, 1.05], 34, -78)); i.terra(costa(8, 62, 30, [1, 1.08, 0.94], 34, 76));
  i.z = 9; i.prisma(ret(34, -28, 60, 12), -12, 9, C.pedra, { d: -200, sombra: false }); i.prisma(ret(34, 27, 60, 12), -12, 9, C.pedra, { d: 90, sombra: false });
  i.casa(40, -78, 26, 20, 16, C.coral); i.casa(24, 74, 22, 18, 14, C.ceu); i.bola(64, -64, 7); i.bola(8, -88, 8, C.mata2); i.bola(58, 84, 8); i.bola(48, 54, 6, C.mata2); i.bola(2, 88, 6);
  // sinal da eclusa
  i.caixa(10, -28, 9, 4, 4, 30, C.mar, { d: -40 }); i.caixa(10, -28, 36, 9, 7, 17, C.noite, { d: -39, sombra: false }); const [a, b] = P([10, -24, 48]); i.raw(`<circle cx="${a}" cy="${b}" r="3.200" fill="${C.coral}"/><circle cx="${a}" cy="${b + 8}" r="3.200" fill="${C.sol}" opacity=".45"/>`, -38);
  i.barco(36, 0, 0, C.mar, [C.sol, C.ceu], 1.1); [[-28, 0, C.coral], [-74, -22, C.espuma], [-76, 26, C.sol], [-124, 2, C.ceu], [-126, 48, C.espuma], [-118, -44, C.coral]].forEach(([x, y, c], k) => i.barco(x, y, 0, c, k % 2 ? [C.mar, C.espuma] : [C.recife, C.sol], 1.1)); i.barco(112, 0, 0, C.espuma, 'vela', 1.1); return i;
};
// 09 Balance: três moinhos iguais dividem o vento; se um para, os outros continuam
I['09'] = () => {
  const i = new Ilha(); i.terra(costa(9, 124, 8, [1, 0.94, 1.06, 0.98])); i.via([[-70, 66], [0, 22], [70, -40]], C.areia, 5); i.via([[0, 84], [0, 22]], C.areia, 5); i.via([[-60, -20], [0, 22], [30, 60]], C.areia, 5);
  [[-60, 26, 1, 12], [6, -26, 1, 42], [72, -64, 0, 0]].forEach(([x, y, vivo, giro], k) => { const c = [C.coral, C.ceu, C.sol][k]; i.tronco(pol(8, 18, 22, x, y), 9, 61, 0.62, C.espuma); i.tronco(pol(8, 13, 22, x, y), 61, 74, 0, c, { d: x + y + 0.5, sombra: false }); i.face([[x - 3.500, y + 15.500, 9], [x + 3.500, y + 15.500, 9], [x + 3.500, y + 14, 22], [x - 3.500, y + 14, 22]], C.mar, x + y + 1);
    const [a, b] = P([x, y + 13, 60]); let s = ''; for (let q = 0; q < 4; q++) s += `<g transform="translate(${a.toFixed(1)} ${b.toFixed(1)}) rotate(${giro + q * 90 + (vivo ? 0 : 45)})"><path d="M0 0V-44" stroke="${C.madeira}" stroke-width="2.400"/><path d="M1.500 -10H12L10 -43H1.500Z" fill="${vivo ? C.sol : C.pedra}"/><path d="M1.500 -21H11.300M1.500 -32H10.700M6.500 -10V-43" stroke="${C.mar}" stroke-width=".9" opacity=".6"/></g>`; i.raw(s + `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="4" fill="${C.mar}"/>`, x + y + 3); });
  i.casa(24, 72, 22, 18, 13, C.coral); i.bola(-28, 84, 8); i.bola(76, 24, 8, C.mata2); i.bola(98, -8, 7); i.bola(-86, -6, 7, C.mata2); return i;
};
// 10 Network: a ilha completa: a torre de rádio liga a vila, o porto, o moinho e as ilhotas
I['10'] = () => {
  const i = new Ilha(); i.terra(costa(6, 26, 0, [1, 1.1], -112, 66), { praia: 6, alto: 6 }); i.terra(costa(6, 26, 20, [1, 1.1], 116, 18), { praia: 6, alto: 6 }); i.terra(costa(9, 98, 4, [1, 1.08, 0.92, 1.03], 0, -8));
  const topo = 128, T = (x, y) => [x, y - 14]; const pe = ret(0, -14, 30, 30).map(p => [...p, 9]), z = t => 9 + (topo - 9) * t; i.sombra(ret(0, -14, 26, 26), 96, 0.1, 0, -14); const M = (p, t) => [p[0] * (1 - t * 0.94), -14 + (p[1] + 14) * (1 - t * 0.94), z(t)];
  pe.forEach((p, k) => { const q = pe[(k + 1) % 4], cor = k === 1 || k === 2 ? C.coral : C.espuma; i.linha([M(p, 0), M(p, 1)], cor, 3, 8); for (let t = 0; t < 0.9; t += 0.18) { i.linha([M(p, t), M(q, t + 0.18), M(p, t + 0.18)], C.espuma, 1.400, 7.900); } });
  const [a, b] = P([0, -14, topo]); i.raw(`<circle cx="${a}" cy="${b - 3}" r="5" fill="${C.sol}"/>${[14, 24, 34].map((r, k) => `<path d="M${a - r * 0.8} ${b - 3 - r * 0.6}A${r} ${r} 0 0 0 ${a - r * 0.8} ${b - 3 + r * 0.6}M${a + r * 0.8} ${b - 3 - r * 0.6}A${r} ${r} 0 0 1 ${a + r * 0.8} ${b - 3 + r * 0.6}" fill="none" stroke="${C.sol}" stroke-width="2.600" stroke-linecap="round" opacity="${1 - k * 0.27}"/>`).join('')}`, 300);
  i.casa(-54, 22, 18, 15, 11, C.ceu); i.casa(-34, 50, 18, 15, 11, C.coral); i.casa(58, -40, 18, 15, 11, C.sol); i.casa(50, 26, 24, 18, 15, C.ceu); i.bola(20, 58, 7); i.bola(-66, -10, 8, C.mata2); i.bola(74, -8, 6); i.pinho(22, -72, 9, 30); i.pinho(-34, -52, 9, 30); i.pinho(2, -70, 8, 26);
  i.z = 6; i.casa(-114, 64, 14, 12, 10, C.coral); i.casa(118, 16, 14, 12, 10, C.sol);
  [[-114, 64, 24], [118, 16, 24], [-54, 22, 28], [50, 26, 32], [-34, 50, 28], [58, -40, 28]].forEach(([x, y, h]) => { const p = [0, -14, 84], m = [x / 2, (y - 14) / 2, (84 + h) / 2 - 15], [px, py] = P(p), [qx, qy] = P([x, y, h]), [mx, my] = P(m); i.raw(`<path d="M${px} ${py}Q${mx} ${my} ${qx} ${qy}" fill="none" stroke="${C.sol}" stroke-width="1.600" stroke-dasharray="5 4"/>`, 299); });
  return i;
};

// ---------- os bichos do mar de cada ato, vistos do alto (metade na luz, metade na sombra) ----------
const anel = 'fill="none" stroke="#6CA8A7" stroke-width="2" stroke-linecap="round" opacity=".5"';
const peixe = (x, y, g, k, c) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${k})"><path d="M22 0L4 -8L-12 0Z" fill="${c}"/><path d="M22 0L4 8L-12 0Z" fill="${mistura(c, '#10283A', 0.32)}"/><path d="M-10 0L-22 -8L-17 0L-22 8Z" fill="${mistura(c, '#10283A', 0.15)}"/><path d="M6 -6.500L2 0L6 6.500M-1 -4.500L-4 0L-1 4.500" fill="none" stroke="#132C3D" stroke-width="1.400" opacity=".55"/></g>`;
const andorinha = (x, y, g, k) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${k})"><path d="M10 -4L-4 -34L-26 -62L-14 -30L-14 -4Z" fill="#F2F4EF"/><path d="M10 4L-4 34L-26 62L-14 30L-14 4Z" fill="#C3D0D9"/><path d="M-4 -34L-26 -62L-17 -38ZM-4 34L-26 62L-17 38Z" fill="#6E8798"/><path d="M-12 -4L-52 -13L-30 0L-52 13L-12 4Z" fill="#DCE5EA"/><path d="M26 0L14 -7L-20 0Z" fill="#FFFFFF"/><path d="M26 0L14 7L-20 0Z" fill="#D3DDE4"/><path d="M29 0L20 -6L9 -4L7 0L9 4L20 6Z" fill="#132C3D"/><path d="M27 -2.500L44 0L27 2.500Z" fill="#E5BB57"/></g>`;
const golfinho = (x, y, g, k) => `<g transform="translate(${x} ${y})"><path d="M-78 48h34l8 -5h20l8 5h52M-58 60h70l8 -5h18" ${anel} transform="scale(${k})"/><g transform="rotate(${g}) scale(${k})"><path d="M-1 -23L-20 -43L-24 -17Z" fill="#2B5A78"/><path d="M-54 18L-84 12L-72 23L-78 44L-52 26Z" fill="#2B5A78"/><path d="M-60 24L-40 -2L-14 -20L16 -26L38 -21L50 -9L68 -4L67 1L48 2L20 -4L-18 2Z" fill="#6FA3C8"/><path d="M16 -26L38 -21L50 -9L48 2L20 -4Z" fill="#8DBBDA"/><path d="M-60 24L-18 2L20 -4L48 2L67 1L62 5L46 9L22 12L-16 10Z" fill="#E6EEF1"/><path d="M-60 24L-18 2L-16 10Z" fill="#BFD2DE"/><path d="M24 5L8 27L6 5L14 0Z" fill="#234C66"/><circle cx="41" cy="-7" r="2.300" fill="#132C3D"/></g></g>`;
const baleia = (x, y, g, k) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${k})"><path d="M60 -26L28 -62L-22 -92L-6 -62L24 -24ZM60 26L28 62L-22 92L-6 62L24 24Z" fill="#E6EDEE"/><path d="M60 -26L28 -62L-22 -92L4 -58L36 -25ZM60 26L28 62L-22 92L4 58L36 25Z" fill="#B4C6D0"/><path d="M-118 0L-156 -40L-148 -12L-136 0L-148 12L-156 40Z" fill="#2F6080"/><path d="M130 0L120 -20L88 -36L30 -39L-40 -23L-126 0Z" fill="#3B6C8C"/><path d="M130 0L120 20L88 36L30 39L-40 23L-126 0Z" fill="#234C66"/><path d="M130 0L120 -20L88 -36L66 0L88 36L120 20Z" fill="#fff" opacity=".07"/><path d="M-30 0L-50 -5L-60 0L-50 5Z" fill="#132C3D"/><path d="M126 0H86" stroke="#132C3D" stroke-width="2"/><path d="M80 -3l8 1.500M80 3l8 -1.500" stroke="#132C3D" stroke-width="2.600" stroke-linecap="round"/>${[[112, 9], [100, 13], [88, 17], [104, 5], [92, 8]].map(([a, b]) => `<circle cx="${a}" cy="${-b}" r="1.900" fill="#8FB7D3"/><circle cx="${a}" cy="${b}" r="1.900" fill="#5C8CB0"/>`).join('')}</g>`;
const BICHOS = {
  'mar-1': () => { let o = ''; const cor = [C.sol, C.espuma, C.recife, C.ceu, C.coral]; for (let v = 0, n = 0; v < 4; v++) { const q = 6 + v * 5; for (let k = 0; k < q; k++, n++) { const a = (k / q) * 360 + v * 17, r = a * Math.PI / 180, R = 1 + v; o += peixe((240 + Math.cos(r) * (30 + 47 * v)).toFixed(1), (86 + Math.sin(r) * (12 + 19 * v)).toFixed(1), (Math.atan2(Math.cos(r) * 0.42, -Math.sin(r)) * 180 / Math.PI).toFixed(1), (0.56 + v * 0.13).toFixed(2), cor[(n * 2 + v) % 5]); } } return o; },
  'mar-2': () => [[400, 62, 0.95], [290, 44, 0.8], [318, 128, 0.8], [204, 30, 0.66], [190, 128, 0.72], [104, 44, 0.54], [84, 124, 0.58]].map(([x, y, k], n) => andorinha(x, y, -8 + (n % 3) * 4, k)).join(''),
  'mar-3': () => golfinho(372, 58, -14, 1.02) + golfinho(212, 74, -6, 1.12) + golfinho(66, 104, 6, 0.7),
  'mar-4': () => baleia(270, 82, -6, 0.86) + baleia(92, 124, -14, 0.42),
};

mkdirSync(DIR, { recursive: true }); let velho = 0;
const TUDO = { ...Object.fromEntries(Object.entries(I).map(([n, f]) => [n, () => f().svg(VB)])), ...Object.fromEntries(Object.entries(BICHOS).map(([n, f]) => [n, () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 170">${f()}</svg>\n`])) };
for (const [n, f] of Object.entries(TUDO)) { const s = f().replace(/(\d\.\d)\d+/g, '$1'), arq = join(DIR, `${n}.svg`); if (process.argv.includes('--conferir')) { let a = ''; try { a = readFileSync(arq, 'utf8'); } catch { /* falta */ } if (a !== s) { velho++; console.log('fora de dia:', n); } } else writeFileSync(arq, s); }
if (velho) process.exit(1); console.log(`${Object.keys(TUDO).length} desenhos em img/ilhas/`);
