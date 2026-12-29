// Nível avançado no navegador: joga todas as estações (texto inicial reprovado, solução aceita), confere entrada na
// página inicial, estação fechada, estados antigos, certificado intacto, celular, 320 px e acessibilidade (axe).
// Uso: node testes/travessia.mjs http://localhost:8765/   (servidor na raiz do repositório)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { ESTACOES } from '../js/travessia/indice.js';
import { rng } from '../js/travessia/sim/base.js';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
const J = f => JSON.parse(readFileSync(new URL(`../conteudo/${f}`, import.meta.url), 'utf8'));
const MIS = J('mundos.json').mundos.flatMap(m => m.missoes), PROJ = J('projeto.json').id;
const feita = { etapas: {}, concluida: true, concluidaEm: 5, passo: 0, previsoes: {}, erros: [] };
// Estados como os gravados antes do nível avançado: sem a chave "avancado"
const antigo = (ids, nota) => ({ v: 1, missoes: Object.fromEntries(ids.map(i => [i, i === PROJ ? { ...feita, nota } : feita])), licoes: {}, dias: [1], meta: { porSemana: 0 }, revisao: {}, revisoes: [] });

let falhas = 0, oks = 0;
const ok = (c, msg) => { if (c) oks++; else { falhas++; console.log('  FALHOU:', msg); } };
const b = await chromium.launch();
async function pagina(estado, op = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR', reducedMotion: 'reduce', bypassCSP: !!op.axe, ...op.ctx });
  await ctx.route(u => !u.href.startsWith(new URL(BASE).origin), r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => ok(false, `erro de JavaScript: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) ok(false, `console: ${m.text()}`); });
  await p.addInitScript(e => { if (!localStorage.getItem('tern-net:v1')) localStorage.setItem('tern-net:v1', JSON.stringify(e)); }, estado);
  return p;
}
const vai = async (p, rota, esperar) => { await p.goto(`${BASE}?lang=pt&r=${Math.random()}${rota}`); await p.waitForSelector(esperar); };
const guardado = p => p.evaluate(() => JSON.parse(localStorage.getItem('tern-net:v1')));
async function axe(p, nome) {
  await p.waitForTimeout(250); await p.addScriptTag({ content: AXE });
  const v = await p.evaluate(async () => { const presas = [...document.querySelectorAll('body *')].filter(e => ['sticky', 'fixed'].includes(getComputedStyle(e).position)); presas.forEach(e => { e.style.position = 'static'; }); const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }); presas.forEach(e => { e.style.position = ''; }); return r.violations.map(x => `${x.id}: ${x.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', ')}`); });
  ok(!v.length, `axe em ${nome}: ${v.join(' | ')}`);
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(sobra <= 0, `rolagem horizontal de ${sobra}px em ${nome}`);
}

console.log('todas as estações, por quem terminou o curso antes do nível avançado');
{
  const p = await pagina(antigo([...MIS, PROJ], 90));
  await vai(p, '', '.tv-faixa');
  ok(/20 missões do curso \+ 16 avançadas/.test(await p.locator('.tv-faixa').innerText()), 'contagem separada na página inicial');
  const antes = await guardado(p);
  for (const est of ESTACOES) {
    const caso = (await import(`../js/travessia/casos/${est.id}.js`)).default;
    await vai(p, `#/travessia/${est.id}`, '.tv-bancada');
    for (let i = 0; i < caso.exs.length; i++) {
      const ex = caso.exs[i], onde = `${est.id}.${ex.id}`, enviar = p.locator('.tv-acoes .tv-ouro'), certo = p.locator('.tv-veredito.ok');
      await p.locator('.tv-boias-nav button').nth(i).click();
      if (ex.tipo === 'config' || ex.tipo === 'filtro') {
        await enviar.click();
        ok(await p.locator('.tv-veredito.nao').count() === 1 && await p.locator('.tv-provas .nao').count() > 0, `${onde}: o texto inicial devia ser recusado com motivo`);
        await p.locator('.tv-texto').fill(ex.solucao); await enviar.click();
      } else if (ex.tipo === 'campos') {
        // sorteio conhecido: trava Math.random só enquanto pede outros números
        await p.evaluate(() => { const o = Math.random; Math.random = () => 0.123456; document.querySelector('.tv-acoes .btn:last-child').click(); Math.random = o; });
        await enviar.click();
        ok(await p.locator('.tv-campo.nao').count() > 0, `${onde}: vazio devia ser recusado`);
        const campos = ex.gera(rng(1 + Math.floor(0.123456 * 1e6))).campos;
        for (let q = 0; q < campos.length; q++) { const alvo = p.locator('.tv-campo').nth(q); if (campos[q].opcoes) await alvo.locator('select').selectOption(String(campos[q].certo)); else await alvo.locator('input').fill(String(campos[q].certo)); }
        await enviar.click();
      } else {
        await p.locator(`.opcao[data-op="${ex.opcoes.findIndex(o => !o.ok)}"]`).click();
        ok(await certo.count() === 0, `${onde}: alternativa errada aceita`);
        await p.locator(`.opcao[data-op="${ex.opcoes.findIndex(o => o.ok)}"]`).click();
      }
      ok(await certo.count() === 1, `${onde}: solução oficial recusada na tela`);
    }
  }
  const st = await guardado(p);
  ok(Object.values(st.avancado).filter(a => a.concluida).length === 16, '16 estações concluídas');
  ok(JSON.stringify(st.missoes) === JSON.stringify(antes.missoes), 'missões e projeto do curso continuam iguais');
  await vai(p, '#/travessia', '.tv-selo');
  ok(/selo nível avançado/i.test(await p.locator('.tv-selo').innerText()), 'selo do nível avançado');
  await vai(p, '#/certificado', '#app h1');
  ok(!/Falta o projeto|faltam/i.test(await p.locator('#app').innerText()), 'certificado continua disponível');
  await p.context().close();
}

