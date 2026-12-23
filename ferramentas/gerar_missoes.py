#!/usr/bin/env python3
"""Tern.net · conteúdo das missões (Ato I, mundos 01 e 02, neste arquivo; os outros atos em ferramentas/missoes_ato*.py).

Fonte única do conteúdo do jogo: este arquivo gera conteudo/mundos.json e conteudo/missoes/<id>.json.
    python3 ferramentas/gerar_missoes.py            # grava os arquivos
    python3 ferramentas/gerar_missoes.py --conferir # só confere se os arquivos estão em dia (usado no CI)

Formato de uma etapa (lido por js/jogo/motor.js):
    pergunta   texto da personagem (pode ter **destaque**); quem: tern | beacon | gale
    dados      tabela mostrada junto (opcional)
    previsao   { pergunta, opcoes, certa, explica }: escolher e dizer a certeza ANTES de ver a bancada
    bancada    { tipo, ... } uma das bancadas de js/jogo/bancadas.js e bancadas-trafego.js
    resposta   { tipo: 'meta' } (vale a meta da bancada) | { tipo: 'escolha', opcoes } | { tipo: 'numero', valor, tol, erros }
    esperarMeta  com bancada de meta e resposta de escolha: a pergunta só aparece depois da meta
    pistas     degraus; o último é sempre um exemplo resolvido
    concluir   texto depois do acerto;  regra: frase para o diário de bordo
Toda rede, endereço e tempo é inventado para ensinar (a interface rotula toda simulação).
"""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DEST = RAIZ / "conteudo"

sys.path.insert(0, str(RAIZ / "ferramentas"))
from textos import P, op, termo  # noqa: E402


def no(i, pt, en, x, y, tipo="ilha"):
    return {"id": i, "nome": P(pt, en), "x": x, "y": y, "tipo": tipo}


def enl(a, b, **k):
    return {"a": a, "b": b, **k}


# ===================================================================================================
# MUNDO 01 · NODES
# ===================================================================================================
PAPEIS = [
    {"id": "cliente", "texto": P("Cliente (pede)", "Client (asks)")},
    {"id": "servidor", "texto": P("Servidor (atende)", "Server (serves)")},
    {"id": "passagem", "texto": P("Nó de passagem (só repassa)", "Relay node (only forwards)")},
]

