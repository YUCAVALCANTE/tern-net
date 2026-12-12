# Tern.net

**Everything is connected.** Jogo grátis e open source da [Code Fauna](https://yucavalcante.com/code-fauna/) para aprender **redes de computadores**, em português e inglês.

![Tern.net: a andorinha-do-mar Tern sobre o arquipélago de ilhas geométricas](img/og.png)

Um arquipélago depende da circulação de mensagens para manter suas comunidades conectadas. Com a andorinha-do-mar Tern, você estabelece caminhos, diagnostica interrupções e entende o que acontece entre a origem e o destino de uma requisição. Ilhas são nós, rotas são enlaces e mensagens são tráfego.

*English below.*

## Estado: página inicial com a ementa

O jogo ainda **não é jogável**. Esta primeira versão publica a página do curso: o mapa animado do arquipélago (cada ilha é um mundo), a jornada em quatro atos, a ementa dos 10 mundos, o ciclo de uma missão, a missão de referência, os personagens e o projeto final.

| Ato | Mundo | Competência |
|---|---|---|
| 1 · Ilhas | 01 · Nodes | Topologia e cliente-servidor |
| 1 · Ilhas | 02 · Layers | Modelos OSI e TCP/IP |
| 2 · Endereços | 03 · Address | Endereços IP e sub-redes |
| 2 · Endereços | 04 · Names | DNS |
| 2 · Endereços | 05 · Routes | Roteamento |
| 3 · Tráfego | 06 · Transport | TCP e UDP |
| 3 · Tráfego | 07 · Web | HTTP e HTTPS |
| 3 · Tráfego | 08 · Traffic | Latência, vazão e congestionamento |
| 4 · Conectividade | 09 · Balance | Distribuição de carga e redundância |
| 4 · Conectividade | 10 · Network | Projeto de rede |

A ementa segue o [GDD do Tern.net](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/tern-net.md) e o [documento mestre](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/documento-mestre.md) da Code Fauna. O próximo passo é o protótipo do MVP descrito no GDD: mapa de nós e enlaces, envio de mensagens, resolução DNS e comparação de latências.

## Como funciona

- HTML, CSS e JavaScript puros, sem build e sem dependências em produção. Fontes servidas pelo próprio site (Space Grotesk, Atkinson Hyperlegible e IBM Plex Mono, licença OFL).
- `js/ementa.js` guarda a ementa; todo texto é `{ pt, en }`. `js/i18n.js` guarda os textos fixos da página.
- `js/mapa.js` desenha o arquipélago em SVG. As mensagens escolhem, a cada ilha, o caminho com menos saltos; de tempos em tempos um enlace cai e as rotas mudam. Tudo é simulado: nenhum número do mapa é medição real.
- Acessibilidade: teclado em tudo, foco visível, botão para pausar as animações (e respeito a "reduzir movimento" do sistema), ilhas com nome e descrição para leitores de tela, ementa completa em lista, contraste conferido.
- Sem cadastro, sem rastreamento: só o idioma e a escolha de movimento ficam no navegador.
- `sw.js` deixa a página disponível offline depois da primeira visita. Depois de mudar arquivos, rode `python ferramentas/gerar_sw.py`.

## Rodar e testar

```bash
python3 -m http.server 8765        # abre em http://localhost:8765
node --test testes/ementa.test.mjs # ementa bilíngue e roteamento
npm i --no-save playwright axe-core && npx playwright install chromium
node testes/e2e/pagina.cjs         # navegador + acessibilidade (com o servidor rodando)
```

## Licença

Ainda não definida para este jogo (decisão pendente no documento mestre). As fontes em `fontes/` seguem a SIL Open Font License 1.1.

---

## English

**Everything is connected.** A free, open source [Code Fauna](https://yucavalcante.com/code-fauna/) game to learn **computer networks**, in Portuguese and English. An archipelago depends on messages flowing to keep its communities connected: islands are nodes, routes are links and messages are traffic.

**Status:** not playable yet. This first release is the course page: the animated archipelago map (each island is a world), the four-act journey, the syllabus of the 10 worlds (Nodes, Layers, Address, Names, Routes, Transport, Web, Traffic, Balance, Network), the mission loop, the reference mission, the characters and the final project.

Plain HTML, CSS and JavaScript, no build step. Every text lives in both languages. The map simulates fewest-hop routing and link failures; nothing on it is a real measurement. Run `python3 -m http.server 8765` to try it locally. License not yet defined.
