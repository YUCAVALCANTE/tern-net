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
// o bicho vai pelo mapa até o lugar da vez, uma vez só; e os sons do jogo e a voz do bicho têm controles separados
{
  const { mundos } = await (await fetch(`${BASE}conteudo/mundos.json`)).json();
  const ordem = mundos.flatMap(m => m.missoes.map(x => x.id || x)), n = mundos[0].missoes.length;
  const abre = async (opcoes = {}, antes = mundos[0].numero) => {
    const p = await (await b.newContext({ locale: 'pt-BR', viewport: { width: 1280, height: 800 }, ...opcoes })).newPage();
    p.erros = []; p.on('pageerror', e => p.erros.push(e.message));
    await p.addInitScript(() => { window.TOQUES = 0; for (const c of [OscillatorNode, AudioBufferSourceNode]) { const o = c.prototype.start; c.prototype.start = function (...x) { window.TOQUES++; return o.apply(this, x); }; } });
    await p.goto(BASE); await p.locator('.inicio').first().waitFor();
    await p.evaluate(async ([ids, antes]) => { const E = await import('./js/jogo/estado.js'); ids.forEach(i => E.concluirMissao(i)); localStorage.setItem('tern-net-caminho', antes); }, [ordem.slice(0, n), antes]);
    await p.reload(); await p.locator('.mundo-ilha .marco-anda').waitFor({ state: 'attached' }); return p;
  };
  const guardado = p => p.evaluate(() => localStorage.getItem('tern-net-caminho')), ver = p => p.locator('.mundo-ilha .marco-anda').evaluate(e => e.parentElement.scrollIntoView({ block: 'center', behavior: 'instant' }));
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    const p = await abre({ viewport }); ok(await guardado(p) === mundos[0].numero, `espera o mapa aparecer na tela (${viewport.width})`);
    await ver(p); await p.locator('.marco-anda.andando, .ilha-falcon.andando').waitFor({ timeout: 3000 });
    const longe = await p.locator('.mundo-ilha .marco-anda').evaluate(e => { const m = new DOMMatrix(getComputedStyle(e).transform); return Math.hypot(m.e, m.f); }); ok(longe > 15, `sai do lugar de antes (${Math.round(longe)} px, ${viewport.width})`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `sem rolagem lateral no caminho (${viewport.width})`);
    await p.waitForFunction(() => !document.querySelector('.andando'), null, { timeout: 8000 }); ok(await guardado(p) === mundos[1].numero, `chega e guarda o lugar novo (${viewport.width})`);
    await p.reload(); await p.locator('.mundo-ilha .marco-anda').waitFor({ state: 'attached' }); await ver(p); await p.waitForTimeout(500); ok(await p.locator('.andando').count() === 0, `não repete (${viewport.width})`);
    ok(!p.erros.length, `sem erro na página ${p.erros}`);
  }
  const q = await abre({ reducedMotion: 'reduce' }); await ver(q); await q.waitForTimeout(500); ok(await q.locator('.andando').count() === 0 && await guardado(q) === mundos[1].numero, 'com movimento reduzido, já aparece no lugar certo');

  const p = await abre({}, mundos[1].numero); const zera = () => p.evaluate(() => { window.TOQUES = 0; }), toques = () => p.evaluate(() => window.TOQUES);
  ok(await toques() === 0, 'nada toca antes do primeiro toque');
  const ajusta = async (nome, v) => { await p.getByRole('button', { name: 'Ajustes' }).first().click(); await p.getByLabel(nome).setChecked(v); await p.keyboard.press('Escape'); await p.waitForTimeout(950); await zera(); };
  await ajusta('Som do bicho', true);
  const fala = async () => { await zera(); await p.locator('.inicio-topo .tern-viva').first().dispatchEvent('click'); const x = await toques(); await p.waitForTimeout(950); return x; };
  const acerta = () => p.evaluate(async () => { const { retorno } = await import('./js/jogo/ui.js'); window.TOQUES = 0; retorno('ok', 'Certo'); const c = window.TOQUES; await new Promise(r => setTimeout(r, 300)); window.TOQUES = 0; retorno('nao', 'Não'); return [c, window.TOQUES]; });
  ok(await fala() > 0, 'clicar no bicho faz ele falar'); ok((await acerta()).every(x => x > 0), 'acerto e erro tocam');
  await ajusta('Sons do jogo', false); ok(await fala() > 0 && (await acerta()).every(x => x === 0), 'só o som do bicho ligado');
  await ajusta('Som do bicho', false); ok(await fala() === 0, 'os dois desligados: silêncio');
  await p.reload(); await p.locator('.mundo-ilha .marco-anda').waitFor({ state: 'attached' }); await p.locator('body').click({ position: { x: 5, y: 300 } }); ok(await fala() === 0 && (await acerta()).every(x => x === 0), 'a escolha fica guardada');
}
// o bicho olha para a opção marcada, trabalha enquanto o código roda, e a conquista nova entra com o gesto do jogo
{
  const gestos = (p, id) => p.evaluate(id => document.getAnimations().filter(a => a.id === id).length, id);
  const marca = p => p.evaluate(() => { const o = document.createElement('label'); o.innerHTML = '<input type="radio">'; document.querySelector('main').append(o); o.firstChild.click(); });
  const nova = p => p.evaluate(async () => { const { avisoNovas, CONQUISTAS } = await import('./js/jogo/conquistas.js'); const el = avisoNovas(CONQUISTAS.slice(0, 2)); el.id = 'nova'; document.querySelector('main').append(el); return el.getAnimations({ subtree: true }).length; });
  const p = await abrir(60000); await p.waitForTimeout(600); p.on('pageerror', e => ok(false, e.message));
  await marca(p); ok(await gestos(p, 'olha') === 1, 'o bicho olha para a opção marcada');
  ok(await p.waitForFunction(() => !document.getAnimations().some(a => a.id === 'olha'), null, { timeout: 5000 }).then(() => true, () => false), 'e volta ao normal'); // em volta do próprio corpo: o bicho se inclina, mas não sai do lugar
  await marca(p); await p.waitForFunction(() => document.getAnimations().some(a => a.id === 'olha'), null, { timeout: 3000 }).catch(() => {});
  ok(await p.evaluate(() => { const a = document.getAnimations().find(a => a.id === 'olha'); if (!a) return false; const e = a.effect.target, meio = () => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }; a.pause(); a.currentTime = 0; const m = meio(); a.currentTime = 500; const d = Math.abs(meio() - m) / e.getBoundingClientRect().width; a.cancel(); return d < 0.2; }), 'sem sair do lugar');
  ok(await nova(p) > 0, 'a conquista nova entra com o gesto dela');
  ok(await p.waitForFunction(() => document.getElementById('nova').getAnimations({ subtree: true }).every(a => a.playState === 'finished'), null, { timeout: 9000 }).then(() => true, () => false), 'uma vez só');
  const q = await abrir(60000, { reducedMotion: 'reduce' }); await marca(q); ok(await gestos(q, 'olha') === 0 && await nova(q) === 0, 'com movimento reduzido, nada se mexe');
}
await b.close();
console.log(`${oks} conferências ok, ${falhas} falharam`);
process.exit(falhas ? 1 : 0);
