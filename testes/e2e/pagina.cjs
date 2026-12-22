// Ponta a ponta: abre a página num navegador de verdade e confere o que a pessoa vê.
// Precisa de um servidor em http://localhost:8765 (python3 -m http.server 8765).
const { chromium } = require('playwright');
const fs = require('fs');
const axeFonte = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const URL_BASE = process.env.URL_BASE || 'http://localhost:8765/';
const falhas = [];
const ok = (cond, msg) => { if (!cond) falhas.push(msg); else console.log('  ok  ', msg); };

async function auditar(p, nome) {
  await p.evaluate(axeFonte);
  const r = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }));
  const graves = r.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  for (const v of graves) console.log(`  axe [${nome}] ${v.id}: ${v.help} (${v.nodes.length})\n       ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n       ')}`);
  ok(graves.length === 0, `acessibilidade sem violações graves (${nome})`);
}

(async () => {
  const b = await chromium.launch();
  for (const [nome, opts] of [
    ['computador', { viewport: { width: 1366, height: 860 }, locale: 'pt-BR' }],
    ['celular', { viewport: { width: 390, height: 844 }, locale: 'pt-BR', isMobile: true, hasTouch: true }],
  ]) {
    console.log(`\n${nome}`);
    const ctx = await b.newContext(opts);
    const p = await ctx.newPage();
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
    await p.goto(URL_BASE + 'ementa/');
    await p.waitForSelector('.arquipelago .ilha');

    ok(await p.locator('.arquipelago .ilha').count() === 10, 'mapa com 10 ilhas');
    ok(await p.locator('#mundos > li').count() === 10, 'ementa com 10 mundos');
    ok(await p.locator('html').getAttribute('lang') === 'pt-BR', 'abre em português');

    await p.waitForTimeout(6000);
    ok(await p.locator('.pacote').count() > 0, 'mensagens circulando no mapa');
    ok(await p.locator('#rastro-lista li').count() > 0, 'rastro de mensagens preenchido');

    // Filtro por ato
    await p.click('.filtro[data-ato="3"]');
    ok(await p.locator('#mundos > li:not([hidden])').count() === 3, 'filtro do ato 3 mostra 3 mundos');

    // Ilha leva ao mundo, mesmo com filtro escondendo
    await p.locator('.arquipelago .ilha[href="#mundo-names"]').focus();
    await p.keyboard.press('Enter');
    await p.waitForTimeout(400);
    ok(await p.locator('#mundo-names').isVisible(), 'ilha Names abre o mundo 04');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id) === 'mundo-names', 'foco vai para o mundo escolhido');

    // Pausa
    await p.click('#btn-movimento');
    ok(await p.locator('#btn-movimento').getAttribute('aria-pressed') === 'true', 'botão de pausa marca pressionado');
    ok(await p.locator('html.sem-movimento').count() === 1, 'animações param');

    // Idioma
    await p.click('#btn-idioma');
    ok(await p.locator('html').getAttribute('lang') === 'en', 'troca para inglês');
    ok((await p.locator('#ementa-titulo').textContent()).includes('Syllabus'), 'títulos em inglês');
    ok((await p.locator('#mundo-nodes .mundo-comp').textContent()) === 'Topology and client-server', 'ementa em inglês');
    await p.reload();
    await p.waitForSelector('.arquipelago .ilha');
    ok(await p.locator('html').getAttribute('lang') === 'en', 'idioma lembrado depois de recarregar');
    ok(await p.locator('html.sem-movimento').count() === 1, 'pausa lembrada depois de recarregar');

    await p.evaluate(() => document.querySelectorAll('.secao').forEach((s) => s.classList.add('visivel')));
    await auditar(p, `${nome}, inglês`);
    await p.click('#btn-idioma');
    await auditar(p, `${nome}, português`);

    ok(erros.length === 0, `sem erros no console${erros.length ? ': ' + erros.join(' | ') : ''}`);
    await ctx.close();
  }

  // Movimento reduzido pelo sistema
  console.log('\nmovimento reduzido');
  const ctx = await b.newContext({ reducedMotion: 'reduce', locale: 'pt-BR' });
  const p = await ctx.newPage();
  await p.goto(URL_BASE + 'ementa/');
  await p.waitForSelector('.arquipelago .ilha');
  ok(await p.locator('html.sem-movimento').count() === 1, 'respeita prefers-reduced-motion');
  ok(await p.locator('.arquipelago.parado').count() === 1, 'mapa parado com cena estática');
  await ctx.close();

  // 404
  const r = await (await b.newPage()).goto(URL_BASE + '404.html');
  ok(r.ok(), 'página 404 existe');

  await b.close();
  if (falhas.length) { console.error('\nFALHAS:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('\ntudo certo');
})();