console.log('meio do curso: estação fechada, pistas, terminal e rascunho');
{
  const p = await pagina(antigo(MIS.slice(0, 6))); // mundos 01 a 03
  await vai(p, '#/travessia', '.tv-estacoes');
  ok(await p.locator('.tv-est').count() === 16, '16 estações no mapa');
  ok(await p.locator('.tv-est.fechada').count() === ESTACOES.filter(e => Number(e.mundo) > 3).length, 'fecham só as dos mundos por concluir');
  ok(/Abre com o mundo 05/.test(await p.locator('.tv-est').nth(1).innerText()), 'a fechada diz o que falta');
  await vai(p, '#/travessia/t02', '.tv-fechada');
  ok(await p.locator('.tv-ideia').count() > 1 && await p.locator('.tv-bancada').count() === 0, 'fechada mostra a explicação e guarda a bancada');
  await vai(p, '#/travessia/t03', '.tv-bancada');
  await p.locator('.tv-boias-nav button').nth(1).click();
  await p.locator('.tv-terminal input').fill('ping 10.0.10.1'); await p.locator('.tv-terminal form button').click();
  ok(/10\.0\.10\.1/.test(await p.locator('.tv-log').innerText()), 'o terminal responde');
  for (let k = 0; k < 3; k++) { await p.locator('.tv-acoes .tv-vazado').first().click(); }
  ok(await p.locator('.tv-pistas li').count() === 3, 'três pistas, uma de cada vez');
  await p.locator('.tv-texto').fill('switch s1\n  prt 1 access 10');
  await p.locator('.tv-acoes .tv-ouro').click();
  ok(await p.locator('.tv-regua .ruim').innerText() === '2' && /port/.test(await p.locator('.tv-provas').innerText()), 'erro de digitação marca a linha e sugere o comando');
  await p.reload(); await p.waitForSelector('.tv-bancada'); await p.locator('.tv-boias-nav button').nth(1).click();
  ok(/prt 1/.test(await p.locator('.tv-texto').inputValue()), 'o rascunho sobrevive à recarga');
  await vai(p, '', '.tv-faixa');
  ok(await p.locator('.tv-faixa').count() === 1, 'entrada na página inicial');
  await p.context().close();
}