duas_ilhas = {
    "id": "duas-ilhas-um-servico", "mundo": "01", "quem": "tern",
    "titulo": P("Duas ilhas, um serviço", "Two islands, one service"),
    "seo": {"slug": "nos-enlaces-cliente-servidor", "titulo": P("Nós, enlaces e cliente-servidor: aula grátis de redes com exercícios", "Nodes, links and client-server: free networking lesson with exercises"),
            "descricao": P("Entenda o que são nós e enlaces, a diferença entre cliente e servidor e as topologias estrela, anel e malha, ligando ilhas numa rede simulada.",
                           "Understand nodes and links, the difference between client and server and the star, ring and mesh topologies, by connecting islands in a simulated network.")},
    "abertura": P("O mural de avisos do arquipélago fica na Ilha do Farol. Toda manhã, a Vila e o Porto querem ler o mural, e quem leva o pedido e traz a resposta é a Tern. Antes de abrir qualquer rota, é preciso saber quem pede, quem responde e por onde a mensagem passa.",
                  "The archipelago's notice board is on Lighthouse Island. Every morning, the Village and the Harbour want to read it, and Tern carries the request and brings back the answer. Before opening any route, we need to know who asks, who answers and which way the message goes."),
    "licao": {
        "ideia": [P("Uma rede é feita de **nós** (quem manda e recebe mensagens: computadores, celulares, roteadores) ligados por **enlaces** (o cabo, o Wi-Fi, a fibra).",
                    "A network is made of **nodes** (whatever sends and receives messages: computers, phones, routers) joined by **links** (the cable, the Wi-Fi, the fibre)."),
                  P("Quase tudo na internet é uma conversa de **cliente e servidor**: o cliente pede (“me mostra o mural”), o servidor atende (manda o mural). Entre os dois, podem existir nós que só **repassam** a mensagem. O desenho de quem liga com quem é a **topologia**.",
                    "Almost everything on the internet is a **client-server** conversation: the client asks (“show me the board”), the server answers (sends the board). Between them, there may be nodes that only **forward** the message. The drawing of who connects to whom is the **topology**.")],
        "termos": [
            termo("Nó", "Node", "Qualquer aparelho que manda, recebe ou repassa mensagens na rede.", "Any device that sends, receives or forwards messages on the network.",
                  "Seu celular, o notebook, o roteador de casa.", "Your phone, the laptop, the home router.", "Cada ilha do arquipélago.", "Each island in the archipelago."),
            termo("Enlace", "Link", "A ligação direta entre dois nós: cabo, fibra, rádio ou Wi-Fi.", "The direct connection between two nodes: cable, fibre, radio or Wi-Fi.",
                  "O cabo entre o computador e o roteador.", "The cable between the computer and the router.", "A rota marcada entre duas ilhas.", "The marked route between two islands."),
            termo("Cliente e servidor", "Client and server", "O **cliente** pede um serviço; o **servidor** fica esperando pedidos e responde. É um papel na conversa, não um tipo de máquina.",
                  "The **client** asks for a service; the **server** waits for requests and answers. It's a role in the conversation, not a kind of machine.",
                  "O navegador (cliente) pede a página ao site (servidor).", "The browser (client) asks the website (server) for the page.", "A Vila pede o mural; o Farol responde.", "The Village asks for the board; the Lighthouse answers."),
            termo("Topologia", "Topology", "O desenho das ligações. **Estrela**: todos ligados a um centro. **Anel**: cada um ligado a dois vizinhos, fechando uma volta. **Malha**: muitos caminhos, cada nó ligado a vários.",
                  "The shape of the connections. **Star**: everyone joined to a centre. **Ring**: each one joined to two neighbours, closing a loop. **Mesh**: many paths, each node joined to several.",
                  "O Wi-Fi de casa é uma estrela em volta do roteador.", "Home Wi-Fi is a star around the router.", "O mapa do arquipélago é uma malha.", "The archipelago map is a mesh."),
        ],
        "exemplo": {
            "contexto": P("Três ilhas em estrela: o **Farol** no centro, com o mural, e a **Vila** e o **Porto** ligados a ele. Veja a mensagem saindo da Vila.",
                          "Three islands in a star: the **Lighthouse** in the centre, with the board, and the **Village** and **Harbour** joined to it. Watch the message leaving the Village."),
            "passos": [P("A Vila **pede** o mural: ela é a cliente.", "The Village **asks** for the board: it's the client."),
                       P("O Farol guarda o mural e **responde**: ele é o servidor.", "The Lighthouse keeps the board and **answers**: it's the server."),
                       P("Dois enlaces bastam para as três ilhas se alcançarem.", "Two links are enough for the three islands to reach each other.")],
            "bancada": {"tipo": "rede", "modo": "derrubar", "meta": {"tipo": "observar"}, "mostrarUnicos": False, "largura": 560, "altura": 300,
                        "nos": [no("F", "Farol", "Lighthouse", 280, 120, "servidor"), no("V", "Vila", "Village", 100, 210, "casa"), no("P", "Porto", "Harbour", 460, 210, "casa")],
                        "enlaces": [enl("V", "F"), enl("F", "P")], "pacote": {"de": "V", "para": "F"}},
            "conclusao": P("Se a Vila também fosse guardar um mural e o Porto pedisse a ela, a Vila seria servidora nessa conversa. Cliente e servidor são papéis, não etiquetas fixas.",
                           "If the Village kept a board too and the Harbour asked it, the Village would be the server in that conversation. Client and server are roles, not fixed labels."),
        },
        "confira": {
            "pergunta": P("Você abre um vídeo no celular. Nessa conversa, quem é o cliente?", "You open a video on your phone. In this conversation, who is the client?"),
            "opcoes": [op("O site de vídeos, porque ele é bem maior", "The video site, because it's much bigger", False, "Tamanho não define o papel. O site atende o pedido: é o servidor.", "Size doesn't decide the role. The site answers the request: it's the server."),
                       op("O celular, porque ele pede o vídeo", "The phone, because it asks for the video", True, "Isso: quem pede é o cliente.", "Right: whoever asks is the client."),
                       op("O roteador de casa", "The home router", False, "O roteador só repassa as mensagens: é um nó de passagem.", "The router only forwards the messages: it's a relay node.")],
        },
    },
    "etapas": [
        {
            "pergunta": [P("Hoje de manhã passaram três mensagens pelo arquipélago. Me ajuda a anotar o **papel** de cada ilha nessas conversas?", "Three messages crossed the archipelago this morning. Will you help me note down the **role** of each island in these conversations?")],
            "bancada": {"tipo": "classificar", "titulo": P("Quem faz o quê", "Who does what"), "categorias": PAPEIS, "itens": [
                {"texto": P("**Farol**: guarda o mural e manda uma cópia a quem pedir", "**Lighthouse**: keeps the board and sends a copy to whoever asks"), "certa": "servidor", "fb": P("Quem espera pedidos e responde é o servidor.", "Whoever waits for requests and answers is the server.")},
                {"texto": P("**Vila**: pede o mural para ler os avisos", "**Village**: asks for the board to read the notices"), "certa": "cliente", "fb": P("Quem pede é o cliente.", "Whoever asks is the client.")},
                {"texto": P("**Recife**: fica no meio do caminho e só passa a mensagem adiante", "**Reef**: sits in the middle of the route and just passes the message on"), "certa": "passagem", "fb": P("O Recife não pede nem responde nada: só repassa.", "The Reef neither asks nor answers anything: it only forwards.")},
                {"texto": P("**Porto**: pede a previsão do tempo ao Farol", "**Harbour**: asks the Lighthouse for the weather forecast"), "certa": "cliente", "fb": P("Pedir a previsão faz do Porto o cliente.", "Asking for the forecast makes the Harbour the client.")},
            ]},
            "resposta": {"tipo": "meta"},
            "pistas": [P("Para cada ilha: ela pede, responde ou só repassa?", "For each island: does it ask, answer or just forward?"),
                       P("O servidor é quem tem o que os outros querem (o mural, a previsão).", "The server is whoever has what the others want (the board, the forecast)."),
                       P("Exemplo resolvido: Farol → servidor; Vila e Porto → clientes; Recife → nó de passagem.", "Worked example: Lighthouse → server; Village and Harbour → clients; Reef → relay node.")],
            "regra": P("Cliente pede, servidor responde, nó de passagem repassa. O papel é da conversa, não da máquina.", "The client asks, the server answers, a relay forwards. The role belongs to the conversation, not the machine."),
        },
        {
            "quem": "gale",
            "pergunta": [P("Sou a Gale, cuido dos enlaces. Tenho rádio para poucas ligações. Ligue a **Vila**, o **Porto** e o **Farol** para que todos se alcancem, gastando o mínimo.", "I'm Gale, I look after the links. I have radios for only a few connections. Join the **Village**, **Harbour** and **Lighthouse** so everyone reaches everyone, spending as little as possible.")],
            "previsao": {"pergunta": P("Com 3 ilhas, quantos enlaces **no mínimo** para todas se alcançarem?", "With 3 islands, how many links **at least** for all of them to reach each other?"),
                         "opcoes": [P("1", "1"), P("2", "2"), P("3", "3")], "certa": 1,
                         "explica": P("Cada enlace novo pode juntar uma ilha que estava sozinha. Para juntar 3 ilhas, bastam 2. Com n nós, o mínimo é n − 1.", "Each new link can join one island that was on its own. To join 3 islands, 2 are enough. With n nodes, the minimum is n − 1.")},
            "bancada": {"tipo": "rede", "titulo": P("Ligar as ilhas", "Join the islands"), "instrucao": P("Ligue enlaces até todas as ilhas se alcançarem, com no máximo 2.", "Switch on links until all islands reach each other, using at most 2."),
                        "modo": "construir", "mostrarUnicos": False, "largura": 560, "altura": 300,
                        "nos": [no("F", "Farol", "Lighthouse", 280, 90, "servidor"), no("V", "Vila", "Village", 110, 220, "casa"), no("P", "Porto", "Harbour", 450, 220, "casa")],
                        "enlaces": [enl("V", "F"), enl("F", "P"), enl("V", "P")], "pacote": {"de": "P", "para": "F"},
                        "meta": {"tipo": "conectar", "orcamento": 2, "ok": P("As três ilhas se alcançam com 2 enlaces.", "All three islands reach each other with 2 links.")}},
            "resposta": {"tipo": "meta"},
            "pistas": [P("Um enlace junta só duas ilhas. Quantos faltam para a terceira?", "A link joins only two islands. How many more for the third?"),
                       P("Uma mensagem pode passar por uma ilha no meio do caminho.", "A message can pass through an island in the middle."),
                       P("Exemplo resolvido: ligue Vila–Farol e Farol–Porto. O Porto alcança a Vila passando pelo Farol: 2 enlaces.", "Worked example: switch on Village–Lighthouse and Lighthouse–Harbour. The Harbour reaches the Village through the Lighthouse: 2 links.")],
            "concluir": P("Qualquer par de enlaces funciona aqui. Mas repare: com 2 enlaces, uma das ilhas virou passagem obrigatória para as outras duas.", "Any pair of links works here. But notice: with 2 links, one island became a mandatory stop for the other two."),
            "regra": P("Para ligar n ilhas, bastam n − 1 enlaces; menos que isso, alguém fica de fora.", "To join n islands, n − 1 links are enough; fewer than that and someone is left out."),
        },
        {
            "quem": "beacon",
            "pergunta": [P("Sou o Beacon, faço os mapas. Cinco ilhas querem conversar. Em **estrela**, cada uma liga a um centro: 4 enlaces. E em **malha completa**, cada ilha ligada **direto** a todas as outras?", "I'm Beacon, I make the maps. Five islands want to talk. In a **star**, each joins a centre: 4 links. And in a **full mesh**, each island joined **directly** to all the others?")],
            "previsao": {"pergunta": P("A malha completa de 5 ilhas precisa de…", "A full mesh of 5 islands needs…"),
                         "opcoes": [P("uns 5 enlaces, quase igual à estrela", "about 5 links, almost the same as the star"), P("o dobro da estrela, 8", "twice the star, 8"), P("bem mais: 10", "a lot more: 10")], "certa": 2,
                         "explica": P("Cada uma das 5 ilhas liga às outras 4 (5 × 4 = 20), mas assim cada enlace foi contado duas vezes, uma de cada ponta: 20 ÷ 2 = 10. A malha cresce muito mais rápido que a estrela.", "Each of the 5 islands joins the other 4 (5 × 4 = 20), but that counts every link twice, once from each end: 20 ÷ 2 = 10. A mesh grows much faster than a star.")},
            "resposta": {"tipo": "numero", "valor": 10, "tol": 0, "casas": 0, "unidade": P("enlaces", "links"),
                         "pergunta": P("Quantos enlaces tem a **malha completa** de 5 ilhas?", "How many links does the **full mesh** of 5 islands have?"),
                         "erros": [{"valor": 20, "fb": P("20 conta cada enlace duas vezes (de A para B e de B para A). Um enlace é um só: divida por 2.", "20 counts each link twice (A to B and B to A). A link is just one: divide by 2.")},
                                   {"valor": 25, "fb": P("5 × 5 incluiria cada ilha ligada a ela mesma. Cada ilha liga só às outras 4.", "5 × 5 would include each island joined to itself. Each island joins only the other 4.")},
                                   {"valor": 4, "fb": P("4 é a estrela. Na malha, todo par de ilhas tem o próprio enlace.", "4 is the star. In a mesh, every pair of islands has its own link.")}]},
            "pistas": [P("Quantas ligações saem de cada ilha?", "How many connections leave each island?"),
                       P("5 ilhas × 4 ligações cada, mas cada enlace tem duas pontas.", "5 islands × 4 connections each, but each link has two ends."),
                       P("Exemplo resolvido: 5 × 4 = 20 pontas de enlace; 20 ÷ 2 = **10 enlaces**.", "Worked example: 5 × 4 = 20 link ends; 20 ÷ 2 = **10 links**.")],
            "concluir": P("Malha dá muitos caminhos, mas custa caro: com n ilhas são n × (n − 1) ÷ 2 enlaces. Por isso as redes reais misturam: estrela dentro de casa, malha parcial entre cidades.", "A mesh gives many paths, but it's costly: with n islands it takes n × (n − 1) ÷ 2 links. That's why real networks mix: a star at home, a partial mesh between cities."),
            "regra": P("Estrela: n − 1 enlaces, um centro. Malha completa: n × (n − 1) ÷ 2 enlaces, muitos caminhos.", "Star: n − 1 links, one centre. Full mesh: n × (n − 1) ÷ 2 links, many paths."),
        },
    ],
    "transferencia": {
        "quem": "beacon",
        "pergunta": [P("Agora fora do arquipélago: a rede de uma escola. Anote o papel de cada aparelho na conversa descrita.", "Now outside the archipelago: a school network. Note the role of each device in the conversation described.")],
        "bancada": {"tipo": "classificar", "titulo": P("A rede da escola", "The school network"), "categorias": PAPEIS, "itens": [
            {"texto": P("a **impressora compartilhada**, que recebe trabalhos de impressão", "the **shared printer**, which receives print jobs"), "certa": "servidor", "fb": P("Ela atende pedidos de impressão: é o servidor dessa conversa.", "It serves print requests: it's the server in that conversation.")},
            {"texto": P("o **computador da secretaria**, que manda imprimir um boletim", "the **office computer**, which sends a report card to print"), "certa": "cliente", "fb": P("Quem manda o pedido é o cliente.", "Whoever sends the request is the client.")},
            {"texto": P("o **switch** do corredor, que liga os cabos e só passa os dados", "the corridor **switch**, which joins the cables and just passes data along"), "certa": "passagem", "fb": P("O switch não pede nem atende: repassa.", "The switch neither asks nor serves: it forwards.")},
            {"texto": P("o **site da escola**, que entrega o calendário a quem acessa", "the **school website**, which delivers the calendar to visitors"), "certa": "servidor", "fb": P("Entrega o calendário a quem pede: servidor.", "It delivers the calendar to whoever asks: server.")},
            {"texto": P("o **celular de um aluno** abrindo o calendário", "a **student's phone** opening the calendar"), "certa": "cliente", "fb": P("Abre (pede) o calendário: cliente.", "It opens (asks for) the calendar: client.")},
        ]},
        "resposta": {"tipo": "meta"},
        "pistas": [P("Leia o verbo de cada linha: pede, atende ou passa adiante?", "Read the verb in each line: asks, serves or passes on?"),
                   P("Uma impressora também pode ser servidora: ela atende pedidos.", "A printer can be a server too: it serves requests."),
                   P("Exemplo resolvido: impressora e site → servidores; secretaria e celular → clientes; switch → passagem.", "Worked example: printer and website → servers; office and phone → clients; switch → relay.")],
        "regra": P("Servidor não é só “computadorzão”: qualquer aparelho que atende pedidos faz esse papel.", "A server isn't just a “big computer”: any device that serves requests plays that role."),
    },
    "revisao": [{"quem": "tern", "pergunta": P("Num jogo online, o computador de quem joga é, na conversa com o jogo…", "In an online game, the player's computer is, in the conversation with the game…"),
                 "resposta": {"tipo": "escolha", "opcoes": [
                     op("o servidor", "the server", False, "O servidor é o do jogo, que guarda a partida e atende todos.", "The server is the game's, which holds the match and serves everyone."),
                     op("o cliente", "the client", True, "Isso: ele pede e recebe o estado da partida.", "Right: it asks for and receives the state of the match."),
                     op("um enlace", "a link", False, "Enlace é a ligação, não o aparelho.", "A link is the connection, not the device.")]}},
                {"quem": "beacon", "pergunta": P("Quantos enlaces tem uma malha completa de 4 ilhas?", "How many links does a full mesh of 4 islands have?"),
                 "resposta": {"tipo": "numero", "valor": 6, "tol": 0, "erros": [{"valor": 12, "fb": P("Cada enlace foi contado duas vezes: 4 × 3 ÷ 2.", "Each link was counted twice: 4 × 3 ÷ 2.")}]}}],
    "diario": P("Rede = nós ligados por enlaces. Cliente pede, servidor responde, nó de passagem repassa (papéis, não máquinas). n ilhas precisam de pelo menos n − 1 enlaces; estrela usa n − 1, malha completa n × (n − 1) ÷ 2.",
                "Network = nodes joined by links. The client asks, the server answers, a relay forwards (roles, not machines). n islands need at least n − 1 links; a star uses n − 1, a full mesh n × (n − 1) ÷ 2."),
}

