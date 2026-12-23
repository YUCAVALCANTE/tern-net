"""Tern.net · projeto final: "A rede do arquipélago".

Lido por ferramentas/gerar_missoes.py, que grava conteudo/projeto.json (lido por js/jogo/projeto.js).
Cinco critérios somando 100 pontos; aprova com 80 e sem erro crítico. Toda a rede é inventada.
"""
from textos import P, op

PROJETO = {
    "id": "projeto-final",
    "titulo": P("A rede do arquipélago", "The archipelago network"),
    "minimo": 80,
    "abertura": P("O conselho das ilhas quer refazer a rede do arquipélago inteiro, e o Beacon pediu que você assine o plano. O dossiê tem tudo o que sabemos. Responda cada decisão como responderia num relatório de verdade: quem vai ler é quem decide onde passa cada cabo.",
                  "The islands' council wants to rebuild the whole archipelago's network, and Beacon asked you to sign the plan. The dossier has everything we know. Answer each decision as you would in a real report: whoever reads it decides where each cable goes."),
    "dossie": [
        P("**Ilhas:** Farol (servidores do mural e do DNS), Vila (180 aparelhos), Porto (90 aparelhos), Recife (roteador, sem moradores), Baía (40 aparelhos) e Mirante (100 aparelhos).", "**Islands:** Lighthouse (board and DNS servers), Village (180 devices), Harbour (90 devices), Reef (router, no residents), Bay (40 devices) and Lookout (100 devices)."),
        P("**Bloco de endereços disponível:** 10.0.0.0/16, para dividir em sub-redes, uma por ilha.", "**Available address block:** 10.0.0.0/16, to split into subnets, one per island."),
        P("**Enlaces possíveis e custos:** Vila–Farol 4, Vila–Porto 1, Porto–Farol 2, Farol–Recife 1, Recife–Baía 3, Baía–Farol 6, Recife–Mirante 2, Mirante–Vila 5.", "**Possible links and costs:** Village–Lighthouse 4, Village–Harbour 1, Harbour–Lighthouse 2, Lighthouse–Reef 1, Reef–Bay 3, Bay–Lighthouse 6, Reef–Lookout 2, Lookout–Village 5."),
        P("**Tráfego:** no pico de sexta à noite chegam 480 pedidos/s ao mural. Cada servidor de mural atende 200 pedidos/s.", "**Traffic:** at Friday-night peak, 480 requests/s reach the board. Each board server handles 200 requests/s."),
        P("**Histórico:** as tempestades derrubam um enlace por vez, algumas vezes por mês. O conselho exige que nenhuma queda de um enlace ou de um servidor deixe uma ilha sem mural.", "**History:** storms take down one link at a time, a few times a month. The council requires that no single link or server failure leave an island without the board."),
    ],
    "mapa": {"largura": 640, "altura": 400, "livre": True,
             "nos": [{"id": "F", "nome": P("Farol", "Lighthouse"), "x": 330, "y": 230, "tipo": "servidor"},
                     {"id": "V", "nome": P("Vila", "Village"), "x": 110, "y": 150, "tipo": "casa"},
                     {"id": "P", "nome": P("Porto", "Harbour"), "x": 140, "y": 340, "tipo": "casa"},
                     {"id": "R", "nome": P("Recife", "Reef"), "x": 500, "y": 150, "tipo": "ilha"},
                     {"id": "B", "nome": P("Baía", "Bay"), "x": 540, "y": 340, "tipo": "casa"},
                     {"id": "M", "nome": P("Mirante", "Lookout"), "x": 310, "y": 50, "tipo": "casa"}],
             "enlaces": [{"a": "V", "b": "F", "custo": 4}, {"a": "V", "b": "P", "custo": 1}, {"a": "P", "b": "F", "custo": 2}, {"a": "F", "b": "R", "custo": 1},
                         {"a": "R", "b": "B", "custo": 3}, {"a": "B", "b": "F", "custo": 6}, {"a": "R", "b": "M", "custo": 2}, {"a": "M", "b": "V", "custo": 5}]},
    "criticos": P("Dois erros são **críticos** e reprovam mesmo com nota alta: escolher uma sub-rede em que os aparelhos da ilha não cabem, e deixar o mural sem nenhuma redundância de servidor.",
                  "Two errors are **critical** and fail the report even with a high score: choosing a subnet the island's devices don't fit in, and leaving the board with no server redundancy at all."),
    "criterios": [
        {"id": "enderecos", "nome": P("Endereçamento", "Addressing"), "pontos": 20, "desc": P("Sub-redes do tamanho certo, sem desperdício e sem faltar.", "Right-sized subnets, without waste or shortage.")},
        {"id": "rotas", "nome": P("Rotas", "Routes"), "pontos": 20, "desc": P("Caminhos de menor custo e o que muda quando um enlace cai.", "Lowest-cost paths and what changes when a link fails.")},
        {"id": "redundancia", "nome": P("Redundância", "Redundancy"), "pontos": 20, "desc": P("Nenhum ponto único de falha em enlaces ou servidores.", "No single point of failure in links or servers.")},
        {"id": "capacidade", "nome": P("Capacidade", "Capacity"), "pontos": 20, "desc": P("Servidores e folga suficientes para o pico, mesmo com uma falha.", "Enough servers and headroom for the peak, even with a failure.")},
        {"id": "operacao", "nome": P("Operação", "Operations"), "pontos": 20, "desc": P("Diagnóstico, DNS e segurança no dia a dia.", "Troubleshooting, DNS and security day to day.")},
    ],
    "perguntas": [
        # ---------------- Endereçamento ----------------
        {"id": "e1", "criterio": "enderecos", "pontos": 10,
         "pergunta": P("A **Vila** tem 180 aparelhos. Qual sub-rede você reserva para ela?", "The **Village** has 180 devices. Which subnet do you reserve for it?"),
         "resposta": {"tipo": "escolha", "opcoes": [
             op("10.0.1.0/24 (254 endereços)", "10.0.1.0/24 (254 addresses)", True, "", ""),
             op("10.0.1.0/25 (126 endereços)", "10.0.1.0/25 (126 addresses)", False, "180 aparelhos não cabem em 126 endereços: a Vila ficaria sem rede.", "180 devices don't fit in 126 addresses: the Village would be left without network."),
             op("10.0.0.0/16 (65 534 endereços)", "10.0.0.0/16 (65,534 addresses)", False, "Cabe, mas gasta o bloco inteiro do arquipélago numa ilha só.", "It fits, but spends the whole archipelago's block on one island.")]}},
        {"id": "e2", "criterio": "enderecos", "pontos": 10,
         "pergunta": P("A **Baía** tem 40 aparelhos. Qual é o **prefixo** do menor bloco que comporta todos? (só o número, por exemplo 24)", "The **Bay** has 40 devices. What is the **prefix** of the smallest block that fits them all? (just the number, e.g. 24)"),
         "resposta": {"tipo": "numero", "valor": 26, "tol": 0, "casas": 0,
                      "erros": [{"valor": 27, "fb": P("/27 tem só 30 endereços: 40 não cabem.", "/27 has only 30 addresses: 40 don't fit.")},
                                {"valor": 25, "fb": P("/25 cabe, mas /26 (62 endereços) já basta e desperdiça menos.", "/25 fits, but /26 (62 addresses) is enough and wastes less.")},
                                {"valor": 24, "fb": P("/24 cabe com muita sobra. O menor que cabe é /26.", "/24 fits with lots to spare. The smallest that fits is /26.")}]}},
        # ---------------- Rotas ----------------
        {"id": "r1", "criterio": "rotas", "pontos": 10,
         "pergunta": P("Com todos os enlaces do dossiê no ar, qual é o **custo** do caminho mais barato da **Vila** ao **Farol**?", "With every link in the dossier up, what is the **cost** of the cheapest path from the **Village** to the **Lighthouse**?"),
         "resposta": {"tipo": "numero", "valor": 3, "tol": 0, "casas": 0,
                      "erros": [{"valor": 4, "fb": P("4 é o enlace direto. Pelo Porto: 1 + 2 = 3.", "4 is the direct link. Via the Harbour: 1 + 2 = 3.")}]}},
        {"id": "r2", "criterio": "rotas", "pontos": 10,
         "pergunta": P("Uma tempestade derrubou **Farol–Recife**. Qual é o novo custo mais barato do **Mirante** ao **Farol**?", "A storm took down **Lighthouse–Reef**. What is the new cheapest cost from **Lookout** to the **Lighthouse**?"),
         "resposta": {"tipo": "numero", "valor": 8, "tol": 0, "casas": 0,
                      "erros": [{"valor": 3, "fb": P("3 usava Farol–Recife, que caiu.", "3 used Lighthouse–Reef, which is down.")},
                                {"valor": 9, "fb": P("Mirante–Vila–Farol custa 9, mas passando pelo Porto fica 5 + 1 + 2 = 8.", "Lookout–Village–Lighthouse costs 9, but going via the Harbour it's 5 + 1 + 2 = 8.")},
                                {"valor": 11, "fb": P("Pelo Recife e pela Baía (2 + 3 + 6) custa 11; pela Vila e pelo Porto fica 8.", "Via the Reef and the Bay (2 + 3 + 6) it costs 11; via the Village and Harbour it's 8.")}]}},
        # ---------------- Redundância ----------------
        {"id": "d1", "criterio": "redundancia", "pontos": 10,
         "pergunta": P("O conselho só pode pagar **sete** enlaces. Qual conjunto deixa **todas** as ilhas sem ponto único de falha?", "The council can only pay for **seven** links. Which set leaves **every** island with no single point of failure?"),
         "resposta": {"tipo": "escolha", "opcoes": [
             op("Vila–Porto, Porto–Farol, Vila–Farol, Farol–Recife, Recife–Baía, Baía–Farol, Recife–Mirante", "Village–Harbour, Harbour–Lighthouse, Village–Lighthouse, Lighthouse–Reef, Reef–Bay, Bay–Lighthouse, Reef–Lookout", False, "O Mirante fica pendurado só em Recife–Mirante: uma queda e ele some.", "Lookout hangs only on Reef–Lookout: one failure and it's gone."),
             op("Vila–Porto, Porto–Farol, Farol–Recife, Recife–Baía, Baía–Farol, Recife–Mirante, Mirante–Vila", "Village–Harbour, Harbour–Lighthouse, Lighthouse–Reef, Reef–Bay, Bay–Lighthouse, Reef–Lookout, Lookout–Village", True, "", ""),
             op("Vila–Farol, Porto–Farol, Farol–Recife, Recife–Baía, Recife–Mirante, Mirante–Vila, Vila–Porto", "Village–Lighthouse, Harbour–Lighthouse, Lighthouse–Reef, Reef–Bay, Reef–Lookout, Lookout–Village, Village–Harbour", False, "A Baía depende só de Recife–Baía: ponto único de falha.", "The Bay depends only on Reef–Bay: a single point of failure.")]}},
        {"id": "d2", "criterio": "redundancia", "pontos": 10,
         "pergunta": P("Quantos servidores de mural o Farol precisa, no mínimo, para **não** ter ponto único de falha de servidor?", "At least how many board servers does the Lighthouse need to have **no** single server point of failure?"),
         "resposta": {"tipo": "escolha", "opcoes": [
             op("1, se for um servidor bom", "1, if it's a good server", False, "Um servidor só é ponto único de falha, por melhor que seja.", "A single server is a single point of failure, however good it is.", ),
             op("2 ou mais, atrás de um balanceador com checagem de saúde", "2 or more, behind a balancer with health checks", True, "", ""),
             op("Tanto faz: a rede é que precisa de redundância, o servidor não", "It doesn't matter: it's the network that needs redundancy, not the server", False, "Rede redundante até um servidor único continua parando quando ele cai.", "A redundant network leading to a single server still stops when it fails.")]}},
        # ---------------- Capacidade ----------------
        {"id": "c1", "criterio": "capacidade", "pontos": 10,
         "pergunta": P("Pico de **480** pedidos/s, servidores de **200** pedidos/s. Quantos servidores com **N+1**?", "Peak of **480** requests/s, servers of **200** requests/s. How many servers with **N+1**?"),
         "resposta": {"tipo": "numero", "valor": 4, "tol": 0, "casas": 0,
                      "erros": [{"valor": 3, "fb": P("3 é o N (480 ÷ 200 = 2,4 → 3). Some o reserva.", "3 is N (480 ÷ 200 = 2.4 → 3). Add the spare.")},
                                {"valor": 2.4, "fb": P("Não existe fração de servidor: arredonde para cima e some 1.", "There's no fraction of a server: round up and add 1.")}]}},
        {"id": "c2", "criterio": "capacidade", "pontos": 10,
         "pergunta": P("Com **quatro** servidores iguais, um cai na sexta à noite. Quanto **cada um** dos três restantes recebe, em pedidos/s?", "With **four** identical servers, one fails on Friday night. How much does **each** of the remaining three get, in requests/s?"),
         "resposta": {"tipo": "numero", "valor": 160, "tol": 0, "casas": 0,
                      "erros": [{"valor": 120, "fb": P("120 é com os quatro de pé. Sem um: 480 ÷ 3.", "120 is with all four up. Without one: 480 ÷ 3.")},
                                {"valor": 200, "fb": P("200 é a capacidade, não a carga: 480 ÷ 3 = 160.", "200 is the capacity, not the load: 480 ÷ 3 = 160.")}]}},
        # ---------------- Operação ----------------
        {"id": "o1", "criterio": "operacao", "pontos": 10,
         "pergunta": P("Moradores da Baía dizem: “ping 10.0.2.7 responde, mas o mural não abre pelo nome”. Onde você manda a equipe olhar?", "Bay residents say: “ping 10.0.2.7 answers, but the board won't open by name”. Where do you send the team to look?"),
         "resposta": {"tipo": "escolha", "opcoes": [
             op("No DNS", "In DNS", True, "", ""),
             op("No enlace Recife–Baía", "In the Reef–Bay link", False, "O ping pelo IP chegou ao Farol: os enlaces estão bons.", "The ping by IP reached the Lighthouse: the links are fine."),
             op("Na capacidade dos servidores", "In server capacity", False, "Capacidade deixaria lento, não falharia só pelo nome.", "Capacity would make it slow, not fail only by name.")]}},
        {"id": "o2", "criterio": "operacao", "pontos": 10,
         "pergunta": P("O mural tem login para os moradores. O que o plano exige?", "The board has a login for residents. What does the plan require?"),
         "resposta": {"tipo": "escolha", "opcoes": [
             op("HTTPS com certificado válido para o nome do mural", "HTTPS with a valid certificate for the board's name", True, "", ""),
             op("HTTP na porta 80, que é mais rápido e não precisa de certificado", "HTTP on port 80, which is faster and doesn't need a certificate", False, "Senhas em HTTP viajam abertas: qualquer um no Wi-Fi do Porto lê.", "Passwords over HTTP travel in the clear: anyone on the Harbour Wi-Fi reads them."),
             op("UDP, para não ter aperto de mão", "UDP, to avoid the handshake", False, "Login precisa chegar inteiro e cifrado: TCP com TLS.", "A login must arrive whole and encrypted: TCP with TLS.")]}},
    ],
}

# Erros críticos: a sub-rede pequena demais (e1) e o servidor único (d2)
PROJETO["perguntas"][0]["resposta"]["opcoes"][1]["critico"] = True
PROJETO["perguntas"][5]["resposta"]["opcoes"][0]["critico"] = True
