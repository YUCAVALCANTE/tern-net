// Tern.net · ponta a ponta do jogo: um navegador joga todas as missões até o fim, com as respostas
// tiradas do próprio conteúdo (e das contas da logica.js), e confere diário, certificado, revisão, diagnóstico,
// métricas sem envio em localhost, ausência de erros no console e acessibilidade (axe, se instalado).
// Uso: node testes/jogo.mjs http://localhost:8765/   (servidor na raiz do repositório)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as M from '../js/jogo/logica.js';
import { resolverBancada } from './solucoes.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
let AXE = null;
try { AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch { /* axe opcional localmente */ }

const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), 'utf8'));
const CONT = ler('conteudo/mundos.json');
const MUNDOS = CONT.mundos;
const IDS = MUNDOS.flatMap(m => m.missoes);
const DEF = Object.fromEntries(IDS.map(id => [id, ler(`conteudo/missoes/${id}.json`)]));
const TEM_PROJETO = fs.existsSync(path.join(RAIZ, 'conteudo/projeto.json'));
const TOTAL_MUNDOS = CONT.atos.reduce((n, a) => n + a.mundos.length, 0);
const CHAVE = 'tern-net:v1';

let falhas = 0, oks = 0;
const ok = (cond, msg) => { if (cond) { oks++; } else { falhas++; console.log('  FALHOU:', msg); } };

async function cumprirBancada(p, b) {
  const corpo = p.locator('.bancada-bloco .bancada-corpo').last();
  if (b.tipo === 'classificar') {
    const itens = corpo.locator('.cl-item');
    for (let i = 0; i < b.itens.length; i++) await itens.nth(i).locator(`input[value="${b.itens[i].certa}"]`).check();
    await corpo.locator('.acoes button').click();
  } else if (b.tipo === 'ordenar') {
    const n = b.itens.length;
    let ordem = b.inicial ? [...b.inicial] : [...Array(n).keys()].reverse();
    for (let alvo = 0; alvo < n; alvo++) {
      let pos = ordem.indexOf(alvo);
      while (pos > alvo) {
        await corpo.locator('.ord-item').nth(pos).locator('.ord-btn').first().click();
        [ordem[pos - 1], ordem[pos]] = [ordem[pos], ordem[pos - 1]];
        pos--;
      }
    }
    await corpo.locator('.acoes button').click();
  } else if (b.tipo === 'diagnostico') {
    const n = await corpo.locator('.diag-btn').count();
    for (let i = 0; i < n; i++) await corpo.locator('.diag-btn').nth(i).click();
  } else await resolverBancada(p, corpo, b, M);
}

async function responder(p, r) {
  if (!r || r.tipo === 'meta') return;
  const bloco = p.locator('.resposta');
  if (r.tipo === 'escolha') {
    const certa = r.opcoes.findIndex(o => o.ok);
    const errada = r.opcoes.findIndex(o => !o.ok);
    if (errada >= 0) await bloco.locator(`.opcao[data-op="${errada}"]`).click();
    await bloco.locator(`.opcao[data-op="${certa}"]`).click();
  } else if (r.tipo === 'numero') {
    await bloco.locator('input').fill('abc');
    await bloco.locator('button').click();
    ok(await p.locator('.retorno-aviso').count() > 0, 'número inválido avisa');
    await bloco.locator('input').fill(M.fmt(r.valor, Math.max(2, r.casas ?? 2)));
    await bloco.locator('input').press('Enter');
  }
}