# --------------------------------------------------------------------------------------------------
PONTO_NOS = [no("M", "Mural", "Board", 90, 190, "servidor"), no("P", "Porto", "Harbour", 230, 90), no("V", "Vila", "Village", 240, 290),
             no("F", "Farol", "Lighthouse", 400, 180), no("R", "Recife", "Reef", 560, 190)]
ponto = {
    "id": "o-ponto-que-derruba", "mundo": "01", "quem": "gale",
    "titulo": P("O ponto que derruba", "The point that brings it down"),
    "seo": {"slug": "ponto-unico-de-falha-redundancia", "titulo": P("Ponto único de falha e redundância em redes: aula grátis com simulação", "Single point of failure and network redundancy: free lesson with simulation"),
            "descricao": P("Aprenda a achar o ponto único de falha de uma rede, por que a estrela depende do centro e quantos enlaces dão redundância, derrubando enlaces num arquipélago simulado.",
                           "Learn to find a network's single point of failure, why a star depends on its centre and how many links give redundancy, by taking links down in a simulated archipelago.")},
    "abertura": P("Ontem uma tempestade derrubou um único enlace e o Recife ficou o dia todo sem receber o mural. A Gale quer saber: onde estão os enlaces que, sozinhos, deixam uma ilha isolada? E quanto custa para nenhuma queda isolar ninguém?",
                  "Yesterday a storm took down a single link and the Reef went all day without the board. Gale wants to know: where are the links that, on their own, leave an island cut off? And what does it cost for no single failure to isolate anyone?"),
    "licao": {
        "ideia": [P("Um **ponto único de falha** é uma peça que, se cair sozinha, separa a rede: alguém fica sem rota. Na estrela, o centro é o ponto único de falha de todo mundo.",
                    "A **single point of failure** is a part that, if it fails on its own, splits the network: someone loses their route. In a star, the centre is everyone's single point of failure."),
                  P("**Redundância** é ter outro caminho pronto. Um anel já aguenta qualquer queda de um enlace; uma malha aguenta mais, mas custa mais enlaces. Projetar rede é equilibrar as duas coisas.",
                    "**Redundancy** is having another path ready. A ring already survives any single link failure; a mesh survives more, but costs more links. Network design is balancing the two.")],
        "termos": [
            termo("Ponto único de falha", "Single point of failure", "Enlace ou nó cuja queda, sozinha, deixa parte da rede sem rota.", "A link or node whose failure, on its own, leaves part of the network without a route.",
                  "O único roteador da casa: se ele desliga, nada funciona.", "The house's only router: if it switches off, nothing works.", "O enlace que é a única ponte até o Recife.", "The link that is the only bridge to the Reef."),
            termo("Redundância", "Redundancy", "Ter mais de um caminho (ou peça) para o mesmo destino, para aguentar uma falha.", "Having more than one path (or part) to the same destination, to survive a failure.",
                  "Ter internet pelo cabo e pelo celular.", "Having internet over cable and over mobile.", "Duas rotas diferentes até o Farol.", "Two different routes to the Lighthouse."),
            termo("Anel", "Ring", "Topologia em que cada nó liga a dois vizinhos, fechando uma volta. Com n nós, usa n enlaces e aguenta a queda de qualquer um.",
                  "A topology where each node joins two neighbours, closing a loop. With n nodes, it uses n links and survives any one failing.",
                  "Linhas de metrô circulares.", "Circular metro lines.", "Quatro ilhas em volta, cada uma ligada às duas vizinhas.", "Four islands in a loop, each joined to its two neighbours."),
        ],
        "exemplo": {
            "contexto": P("Quatro ilhas em linha: Mural – Porto – Vila – Farol. Derrube o enlace do meio e veja quem perde o mural.", "Four islands in a line: Board – Harbour – Village – Lighthouse. Take down the middle link and see who loses the board."),
            "passos": [P("Na linha, **todo** enlace é ponto único de falha (aparecem tracejados).", "In a line, **every** link is a single point of failure (they show dashed)."),
                       P("Derrubar Porto–Vila deixa Vila e Farol sem rota até o Mural.", "Taking down Harbour–Village leaves the Village and Lighthouse with no route to the Board.")],
            "bancada": {"tipo": "rede", "modo": "derrubar", "meta": {"tipo": "observar", "de": "M"}, "largura": 600, "altura": 260, "livre": True,
                        "nos": [no("M", "Mural", "Board", 70, 120, "servidor"), no("P", "Porto", "Harbour", 230, 120), no("V", "Vila", "Village", 390, 120), no("F", "Farol", "Lighthouse", 540, 120)],
                        "enlaces": [enl("M", "P"), enl("P", "V"), enl("V", "F")], "pacote": {"de": "F", "para": "M"}},
            "conclusao": P("Uma linha é barata (n − 1 enlaces) e frágil: qualquer queda parte a rede em dois.", "A line is cheap (n − 1 links) and fragile: any failure splits the network in two."),
        },
        "confira": {
            "pergunta": P("Numa estrela com 6 casas em volta de um roteador, qual é o ponto único de falha que afeta **todo mundo**?", "In a star with 6 homes around a router, which single point of failure affects **everyone**?"),
            "opcoes": [op("O enlace de uma das casas", "One home's link", False, "Esse só isola aquela casa.", "That one only isolates that home."),
                       op("O roteador do centro", "The router in the centre", True, "Isso: tudo passa por ele.", "Right: everything goes through it."),
                       op("Não há ponto único de falha na estrela", "A star has no single point of failure", False, "Há, sim: o centro.", "It does: the centre.")],
        },
    },
    "etapas": [
        {
            "pergunta": [P("Este é o mapa de hoje. Derrube **um** enlace de cada vez e ache aquele que, sozinho, deixa o **Recife** sem o mural.", "This is today's map. Take down **one** link at a time and find the one that, alone, leaves the **Reef** without the board.")],
            "previsao": {"pergunta": P("Quantos enlaces deste mapa, sozinhos, isolam o Recife?", "How many links on this map, alone, isolate the Reef?"),
                         "opcoes": [P("nenhum, há caminhos de sobra", "none, there are plenty of paths"), P("só um", "just one"), P("vários", "several")], "certa": 1,
                         "explica": P("O Recife só tem uma ligação, com o Farol. Os outros enlaces fazem parte de uma volta (Porto, Vila, Farol), então têm desvio.", "The Reef has only one connection, to the Lighthouse. The other links are part of a loop (Harbour, Village, Lighthouse), so they have a detour.")},
            "bancada": {"tipo": "rede", "titulo": P("Derrubar enlaces", "Take links down"), "modo": "derrubar", "largura": 640, "altura": 360,
                        "nos": PONTO_NOS,
                        "enlaces": [enl("M", "P"), enl("M", "V"), enl("P", "F"), enl("V", "F"), enl("F", "R")], "pacote": {"de": "R", "para": "M"},
                        "meta": {"tipo": "isolar", "de": "M", "alvo": "R", "ok": P("Achou: Farol–Recife é o ponto único de falha do Recife.", "Found it: Lighthouse–Reef is the Reef's single point of failure.")}},
            "resposta": {"tipo": "meta"},
            "pistas": [P("Quantos enlaces chegam ao Recife?", "How many links reach the Reef?"),
                       P("Os enlaces tracejados são pontos únicos de falha.", "Dashed links are single points of failure."),
                       P("Exemplo resolvido: o Recife só se liga ao Farol. Derrubar Farol–Recife isola o Recife; derrubar qualquer outro, as mensagens dão a volta.", "Worked example: the Reef only connects to the Lighthouse. Taking down Lighthouse–Reef isolates it; take down any other and messages go around.")],
            "regra": P("Ilha com um só enlace tem um ponto único de falha: o próprio enlace.", "An island with a single link has a single point of failure: that link itself."),
        },
        {
            "pergunta": [P("Quero ligar quatro ilhas sem **nenhum** ponto único de falha, mas o rádio é caro. Monte a rede com o mínimo de enlaces.", "I want to join four islands with **no** single point of failure, but radios are expensive. Build the network with as few links as possible.")],
            "previsao": {"pergunta": P("Quantos enlaces, no mínimo, para 4 ilhas aguentarem a queda de qualquer enlace?", "How many links, at least, for 4 islands to survive any single link failure?"),
                         "opcoes": [P("3", "3"), P("4", "4"), P("6", "6")], "certa": 1,
                         "explica": P("Com 3 fica uma linha ou estrela, e cada enlace é ponto único. Com 4 dá para fechar um anel: qualquer queda deixa a volta pelo outro lado. 6 é a malha completa, mais do que precisa.", "With 3 you get a line or a star, and every link is a single point. With 4 you can close a ring: any failure leaves the way around the other side. 6 is the full mesh, more than needed.")},
            "bancada": {"tipo": "rede", "titulo": P("Rede sem ponto único", "Network with no single point"), "modo": "construir", "largura": 560, "altura": 360,
                        "nos": [no("M", "Mural", "Board", 120, 100, "servidor"), no("P", "Porto", "Harbour", 440, 100), no("F", "Farol", "Lighthouse", 440, 270), no("V", "Vila", "Village", 120, 270)],
                        "enlaces": [enl("M", "P"), enl("P", "F"), enl("F", "V"), enl("V", "M"), enl("M", "F"), enl("P", "V")],
                        "meta": {"tipo": "redundante", "orcamento": 4, "ok": P("Um anel: 4 enlaces e nenhum ponto único de falha.", "A ring: 4 links and no single point of failure.")}},
            "resposta": {"tipo": "meta"},
            "pistas": [P("Cada ilha precisa de pelo menos dois enlaces. Por quê?", "Each island needs at least two links. Why?"),
                       P("Feche uma volta passando por todas as ilhas.", "Close a loop that passes through every island."),
                       P("Exemplo resolvido: Mural–Porto, Porto–Farol, Farol–Vila, Vila–Mural. É um anel com 4 enlaces.", "Worked example: Board–Harbour, Harbour–Lighthouse, Lighthouse–Village, Village–Board. A ring with 4 links.")],
            "concluir": P("O anel resolve com n enlaces. Mas repare: se dois enlaces caírem ao mesmo tempo, o anel pode partir. Mais redundância custa mais enlaces.", "A ring does it with n links. But notice: if two links fail at once, the ring can break. More redundancy costs more links."),
            "regra": P("Para nenhuma queda de um enlace isolar ninguém, cada nó precisa de dois caminhos: o anel faz isso com n enlaces.", "For no single link failure to cut anyone off, every node needs two paths: a ring does it with n links."),
        },
        {
            "pergunta": [P("O conselho tem verba para **5 enlaces** entre **5 ilhas** e uma prioridade: nenhuma ilha pode ficar isolada por uma única queda. Que desenho você recomenda?", "The council can pay for **5 links** between **5 islands** and has one priority: no island may be cut off by a single failure. Which design do you recommend?")],
            "resposta": {"tipo": "escolha", "opcoes": [
                op("Estrela: 4 enlaces até um centro e sobra um", "Star: 4 links to a centre and one to spare", False, "Na estrela o centro e cada enlace são pontos únicos de falha; o enlace que sobra protege só uma ilha.", "In a star the centre and every link are single points of failure; the spare link protects only one island."),
                op("Anel: as 5 ilhas em volta, 5 enlaces", "Ring: the 5 islands in a loop, 5 links", True, "Isso: com 5 enlaces, o anel dá dois caminhos a cada ilha.", "Right: with 5 links, the ring gives every island two paths."),
                op("Linha: uma ilha atrás da outra", "Line: one island after another", False, "Na linha, qualquer queda parte a rede.", "In a line, any failure splits the network."),
                op("Malha completa", "Full mesh", False, "Malha de 5 ilhas pede 10 enlaces: não cabe na verba.", "A mesh of 5 islands needs 10 links: it doesn't fit the budget.")]},
            "pistas": [P("Para cada desenho: existe algum enlace que, sozinho, separa uma ilha?", "For each design: is there a link that, alone, separates an island?"),
                       P("Conte os enlaces que cada desenho usa.", "Count the links each design uses."),
                       P("Exemplo resolvido: o anel de 5 ilhas usa exatamente 5 enlaces e qualquer queda deixa o caminho pelo outro lado.", "Worked example: a ring of 5 islands uses exactly 5 links and any failure leaves the way around the other side.")],
            "regra": P("Com orçamento de n enlaces para n nós, o anel é o desenho que tira todos os pontos únicos de falha.", "With a budget of n links for n nodes, the ring is the design that removes every single point of failure."),
        },
    ],
    "transferencia": {
        "quem": "beacon",
        "pergunta": [P("Num escritório, a Biblioteca reclama que fica sem o servidor de arquivos sempre que chove. Ache o enlace que, sozinho, isola a **Biblioteca**.", "In an office, the Library complains it loses the file server every time it rains. Find the link that, alone, isolates the **Library**.")],
        "bancada": {"tipo": "rede", "titulo": P("O escritório", "The office"), "modo": "derrubar", "largura": 640, "altura": 360,
                    "nos": [no("S", "Servidor", "Server", 90, 180, "servidor"), no("A", "Sala A", "Room A", 250, 80), no("B", "Sala B", "Room B", 250, 290),
                            no("C", "Corredor", "Corridor", 410, 180, "roteador"), no("L", "Biblioteca", "Library", 570, 180)],
                    "enlaces": [enl("S", "A"), enl("S", "B"), enl("A", "C"), enl("B", "C"), enl("A", "B"), enl("C", "L")], "pacote": {"de": "L", "para": "S"},
                    "meta": {"tipo": "isolar", "de": "S", "alvo": "L", "ok": P("Corredor–Biblioteca é o ponto único de falha.", "Corridor–Library is the single point of failure.")}},
        "resposta": {"tipo": "meta"},
        "pistas": [P("Procure o enlace que chega na Biblioteca.", "Look for the link that reaches the Library."),
                   P("Os outros enlaces fazem parte de voltas.", "The other links are part of loops."),
                   P("Exemplo resolvido: a Biblioteca só se liga ao Corredor. Derrube Corredor–Biblioteca.", "Worked example: the Library only connects to the Corridor. Take down Corridor–Library.")],
        "regra": P("Para achar o ponto único de falha de alguém, procure onde todos os caminhos até ele se juntam num só.", "To find someone's single point of failure, look for where all paths to them merge into one."),
    },
    "revisao": [{"quem": "gale", "pergunta": P("Qual destas redes de 4 ilhas aguenta a queda de **qualquer** enlace?", "Which of these 4-island networks survives **any** single link failure?"),
                 "resposta": {"tipo": "escolha", "opcoes": [
                     op("Estrela com 3 enlaces", "A star with 3 links", False, "Cada enlace da estrela isola uma ilha.", "Each star link isolates an island."),
                     op("Anel com 4 enlaces", "A ring with 4 links", True, "Isso: sempre sobra o caminho pelo outro lado.", "Right: the way around the other side always remains."),
                     op("Linha com 3 enlaces", "A line with 3 links", False, "Na linha, qualquer queda parte a rede.", "In a line, any failure splits the network.")]}}],
    "diario": P("Ponto único de falha: o que, caindo sozinho, deixa alguém sem rota. Estrela e linha estão cheias deles; o anel (n enlaces) aguenta qualquer queda de um enlace; malha aguenta mais e custa mais. Redundância é ter outro caminho pronto.",
                "Single point of failure: whatever, failing alone, leaves someone without a route. Stars and lines are full of them; a ring (n links) survives any single link failure; a mesh survives more and costs more. Redundancy is having another path ready."),
}

