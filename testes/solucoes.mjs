// Tern.net · como o teste ponta a ponta cumpre as bancadas de rede (as respostas saem das contas da logica.js).
// Usado por testes/jogo.mjs. Cada bancada nova ganha aqui a sua solução.

// Menor conjunto de enlaces candidatos que cumpre a meta da bancada "rede" (busca por tamanho crescente)
export function solucaoRede(b, M) {
  const nos = b.nos.map(n => n.id);
  const derrubar = b.modo === 'derrubar';
  const fixos = b.enlaces.filter(e => e.fixo);
  const livres = b.enlaces.map((e, i) => ({ e, i })).filter(x => !x.e.fixo);
  const meta = b.meta || { tipo: 'observar' };
  if (meta.tipo === 'observar') return [];
  if (meta.tipo === 'isolar') {
    const x = livres.find(({ e }) => !M.alcancaveis(meta.de, nos, b.enlaces.filter(y => y !== e)).has(meta.alvo));
    return [x.i];
  }
  const inicial = livres.filter(({ e }) => e.ligado ?? derrubar);
  for (let k = 0; k <= livres.length; k++) {
    const combos = [];
    const rec = (ini, sel) => { if (sel.length === k) { combos.push(sel); return; } for (let j = ini; j < livres.length; j++) rec(j + 1, [...sel, livres[j]]); };
    rec(0, []);
    for (const sel of combos) {
      const ativos = [...fixos, ...sel.map(x => x.e)];
      if (meta.orcamento != null && ativos.length > meta.orcamento) continue;
      const okMeta = meta.tipo === 'conectar' ? M.conectados(nos, ativos)
        : meta.tipo === 'redundante' ? M.redundante(nos, ativos)
          : meta.tipo === 'caminho' ? M.alcancaveis(meta.de, nos, ativos).has(meta.para) : false;
      if (okMeta) {
        // cliques = diferença entre o estado inicial e o desejado
        const quer = new Set(sel.map(x => x.i));
        return livres.filter(x => quer.has(x.i) !== inicial.includes(x)).map(x => x.i);
      }
    }
  }
  return [];
}

export async function resolverBancada(p, corpo, b, M) {
  if (b.tipo === 'rede') {
    const livres = b.enlaces.map((e, i) => ({ e, i })).filter(x => !x.e.fixo).map(x => x.i);
    for (const i of solucaoRede(b, M)) await corpo.locator('.enlace-chip').nth(livres.indexOf(i)).click();
    return;
  }
  if (b.tipo === 'subrede') {
    const tipo = b.meta?.tipo || 'observar';
    if (tipo === 'observar') return;
    if (tipo === 'prefixo') {
      const alvo = M.prefixoPara(b.meta.precisa);
      const r = corpo.locator('.sr-controle input[type=range]');
      await r.evaluate((el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, alvo);
    } else if (tipo === 'mesma') {
      for (const ip of b.hosts) if (M.mesmaRede(ip, b.ip, b.prefixo)) await corpo.locator(`.sr-host input[value="${ip}"]`).check();
    }
    await corpo.locator('button.btn').click();
    return;
  }
  if (b.tipo === 'rotas') {
    const noAr = b.enlaces.filter(e => !e.fora);
    const { caminho } = M.menorCaminho(b.de, b.para, b.nos.map(n => n.id), noAr);
    const nome = id => b.nos.find(n => n.id === id).nome.pt;
    for (const id of caminho.slice(1)) await corpo.locator('.chip', { hasText: `→ ${nome(id)} (` }).first().click();
    return;
  }
  if (b.tipo === 'transporte') { await corpo.locator('button.btn').first().click(); return; }
  if (b.tipo === 'fila') {
    if ((b.meta?.tipo || 'observar') === 'observar') return;
    const passo = b.passo ?? 5, min = b.min ?? b.chegadas;
    let c = min; while (M.fila(b.chegadas, c).tempo * 1000 > b.meta.maxMs) c += passo;
    await corpo.locator('input[type=range]').evaluate((el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, c);
    await corpo.locator('button.btn').click();
    return;
  }
  if (b.tipo === 'balancear') {
    if ((b.meta?.tipo || 'observar') === 'observar') return;
    // busca pesos inteiros de 0 a 10 (servidores no ar) sem estouro
    const vivos = b.servidores.map((x, i) => ({ x, i })).filter(o => !o.x.fora);
    const folga = b.meta.folga || 0;
    let achou = null;
    const rec = (k, pesos) => {
      if (achou) return;
      if (k === vivos.length) {
        const todos = b.servidores.map(() => 0); vivos.forEach((o, j) => { todos[o.i] = pesos[j]; });
        if (todos.every(p => p === 0)) return;
        const { estouros } = M.dividir(b.total, todos, b.servidores.map(x => x.capacidade * (1 - folga)));
        if (!estouros.some(Boolean)) achou = pesos;
        return;
      }
      for (let w = 0; w <= 10; w++) rec(k + 1, [...pesos, w]);
    };
    rec(0, []);
    const faixas = corpo.locator('input[type=range]');
    for (let j = 0; j < vivos.length; j++) await faixas.nth(j).evaluate((el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, achou[j]);
    await corpo.locator('button.btn').click();
    return;
  }
  throw new Error(`teste não sabe resolver a bancada ${b.tipo}`);
}
