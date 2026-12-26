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

### Nível avançado: A Grande Travessia

São **20 missões do curso + 16 avançadas**. O nível avançado fica em `#/travessia`: um cabo submarino do Ártico à Antártida, com 16 estações e 75 exercícios (cerca de 13 horas, à parte do curso). Cada estação abre quando o mundo dela é concluído; quem terminou o curso já encontra todas abertas. O progresso fica numa chave separada (`avancado`), com selo próprio: não dá XP, não muda o percentual nem o certificado.

| Estação | Missão | O que se faz | Abre com o mundo |
|---|---|---|---|
| 01 · Colônia do Gelo | Cortar o bloco sem sobrepor | Sub-redes de tamanhos diferentes no mesmo bloco, e o resumo de rotas. | 03 |
| 02 · Fiorde das Trilhas | A rota mais específica vence | Ler e escrever tabelas de rotas, com rota reserva e buraco negro de propósito. | 05 |
| 03 · Geleira das Cordas | Uma fiação, várias redes | VLAN, tronco, roteamento entre VLANs, spanning tree e DHCP com relé. | 02 |
| 04 · Vulcão dos Sinais | O mapa que todos têm igual | OSPF: vizinhança, custo, caminho reserva e manutenção sem queda. | 05 |
| 05 · Estreito das Bandeiras | O tráfego entre vizinhos que não obedecem você | BGP: anunciar, escolher saída e entrada, não vazar rota e assinar a origem. | 05 |
| 06 · Dunas Sem Fim | Endereço que não acaba | IPv6 na prática: escrita, SLAAC, delegação, firewall sem NAT e pilha dupla. | 03 |
| 07 · Vila dos Muros Brancos | Uma porta para a vila inteira | NAT por dentro: tradução, portas publicadas, volta por dentro e o NAT da operadora. | 03 |
| 08 · Fortaleza do Rochedo | A primeira regra que casa decide | Firewall com estado: ordem, sombra, DMZ e o caminho único da administração. | 10 |
| 09 · Aqueduto das Marés | Enlace rápido, transferência lenta | Janela, produto banda-atraso, partida lenta e o preço de cada perda. | 06 |
| 10 · Ponte Baixa | Abre a página e trava no meio | MTU, MSS, o aviso ICMP e o buraco negro que só engole pacote grande. | 06 |
| 11 · Observatório das Ondas | A captura não tem opinião | Ler pacotes: filtros, RTT, retransmissão e de quem é a culpa. | 06 |
| 12 · Faróis dos Nomes | Quem responde pelo nome | Zona, delegação, TTL, troca de servidor e a corrente do DNSSEC. | 04 |
| 13 · Cofre dos Selos | Quem assinou quem assinou | Cadeia de certificados, nomes, renovação de verdade e clientes velhos e novos. | 07 |
| 14 · Trilhos do Trópico | A página que chega antes de ser pedida | Cache no navegador e na borda, vazamento de página pessoal, HTTP/2 e HTTP/3. | 07 |
| 15 · Docas do Equilíbrio | Muitos cais, uma fila só | Checagem que enxerga, pesos, retirada sem corte, afinidade e novas tentativas. | 09 |
| 16 · Estação Antártica | A rede inteira é sua | Projeto aberto: medir, socorrer uma rede quebrada e desenhar a sua do zero. | 10 |

A ementa segue o [GDD do Tern.net](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/tern-net.md) e o [documento mestre](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/documento-mestre.md) da Code Fauna.

## Como funciona

- HTML, CSS e JavaScript puros, sem build e sem dependências em produção. Fontes servidas pelo próprio site (Space Grotesk, Atkinson Hyperlegible e IBM Plex Mono, licença OFL).
- `js/ementa.js` guarda a ementa; todo texto é `{ pt, en }`. `js/i18n.js` guarda os textos fixos da página.
- `js/mapa.js` desenha o arquipélago em SVG. As mensagens escolhem, a cada ilha, o caminho com menos saltos; de tempos em tempos um enlace cai e as rotas mudam. Tudo é simulado: nenhum número do mapa é medição real.
- Acessibilidade: teclado em tudo, foco visível, botão para pausar as animações (e respeito a "reduzir movimento" do sistema), ilhas com nome e descrição para leitores de tela, ementa completa em lista, contraste conferido.
- Sem cadastro obrigatório: o progresso fica no navegador; a conta é opcional e só serve para guardar o progresso e emitir o certificado.
- O jogo fica em `js/jogo/` (motor das missões, bancadas em `bancadas.js` e `bancadas-trafego.js`, mapa do arquipélago, revisão espaçada, conta opcional e certificado). O conteúdo das missões é gerado por `python ferramentas/gerar_missoes.py` (missões em `ferramentas/missoes_ato*.py`, projeto em `ferramentas/projeto_final.py`) e as aulas por `python ferramentas/gerar_aulas.py`; o CI confere os dois com `--conferir`.
- O nível avançado fica em `js/travessia/`: `sim/` são os simuladores (endereços, comutação, rotas, OSPF, BGP, NAT, firewall, TCP, DNS, TLS, cache, balanceamento), `casos/` tem uma estação por arquivo, e as telas ficam em `mapa.js`, `estacao.js`, `exercicio.js` e `vistas.js`. Uma resposta é aceita pelo que a rede simulada faz, nunca por comparação de texto. O índice e as ilhas saem de `node ferramentas/arte/gerar_travessia.mjs` (o CI usa `--conferir`).
- Conta opcional (Supabase, tabela `progresso_net`): o SQL está em `supabase/esquema.sql`.
- `sw.js` deixa a página disponível offline depois da primeira visita. Depois de mudar arquivos, rode `python ferramentas/gerar_sw.py`.

## Rodar e testar

```bash
python3 -m http.server 8765        # abre em http://localhost:8765
node --test testes/ementa.test.mjs # ementa bilíngue e roteamento
npm i --no-save playwright axe-core && npx playwright install chromium
node testes/e2e/pagina.cjs         # navegador + acessibilidade (com o servidor rodando)
node testes/jogo.mjs http://localhost:8765/          # joga as 20 missões e o projeto final
node --test testes/travessia.test.mjs                 # nível avançado: simuladores, soluções e progresso
node testes/travessia.mjs http://localhost:8765/      # joga as estações no navegador, com axe e 320 px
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

**Advanced level, The Great Crossing** (`#/travessia`): 16 optional stations on top of the 20 course missions, about 13 extra hours. You size subnets, write VLAN, OSPF, BGP, NAT, firewall, DNS and TLS configurations, read packet captures and tune TCP, caches and load balancers on simulated networks that show where a packet stopped. Answers are judged by behaviour, so several solutions pass. It has its own progress and seal, gives no XP and never affects the certificate.

Plain HTML, CSS and JavaScript, no build step. Every text lives in both languages. Networks, addresses and timings are simulated to teach; nothing is a real measurement. Run `python3 -m http.server 8765` to try it locally. Code under AGPL-3.0, educational text and original art under CC BY-NC-SA 4.0, names and logos under the Code Fauna brand policy.