# ===================================================================================================
# MUNDO 02 · LAYERS
# ===================================================================================================
CAM_TCPIP = [
    {"id": "app", "texto": P("Aplicação", "Application")},
    {"id": "transp", "texto": P("Transporte", "Transport")},
    {"id": "inter", "texto": P("Internet (rede)", "Internet (network)")},
    {"id": "acesso", "texto": P("Acesso à rede (enlace e física)", "Network access (link and physical)")},
]
ENVELOPES = [
    {"texto": P("**Dados**: o pedido em si, “GET /mural” (aplicação)", "**Data**: the request itself, “GET /board” (application)"), "fb": P("A mensagem vem primeiro; os envelopes são postos em volta dela.", "The message comes first; the envelopes go around it.")},
    {"texto": P("**Segmento TCP**: põe as portas de origem e destino (transporte)", "**TCP segment**: adds source and destination ports (transport)"), "fb": P("O transporte embrulha os dados antes de a rede pôr o endereço.", "Transport wraps the data before the network adds the address.")},
    {"texto": P("**Pacote IP**: põe os endereços de origem e destino (internet)", "**IP packet**: adds source and destination addresses (internet)"), "fb": P("O endereço IP vai por fora do segmento e por dentro do quadro.", "The IP address goes outside the segment and inside the frame.")},
    {"texto": P("**Quadro Wi-Fi ou Ethernet**: põe o endereço do próximo salto no enlace (acesso à rede)", "**Wi-Fi or Ethernet frame**: adds the next hop's address on the link (network access)"), "fb": P("O quadro é o envelope de fora: é trocado a cada enlace.", "The frame is the outer envelope: it's replaced on every link.")},
]

