// Auditoria automática de acessibilidade do Tern.net com axe-core (regras WCAG 2.0, 2.1 e 2.2 A/AA e boas práticas).
// Enquanto o jogo não é jogável, audita a página do curso (ementa) no Chromium: computador, celular emulado e
// tela de 320 px, temas claro e escuro, português e inglês. Confere também rolagem horizontal (reflow) e alvos de
// toque menores que 24 px (links no meio do texto são exceção da WCAG 2.5.8). Quando o jogo ficar jogável, as telas
// dele entram aqui. Não substitui teste com leitor de tela nem com pessoas. Detalhes em ACESSIBILIDADE.md.
//
// Uso, com o site servido localmente (python -m http.server 8000):
//   npm i --no-save playwright axe-core
//   node testes/acessibilidade.mjs [http://localhost:8000/]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = process.argv[2] || 'http://localhost:8000/';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

let problemas = 0;
async function auditar(p, nome) {
  await p.waitForTimeout(300);
  await p.addScriptTag({ content: AXE });
  const v = await p.evaluate(async tags => {
    // Durante a leitura do axe, topo e botão presos voltam ao fluxo: ele mede o alvo parado, sem a sobreposição da rolagem (coberta pelo teste de foco abaixo)
    const presas = [...document.querySelectorAll('body *')].filter(e => ['sticky', 'fixed'].includes(getComputedStyle(e).position));
    presas.forEach(e => { e.style.position = 'static'; });
    const r = await axe.run(document, { runOnly: { type: 'tag', values: tags } });
    presas.forEach(e => { e.style.position = ''; });
    return r.violations.map(x => `${x.impact} ${x.id}: ${x.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', ')}`);
  }, TAGS);
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const pequenos = await p.evaluate(() => [...document.querySelectorAll('button,a,summary,input,select,[role=button],[role=tab]')].filter(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && s.visibility !== 'hidden' && (r.width < 24 || r.height < 24) && !e.closest('p, li, td, dd, figcaption') && !(e.tagName === 'INPUT' && e.closest('label')); }).map(e => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30)));
  // Foco à vista (WCAG 2.4.11): o que recebe foco não pode ficar atrás do topo nem do botão preso embaixo.
  const cobertos = await p.evaluate(() => {
    const presas = [...document.querySelectorAll('body *')].filter(e => ['sticky', 'fixed'].includes(getComputedStyle(e).position) && getComputedStyle(e).pointerEvents !== 'none' && e.getBoundingClientRect().height > 0);
    const antes = document.activeElement, y = scrollY, out = [];
    document.documentElement.style.scrollBehavior = 'auto';
    for (const e of document.querySelectorAll('main a[href], main button, main input, main select, main textarea, main summary, main [tabindex="0"]')) {
      if (e.disabled || !e.getClientRects().length) continue;
      e.focus();
      if (document.activeElement !== e) continue;
      const q = e.getBoundingClientRect(), m = q.top + q.height / 2, x = q.left + q.width / 2;
      if (presas.some(b => { const k = b.getBoundingClientRect(); return !b.contains(e) && !e.contains(b) && m > k.top && m < k.bottom && x > k.left && x < k.right; })) out.push((e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30));
    }
    antes?.focus?.({ preventScroll: true }); scrollTo(0, y); document.documentElement.style.scrollBehavior = '';
    return out;
  });
  const erros = [...v, ...cobertos.map(x => `foco coberto: ${x}`), ...(sobra > 0 ? [`rolagem horizontal de ${sobra}px`] : []), ...pequenos.map(x => `alvo menor que 24px: ${x}`)];
  problemas += erros.length;
  console.log(`${erros.length ? '✗' : '✓'} ${nome}`); erros.forEach(e => console.log('    ' + e));
}
// O jogo sem rede de terceiros: CDNs (Supabase, fontes) ficam de fora, como quem joga sem conta.
async function novaPagina(b, opts) {
  const ctx = await b.newContext({ ...opts, bypassCSP: true });
  await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => { problemas++; console.log('    erro de JavaScript: ' + e.message); });
  return p;
}
const MODOS = [['computador', { viewport: { width: 1280, height: 900 } }], ['celular', devices['iPhone 13']], ['320 px', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }]].filter(([m]) => !process.env.MODO || m === process.env.MODO); // MODO=celular roda só um tamanho
const IDIOMA_EN = '#btn-idioma';
const PRIMEIRA = JSON.parse(readFileSync(new URL('../conteudo/mundos.json', import.meta.url), 'utf8')).mundos[0].missoes[0];

// Telas: a página em português e em inglês, nos temas claro e escuro, e a página de erro 404.
const b = await chromium.launch();
for (const [modo, opts] of MODOS) for (const tema of ['light', 'dark']) {
  console.log(`\n== ${modo}, tema ${tema === 'light' ? 'claro' : 'escuro'}`);
  const p = await novaPagina(b, { ...opts, colorScheme: tema, locale: 'pt-BR' });
  await p.goto(BASE + 'ementa/'); await p.waitForTimeout(900); await auditar(p, 'ementa (português)');
  for (const pg of ['aulas/endereco-ip-mascara-sub-rede/', 'aulas/tcp-vs-udp-diferenca/']) { await p.goto(BASE + pg); await p.waitForTimeout(400); await auditar(p, pg); }
  const idioma = p.locator(IDIOMA_EN + ':visible').first();
  if (await idioma.count()) { await idioma.click(); await p.waitForTimeout(400); await auditar(p, 'ementa (inglês)'); }
  // o jogo: início, uma lição e uma missão com bancada de rede (a primeira missão sempre está liberada)
  await p.goto(BASE); await p.waitForTimeout(900); await auditar(p, 'jogo: início');
  await p.goto(BASE + '?lang=en#/'); await p.waitForTimeout(700); await auditar(p, 'jogo: início (inglês)');
  await p.goto(BASE + '#/licao/' + PRIMEIRA); await p.waitForTimeout(600); await auditar(p, 'jogo: lição');
  await p.evaluate(m => { const s = JSON.parse(localStorage.getItem('tern-net:v1') || '{"v":1}'); s.licoes = { ...(s.licoes || {}), [m]: true }; localStorage.setItem('tern-net:v1', JSON.stringify(s)); }, PRIMEIRA);
  await p.goto(BASE + '#/missao/' + PRIMEIRA); await p.waitForTimeout(600); await auditar(p, 'jogo: missão');
  await p.goto(BASE + '#/diario'); await p.waitForTimeout(500); await auditar(p, 'jogo: diário de bordo');
  await p.goto(BASE + '#/diagnostico'); await p.waitForTimeout(500); await auditar(p, 'jogo: diagnóstico');
  await p.goto(BASE + '404.html'); await p.waitForTimeout(400); await auditar(p, 'página 404');
  await p.context().close();
}
await b.close();
console.log(problemas ? `\n${problemas} problema(s) de acessibilidade.` : '\nNenhum problema encontrado.');
process.exit(problemas ? 1 : 0);
