// O gesto de quem espera (js/jogo/espera.js): aparece com a pessoa parada, some sozinho, para na terceira vez,
// não aparece enquanto ela mexe na tela, com uma janela aberta nem para quem pede menos movimento.
// Uso: node testes/espera.mjs http://localhost:8765/   (servidor na raiz do repositório)
import { createRequire } from 'module';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
const ID = (await (await fetch(`${BASE}conteudo/mundos.json`)).json()).mundos[0].missoes[0];
let oks = 0, falhas = 0;
const ok = (c, m) => { if (c) oks++; else { falhas++; console.log('  FALHOU:', m); } };
const b = await chromium.launch();
async function abrir(ms, opcoes = {}) {
  const p = await (await b.newContext({ locale: 'pt-BR', ...opcoes })).newPage();
  await p.addInitScript(ms => {
    window.ESPERA_MS = ms; window.OIS = 0;
    addEventListener('DOMContentLoaded', () => new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.classList?.contains('oi')) window.OIS++; }))).observe(document.body, { childList: true, subtree: true }));
  }, ms);
  await p.goto(`${BASE}#/licao/${ID}`); await p.locator('.foco-corpo h1').waitFor();
  return p;
}
await Promise.all([
  (async () => {
    const p = await abrir(700);
    await p.locator('.oi').waitFor({ timeout: 5000 }); ok(await p.locator('.oi').textContent() === 'Oi!', 'o bicho diz oi');
    ok(await p.locator('.oi').getAttribute('aria-hidden') === 'true', 'o leitor de tela não é interrompido');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'o gesto não cria rolagem lateral');
    await p.waitForTimeout(9500); ok(await p.evaluate(() => window.OIS) === 3, `três gestos e para (${await p.evaluate(() => window.OIS)})`);
    ok(await p.locator('.oi, .acena').count() === 0, 'o gesto some sozinho');
  })(),
  (async () => {
    const p = await abrir(1500);
    for (let i = 0; i < 8; i++) { await p.keyboard.press('Shift'); await p.waitForTimeout(550); }
    ok(await p.evaluate(() => window.OIS) === 0, 'quem está mexendo na tela não vê o gesto');
    await p.evaluate(() => { const d = document.createElement('dialog'); document.body.append(d); d.showModal(); });
    await p.waitForTimeout(3500); ok(await p.evaluate(() => window.OIS) === 0, 'com uma janela aberta, nada de gesto');
  })(),
  (async () => { const p = await abrir(400, { reducedMotion: 'reduce' }); await p.waitForTimeout(2500); ok(await p.evaluate(() => window.OIS) === 0, 'com movimento reduzido, nada de gesto'); })(),
  (async () => {
    const p = await abrir(60000);
    await p.locator('.foco-rodape .btn.primario').click(); ok(await p.locator('.licao-confira .opcao').count() >= 2, 'a primeira pergunta vem logo depois da ideia');
    ok((await p.locator('.foco-paisagem').boundingBox()).height >= 150, 'a paisagem ocupa o espaço que sobrava');
    ok(!/Nodes/.test(await p.locator('.foco-trilha').innerText()), 'o nome do mundo aparece em português');
    const m = await (await b.newContext({ locale: 'pt-BR', viewport: { width: 390, height: 844 } })).newPage(); await m.goto(BASE);
    const cx = await m.locator('.btn-jornada').boundingBox(); ok(cx.y + cx.height <= 780, `no celular, o botão de começar está na primeira tela (${Math.round(cx.y)})`);
    ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral');
  })(),
]);
await b.close();
console.log(`${oks} conferências ok, ${falhas} falharam`);
process.exit(falhas ? 1 : 0);