carta = {
    "id": "a-carta-em-camadas", "mundo": "02", "quem": "tern",
    "titulo": P("A carta em camadas", "The layered letter"),
    "seo": {"slug": "camadas-osi-tcp-ip-encapsulamento", "titulo": P("Camadas de rede, OSI, TCP/IP e encapsulamento: aula grátis com exercícios", "Network layers, OSI, TCP/IP and encapsulation: free lesson with exercises"),
            "descricao": P("Entenda o encapsulamento como envelopes dentro de envelopes, o que cada camada do TCP/IP põe na mensagem e por que o modelo OSI não é idêntico ao TCP/IP.",
                           "Understand encapsulation as envelopes inside envelopes, what each TCP/IP layer adds to the message and why the OSI model isn't identical to TCP/IP.")},
    "abertura": P("A Tern não leva uma mensagem solta: leva envelopes dentro de envelopes. Cada um foi posto por alguém diferente e serve para uma parte da viagem. Antes de entregar o pedido da Vila ao Farol, vamos montar o pacote na ordem certa.",
                  "Tern doesn't carry a loose message: she carries envelopes inside envelopes. Each one was put on by someone different and serves one part of the journey. Before delivering the Village's request to the Lighthouse, let's pack it in the right order."),
    "licao": {
        "ideia": [P("Mandar uma mensagem pela rede é dividido em **camadas**: cada uma resolve um problema e confia nas de baixo. A aplicação diz **o quê**; o transporte diz **para qual programa**; a internet diz **para qual endereço**; o acesso à rede leva **até o próximo nó**.",
                    "Sending a message over a network is split into **layers**: each one solves one problem and trusts the ones below. The application says **what**; transport says **to which program**; the internet layer says **to which address**; network access carries it **to the next node**."),
                  P("Na saída, cada camada põe o seu **cabeçalho** em volta do que recebeu de cima: é o **encapsulamento**, como envelope dentro de envelope. Na chegada, a ordem se inverte e cada camada abre o seu.",
                    "On the way out, each layer puts its **header** around what it got from above: that's **encapsulation**, like an envelope inside an envelope. On arrival, the order reverses and each layer opens its own.")],
        "termos": [
            termo("Camada", "Layer", "Uma parte do trabalho de comunicar, com uma responsabilidade só, que usa a camada de baixo e serve a de cima.", "One part of the job of communicating, with a single responsibility, using the layer below and serving the one above.",
                  "Nos correios: quem escreve a carta, quem põe o endereço, quem dirige o caminhão.", "At the post office: who writes the letter, who addresses it, who drives the truck.", "A Vila escreve o pedido; o Beacon põe o endereço; a Gale cuida do enlace.", "The Village writes the request; Beacon adds the address; Gale handles the link."),
            termo("Encapsulamento", "Encapsulation", "Cada camada embrulha os dados da camada de cima com o seu **cabeçalho** (informações de controle).", "Each layer wraps the data from the layer above with its own **header** (control information).",
                  "Pôr a carta num envelope e o envelope numa caixa.", "Putting the letter in an envelope and the envelope in a box.", "O pedido “GET /mural” vai dentro de quatro envelopes.", "The “GET /board” request goes inside four envelopes."),
            termo("Modelo TCP/IP", "TCP/IP model", "O modelo usado na internet, com 4 camadas: aplicação, transporte, internet e acesso à rede.", "The model used on the internet, with 4 layers: application, transport, internet and network access.",
                  "É o que o seu celular usa de verdade.", "It's what your phone really uses.", "As quatro camadas do pacote da Tern.", "The four layers of Tern's parcel."),
            termo("Modelo OSI", "OSI model", "Um modelo de referência com 7 camadas, usado para ensinar e para conversar sobre redes. Não é idêntico ao TCP/IP: algumas camadas dele se juntam numa só no TCP/IP.",
                  "A 7-layer reference model, used for teaching and talking about networks. It isn't identical to TCP/IP: some of its layers merge into one in TCP/IP.",
                  "“Problema de camada 1” quer dizer cabo, sinal, energia.", "“Layer 1 problem” means cable, signal, power.", "O Beacon usa o OSI no mapa para apontar onde está o defeito.", "Beacon uses OSI on the map to point out where the fault is."),
        ],
        "exemplo": {
            "contexto": P("A Vila pede o mural ao Farol. Veja os envelopes sendo postos, de dentro para fora.", "The Village asks the Lighthouse for the board. Watch the envelopes go on, from the inside out."),
            "passos": [P("Aplicação: o navegador escreve **GET /mural**.", "Application: the browser writes **GET /board**."),
                       P("Transporte: o TCP põe **porta 80** de destino (o programa do mural no Farol).", "Transport: TCP adds **port 80** as destination (the board program on the Lighthouse)."),
                       P("Internet: o IP põe **10.0.2.7**, o endereço do Farol.", "Internet: IP adds **10.0.2.7**, the Lighthouse's address."),
                       P("Acesso à rede: o Wi-Fi põe o endereço do **próximo salto** e manda pelo ar.", "Network access: Wi-Fi adds the **next hop's** address and sends it over the air.")],
            "conclusao": P("No primeiro roteador do caminho, o envelope de fora (o quadro) é aberto e trocado por um novo. O pacote IP de dentro segue igual até o Farol.", "At the first router on the way, the outer envelope (the frame) is opened and replaced with a new one. The IP packet inside stays the same all the way to the Lighthouse."),
        },
        "confira": {
            "pergunta": P("Qual camada responde à pergunta “para qual **endereço** vai esta mensagem?”", "Which layer answers “to which **address** is this message going?”"),
            "opcoes": [op("Aplicação", "Application", False, "A aplicação diz o que se quer (o mural), não para onde vai.", "The application says what's wanted (the board), not where it goes."),
                       op("Internet (IP)", "Internet (IP)", True, "Isso: o endereço IP vai no cabeçalho do pacote.", "Right: the IP address goes in the packet header."),
                       op("Transporte (TCP ou UDP)", "Transport (TCP or UDP)", False, "O transporte escolhe o programa (a porta), não a máquina.", "Transport picks the program (the port), not the machine.")],
        },
    },
    "etapas": [
        {
            "pergunta": [P("Me ajuda a montar o pacote? Ponha os envelopes na ordem em que são **postos**, de dentro (o primeiro) para fora (o último).", "Will you help me pack it? Put the envelopes in the order they're **added**, from the inside (first) to the outside (last).")],
            "previsao": {"pergunta": P("Qual envelope fica **por fora** de todos?", "Which envelope ends up **outside** all the others?"),
                         "opcoes": [P("o pacote IP, com o endereço", "the IP packet, with the address"), P("o quadro do enlace (Wi-Fi ou Ethernet)", "the link frame (Wi-Fi or Ethernet)"), P("os dados da aplicação", "the application data")], "certa": 1,
                         "explica": P("O quadro é o último a ser posto e o primeiro a ser aberto: ele só serve para atravessar um enlace, por isso é trocado a cada salto.", "The frame is the last to go on and the first to be opened: it only serves to cross one link, so it's replaced at every hop.")},
            "bancada": {"tipo": "ordenar", "estilo": "camadas", "titulo": P("Montar o pacote", "Pack the message"), "itens": ENVELOPES, "inicial": [2, 0, 3, 1],
                        "topo": P("Por dentro: posto primeiro", "Inside: added first"), "base": P("Por fora: posto por último", "Outside: added last")},
            "resposta": {"tipo": "meta"},
            "pistas": [P("O que existe antes de qualquer envelope?", "What exists before any envelope?"),
                       P("Pense de cima para baixo: aplicação, transporte, internet, acesso à rede.", "Think top-down: application, transport, internet, network access."),
                       P("Exemplo resolvido: dados → segmento TCP → pacote IP → quadro.", "Worked example: data → TCP segment → IP packet → frame.")],
            "regra": P("Na saída, cada camada embrulha a de cima: dados → segmento → pacote → quadro.", "On the way out, each layer wraps the one above: data → segment → packet → frame."),
        },
        {
            "quem": "gale",
            "pergunta": [P("O pacote chega ao Recife, que é um roteador no meio do caminho. Para decidir por qual enlace mandar adiante, até qual envelope o Recife precisa abrir?", "The parcel reaches the Reef, a router in the middle of the route. To decide which link to send it on, up to which envelope does the Reef need to open?")],
            "previsao": {"pergunta": P("O roteador lê o pedido “GET /mural”?", "Does the router read the “GET /board” request?"),
                         "opcoes": [P("sim, precisa ler tudo para decidir", "yes, it must read everything to decide"), P("não, só até o endereço IP", "no, only up to the IP address")], "certa": 1,
                         "explica": P("Para escolher a rota basta o endereço de destino, que está no cabeçalho IP. O roteador não precisa (nem deveria) olhar o conteúdo.", "To pick the route, the destination address is enough, and it's in the IP header. The router doesn't need to (and shouldn't) look at the content.")},
            "resposta": {"tipo": "escolha", "opcoes": [
                op("Só o quadro: o endereço do enlace já basta para chegar a qualquer rede", "Just the frame: the link address is enough to reach any network at all", False, "O quadro só diz quem é o próximo vizinho, e o vizinho é o próprio Recife. Para saber o destino final, precisa do IP.", "The frame only says who the next neighbour is, and that's the Reef itself. To know the final destination, it needs the IP."),
                op("Até o pacote IP: o endereço de destino decide a rota", "Up to the IP packet: the destination address decides the route", True, "Isso: roteadores trabalham na camada de internet. Depois põem um quadro novo para o próximo enlace.", "Right: routers work at the internet layer. Then they put on a new frame for the next link."),
                op("Tudo, até o “GET /mural”", "Everything, down to “GET /board”", False, "O pedido é assunto do Farol (aplicação). O roteador só encaminha.", "The request is the Lighthouse's business (application). The router only forwards.")]},
            "pistas": [P("Que informação é preciso ter para escolher um caminho?", "What information do you need to pick a path?"),
                       P("Onde fica o endereço de destino final?", "Where is the final destination address?"),
                       P("Exemplo resolvido: o Recife tira o quadro, lê o IP de destino (10.0.2.7), escolhe o enlace e põe um quadro novo.", "Worked example: the Reef removes the frame, reads the destination IP (10.0.2.7), picks the link and adds a new frame.")],
            "regra": P("Roteador abre até o pacote IP: o endereço de destino decide a rota; o conteúdo segue fechado.", "A router opens up to the IP packet: the destination address decides the route; the content stays closed."),
        },
        {
            "quem": "beacon",
            "pergunta": [P("No mapa eu uso as **7 camadas do OSI**, mas a Tern fala das **4 do TCP/IP**. Me ajuda a ver qual camada do TCP/IP faz o trabalho de cada camada do OSI?", "On the map I use the **7 OSI layers**, but Tern talks about the **4 TCP/IP layers**. Help me see which TCP/IP layer does the job of each OSI layer?")],
            "bancada": {"tipo": "classificar", "titulo": P("OSI dentro do TCP/IP", "OSI inside TCP/IP"), "categorias": CAM_TCPIP, "itens": [
                {"texto": P("OSI 7 · **Aplicação**", "OSI 7 · **Application**"), "certa": "app", "fb": P("A aplicação do OSI está dentro da aplicação do TCP/IP.", "OSI application sits inside TCP/IP application.")},
                {"texto": P("OSI 6 · **Apresentação** (formato, codificação)", "OSI 6 · **Presentation** (format, encoding)"), "certa": "app", "fb": P("No TCP/IP, formato e codificação ficam por conta da aplicação.", "In TCP/IP, format and encoding are up to the application.")},
                {"texto": P("OSI 5 · **Sessão** (abrir e manter a conversa)", "OSI 5 · **Session** (open and keep the conversation)"), "certa": "app", "fb": P("O TCP/IP não tem camada de sessão separada: a aplicação cuida disso.", "TCP/IP has no separate session layer: the application handles it.")},
                {"texto": P("OSI 4 · **Transporte**", "OSI 4 · **Transport**"), "certa": "transp", "fb": P("Essa é igual nos dois.", "This one matches in both.")},
                {"texto": P("OSI 3 · **Rede**", "OSI 3 · **Network**"), "certa": "inter", "fb": P("A rede do OSI é a camada de internet (IP) do TCP/IP.", "OSI network is the TCP/IP internet (IP) layer.")},
                {"texto": P("OSI 2 · **Enlace**", "OSI 2 · **Data link**"), "certa": "acesso", "fb": P("Enlace e física se juntam no acesso à rede.", "Data link and physical merge into network access.")},
                {"texto": P("OSI 1 · **Física** (sinal, cabo, rádio)", "OSI 1 · **Physical** (signal, cable, radio)"), "certa": "acesso", "fb": P("Enlace e física se juntam no acesso à rede.", "Data link and physical merge into network access.")},
            ]},
            "resposta": {"tipo": "meta"},
            "pistas": [P("O TCP/IP tem menos camadas: algumas do OSI se juntam.", "TCP/IP has fewer layers: some OSI ones merge."),
                       P("As três de cima do OSI viram uma; as duas de baixo viram outra.", "The top three OSI layers become one; the bottom two become another."),
                       P("Exemplo resolvido: 7, 6, 5 → aplicação; 4 → transporte; 3 → internet; 2 e 1 → acesso à rede.", "Worked example: 7, 6, 5 → application; 4 → transport; 3 → internet; 2 and 1 → network access.")],
            "concluir": P("Os dois modelos descrevem o mesmo caminho com divisões diferentes. O OSI ajuda a apontar o defeito (“problema de camada 1”); o TCP/IP é o que roda na internet.", "Both models describe the same journey with different divisions. OSI helps point at the fault (“layer 1 problem”); TCP/IP is what runs on the internet."),
            "regra": P("OSI (7) e TCP/IP (4) não são idênticos: aplicação, apresentação e sessão viram aplicação; enlace e física viram acesso à rede.", "OSI (7) and TCP/IP (4) aren't identical: application, presentation and session become application; data link and physical become network access."),
        },
    ],
    "transferencia": {
        "quem": "tern",
        "pergunta": [P("Agora o caminho de volta: o pacote chegou ao Farol. Em que ordem o Farol **abre** os envelopes?", "Now the way back: the parcel has reached the Lighthouse. In what order does the Lighthouse **open** the envelopes?")],
        "bancada": {"tipo": "ordenar", "estilo": "camadas", "titulo": P("Desembrulhar no destino", "Unwrap at the destination"),
                    "itens": [{"texto": ENVELOPES[3]["texto"], "fb": P("O primeiro a abrir é o de fora.", "The first to open is the outer one.")},
                              {"texto": ENVELOPES[2]["texto"], "fb": P("Depois do quadro vem o IP.", "After the frame comes IP.")},
                              {"texto": ENVELOPES[1]["texto"], "fb": P("O TCP entrega ao programa certo pela porta.", "TCP hands it to the right program by port.")},
                              {"texto": ENVELOPES[0]["texto"], "fb": P("Os dados são os últimos: é o que o mural lê.", "The data comes last: it's what the board reads.")}],
                    "inicial": [2, 3, 0, 1], "topo": P("Aberto primeiro", "Opened first"), "base": P("Aberto por último", "Opened last")},
        "resposta": {"tipo": "meta"},
        "pistas": [P("Na chegada, a ordem é a inversa da saída.", "On arrival, the order is the reverse of departure."),
                   P("O envelope de fora é aberto primeiro.", "The outer envelope is opened first."),
                   P("Exemplo resolvido: quadro → pacote IP → segmento TCP → dados.", "Worked example: frame → IP packet → TCP segment → data.")],
        "regra": P("Na chegada, desencapsula de baixo para cima: quadro → pacote → segmento → dados.", "On arrival, decapsulate bottom-up: frame → packet → segment → data."),
    },
    "revisao": [{"quem": "beacon", "pergunta": P("OSI e TCP/IP são o mesmo modelo com nomes diferentes?", "Are OSI and TCP/IP the same model with different names?"),
                 "resposta": {"tipo": "escolha", "opcoes": [
                     op("Sim, as camadas são as mesmas", "Yes, the layers are the same", False, "O OSI tem 7 camadas e o TCP/IP, 4: algumas se juntam.", "OSI has 7 layers and TCP/IP has 4: some merge."),
                     op("Não: descrevem o mesmo caminho com divisões diferentes", "No: they describe the same journey with different divisions", True, "Isso.", "Right."),
                     op("Não: um serve para redes Wi-Fi e o outro só para redes com cabo", "No: one is meant for Wi-Fi networks and the other only for cabled ones", False, "Os dois valem para qualquer meio.", "Both apply to any medium.")]}}],
    "diario": P("Cada camada põe o seu cabeçalho em volta do que veio de cima (encapsulamento): dados → segmento (portas) → pacote (IP) → quadro (próximo salto). Roteador abre até o IP. Na chegada, a ordem se inverte. OSI tem 7 camadas, TCP/IP tem 4: não são idênticos.",
                "Each layer puts its header around what came from above (encapsulation): data → segment (ports) → packet (IP) → frame (next hop). A router opens up to IP. On arrival, the order reverses. OSI has 7 layers, TCP/IP has 4: they aren't identical."),
}

