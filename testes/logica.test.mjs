// Tern.net · contas puras do jogo (grafos, IPv4, tráfego), rodadas no Node: node --test testes/logica.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/jogo/logica.js';

const nos = ['A', 'B', 'C', 'D'];
const anel = [{ a: 'A', b: 'B' }, { a: 'B', b: 'C' }, { a: 'C', b: 'D' }, { a: 'D', b: 'A' }];

test('conectividade e pontos únicos de falha', () => {
  assert.equal(M.conectados(nos, anel), true);
  assert.equal(M.redundante(nos, anel), true);
  const linha = anel.slice(0, 3);
  assert.equal(M.redundante(nos, linha), false);
  assert.equal(M.pontosUnicos(nos, linha).length, 3);
  assert.equal(M.conectados(nos, anel.slice(0, 2)), false);
});

test('menor caminho por custo', () => {
  const e = [{ a: 'A', b: 'B', custo: 1 }, { a: 'B', b: 'C', custo: 1 }, { a: 'A', b: 'C', custo: 5 }];
  assert.deepEqual(M.menorCaminho('A', 'C', ['A', 'B', 'C'], e), { custo: 2, caminho: ['A', 'B', 'C'] });
  assert.equal(M.custoCaminho(['A', 'C'], e), 5);
  assert.equal(M.menorCaminho('A', 'C', ['A', 'B', 'C'], []), null);
});

test('IPv4 e sub-redes', () => {
  assert.equal(M.ipNum('10.0.0.1'), 167772161);
  assert.equal(M.numIp(167772161), '10.0.0.1');
  assert.equal(M.mascara(24), '255.255.255.0');
  assert.equal(M.mascara(26), '255.255.255.192');
  assert.equal(M.rede('192.168.1.77', 26), '192.168.1.64');
  assert.equal(M.broadcast('192.168.1.77', 26), '192.168.1.127');
  assert.equal(M.mesmaRede('192.168.1.10', '192.168.1.70', 26), false);
  assert.equal(M.mesmaRede('192.168.1.10', '192.168.1.60', 26), true);
  assert.equal(M.hostsUteis(24), 254);
  assert.equal(M.prefixoPara(50), 26);
  assert.equal(M.ipNum('300.1.1.1'), null);
});

test('tráfego: entrega, fila e divisão de carga', () => {
  assert.equal(M.tempoEntrega({ latenciaMs: 100, tamanhoMB: 10, vazaoMbps: 80 }), 1.1);
  assert.equal(M.fila(8, 10).rho, 0.8);
  assert.equal(M.fila(8, 10).tempo, 0.5);
  assert.equal(M.fila(10, 10).tempo, Infinity);
  assert.deepEqual(M.dividir(100, [50, 50], [40, 80]).estouros, [true, false]);
});

test('números em PT e EN', () => {
  assert.equal(M.lerNumero('12,5'), 12.5);
  assert.equal(M.conferirNumero('10', { valor: 10, tol: 0 }).ok, true);
  assert.equal(M.conferirNumero('20', { valor: 10, tol: 0, erros: [{ valor: 20 }] }).motivo, 'conhecido');
});

test('o exemplo resolvido das bancadas de rota é o caminho que a bancada aceita', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const pasta = new URL('../conteudo/missoes/', import.meta.url);
  let vistas = 0;
  for (const arquivo of readdirSync(pasta)) {
    const missao = JSON.parse(readFileSync(new URL(arquivo, pasta), 'utf8'));
    for (const passo of [...missao.etapas, missao.transferencia]) {
      const b = passo.bancada;
      if (b?.tipo !== 'rotas') continue;
      const melhor = M.menorCaminho(b.de, b.para, b.nos.map(n => n.id), b.enlaces.filter(e => !e.fora));
      for (const idioma of ['pt', 'en']) {
        const dica = passo.pistas.at(-1)[idioma];
        assert.ok(dica.includes(`**${melhor.custo}`), `${arquivo} (${idioma}): custo ${melhor.custo} não está em "${dica}"`);
        const onde = melhor.caminho.map(id => { const n = b.nos.find(x => x.id === id).nome; return dica.indexOf(n[idioma] ?? n); });
        assert.ok(onde.every((p, i) => p >= 0 && (!i || p > onde[i - 1])), `${arquivo} (${idioma}): rota ${melhor.caminho} não está em "${dica}"`);
      }
      vistas++;
    }
  }
  assert.ok(vistas >= 3, `só ${vistas} bancadas de rota encontradas`);
});