async function passarLicao(p, def, id) {
  const n = def.licao.termos.length;
  ok(await p.locator('.foco-barra').count() === 1 && await p.locator('.foco-rodape .btn.primario').isVisible(), `${id}: lição em tela focada com botão fixo`);
  await p.locator('.foco-rodape .btn.primario').click();
  // a primeira pergunta chega logo depois da ideia: dois cliques desde o início
  await p.waitForSelector('.licao-confira');
  const certa = def.licao.confira.opcoes.findIndex(o => o.ok);
  if (!(await p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}').licoes, CHAVE))?.[id])
    ok(await p.locator('.foco-rodape .btn.primario').isDisabled(), `${id}: só segue depois de acertar a primeira pergunta`);
  await p.locator(`.licao-confira .opcao[data-op="${certa}"]`).click();
  await p.locator('.foco-rodape .btn.primario').click();
  for (let k = 0; k < n; k++) {
    await p.waitForSelector('.licao-termo');
    await p.locator('.foco-rodape .btn.primario').click();
  }
  await p.waitForSelector('.licao-exemplo');
  await p.locator('.foco-rodape .btn.primario').click();
}

async function jogarMissao(p, id) {
  const def = DEF[id];
  await p.goto(`${BASE}#/licao/${id}`);
  await p.waitForSelector('.licao h1');
  await passarLicao(p, def, id);
  await p.waitForSelector('.missao h1');
  const etapas = [...def.etapas, def.transferencia];
  for (let i = 0; i < etapas.length; i++) {
    const et = etapas[i];
    await p.waitForSelector('.etapa-rotulo');
    ok(!(await p.locator('.foco-rodape .btn.primario').isVisible()), `${id}.${i}: “Seguir” só aparece depois de resolver`);
    if (et.previsao) {
      ok(await p.locator('.bancada-bloco').isHidden(), `${id}.${i}: bancada escondida antes da previsão`);
      await p.locator(`.previsao .opcao[data-op="${et.previsao.certa === 0 ? 1 : 0}"]`).click();
      await p.locator('.previsao .certeza-3').click();
      await p.locator('.previsao .btn.primario').click();
    }
    if (et.bancada) await cumprirBancada(p, et.bancada);
    await responder(p, et.resposta);
    const seguir = p.locator('.foco-rodape .btn.primario');
    await seguir.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    ok(await seguir.isVisible(), `${id}: etapa ${i + 1} resolvida`);
    if (!(await seguir.isVisible())) { console.log(await p.locator('.bancada-area').innerText()); return false; }
    if (et.previsao) ok(await p.locator('.prev-retorno').count() === 1, `${id}.${i}: retorno da previsão aparece`);
    if (et.regra) ok(await p.locator('.regra').count() >= 1, `${id}.${i}: regra para o diário`);
    ok(await p.locator('.bancada-area .retorno-ok.retorno-com-ave .tern-viva').count() >= 1, `${id}.${i}: a Tern reage ao acerto`);
    await seguir.click();
  }
  await p.waitForSelector('.resultado h2');
  ok(/Nível|Level/.test(await p.locator('.resultado h2').innerText()), `${id}: tela de resultado`);
  ok(await p.locator('.resultado .tern-viva').count() === 1, `${id}: a Tern comemora no resultado`);
  return true;
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'pt-BR', viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const erros = [], envios = [];
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) erros.push(m.text()); });
  p.on('request', r => { if (/supabase\.co/.test(r.url())) envios.push(r.url()); });

  await p.goto(BASE);
  await p.waitForSelector('.painel-jornada');
  ok(await p.locator('.cena-arquipelago .arquipelago .ilha').count() === TOTAL_MUNDOS, 'início com o arquipélago vivo da ementa');
  ok(await p.locator('.painel-jornada .retrato-vivo .tern-viva').count() === 1, 'a Tern viva no painel da jornada');
  ok(/Começar a jornada/.test(await p.locator('.btn-jornada').innerText()), 'botão "Começar a jornada"');
  ok((await p.locator('.btn-jornada').getAttribute('href')) === `#/licao/${IDS[0]}`, 'a jornada começa pela primeira lição');
  ok(/Nível 1/.test(await p.locator('.nivel-linha').innerText()) && /XP/.test(await p.locator('.placar').innerText()), 'placar com nível e XP');
  ok(await p.locator('.jornada-mapa .mundo').count() === TOTAL_MUNDOS, `mapa com os ${TOTAL_MUNDOS} mundos`);
  ok(await p.locator('.jornada-mapa .mundo-futuro').count() === TOTAL_MUNDOS - MUNDOS.length, 'mundos ainda não jogáveis aparecem travados');
  ok(await p.locator('.missao-link.travada').count() === IDS.length - 1, 'missões em ordem: só a primeira liberada');
  ok(await p.locator('html').getAttribute('lang') === 'pt-BR', 'idioma inicial PT');
  await p.goto(`${BASE}#/missao/${IDS[1]}`);
  await p.waitForSelector('.painel-jornada');
  ok(true, 'missão travada volta ao início');
  for (const id of IDS) { console.log('·', id); if (!(await jogarMissao(p, id))) break; }

  const st = await p.evaluate(k => JSON.parse(localStorage.getItem(k)), CHAVE);
  ok(IDS.every(id => st.missoes[id]?.concluida), 'todas as missões concluídas no progresso');

  await p.goto(BASE);
  await p.waitForSelector('.painel-jornada');
  ok(await p.locator('.missao-link.concluida').count() === IDS.length, 'mapa mostra as missões concluídas');
  ok(await p.locator('.cena-arquipelago .ilha.feito').count() === MUNDOS.length, 'ilhas dos mundos concluídos marcadas no arquipélago');
  ok(!/Nível 1\b/.test(await p.locator('.nivel-linha').innerText()), 'nível sobe com o XP');
  ok(await p.locator('.conq.ganha').count() >= MUNDOS.length, 'insígnias dos mundos ganhas');

  if (TEM_PROJETO) {
    const PROJ = ler('conteudo/projeto.json');
    ok((await p.locator('.btn-jornada').getAttribute('href')) === '#/projeto', 'missões concluídas levam ao projeto final');
    await p.goto(`${BASE}#/projeto`);
    await p.waitForSelector('.proj-pergunta');
    const responderProjeto = async escolher => {
      for (const q of PROJ.perguntas) {
        const bloco = p.locator(`.proj-pergunta[data-q="${q.id}"]`);
        if (q.resposta.tipo === 'escolha') await bloco.locator(`.proj-op-${escolher(q)}`).click();
        else await bloco.locator('input').fill(String(q.resposta.valor).replace('.', ','));
      }
      await p.locator('.proj-enviar').click();
      await p.waitForSelector('.proj-nota');
    };
    const critica = PROJ.perguntas.find(q => q.resposta.opcoes?.some(o => o.critico));
    if (critica) {
      await responderProjeto(q => q === critica ? q.resposta.opcoes.findIndex(o => o.critico) : q.resposta.opcoes.findIndex(o => o.ok));
      ok(/erro crítico/i.test(await p.locator('.proj-nota').innerText()), 'erro crítico reprova');
    }
    await responderProjeto(q => q.resposta.opcoes.findIndex(o => o.ok));
    ok(/Aprovado: 100 de 100/.test(await p.locator('.proj-nota h2').innerText()), 'projeto final aprovado');
  }

  await p.goto(`${BASE}#/diario`);
  await p.waitForSelector('.diario-regra');
  ok(await p.locator('.diario-regra').count() === IDS.length, 'diário com uma regra por missão');

  await p.goto(`${BASE}#/certificado`);
  await p.waitForSelector('.certificado');
  ok(new RegExp(`${IDS.length} missões`).test(await p.locator('.certificado').innerText()), `certificado cita as ${IDS.length} missões`);

  await p.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); for (const r of Object.values(s.missoes)) r.concluidaEm -= 2 * 86400000; localStorage.setItem(k, JSON.stringify(s)); }, CHAVE);
  await p.goto(`${BASE}#/revisao`);
  await p.reload();
  await p.waitForSelector('.rev-item');
  ok(true, 'revisão espaçada abre com perguntas vencidas');

  await p.goto(`${BASE}?lang=en#/`);
  await p.waitForSelector('.mundos');
  ok(new RegExp(`${TOTAL_MUNDOS} worlds`).test(await p.locator('.jornada-mapa h2').first().innerText()), 'tela em inglês');

  const cel = await b.newContext({ viewport: { width: 375, height: 800 }, locale: 'pt-BR', reducedMotion: 'reduce' });
  const pc = await cel.newPage();
  await pc.goto(`${BASE}#/diagnostico`);
  for (const id of IDS) {
    await pc.waitForSelector('.pergunta-diag');
    const rv = (DEF[id].revisao || []).find(r => r.resposta?.tipo === 'escolha');
    const ops = rv ? rv.resposta.opcoes : DEF[id].licao.confira.opcoes;
    await pc.locator(`.foco .opcao[data-op="${ops.findIndex(o => o.ok)}"]`).click();
    await pc.locator('.foco-rodape .btn').click();
    await pc.locator('.foco-rodape .btn').click();
  }
  await pc.waitForSelector('.resultado-diag');
  ok(new RegExp(`${IDS.length} de ${IDS.length}`).test(await pc.locator('.resultado-diag h1').innerText()), 'diagnóstico reconhece o que a pessoa já sabe');
  const segunda = IDS[2] || IDS[1];
  await pc.goto(`${BASE}#/licao/${segunda}`);
  await pc.waitForSelector('.licao');
  await passarLicao(pc, DEF[segunda], segunda);
  await pc.waitForSelector('.etapa-rotulo');
  ok(await pc.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'missão no celular sem rolagem lateral');
  await pc.goto(BASE);
  await pc.waitForSelector('.painel-jornada .m-voo');
  ok(await pc.evaluate(() => getComputedStyle(document.querySelector('.m-voo')).animationName) === 'none', 'com reduzir movimento a Tern fica parada');
  ok(await pc.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'início no celular sem rolagem lateral');

  if (AXE) {
    const actx = await b.newContext({ locale: 'pt-BR', bypassCSP: true, reducedMotion: 'reduce' });
    const salvo = await p.evaluate(k => localStorage.getItem(k), CHAVE);
    await actx.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [CHAVE, salvo]);
    const pa = await actx.newPage();
    const urls = ['', '#/diario', `#/licao/${IDS[0]}`, ...IDS.map(id => `#/missao/${id}`), '#/diagnostico', '#/certificado', ...(TEM_PROJETO ? ['#/projeto'] : [])];
    for (const url of urls) {
      await pa.goto(BASE + url); await pa.waitForTimeout(500);
      await pa.addScriptTag({ content: AXE });
      const r = await pa.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
      const graves = r.violations.filter(v => ['serious', 'critical'].includes(v.impact));
      graves.forEach(v => console.log('  axe', url, v.id, v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')));
      ok(!graves.length, `acessibilidade sem violações graves em ${url || 'início'}`);
    }
  } else console.log('  (axe-core não instalado: pulando acessibilidade)');

  ok(!envios.length, `nada enviado ao Supabase em localhost (${envios.length})`);
  ok(!erros.length, `sem erros no console: ${erros.slice(0, 3).join(' | ')}`);
  await b.close();
  console.log(`${oks} verificações ok, ${falhas} falharam`);
  process.exit(falhas ? 1 : 0);
})();