# --------------------------------------------------------------------------------------------------
quem_cuida = {
    "id": "quem-cuida-de-que", "mundo": "02", "quem": "beacon",
    "titulo": P("Quem cuida de quê", "Who handles what"),
    "seo": {"slug": "camadas-de-rede-diagnostico", "titulo": P("Em que camada está o problema? Aula grátis de redes com diagnóstico simulado", "Which layer is the problem in? Free networking lesson with simulated diagnosis"),
            "descricao": P("Associe eventos de comunicação à camada certa do TCP/IP e use testes simples para descobrir se o defeito está no cabo, no endereço, no transporte ou na aplicação.",
                           "Match communication events to the right TCP/IP layer and use simple tests to find out whether the fault is in the cable, the address, the transport or the application.")},
    "abertura": P("Toda vez que algo falha no arquipélago, a culpa cai na Gale e nos enlaces. O Beacon desconfia: às vezes o enlace está perfeito e o problema é outro. Para apontar o defeito, é preciso saber o que cada camada faz e como uma falha aparece.",
                  "Every time something fails in the archipelago, Gale and the links get the blame. Beacon has doubts: sometimes the link is perfect and the problem is something else. To point at the fault, you need to know what each layer does and how a failure shows up."),
    "licao": {
        "ideia": [P("Cada camada tem um **trabalho** e, por isso, um **jeito de falhar**. Acesso à rede: sinal, cabo, Wi-Fi. Internet: endereço e rota. Transporte: entregar ao programa certo, sem perder pedaços. Aplicação: o pedido e a resposta em si.",
                    "Each layer has a **job** and, because of that, a **way of failing**. Network access: signal, cable, Wi-Fi. Internet: address and route. Transport: delivering to the right program without losing pieces. Application: the request and response themselves."),
                  P("As camadas de cima dependem das de baixo: se o enlace cai, tudo em cima falha junto. Por isso, para diagnosticar, testa-se **de baixo para cima**, juntando evidências.",
                    "The upper layers depend on the lower ones: if the link fails, everything above fails with it. That's why diagnosis tests **bottom-up**, gathering evidence.")],
        "termos": [
            termo("Ping", "Ping", "Um teste que manda uma mensagem curta a um endereço IP e espera a resposta. Se ela volta, a rede chega até lá. Se não volta, é pista, não prova: há servidores que bloqueiam o ping. Confirme testando a porta (curl, nc).", "A test that sends a short message to an IP address and waits for the reply. If it comes back, the network reaches it. If it doesn't, that's a clue, not proof: some servers block ping. Confirm by testing the port (curl, nc).",
                  "Como bater na porta para ver se tem alguém.", "Like knocking on a door to see if anyone's in.", "A Tern voa até o Farol e volta sem carregar nada.", "Tern flies to the Lighthouse and back carrying nothing."),
            termo("Porta", "Port", "Um número que diz para qual **programa** da máquina vai a mensagem (o transporte usa). 80 e 443 são da web.", "A number saying which **program** on the machine the message is for (transport uses it). 80 and 443 are for the web.",
                  "O número do apartamento num prédio.", "The flat number in a building.", "O mural atende na porta 80 do Farol.", "The board answers on the Lighthouse's port 80."),
            termo("Diagnóstico de baixo para cima", "Bottom-up diagnosis", "Testar primeiro o enlace, depois o endereço, depois o serviço: a primeira camada que falha aponta o defeito.", "Test the link first, then the address, then the service: the first layer that fails points to the fault.",
                  "Antes de chamar o técnico, ver se o aparelho está na tomada.", "Before calling the technician, check the device is plugged in.", "Luz do enlace → ping → abrir o mural.", "Link light → ping → open the board."),
        ],
        "exemplo": {
            "contexto": P("O Porto diz que “a internet caiu”. O Beacon testa de baixo para cima.", "The Harbour says “the internet is down”. Beacon tests bottom-up."),
            "passos": [P("Luz do enlace: **acesa**. O acesso à rede funciona.", "Link light: **on**. Network access works."),
                       P("Ping no Farol (10.0.2.7): **responde**. A camada de internet funciona.", "Ping the Lighthouse (10.0.2.7): **replies**. The internet layer works."),
                       P("Abrir o mural: **o servidor responde “página não encontrada”**. O problema está na aplicação.", "Open the board: **the server replies “page not found”**. The problem is in the application.")],
            "conclusao": P("A internet não caiu: a rede levou e trouxe a mensagem. O pedido é que estava errado (o endereço da página).", "The internet isn't down: the network carried the message there and back. The request itself was wrong (the page address)."),
        },
        "confira": {
            "pergunta": P("O cabo do Farol foi roído por um rato. Qual camada falha primeiro?", "A rat chewed through the Lighthouse's cable. Which layer fails first?"),
            "opcoes": [op("Aplicação", "Application", False, "A aplicação também vai falhar, mas por causa da camada de baixo.", "The application will fail too, but because of the layer below."),
                       op("Acesso à rede", "Network access", True, "Isso: cabo e sinal são acesso à rede (física). Tudo em cima cai junto.", "Right: cable and signal are network access (physical). Everything above fails with it."),
                       op("Transporte", "Transport", False, "O transporte depende do enlace funcionando.", "Transport depends on the link working.")],
        },
    },
    "etapas": [
        {
            "pergunta": [P("Anotei estes acontecimentos de hoje. Em qual camada do TCP/IP cada um acontece?", "I noted these events from today. In which TCP/IP layer does each one happen?")],
            "bancada": {"tipo": "classificar", "titulo": P("Cada coisa na sua camada", "Each thing in its layer"), "categorias": CAM_TCPIP, "itens": [
                {"texto": P("o Wi-Fi da Vila perde o sinal quando chove", "the Village Wi-Fi loses signal when it rains"), "certa": "acesso", "fb": P("Sinal de rádio é acesso à rede (física).", "Radio signal is network access (physical).")},
                {"texto": P("o roteador do Recife escolhe por qual enlace mandar o pacote", "the Reef router picks which link to send the packet on"), "certa": "inter", "fb": P("Escolher a rota pelo endereço é a camada de internet.", "Choosing the route by address is the internet layer.")},
                {"texto": P("um pedaço da mensagem se perdeu e foi mandado de novo", "a piece of the message got lost and was sent again"), "certa": "transp", "fb": P("Reenviar o que se perdeu é trabalho do TCP, no transporte.", "Resending what was lost is TCP's job, in transport.")},
                {"texto": P("o navegador pede a página “/mural”", "the browser asks for the “/board” page"), "certa": "app", "fb": P("O pedido em si é aplicação (HTTP).", "The request itself is application (HTTP).")},
                {"texto": P("a mensagem vai para a porta 443, do programa do site", "the message goes to port 443, the website program"), "certa": "transp", "fb": P("Portas são do transporte.", "Ports belong to transport.")},
                {"texto": P("a mensagem leva o endereço de destino 10.0.2.7", "the message carries destination address 10.0.2.7"), "certa": "inter", "fb": P("Endereço IP é a camada de internet.", "An IP address is the internet layer.")},
            ]},
            "resposta": {"tipo": "meta"},
            "pistas": [P("Pergunte: isso é sobre sinal, endereço, programa ou conteúdo?", "Ask: is this about signal, address, program or content?"),
                       P("Porta = programa = transporte. Endereço IP e rota = internet.", "Port = program = transport. IP address and route = internet."),
                       P("Exemplo resolvido: Wi-Fi → acesso; rota e IP → internet; reenvio e porta → transporte; pedir a página → aplicação.", "Worked example: Wi-Fi → access; route and IP → internet; resend and port → transport; asking for the page → application.")],
            "regra": P("Sinal → acesso à rede; endereço e rota → internet; porta e reenvio → transporte; o pedido em si → aplicação.", "Signal → network access; address and route → internet; port and resending → transport; the request itself → application."),
        },
        {
            "pergunta": [P("A Vila diz que “o mural caiu”. Rode os testes, de baixo para cima, antes de acusar alguém.", "The Village says “the board is down”. Run the tests, bottom-up, before blaming anyone.")],
            "bancada": {"tipo": "diagnostico", "titulo": P("Testes na Vila", "Tests at the Village"), "minimo": 3, "testes": [
                {"rotulo": P("Luz do enlace da Vila", "Village link light"), "saida": P("acesa, sinal forte", "on, strong signal"), "ok": True, "chave": True},
                {"rotulo": P("Ping no roteador do Recife", "Ping the Reef router"), "comando": "ping 10.0.1.1", "saida": P("resposta em 12 ms", "reply in 12 ms"), "ok": True},
                {"rotulo": P("Ping no Farol", "Ping the Lighthouse"), "comando": "ping 10.0.2.7", "saida": P("resposta em 31 ms", "reply in 31 ms"), "ok": True, "chave": True},
                {"rotulo": P("Abrir o mural", "Open the board"), "comando": "abrir http://10.0.2.7/mural", "saida": P("o servidor respondeu: **erro 500, o programa do mural travou**", "the server replied: **error 500, the board program crashed**"), "ok": False, "chave": True},
            ]},
            "esperarMeta": True,
            "resposta": {"tipo": "escolha", "pergunta": P("Com essas evidências, onde está o defeito?", "With this evidence, where is the fault?"), "opcoes": [
                op("No enlace da Vila", "In the Village link", False, "A luz está acesa e os pings voltam: o enlace funciona.", "The light is on and pings come back: the link works."),
                op("Na rota até o Farol", "In the route to the Lighthouse", False, "O ping no Farol voltou: a rota existe.", "The ping to the Lighthouse came back: the route exists."),
                op("Na aplicação do mural, no Farol", "In the board application, on the Lighthouse", True, "Isso: a rede levou e trouxe a mensagem; quem falhou foi o programa.", "Right: the network carried the message there and back; the program failed.")]},
            "pistas": [P("Qual foi o primeiro teste que falhou?", "Which was the first test to fail?"),
                       P("Se o servidor respondeu com um erro, a rede chegou até ele.", "If the server replied with an error, the network reached it."),
                       P("Exemplo resolvido: enlace ok, ping ok, o servidor respondeu erro 500 → a falha está na aplicação, não na rede.", "Worked example: link ok, ping ok, the server replied error 500 → the fault is in the application, not the network.")],
            "regra": P("Servidor que responde com erro prova que a rede chegou até ele: o defeito está na aplicação.", "A server that replies with an error proves the network reached it: the fault is in the application."),
        },
        {
            "quem": "gale",
            "pergunta": [P("Uma pergunta que me persegue: por que, quando **meu** enlace cai, todo mundo reclama do mural, do site, de tudo, mas quando o mural trava, meus enlaces seguem funcionando?", "A question that haunts me: why, when **my** link fails, everyone complains about the board, the website, everything, but when the board crashes, my links keep working?")],
            "previsao": {"pergunta": P("Uma falha numa camada de baixo…", "A failure in a lower layer…"),
                         "opcoes": [P("afeta só aquela camada", "affects only that layer"), P("derruba as camadas de cima junto", "brings the upper layers down with it"), P("derruba as de baixo", "brings the lower layers down")], "certa": 1,
                         "explica": P("Cada camada usa a de baixo para funcionar. Sem enlace, não há como o IP, o TCP e o HTTP mandarem nada.", "Each layer uses the one below to work. Without a link, IP, TCP and HTTP have no way to send anything.")},
            "resposta": {"tipo": "escolha", "opcoes": [
                op("Falha embaixo derruba tudo o que está em cima; falha em cima não derruba o que está embaixo", "A failure below brings down everything above; a failure above doesn't bring down what's below", True, "Isso: dependência só de cima para baixo. Por isso o sintoma (“nada funciona”) nem sempre mostra a causa.", "Right: dependency only runs top-down. That's why the symptom (“nothing works”) doesn't always show the cause."),
                op("Toda falha derruba todas as camadas ao mesmo tempo, porque uma não funciona sem as outras", "Every failure brings down all the layers at once, because none of them works without the others", False, "Quando o mural trava, os pings ainda voltam: as camadas de baixo seguem.", "When the board crashes, pings still come back: the lower layers carry on."),
                op("As camadas são independentes", "The layers are independent", False, "Não: cada uma usa a de baixo.", "No: each one uses the one below.")]},
            "pistas": [P("O HTTP consegue chegar ao Farol sem o enlace?", "Can HTTP reach the Lighthouse without the link?"),
                       P("E o enlace precisa do mural para funcionar?", "And does the link need the board in order to work?"),
                       P("Exemplo resolvido: sem enlace, IP, TCP e HTTP param. Sem o mural, o enlace, o IP e o ping seguem normais.", "Worked example: without the link, IP, TCP and HTTP stop. Without the board, the link, IP and ping carry on as normal.")],
            "regra": P("Camada de cima depende da de baixo, nunca o contrário: por isso se testa de baixo para cima.", "An upper layer depends on the lower one, never the other way round: that's why you test bottom-up."),
        },
    ],
    "transferencia": {
        "quem": "gale",
        "pergunta": [P("Outro dia, outra reclamação: o Porto está sem nada. Rode os testes e diga onde está o defeito.", "Another day, another complaint: the Harbour has nothing working. Run the tests and say where the fault is.")],
        "bancada": {"tipo": "diagnostico", "titulo": P("Testes no Porto", "Tests at the Harbour"), "minimo": 3, "testes": [
            {"rotulo": P("Luz do enlace do Porto", "Harbour link light"), "saida": P("apagada, sem sinal", "off, no signal"), "ok": False, "chave": True},
            {"rotulo": P("Ping no roteador do Recife", "Ping the Reef router"), "comando": "ping 10.0.1.1", "saida": P("sem resposta", "no reply"), "ok": False},
            {"rotulo": P("Ping no Farol", "Ping the Lighthouse"), "comando": "ping 10.0.2.7", "saida": P("sem resposta", "no reply"), "ok": False},
            {"rotulo": P("Abrir o mural", "Open the board"), "comando": "abrir http://10.0.2.7/mural", "saida": P("não foi possível conectar", "could not connect"), "ok": False},
        ]},
        "esperarMeta": True,
        "resposta": {"tipo": "escolha", "pergunta": P("Onde está o defeito?", "Where is the fault?"), "opcoes": [
            op("No acesso à rede do Porto (enlace e sinal)", "In the Harbour's network access (link and signal)", True, "Isso: a primeira camada já falha, e o resto cai junto.", "Right: the very first layer fails, and the rest fails with it."),
            op("Na aplicação do mural", "In the board application", False, "O mural nem foi alcançado: a falha começa antes.", "The board wasn't even reached: the failure starts earlier."),
            op("Em todas as camadas ao mesmo tempo", "In every layer at once", False, "Todas falham, mas por causa de uma só: a de baixo.", "They all fail, but because of just one: the bottom one.")]},
        "pistas": [P("Qual é o teste mais de baixo?", "Which is the lowest test?"),
                   P("Se o enlace está apagado, os outros testes têm como passar?", "If the link is off, can the other tests pass?"),
                   P("Exemplo resolvido: luz apagada → acesso à rede. Os pings e o mural falham por consequência.", "Worked example: light off → network access. The pings and the board fail as a consequence.")],
        "regra": P("Quando tudo falha, procure a camada mais baixa que falha: ela costuma ser a causa.", "When everything fails, look for the lowest layer that fails: it's usually the cause."),
    },
    "revisao": [{"quem": "beacon", "pergunta": P("O ping no servidor responde, mas o site mostra “erro 500”. Onde está o problema?", "Pinging the server works, but the site shows “error 500”. Where's the problem?"),
                 "resposta": {"tipo": "escolha", "opcoes": [
                     op("Na conexão de internet", "In the internet connection", False, "O ping voltou: a rede está funcionando.", "The ping came back: the network works."),
                     op("Na aplicação do servidor", "In the server application", True, "Isso: o servidor respondeu, com erro.", "Right: the server replied, with an error."),
                     op("No cabo", "In the cable", False, "Com o cabo ruim, nem o ping voltaria.", "With a bad cable, not even the ping would come back.")]}}],
    "diario": P("Cada camada falha do seu jeito: sinal (acesso), endereço e rota (internet), porta e reenvio (transporte), pedido e resposta (aplicação). Falha embaixo derruba o que está em cima. Teste de baixo para cima: a primeira camada que falha aponta o defeito.",
                "Each layer fails its own way: signal (access), address and route (internet), port and resending (transport), request and response (application). A failure below brings down what's above. Test bottom-up: the first layer that fails points to the fault."),
}