console.log('acessibilidade e telas pequenas');
for (const [nome, ctx] of [['computador', {}], ['celular', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['320 px', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }]]) {
  const p = await pagina(antigo(MIS.filter((_, i) => i !== 14)), { ctx, axe: true });
  await vai(p, '#/travessia', '.tv-estacoes'); await axe(p, `mapa, ${nome}`);
  if (nome !== 'computador') {
    const t = await p.evaluate(() => ({ topo: document.querySelector('.topo').getBoundingClientRect().height, marca: document.querySelector('.topo .marca').innerText.trim(), v: document.querySelector('.topo .marca').getClientRects().length }));
    ok(t.topo < 75 && t.v && t.marca === 'Tern.net', `topo de uma linha com o nome do jogo (${t.topo}px, "${t.marca}")`);
  }
  for (const id of nome === 'computador' ? ['t03', 't09', 't11', 't14'] : ESTACOES.map(e => e.id)) {
    await vai(p, `#/travessia/${id}`, '.tv-lab'); const n = await p.locator('.tv-boias-nav button').count();
    const leve = nome !== 'computador' && !['t02', 't11', 't12'].includes(id);
    for (let i = 0; i < (n || 1); i++) {
      if (n) { await p.locator('.tv-boias-nav button').nth(i).click(); const bt = p.locator('.tv-acoes .tv-ouro'); if (await bt.count()) await bt.click(); }
      if (leve) { const s = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(s <= 0, `rolagem horizontal de ${s}px em ${id} exercício ${i + 1}, ${nome}`); } else await axe(p, `${id} exercício ${i + 1}, ${nome}`);
    }
  }
  await vai(p, '', '.tv-faixa'); await axe(p, `início, ${nome}`);
  if (nome !== 'computador') {
    const alt = await p.evaluate(() => document.querySelector('.topo').getBoundingClientRect().height); ok(alt < 75, `topo de uma linha também no início (${alt}px)`);
    const bt = p.locator('.menu-cel > button'); await bt.click();
    ok(await p.locator('.menu-lista a[href="#/revisao"]').isVisible() && await bt.getAttribute('aria-expanded') === 'true', 'o botão Menu abre a lista'); await axe(p, `menu aberto, ${nome}`);
    await p.keyboard.press('Escape'); ok(await p.locator('.menu-lista').isHidden(), 'Escape fecha o menu');
    await vai(p, '#/travessia/t16', '.tv-lab'); await p.locator('.tv-boias-nav button').nth(1).click();
    for (const alvo of ['.tv-rede', '.tv-folha', '.tv-terminal']) {
      const v = await p.evaluate(a => { document.querySelector(a).scrollIntoView({ block: 'start' }); const r = document.querySelector('.tv-acoes .tv-ouro').getBoundingClientRect(), q = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top > 0 && r.bottom <= innerHeight && !!q?.closest('.tv-ouro'); }, alvo);
      ok(v, `o botão de testar está ao alcance com ${alvo} na tela, ${nome}`);
    }
    await p.locator('.tv-texto').fill(`host a\n  address 10.0.0.1/24 ${'x'.repeat(90)}\nhost b`);
    const m = await p.evaluate(() => { const f = document.querySelector('.tv-folha'), t = document.querySelector('.tv-texto'), l = [...document.querySelectorAll('.tv-regua span')].map(x => x.getBoundingClientRect().height); return { lado: Math.max(f.scrollWidth - f.clientWidth, t.scrollWidth - t.clientWidth), corta: t.scrollHeight - t.clientHeight, quebra: l[1] > l[0] * 1.8 && Math.abs(l[2] - l[0]) < 1 }; });
    ok(m.lado <= 1 && m.corta <= 1 && m.quebra, `linha comprida quebra e a régua acompanha (${JSON.stringify(m)})`);
    ok(await p.locator('.tv-abas button').count() === 2, 'uma aba por aparelho');
    await vai(p, '#/travessia/t11', '.tv-tabela'); const s = await p.evaluate(() => { const t = document.querySelector('.tv-tabela'); return t.scrollWidth - t.clientWidth; }); ok(s <= 1, `a captura mostra "o que é" sem rolar de lado (${s}px)`);
  }
  await p.context().close();
}
await b.close();
console.log(`${oks} conferências certas, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
