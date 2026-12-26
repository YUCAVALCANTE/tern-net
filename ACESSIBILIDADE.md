# Acessibilidade do Tern.net

Este arquivo registra o que já foi conferido, o que foi corrigido e o que ainda falta. Ele **não é uma declaração de conformidade** com a WCAG: é o registro de uma auditoria automática e de conferências à mão, no mesmo padrão do Silk.web.

## Auditoria automática de 13/12/2026

**Como foi feita:** axe-core 4.14 no Chromium (Playwright), com as regras WCAG 2.0, 2.1 e 2.2 A/AA e as boas práticas do axe. Rodou em três tamanhos: computador (1280 × 900), celular emulado (iPhone 13) e tela estreita de 320 px. Além do axe, o teste confere a rolagem horizontal (reflow, WCAG 1.4.10) e os alvos de toque menores que 24 px (WCAG 2.5.8; links no meio do texto são exceção). O script está em `testes/acessibilidade.mjs` e roda no GitHub a cada envio e a cada pull request (job "acessibilidade"). O teste roda sem rede externa (sem Supabase e sem CDN), como quem joga sem conta.

**Telas auditadas:** a página do curso (ementa) em português e em inglês, nos temas claro e escuro, a página 404 e, desde 22/12/2026, as telas do jogo (início em português e inglês, lição, missão, diário de bordo, diagnóstico) e duas aulas para busca.

**Nível avançado (26/12/2026):** o mapa da travessia e as estações entraram na auditoria (`testes/travessia.mjs`), com o mapa da rede, a captura e o editor em computador, celular e 320 px. Cada desenho tem alternativa em texto (lista de cabos, lista de testes com o motivo da falha, terminal). O editor é uma caixa de texto comum: Tab sai dele e Ctrl+Enter testa.

### O que foi encontrado

Antes: 0 apontamentos. A página já estava em dia.

| Problema | Critério | Correção |
|---|---|---|
| Nenhum problema encontrado nesta auditoria | — | A página já estava em dia: o teste entrou no CI para que continue assim. |

**Resultado:** 0 problemas em todas as telas, nos três tamanhos.

### Conferido à mão

- Teclado: o foco aparece em todos os links e botões.
- Movimento: o botão "Pausar animação" para o mapa do arquipélago, que também respeita "reduzir movimento" do sistema.

## O que ainda falta

1. Quando o jogo existir: auditar todas as telas dele (modelo de experiência do Coral.py e do Silk.web) e acrescentar ao teste.
2. Leitor de tela de verdade (NVDA, VoiceOver, TalkBack), principalmente o mapa interativo.
3. Celular real: o teste usa emulação.

## Como rodar

```
python -m http.server 8000
npm i --no-save playwright axe-core
node testes/acessibilidade.mjs http://localhost:8000/
```