MUNDOS = [
    {"numero": "01", "nome": "Nodes", "tema": P("Topologia e cliente-servidor", "Topology and client-server"),
     "resumo": P("Ligar ilhas, reconhecer papéis e achar pontos únicos de falha.", "Join islands, recognise roles and find single points of failure."),
     "missoes": ["duas-ilhas-um-servico", "o-ponto-que-derruba"]},
    {"numero": "02", "nome": "Layers", "tema": P("Modelos OSI e TCP/IP", "OSI and TCP/IP models"),
     "resumo": P("Montar e abrir envelopes de camadas e apontar em qual camada está o defeito.", "Pack and open layer envelopes and point to the layer where the fault is."),
     "missoes": ["a-carta-em-camadas", "quem-cuida-de-que"]},
]
MISSOES = [duas_ilhas, ponto, carta, quem_cuida]

try:
    from missoes_ato2 import MUNDOS_ATO2, MISSOES_ATO2  # noqa: E402
    MUNDOS += MUNDOS_ATO2
    MISSOES += MISSOES_ATO2
except ImportError:
    pass
try:
    from missoes_ato3 import MUNDOS_ATO3, MISSOES_ATO3  # noqa: E402
    MUNDOS += MUNDOS_ATO3
    MISSOES += MISSOES_ATO3
