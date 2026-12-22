# Tern.net

**Everything is connected.** Jogo grátis e open source da [Code Fauna](https://yucavalcante.com/code-fauna/) para aprender **redes de computadores**, em português e inglês.

![Tern.net: a andorinha-do-mar Tern sobre o arquipélago de ilhas geométricas](img/og.png)

Um arquipélago depende da circulação de mensagens para manter suas comunidades conectadas. Com a andorinha-do-mar Tern, você estabelece caminhos, diagnostica interrupções e entende o que acontece entre a origem e o destino de uma requisição. Ilhas são nós, rotas são enlaces e mensagens são tráfego.

*English below.*

## Estado: jogo completo

**Jogue em [yucavalcante.com/tern-net](https://yucavalcante.com/tern-net/).** Os 10 mundos têm 2 missões cada (20 no total) e o projeto final "A rede do arquipélago" fecha o curso com certificado. Cada missão começa com uma previsão e um grau de certeza, segue numa bancada que você mexe (rede com enlaces que caem, sub-redes em bits, rotas com custo, TCP x UDP com perdas, fila do porto, balanceador) e termina num caso novo sem ajuda. A ementa fica em [/ementa/](https://yucavalcante.com/tern-net/ementa/) e cada missão tem uma aula aberta para busca em `/aulas/<tema>/`.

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

A ementa segue o [GDD do Tern.net](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/tern-net.md) e o [documento mestre](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/documento-mestre.md) da Code Fauna.

## Como funciona

- HTML, CSS e JavaScript puros, sem build e sem dependências em produção. Fontes servidas pelo próprio site (Space Grotesk, Atkinson Hyperlegible e IBM Plex Mono, licença OFL).
- `js/ementa.js` guarda a ementa; todo texto é `{ pt, en }`. `js/i18n.js` guarda os textos fixos da página.
- `js/mapa.js` desenha o arquipélago em SVG. As mensagens escolhem, a cada ilha, o caminho com menos saltos; de tempos em tempos um enlace cai e as rotas mudam. Tudo é simulado: nenhum número do mapa é medição real.
- Acessibilidade: teclado em tudo, foco visível, botão para pausar as animações (e respeito a "reduzir movimento" do sistema), ilhas com nome e descrição para leitores de tela, ementa completa em lista, contraste conferido.
- Sem cadastro obrigatório: o progresso fica no navegador; a conta é opcional e só serve para guardar o progresso e emitir o certificado.
- O jogo fica em `js/jogo/` (motor das missões, bancadas em `bancadas.js` e `bancadas-trafego.js`, mapa do arquipélago, revisão espaçada, conta opcional e certificado). O conteúdo das missões é gerado por `python ferramentas/gerar_missoes.py` (missões em `ferramentas/missoes_ato*.py`, projeto em `ferramentas/projeto_final.py`) e as aulas por `python ferramentas/gerar_aulas.py`; o CI confere os dois com `--conferir`.
- Conta opcional (Supabase, tabela `progresso_net`): o SQL está em `supabase/esquema.sql`.
- `sw.js` deixa a página disponível offline depois da primeira visita. Depois de mudar arquivos, rode `python ferramentas/gerar_sw.py`.

## Rodar e testar

```bash
python3 -m http.server 8765        # abre em http://localhost:8765
node --test testes/ementa.test.mjs # ementa bilíngue e roteamento
npm i --no-save playwright axe-core && npx playwright install chromium
node testes/e2e/pagina.cjs         # navegador + acessibilidade (com o servidor rodando)
node testes/jogo.mjs http://localhost:8765/          # joga as 20 missões e o projeto final
node testes/acessibilidade.mjs http://localhost:8765/ # axe em todas as telas
```

## Licença

- Código: [AGPL-3.0](LICENSE). Pode estudar, modificar e redistribuir, mas quem publicar uma cópia ou versão modificada, mesmo só hospedando num site, precisa manter o código aberto sob a mesma licença.
- Textos educacionais (ementa e textos da página) e arte original (`img/`): [CC BY-NC-SA 4.0](LICENSE-CONTEUDO). Use em aulas e projetos sem fins lucrativos, citando a fonte. Uso comercial não é permitido.
- Nomes e logos da Code Fauna e do Tern.net: [política de marca](https://github.com/YUCAVALCANTE/code-fauna/blob/main/MARCA.md).
- Fontes em `fontes/`: SIL Open Font License 1.1.

Licenças definidas pela [decisão 0009](https://github.com/YUCAVALCANTE/code-fauna/blob/main/decisoes/0009-licencas-da-colecao.md) da Code Fauna.

---

## English

**Everything is connected.** A free, open source [Code Fauna](https://yucavalcante.com/code-fauna/) game to learn **computer networks**, in Portuguese and English. An archipelago depends on messages flowing to keep its communities connected: islands are nodes, routes are links and messages are traffic.

**Status:** complete. Play at [yucavalcante.com/tern-net](https://yucavalcante.com/tern-net/): 10 worlds (Nodes, Layers, Address, Names, Routes, Transport, Web, Traffic, Balance, Network) with 2 missions each, plus the final project "The archipelago network" and a certificate. The syllabus lives at /ementa/.

Plain HTML, CSS and JavaScript, no build step. Every text lives in both languages. Networks, addresses and timings are simulated to teach; nothing is a real measurement. Run `python3 -m http.server 8765` to try it locally. Code under AGPL-3.0, educational text and original art under CC BY-NC-SA 4.0, names and logos under the Code Fauna brand policy.