except ImportError:
    pass
try:
    from missoes_ato4 import MUNDOS_ATO4, MISSOES_ATO4  # noqa: E402
    MUNDOS += MUNDOS_ATO4
    MISSOES += MISSOES_ATO4
except ImportError:
    pass
try:
    from projeto_final import PROJETO  # noqa: E402
except ImportError:
    PROJETO = None

# Os 10 mundos do GDD em 4 atos (a mesma divisão da ementa, js/ementa.js); os ainda sem missões aparecem "em breve".
TODOS = [
    ("01", "Nodes", ("Topologia e cliente-servidor", "Topology and client-server")),
    ("02", "Layers", ("Modelos OSI e TCP/IP", "OSI and TCP/IP models")),
    ("03", "Address", ("Endereços IP e sub-redes", "IP addresses and subnets")),
    ("04", "Names", ("DNS", "DNS")),
    ("05", "Routes", ("Roteamento", "Routing")),
    ("06", "Transport", ("TCP e UDP", "TCP and UDP")),
    ("07", "Web", ("HTTP e HTTPS", "HTTP and HTTPS")),
    ("08", "Traffic", ("Latência, vazão e congestionamento", "Latency, throughput and congestion")),
    ("09", "Balance", ("Distribuição de carga e redundância", "Load balancing and redundancy")),
    ("10", "Network", ("Projeto de rede", "Network design")),
]
ATOS = [
    {"no": P("Ato I", "Act I"), "nome": "Islands", "sub": P("Ilhas: nós, topologias e papéis", "Nodes, topologies and roles"), "mundos": ["01", "02"]},
    {"no": P("Ato II", "Act II"), "nome": "Addresses", "sub": P("Endereços: nomes, endereços e rotas", "Names, addresses and routes"), "mundos": ["03", "04", "05"]},
    {"no": P("Ato III", "Act III"), "nome": "Traffic", "sub": P("Tráfego: transporte, requisições e congestionamento", "Transport, requests and congestion"), "mundos": ["06", "07", "08"]},
    {"no": P("Ato IV", "Act IV"), "nome": "Connectivity", "sub": P("Conectividade: redundância e recuperação", "Redundancy and recovery"), "mundos": ["09", "10"]},
]
FUTUROS = [{"numero": n, "nome": nome, "tema": P(*tema)} for n, nome, tema in TODOS if n not in {m["numero"] for m in MUNDOS}]


def arquivos():
    out = {DEST / "mundos.json": {"versao": 1, "mundos": MUNDOS, "atos": ATOS, "futuros": FUTUROS}}
    for m in MISSOES:
        out[DEST / "missoes" / f"{m['id']}.json"] = m
    if PROJETO:
        out[DEST / "projeto.json"] = PROJETO
    return {p: json.dumps(d, ensure_ascii=False, indent=1) + "\n" for p, d in out.items()}


def main():
    conferir = "--conferir" in sys.argv
    ruins = []
    for p, txt in arquivos().items():
        if conferir:
            if not p.exists() or p.read_text(encoding="utf-8") != txt:
                ruins.append(str(p.relative_to(RAIZ)))
        else:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(txt, encoding="utf-8")
    esquema = (RAIZ / "supabase" / "esquema.sql").read_text(encoding="utf-8")
    # o projeto final aprovado entra em dados.missoes como mais um item concluído: mínimo = missões + 1
    minimo = len(MISSOES) + 1
    if f"'missoes', 'concluida', {minimo})" not in esquema:
        ruins.append(f"supabase/esquema.sql (o mínimo do certificado deve ser {minimo}: as missões e o projeto final)")
    if conferir:
        if ruins:
            print("Conteúdo desatualizado (rode python3 ferramentas/gerar_missoes.py):", *ruins, sep="\n  ")
            sys.exit(1)
        print("conteúdo do jogo em dia")
    else:
        print(f"{len(MISSOES)} missões gravadas em conteudo/")
        if ruins:
            print("Atenção:", *ruins, sep="\n  ")


if __name__ == "__main__":
    main()
