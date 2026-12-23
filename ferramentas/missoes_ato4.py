"""Tern.net · Ato IV (Connectivity): mundos 09 Balance e 10 Network.

Lido por ferramentas/gerar_missoes.py. Mesmo formato das missões do Ato I (ver o cabeçalho de lá).
Toda capacidade, carga e rede aqui é inventada para ensinar.
"""
from textos import P, op, termo


def no(i, pt, en, x, y, tipo="ilha"):
    return {"id": i, "nome": P(pt, en), "x": x, "y": y, "tipo": tipo}


def enl(a, b, **k):
    return {"a": a, "b": b, **k}


def srv(pt, en, cap, peso=1, fora=False):
    s = {"nome": P(pt, en), "capacidade": cap, "peso": peso}
    if fora:
        s["fora"] = True
    return s


# ===================================================================================================
# MUNDO 09 · BALANCE
# ===================================================================================================
dividir = {
    "id": "dividir-a-carga", "mundo": "09", "quem": "gale",
    "titulo": P("Dividir a carga", "Splitting the load"),
    "seo": {"slug": "balanceamento-de-carga", "titulo": P("Balanceamento de carga: aula grátis com pesos, capacidade e folga", "Load balancing: free lesson with weights, capacity and headroom"),
            "descricao": P("Aprenda a dividir pedidos entre servidores de capacidades diferentes com pesos, por que dividir igual derruba o menor e como deixar folga.",
                           "Learn to split requests across servers of different capacities with weights, why splitting equally brings down the smallest and how to leave headroom.")},
    "abertura": P("Depois da regata, o Farol ganhou ajuda: três servidores para o mural, no Farol, no Porto e na Vila. Só que eles não são iguais. A Gale colocou um balanceador na frente e precisa decidir quanto mandar para cada um.",
                  "After the regatta, the Lighthouse got help: three servers for the board, at the Lighthouse, the Harbour and the Village. But they're not the same. Gale put a load balancer in front and must decide how much to send to each."),
    "licao": {
        "ideia": [P("Um **balanceador de carga** recebe todos os pedidos e reparte entre vários servidores. Quem está do lado de fora vê um endereço só; atrás dele, vários servidores dividem o trabalho.",
                    "A **load balancer** receives all requests and spreads them across several servers. From outside you see a single address; behind it, several servers share the work."),
                  P("Repartir **igual** (rodízio, um para cada) só funciona com servidores iguais. Com capacidades diferentes, use **pesos** proporcionais à capacidade. E deixe **folga**: servidor a 100% vira fila (Mundo 08).",
                    "Splitting **equally** (round robin, one each) only works with identical servers. With different capacities, use **weights** proportional to capacity. And leave **headroom**: a server at 100% becomes a queue (World 08).")],
        "termos": [
            termo("Balanceador de carga", "Load balancer", "Componente que recebe os pedidos e escolhe para qual servidor cada um vai.", "Component that receives requests and chooses which server each one goes to.",
                  "Sites grandes têm dezenas de servidores atrás de um balanceador.", "Big sites have dozens of servers behind a balancer.", "", ""),
            termo("Rodízio (round robin)", "Round robin", "Um pedido para cada servidor, em ordem, sem olhar o tamanho de ninguém.", "One request to each server, in turn, without looking at anyone's size.",
                  "", "", "", ""),
            termo("Peso", "Weight", "Número que diz quanto cada servidor recebe em relação aos outros. Peso 3 recebe o triplo de peso 1.", "Number saying how much each server gets relative to the others. Weight 3 gets three times weight 1.",
                  "", "", "", ""),
        ],
        "exemplo": {
            "contexto": P("Chegam **540** pedidos por segundo. Capacidades: Farol 300, Porto 200, Vila 100. Pesos iguais (1, 1, 1).", "**540** requests per second arrive. Capacities: Lighthouse 300, Harbour 200, Village 100. Equal weights (1, 1, 1)."),
            "passos": [P("Cada um recebe 540 ÷ 3 = 180. A Vila (100) transborda, enquanto o Farol tem sobra.", "Each gets 540 ÷ 3 = 180. The Village (100) overflows, while the Lighthouse has room to spare."),
                       P("Mexa nos pesos e veja as barras.", "Move the weights and watch the bars.")],
            "bancada": {"tipo": "balancear", "total": 540, "servidores": [srv("Farol", "Lighthouse", 300), srv("Porto", "Harbour", 200), srv("Vila", "Village", 100)], "meta": {"tipo": "observar"}},
            "conclusao": P("Somadas, as capacidades (600) dão conta dos 540. O problema não é falta de servidor: é a divisão.", "Together, the capacities (600) can handle 540. The problem isn't too few servers: it's the split."),
        },
        "confira": {
            "pergunta": P("Dois servidores: um aguenta 400/s, o outro 100/s. Rodízio puro com 400 pedidos/s…", "Two servers: one handles 400/s, the other 100/s. Plain round robin with 400 requests/s…"),
            "opcoes": [op("funciona, sobra capacidade", "works, there's capacity to spare", False, "Cada um recebe 200: o pequeno (100) transborda.", "Each gets 200: the small one (100) overflows."),
                       op("derruba o servidor menor", "brings down the smaller server", True, "Isso: 200 para quem aguenta 100.", "Right: 200 for one that handles 100.")],
        },
    },
    "etapas": [
        {
            "pergunta": [P("Chegam **540** pedidos por segundo. Ajuste os **pesos** para ninguém transbordar.", "**540** requests per second arrive. Adjust the **weights** so nobody overflows.")],
            "previsao": {"pergunta": P("Para não transbordar, os pesos devem seguir…", "To avoid overflowing, the weights should follow…"),
                         "opcoes": [P("o mesmo número para todos, para ninguém reclamar", "the same number for everyone, to keep things fair"), P("a proporção das capacidades (3 : 2 : 1)", "the ratio of the capacities (3 : 2 : 1)")], "certa": 1,
                         "explica": P("Com pesos 3, 2 e 1, cada um recebe na mesma proporção da sua capacidade: 270, 180 e 90.", "With weights 3, 2 and 1, each gets in the same ratio as its capacity: 270, 180 and 90.")},
            "bancada": {"tipo": "balancear", "total": 540, "servidores": [srv("Farol", "Lighthouse", 300), srv("Porto", "Harbour", 200), srv("Vila", "Village", 100)], "meta": {"tipo": "sem-estouro"}},
            "resposta": {"tipo": "meta"},
            "pistas": [P("Quem está vermelho precisa de menos peso; quem tem sobra, de mais.", "Whoever is red needs less weight; whoever has room, more."),
                       P("As capacidades estão na proporção 300 : 200 : 100.", "The capacities are in the ratio 300 : 200 : 100."),
                       P("Exemplo resolvido: pesos 3, 2, 1 → 270, 180 e 90 pedidos/s. Ninguém passa.", "Worked example: weights 3, 2, 1 → 270, 180 and 90 requests/s. Nobody goes over.")],
            "regra": P("Servidores diferentes: pesos proporcionais à capacidade.", "Different servers: weights proportional to capacity."),
        },
        {
            "quem": "beacon",
            "pergunta": [P("Com pesos **3, 2 e 1** e **600** pedidos por segundo, quantos pedidos por segundo vão para o **Farol** (peso 3)?", "With weights **3, 2 and 1** and **600** requests per second, how many per second go to the **Lighthouse** (weight 3)?")],
            "resposta": {"tipo": "numero", "valor": 300, "tol": 0, "casas": 0, "unidade": P("pedidos/s", "requests/s"),
                         "pergunta": P("Carga do Farol", "Lighthouse load"),
                         "erros": [{"valor": 200, "fb": P("200 seria divisão igual. Com pesos, o Farol leva 3 de cada 6 partes.", "200 would be an equal split. With weights, the Lighthouse takes 3 of every 6 parts.")},
                                   {"valor": 1800, "fb": P("Não multiplique pelo peso direto: divida pela soma dos pesos (6) antes.", "Don't multiply by the weight directly: divide by the sum of weights (6) first.")}]},
            "pistas": [P("Some os pesos: 3 + 2 + 1.", "Add the weights: 3 + 2 + 1."),
                       P("O Farol leva 3 partes de 6.", "The Lighthouse takes 3 parts of 6."),
                       P("Exemplo resolvido: 600 × 3 ÷ 6 = **300**.", "Worked example: 600 × 3 ÷ 6 = **300**.")],
            "concluir": P("300 é exatamente a capacidade do Farol: 100% de uso. Funciona no papel, mas sem folga nenhuma vira fila (Mundo 08).", "300 is exactly the Lighthouse's capacity: 100% use. It works on paper, but with no headroom it becomes a queue (World 08)."),
            "regra": P("Carga de um servidor = total × peso ÷ soma dos pesos.", "A server's load = total × weight ÷ sum of weights."),
        },
    ],
    "transferencia": {
        "quem": "gale",
        "pergunta": [P("Numa loja on-line, chegam **450** pedidos por segundo para quatro servidores. A regra da equipe: nenhum servidor passa de **80%** da capacidade. Ajuste os pesos.", "At an online shop, **450** requests per second arrive for four servers. The team's rule: no server goes above **80%** of capacity. Adjust the weights.")],
        "bancada": {"tipo": "balancear", "total": 450, "servidores": [srv("Servidor A", "Server A", 250), srv("Servidor B", "Server B", 150), srv("Servidor C", "Server C", 100), srv("Servidor D", "Server D", 100)],
                    "meta": {"tipo": "sem-estouro", "folga": 0.2}},
        "resposta": {"tipo": "meta"},
        "pistas": [P("80% de 250, 150, 100 e 100 = 200, 120, 80 e 80. Somam 480, então dá.", "80% of 250, 150, 100 and 100 = 200, 120, 80 and 80. They add to 480, so it fits."),
                   P("Pesos na proporção das capacidades: 5 : 3 : 2 : 2.", "Weights in the ratio of the capacities: 5 : 3 : 2 : 2."),
                   P("Exemplo resolvido: pesos 5, 3, 2, 2 → 187, 112, 75 e 75 pedidos/s, todos abaixo de 80%.", "Worked example: weights 5, 3, 2, 2 → 187, 112, 75 and 75 requests/s, all under 80%.")],
        "regra": P("Planeje com folga: pesos pela capacidade e um teto de uso abaixo de 100%.", "Plan with headroom: weights by capacity and a usage ceiling below 100%."),
    },
    "revisao": [{"quem": "gale", "pergunta": P("Pesos 1 e 3, 400 pedidos/s. Quanto vai para o servidor de peso 3?", "Weights 1 and 3, 400 requests/s. How much goes to the weight-3 server?"),
                 "resposta": {"tipo": "numero", "valor": 300, "tol": 0, "erros": [{"valor": 200, "fb": P("Isso seria divisão igual: 400 × 3 ÷ 4.", "That would be an equal split: 400 × 3 ÷ 4.")}]}}],
    "diario": P("Balanceador reparte os pedidos entre servidores atrás de um endereço só. Rodízio igual só serve para servidores iguais; com capacidades diferentes, pesos proporcionais. Carga = total × peso ÷ soma dos pesos. Deixe folga.",
                "A load balancer spreads requests across servers behind a single address. Equal round robin only suits identical servers; with different capacities, proportional weights. Load = total × weight ÷ sum of weights. Leave headroom."),
}

# --------------------------------------------------------------------------------------------------
servidor_cai = {
    "id": "quando-um-servidor-cai", "mundo": "09", "quem": "beacon",
    "titulo": P("Quando um servidor cai", "When a server goes down"),
    "seo": {"slug": "redundancia-servidores-n-mais-1", "titulo": P("Redundância de servidores e N+1: aula grátis com balanceador e falhas", "Server redundancy and N+1: free lesson with a load balancer and failures"),
            "descricao": P("Veja o que acontece quando um servidor cai atrás do balanceador, para que serve a checagem de saúde e como dimensionar com N+1 para aguentar uma falha.",
                           "See what happens when a server fails behind the load balancer, what health checks are for and how to size with N+1 to survive a failure.")},
    "abertura": P("Às três da tarde, o servidor do Porto apagou. O balanceador continuou mandando pedidos para ele por um tempo, e parte da Vila viu erro. Depois tudo foi para o Farol e para a Vila, que quase não deram conta. O Beacon quer um plano para a próxima vez.",
                  "At three in the afternoon, the Harbour server went dark. The balancer kept sending requests to it for a while, and part of the Village saw errors. Then everything went to the Lighthouse and the Village, which barely coped. Beacon wants a plan for next time."),
    "licao": {
        "ideia": [P("O balanceador faz **checagens de saúde**: de tempos em tempos pergunta a cada servidor “você está bem?”. Quem não responde sai da roda até voltar. Sem isso, ele segue mandando pedidos para um servidor morto.",
                    "The balancer runs **health checks**: every so often it asks each server “are you OK?”. Whoever doesn't answer leaves the rotation until it comes back. Without that, it keeps sending requests to a dead server."),
                  P("Redundância de verdade é **N+1**: se você precisa de N servidores para a carga, tenha N+1, para que a queda de qualquer um não sobrecarregue os outros. É o mesmo raciocínio do enlace redundante do Mundo 01, agora para servidores.",
                    "Real redundancy is **N+1**: if you need N servers for the load, have N+1, so losing any one doesn't overload the rest. It's the same reasoning as the redundant link in World 01, now for servers.")],
        "termos": [
            termo("Checagem de saúde", "Health check", "Pedido periódico do balanceador para saber se cada servidor está vivo.", "Periodic request from the balancer to find out whether each server is alive.",
                  "", "", "", ""),
            termo("N+1", "N+1", "Ter um servidor (ou enlace) a mais do que o necessário, para aguentar a falha de um.", "Having one server (or link) more than needed, to survive the failure of one.",
                  "Hospitais com gerador reserva.", "Hospitals with a backup generator.", "", ""),
            termo("Failover", "Failover", "Passar o trabalho de quem falhou para quem está bem, automaticamente.", "Moving the work from whoever failed to whoever is fine, automatically.",
                  "", "", "", ""),
        ],
        "exemplo": {
            "contexto": P("O Porto caiu. Chegam **400** pedidos/s para o Farol (300) e a Vila (100), com os pesos antigos.", "The Harbour is down. **400** requests/s arrive for the Lighthouse (300) and the Village (100), with the old weights."),
            "passos": [P("Sem o Porto, a capacidade total cai para 400: zero folga.", "Without the Harbour, total capacity drops to 400: zero headroom."),
                       P("Qualquer pico a mais e alguém transborda.", "Any extra spike and someone overflows.")],
            "bancada": {"tipo": "balancear", "total": 400, "servidores": [srv("Farol", "Lighthouse", 300, 3), srv("Porto", "Harbour", 200, 2, True), srv("Vila", "Village", 100, 1)], "meta": {"tipo": "observar"}},
            "conclusao": P("A divisão aguenta hoje, no limite. A pergunta do Beacon é: quantos servidores para aguentar uma queda com folga?", "The split copes today, at the limit. Beacon's question is: how many servers to survive a failure with headroom?"),
        },
        "confira": {
            "pergunta": P("Para que serve a checagem de saúde?", "What is the health check for?"),
            "opcoes": [op("Tirar da roda o servidor que não responde", "To remove from rotation the server that doesn't answer", True, "Isso: sem ela, pedidos vão para um servidor morto.", "Right: without it, requests go to a dead server."),
                       op("Deixar mais rápido o servidor que está lento", "To speed up the server that has become slow", False, "Ela só pergunta se está vivo.", "It only asks whether it's alive.")],
        },
    },
    "etapas": [
        {
            "pergunta": [P("O **Porto** caiu. Chegam **380** pedidos/s. Redistribua os pesos entre **Farol** (300) e **Vila** (100) para ninguém transbordar.", "The **Harbour** is down. **380** requests/s arrive. Redistribute the weights between the **Lighthouse** (300) and the **Village** (100) so nobody overflows.")],
            "previsao": {"pergunta": P("Do jeito que está (pesos iguais, 1 e 1), alguém transborda?", "As it stands (equal weights, 1 and 1), does anyone overflow?"),
                         "opcoes": [P("não, 380 cabe em 400", "no, 380 fits in 400"), P("sim, a Vila", "yes, the Village")], "certa": 1,
                         "explica": P("Pesos iguais mandam 190 para cada um. A Vila aguenta 100: transborda, mesmo com capacidade total sobrando.", "Equal weights send 190 to each. The Village handles 100: it overflows, even with total capacity to spare.")},
            "bancada": {"tipo": "balancear", "total": 380, "servidores": [srv("Farol", "Lighthouse", 300, 1), srv("Porto", "Harbour", 200, 2, True), srv("Vila", "Village", 100, 1)], "meta": {"tipo": "sem-estouro"}},
            "resposta": {"tipo": "meta"},
            "pistas": [P("O Porto está fora: só Farol e Vila contam.", "The Harbour is out: only the Lighthouse and Village count."),
                       P("Proporção das capacidades que sobraram: 300 : 100.", "Ratio of the remaining capacities: 300 : 100."),
                       P("Exemplo resolvido: pesos Farol 3, Vila 1 → 285 e 95 pedidos/s.", "Worked example: weights Lighthouse 3, Village 1 → 285 and 95 requests/s.")],
            "regra": P("Servidor fora do ar sai da conta: redistribua pelos que sobraram, ainda na proporção da capacidade.", "A downed server leaves the sum: redistribute across the rest, still in proportion to capacity."),
        },
        {
            "quem": "gale",
            "pergunta": [P("Vou comprar servidores iguais, de **200** pedidos/s cada. O pico é de **500** pedidos/s. Quantos servidores preciso para aguentar o pico **mesmo com um deles fora do ar** (N+1)?", "I'll buy identical servers, **200** requests/s each. The peak is **500** requests/s. How many servers do I need to handle the peak **even with one of them down** (N+1)?")],
            "previsao": {"pergunta": P("Para aguentar 500 com servidores de 200, sem falha nenhuma, bastam…", "To handle 500 with 200 servers, with no failure, you need…"),
                         "opcoes": [P("2", "2"), P("3", "3"), P("4", "4")], "certa": 1,
                         "explica": P("2 dão 400, pouco. 3 dão 600. Esse é o N. Para aguentar uma falha, N+1.", "2 give 400, too little. 3 give 600. That's N. To survive a failure, N+1.")},
            "resposta": {"tipo": "numero", "valor": 4, "tol": 0, "casas": 0, "unidade": P("servidores", "servers"),
                         "pergunta": P("Servidores com N+1", "Servers with N+1"),
                         "erros": [{"valor": 3, "fb": P("3 é o N: aguentam o pico com todos de pé. Se um cair, sobram 400 para 500.", "3 is N: they handle the peak with everyone up. If one fails, 400 remain for 500.")},
                                   {"valor": 2.5, "fb": P("Não existe meio servidor: arredonde para cima, e depois some 1.", "There's no half server: round up, then add 1.")}]},
            "pistas": [P("Primeiro ache N: quantos de 200 cobrem 500?", "First find N: how many 200s cover 500?"),
                       P("500 ÷ 200 = 2,5 → arredonda para 3.", "500 ÷ 200 = 2.5 → round up to 3."),
                       P("Exemplo resolvido: N = 3; N + 1 = **4**. Se um cair, 3 × 200 = 600 ≥ 500.", "Worked example: N = 3; N + 1 = **4**. If one fails, 3 × 200 = 600 ≥ 500.")],
            "regra": P("N+1: calcule N pela carga (arredondando para cima) e some um reserva.", "N+1: work out N from the load (rounding up) and add a spare."),
        },
        {
            "pergunta": [P("Lembra do começo da tarde, quando o Porto caiu e parte da Vila viu erro por alguns minutos? O que faltou?", "Remember early afternoon, when the Harbour fell and part of the Village saw errors for a few minutes? What was missing?")],
            "resposta": {"tipo": "escolha", "opcoes": [
                op("Uma checagem de saúde frequente, para tirar o Porto da roda logo", "A frequent health check, to remove the Harbour from rotation quickly", True, "Isso: o balanceador só soube da queda minutos depois e seguiu mandando pedidos para lá.", "Right: the balancer only learned of the failure minutes later and kept sending requests there."),
                op("Mais memória no Porto, para ele aguentar os pedidos enquanto está fora", "More memory in the Harbour, so it can hold the requests while it's down", False, "O Porto caiu de vez; memória não mudaria para onde os pedidos iam.", "The Harbour went down entirely; memory wouldn't change where requests went."),
                op("Trocar HTTPS por HTTP", "Swap HTTPS for HTTP", False, "Nada a ver: o problema era mandar pedido para servidor morto.", "Unrelated: the problem was sending requests to a dead server.")]},
            "pistas": [P("Quem decide para onde vai cada pedido?", "Who decides where each request goes?"),
                       P("Como ele descobre que um servidor caiu?", "How does it find out a server is down?"),
                       P("Exemplo resolvido: checagem a cada 5 s → o Porto sai da roda em segundos, não em minutos.", "Worked example: a check every 5 s → the Harbour leaves the rotation in seconds, not minutes.")],
            "regra": P("Redundância só funciona se alguém percebe a falha rápido: checagem de saúde + failover automático.", "Redundancy only works if someone notices the failure quickly: health checks + automatic failover."),
        },
    ],
    "transferencia": {
        "quem": "beacon",
        "pergunta": [P("Num aplicativo de banco, o **Servidor B** caiu no horário de pico: chegam **420** pedidos/s. Redistribua entre os que sobraram sem ninguém transbordar.", "At a banking app, **Server B** fell at peak time: **420** requests/s arrive. Redistribute among the rest without anyone overflowing.")],
        "bancada": {"tipo": "balancear", "total": 420, "servidores": [srv("Servidor A", "Server A", 200, 1), srv("Servidor B", "Server B", 200, 1, True), srv("Servidor C", "Server C", 150, 1), srv("Servidor D", "Server D", 100, 1)],
                    "meta": {"tipo": "sem-estouro"}},
        "resposta": {"tipo": "meta"},
        "pistas": [P("Sobraram 200 + 150 + 100 = 450 para 420: dá, mas com pouca folga.", "Remaining: 200 + 150 + 100 = 450 for 420: it fits, but with little headroom."),
                   P("Pesos na proporção 200 : 150 : 100 = 4 : 3 : 2.", "Weights in the ratio 200 : 150 : 100 = 4 : 3 : 2."),
                   P("Exemplo resolvido: pesos A 4, C 3, D 2 → 187, 140 e 93 pedidos/s.", "Worked example: weights A 4, C 3, D 2 → 187, 140 and 93 requests/s.")],
        "regra": P("Depois de uma falha, a divisão certa é pela capacidade de quem sobrou.", "After a failure, the right split is by the capacity of whoever is left."),
    },
    "revisao": [{"quem": "beacon", "pergunta": P("Pico de 300/s, servidores de 100/s cada. Quantos para N+1?", "Peak of 300/s, servers of 100/s each. How many for N+1?"),
                 "resposta": {"tipo": "numero", "valor": 4, "tol": 0, "erros": [{"valor": 3, "fb": P("3 é o N. Some o reserva.", "3 is N. Add the spare.")}]}}],
    "diario": P("Checagem de saúde tira da roda o servidor que não responde; failover passa o trabalho para os outros. N+1: N servidores pela carga (arredondando para cima) e mais um reserva. Depois de uma falha, redistribua pela capacidade de quem sobrou.",
                "Health checks remove a server that doesn't answer from the rotation; failover moves the work to the others. N+1: N servers for the load (rounding up) plus one spare. After a failure, redistribute by the capacity of whoever is left."),
}

# ===================================================================================================
# MUNDO 10 · NETWORK
# ===================================================================================================
ISOLADA_NOS = [no("V", "Vila", "Village", 90, 110, "casa"), no("P", "Porto", "Harbour", 90, 290), no("F", "Farol", "Lighthouse", 290, 200, "servidor"),
               no("R", "Recife", "Reef", 460, 110), no("B", "Baía", "Bay", 560, 280, "casa")]
isolada = {
    "id": "a-ilha-isolada", "mundo": "10", "quem": "tern",
    "titulo": P("A ilha isolada", "The isolated island"),
    "seo": {"slug": "diagnostico-de-rede-redundancia", "titulo": P("Diagnóstico de rede e redundância: aula grátis juntando camadas, rotas e enlaces", "Network troubleshooting and redundancy: free lesson combining layers, routes and links"),
            "descricao": P("Diagnostique uma ilha sem rede testando de baixo para cima, ache o ponto único de falha e acrescente o enlace que dá redundância gastando o mínimo.",
                           "Troubleshoot an island with no network by testing bottom-up, find the single point of failure and add the link that gives redundancy at minimum cost.")},
    "abertura": P("A Baía ficou a manhã inteira sem mural. A Tern voou até lá e encontrou todo mundo culpando todo mundo: o DNS, o Farol, o balanceador. Hoje é dia de juntar tudo o que você aprendeu: achar a falha, entender por que uma só peça isolou a ilha e garantir que não se repita.",
                  "The Bay was without the board all morning. Tern flew there and found everyone blaming everyone: DNS, the Lighthouse, the balancer. Today is the day to put together everything you've learned: find the fault, understand why a single part isolated the island and make sure it doesn't happen again."),
    "licao": {
        "ideia": [P("Diagnóstico bom é **método**, não palpite: teste de baixo para cima (enlace, gateway, rota, nome, serviço) e pare na primeira camada que falha. Ela aponta o defeito; o resto falha por consequência. Ping sem resposta é pista, não prova: confirme testando a porta (curl, nc).",
                    "Good troubleshooting is **method**, not guesswork: test bottom-up (link, gateway, route, name, service) and stop at the first layer that fails. It points to the fault; the rest fails as a consequence. An unanswered ping is a clue, not proof: confirm by testing the port (curl, nc)."),
                  P("Consertar não basta: se uma peça só derrubou a ilha, ela era um **ponto único de falha**. A correção de verdade acrescenta **redundância**, de preferência a mais barata que resolve.",
                    "Fixing isn't enough: if a single part took the island down, it was a **single point of failure**. The real fix adds **redundancy**, preferably the cheapest that does the job.")],
        "termos": [
            termo("Causa raiz", "Root cause", "A falha que, consertada, faz os outros sintomas sumirem.", "The failure that, once fixed, makes the other symptoms go away.",
                  "", "", "", ""),
            termo("Traceroute", "Traceroute", "Ferramenta que mostra cada roteador do caminho até o destino e onde a rota para.", "Tool that shows each router on the path to the destination and where the route stops.",
                  "traceroute 10.0.2.7", "traceroute 10.0.2.7", "", ""),
        ],
        "exemplo": {
            "contexto": P("O mapa da Baía: ela se liga ao resto **só pelo Recife**. Derrube o enlace Recife–Baía e veja.", "The Bay's map: it connects to the rest **only through the Reef**. Take down the Reef–Bay link and see."),
            "passos": [P("Os enlaces tracejados são pontos únicos de falha.", "The dashed links are single points of failure."),
                       P("Recife–Baía caído: a Baía fica sem rota para o Farol.", "Reef–Bay down: the Bay has no route to the Lighthouse.")],
            "bancada": {"tipo": "rede", "modo": "derrubar", "meta": {"tipo": "observar", "de": "F"}, "largura": 640, "altura": 380, "livre": True, "nos": ISOLADA_NOS,
                        "enlaces": [enl("V", "P"), enl("V", "F"), enl("P", "F"), enl("F", "R"), enl("R", "B")], "pacote": {"de": "B", "para": "F"}},
            "conclusao": P("A Baía e o Recife dependem de uma corrente de enlaces únicos. Qualquer um que caia isola alguém.", "The Bay and the Reef depend on a chain of single links. Any one that fails cuts someone off."),
        },
        "confira": {
            "pergunta": P("Ping no gateway funciona, ping no Farol não. Onde procurar primeiro?", "Ping to the gateway works, ping to the Lighthouse doesn't. Where to look first?"),
            "opcoes": [op("Na rota entre o gateway e o Farol", "In the route between the gateway and the Lighthouse", True, "Isso: a primeira coisa que falhou está depois do gateway.", "Right: the first thing that failed is past the gateway."),
                       op("No DNS", "In DNS", False, "O ping no IP nem usa DNS.", "Pinging the IP doesn't even use DNS."),
                       op("No cabo da Baía", "In the Bay's cable", False, "O gateway respondeu: o cabo local está bom.", "The gateway answered: the local cable is fine.")],
        },
    },
    "etapas": [
        {
            "pergunta": [P("Na Baía, rode os testes de baixo para cima e ache a causa raiz.", "At the Bay, run the tests bottom-up and find the root cause.")],
            "bancada": {"tipo": "diagnostico", "titulo": P("Testes na Baía", "Tests at the Bay"), "minimo": 4, "testes": [
                {"rotulo": P("Luz do enlace local", "Local link light"), "saida": P("acesa", "on"), "ok": True},
                {"rotulo": P("Ping no gateway da Baía", "Ping the Bay gateway"), "comando": "ping 10.0.9.1", "saida": P("resposta em 1 ms", "reply in 1 ms"), "ok": True, "chave": True},
                {"rotulo": P("Caminho até o Farol", "Path to the Lighthouse"), "comando": "traceroute 10.0.2.7", "saida": P("1 10.0.9.1 · 2 * * * (sem resposta depois do gateway)", "1 10.0.9.1 · 2 * * * (no reply past the gateway)"), "ok": False, "chave": True},
                {"rotulo": P("Perguntar ao DNS", "Ask DNS"), "comando": "nslookup mural.farol.exemplo", "saida": P("servidor DNS não alcançado", "DNS server not reached"), "ok": False},
                {"rotulo": P("Abrir o mural", "Open the board"), "comando": "abrir https://mural.farol.exemplo", "saida": P("não foi possível conectar", "could not connect"), "ok": False},
            ]},
            "esperarMeta": True,
            "resposta": {"tipo": "escolha", "pergunta": P("Qual é a causa raiz?", "What is the root cause?"), "opcoes": [
                op("O enlace entre a Baía e o Recife (a rota para logo depois do gateway)", "The link between the Bay and the Reef (the route stops right past the gateway)", True, "Isso: o traceroute morre no primeiro salto depois do gateway. DNS e mural falham por consequência.", "Right: traceroute dies at the first hop past the gateway. DNS and the board fail as a consequence."),
                op("O DNS", "DNS", False, "O DNS nem foi alcançado: a falha vem antes.", "DNS wasn't even reached: the failure comes earlier."),
                op("O servidor do mural: ele recebe os pedidos, mas não consegue responder a ninguém", "The board server: it receives the requests, but it can't manage to reply to anyone", False, "Nenhum pacote chegou perto do Farol.", "No packet got anywhere near the Lighthouse.")]},
            "pistas": [P("Qual é o primeiro teste que falha, de baixo para cima?", "Which is the first test to fail, bottom-up?"),
                       P("O traceroute mostra até onde o pacote chegou.", "Traceroute shows how far the packet got."),
                       P("Exemplo resolvido: enlace ok, gateway ok, traceroute para depois do gateway → enlace Baía–Recife.", "Worked example: link ok, gateway ok, traceroute stops past the gateway → Bay–Reef link.")],
            "regra": P("A primeira camada que falha, de baixo para cima, é a causa raiz; o resto é consequência.", "The first layer that fails, bottom-up, is the root cause; the rest is consequence."),
        },
        {
            "quem": "gale",
            "pergunta": [P("Consertei o enlace. Agora quero que **nenhuma queda de um enlace isole ninguém**. Tenho rádio para **um enlace novo** só. Qual?", "I fixed the link. Now I want **no single link failure to isolate anyone**. I have radio for just **one new link**. Which one?")],
            "previsao": {"pergunta": P("Um enlace novo basta para tirar todos os pontos únicos de falha?", "Is one new link enough to remove every single point of failure?"),
                         "opcoes": [P("não, precisa de um para cada ilha pendurada", "no, you need one for each hanging island"), P("sim, se fechar um anel com a corrente", "yes, if it closes a ring with the chain")], "certa": 1,
                         "explica": P("Farol–Recife–Baía é uma corrente. Um enlace Baía–Farol fecha um anel: cada enlace dela passa a ter alternativa.", "Lighthouse–Reef–Bay is a chain. A Bay–Lighthouse link closes a ring: each of its links gets an alternative.")},
            "bancada": {"tipo": "rede", "titulo": P("Um enlace a mais", "One more link"), "instrucao": P("Ligue um enlace novo para que nenhuma queda isole ninguém.", "Switch on one new link so no failure isolates anyone."),
                        "modo": "construir", "largura": 640, "altura": 380, "nos": ISOLADA_NOS,
                        "enlaces": [enl("V", "P", fixo=True), enl("V", "F", fixo=True), enl("P", "F", fixo=True), enl("F", "R", fixo=True), enl("R", "B", fixo=True),
                                    enl("B", "F"), enl("R", "V"), enl("B", "P")],
                        "meta": {"tipo": "redundante", "orcamento": 6, "ok": P("Nenhum enlace sozinho isola ninguém agora.", "No single link isolates anyone now.")}},
            "resposta": {"tipo": "meta"},
            "pistas": [P("Os tracejados são os pontos únicos: Farol–Recife e Recife–Baía.", "The dashed ones are the single points: Lighthouse–Reef and Reef–Bay."),
                       P("Um enlace que ligue a Baía de volta ao resto fecha uma volta.", "A link joining the Bay back to the rest closes a loop."),
                       P("Exemplo resolvido: Baía–Farol fecha o anel Farol–Recife–Baía. (Baía–Porto também funciona.)", "Worked example: Bay–Lighthouse closes the Lighthouse–Reef–Bay ring. (Bay–Harbour works too.)")],
            "concluir": P("Recife–Vila não resolveria: a Baía continuaria pendurada num enlace só.", "Reef–Village wouldn't solve it: the Bay would still hang on a single link."),
            "regra": P("Corrente de enlaces únicos se resolve fechando um anel: um enlace bem escolhido protege vários.", "A chain of single links is fixed by closing a ring: one well-chosen link protects several."),
        },
    ],
    "transferencia": {
        "quem": "beacon",
        "pergunta": [P("O escritório de uma empresa tem cinco salas, e o depósito está ligado só pela recepção. Com **um** cabo novo, tire todos os pontos únicos de falha.", "A company office has five rooms, and the storeroom connects only through reception. With **one** new cable, remove every single point of failure.")],
        "bancada": {"tipo": "rede", "modo": "construir", "largura": 640, "altura": 380,
                    "nos": [no("SR", "Servidores", "Servers", 320, 70, "servidor"), no("FI", "Financeiro", "Finance", 120, 170, "casa"), no("RE", "Recepção", "Reception", 520, 170, "casa"),
                            no("VE", "Vendas", "Sales", 200, 320, "casa"), no("DE", "Depósito", "Storeroom", 470, 330, "casa")],
                    "enlaces": [enl("SR", "FI", fixo=True), enl("FI", "VE", fixo=True), enl("VE", "SR", fixo=True), enl("SR", "RE", fixo=True), enl("RE", "DE", fixo=True),
                                enl("DE", "VE"), enl("RE", "FI"), enl("DE", "FI")],
                    "meta": {"tipo": "redundante", "orcamento": 6, "ok": P("Nenhum cabo sozinho isola uma sala.", "No single cable isolates a room.")}},
        "resposta": {"tipo": "meta"},
        "pistas": [P("Quem está pendurado? Recepção e Depósito.", "Who's hanging? Reception and Storeroom."),
                   P("O cabo novo precisa ligar o Depósito a alguém fora da corrente.", "The new cable must join the Storeroom to someone outside the chain."),
                   P("Exemplo resolvido: Depósito–Vendas (ou Depósito–Financeiro) fecha um anel com Servidores e Recepção.", "Worked example: Storeroom–Sales (or Storeroom–Finance) closes a ring with Servers and Reception.")],
        "regra": P("Ache a ponta da corrente e ligue-a de volta ao resto: um cabo, vários pontos únicos a menos.", "Find the end of the chain and link it back to the rest: one cable, several fewer single points."),
    },
    "revisao": [{"quem": "tern", "pergunta": P("O traceroute para no primeiro salto depois do gateway. A causa mais provável está…", "Traceroute stops at the first hop past the gateway. The likely cause is…"),
                 "resposta": {"tipo": "escolha", "opcoes": [
                     op("no enlace ou roteador logo depois do gateway", "in the link or router just past the gateway", True, "Isso.", "Right."),
                     op("no DNS", "in DNS", False, "Traceroute pelo IP não depende de DNS.", "Traceroute by IP doesn't depend on DNS."),
                     op("no navegador, que não montou o pedido do jeito certo", "in the browser, which didn't build the request properly", False, "O navegador nem entrou na história.", "The browser isn't involved at all.")]}}],
    "diario": P("Diagnóstico: de baixo para cima, até a primeira falha (o traceroute mostra onde a rota para). Consertar é metade: tire o ponto único de falha fechando um anel, com o enlace que protege mais gastando menos.",
                "Troubleshooting: bottom-up, to the first failure (traceroute shows where the route stops). Fixing is half of it: remove the single point of failure by closing a ring, with the link that protects most for the least."),
}

# --------------------------------------------------------------------------------------------------
CAMADAS_PROB = [
    {"id": "endereco", "texto": P("Endereço e gateway", "Address and gateway")},
    {"id": "rota", "texto": P("Rota e enlace", "Route and link")},
    {"id": "nome", "texto": P("DNS", "DNS")},
    {"id": "capacidade", "texto": P("Capacidade e carga", "Capacity and load")},
]
nova_ilha = {
    "id": "a-nova-ilha", "mundo": "10", "quem": "beacon",
    "titulo": P("A nova ilha", "The new island"),
    "seo": {"slug": "projetar-uma-rede", "titulo": P("Como projetar uma rede: endereçamento, rotas, redundância e capacidade (aula grátis)", "How to design a network: addressing, routes, redundancy and capacity (free lesson)"),
            "descricao": P("Junte tudo para ligar uma ilha nova ao arquipélago: escolha a sub-rede, o caminho mais barato, a redundância e saiba onde procurar cada problema.",
                           "Put it all together to connect a new island to the archipelago: choose the subnet, the cheapest path, redundancy and know where to look for each problem.")},
    "abertura": P("Uma ilha nova surgiu ao norte: a Ilha do Mirante, com 100 moradores e muitos celulares. O Beacon quer ligá-la do jeito certo desde o primeiro dia, e pediu sua ajuda em cada decisão.",
                  "A new island appeared to the north: Lookout Island, with 100 residents and lots of phones. Beacon wants to connect it properly from day one, and asked for your help with each decision."),
    "licao": {
        "ideia": [P("Projetar uma rede é responder quatro perguntas, nessa ordem: **quantos endereços** (sub-rede), **por onde passa** (rotas e custos), **o que acontece se algo cair** (redundância) e **quanto aguenta** (capacidade).",
                    "Designing a network means answering four questions, in this order: **how many addresses** (subnet), **which way traffic goes** (routes and costs), **what happens if something fails** (redundancy) and **how much it can take** (capacity)."),
                  P("Cada pergunta é um mundo que você já atravessou. O projeto bom é o que responde as quatro antes da primeira reclamação.",
                    "Each question is a world you've already crossed. A good design answers all four before the first complaint.")],
        "termos": [
            termo("Projeto de rede", "Network design", "O plano de endereços, enlaces, rotas, redundância e capacidade, feito antes de ligar os cabos.", "The plan for addresses, links, routes, redundancy and capacity, made before plugging in cables.",
                  "", "", "", ""),
        ],
        "exemplo": {
            "contexto": P("A Ilha do Mirante, numa folha de planejamento do Beacon.", "Lookout Island, on one of Beacon's planning sheets."),
            "passos": [P("100 aparelhos → sub-rede /25 (126 endereços).", "100 devices → /25 subnet (126 addresses)."),
                       P("Dois enlaces até o arquipélago, para não depender de um só.", "Two links to the archipelago, so as not to depend on just one.")],
            "bancada": {"tipo": "tabela", "colunas": [P("Pergunta", "Question"), P("Mundo", "World"), P("Resposta do Mirante", "Lookout's answer")],
                        "linhas": [[P("Quantos endereços?", "How many addresses?"), "03", "10.0.20.0/25"], [P("Por onde passa?", "Which way?"), "05", P("menor custo até o Farol", "lowest cost to the Lighthouse")],
                                   [P("E se cair?", "And if it fails?"), "01 · 09", P("dois enlaces, N+1", "two links, N+1")], [P("Quanto aguenta?", "How much can it take?"), "08", P("folga acima do pico", "headroom above peak")]],
                        "legenda": P("A folha do Beacon", "Beacon's sheet")},
            "conclusao": P("Agora, uma decisão de cada vez.", "Now, one decision at a time."),
        },
        "confira": {
            "pergunta": P("Qual pergunta vem primeiro no projeto da ilha?", "Which question comes first in the island's design?"),
            "opcoes": [op("Quantos endereços ela precisa", "How many addresses it needs", True, "Isso: sem endereços, nada se fala.", "Right: without addresses, nothing talks."),
                       op("Qual servidor terá mais peso na divisão", "Which server gets more weight in the split", False, "Isso é capacidade, a última pergunta.", "That's capacity, the last question.")],
        },
    },
    "etapas": [
        {
            "pergunta": [P("O Mirante terá **100** aparelhos. Escolha o **menor bloco** que comporta todos.", "Lookout will have **100** devices. Choose the **smallest block** that fits them all.")],
            "bancada": {"tipo": "subrede", "ip": "10.0.20.0", "prefixo": 24, "editavel": True, "min": 22, "max": 30, "meta": {"tipo": "prefixo", "precisa": 100}},
            "resposta": {"tipo": "meta"},
            "pistas": [P("/26 tem 62 endereços: não cabe.", "/26 has 62 addresses: it doesn't fit."),
                       P("Um bit a menos de rede dobra o bloco.", "One fewer network bit doubles the block."),
                       P("Exemplo resolvido: /25 → 2⁷ − 2 = **126** endereços ≥ 100.", "Worked example: /25 → 2⁷ − 2 = **126** addresses ≥ 100.")],
            "regra": P("O projeto começa pelos endereços: o menor bloco que cabe, sem desperdício.", "Design starts with addresses: the smallest block that fits, without waste."),
        },
        {
            "quem": "gale",
            "pergunta": [P("O Mirante se liga ao Recife (custo 2) e à Vila (custo 5). O enlace **Recife–Farol** está em obras. Leve o primeiro pacote do **Mirante** ao **Farol** pelo caminho mais barato.", "Lookout connects to the Reef (cost 2) and to the Village (cost 5). The **Reef–Lighthouse** link is under construction. Take the first packet from **Lookout** to the **Lighthouse** along the cheapest path.")],
            "bancada": {"tipo": "rotas", "de": "M", "para": "F", "largura": 640, "altura": 380,
                        "nos": [no("M", "Mirante", "Lookout", 330, 60, "casa"), no("R", "Recife", "Reef", 520, 150), no("V", "Vila", "Village", 130, 160, "casa"),
                                no("P", "Porto", "Harbour", 180, 320), no("F", "Farol", "Lighthouse", 450, 320, "servidor")],
                        "enlaces": [enl("M", "R", custo=2), enl("M", "V", custo=5), enl("R", "F", custo=1, fora=True), enl("R", "P", custo=6), enl("V", "P", custo=1), enl("V", "F", custo=4), enl("P", "F", custo=2)]},
            "resposta": {"tipo": "meta"},
            "pistas": [P("Sem Recife–Farol, compare os caminhos pelo Recife e pela Vila.", "Without Reef–Lighthouse, compare the paths via the Reef and via the Village."),
                       P("Pela Vila: 5 + 4 = 9 direto, ou 5 + 1 + 2 = 8 pelo Porto.", "Via the Village: 5 + 4 = 9 directly, or 5 + 1 + 2 = 8 via the Harbour."),
                       P("Exemplo resolvido: Mirante → Vila (5) → Porto (1) → Farol (2) = **8**. Pelo Recife: 2 + 6 + 2 = 10.", "Worked example: Lookout → Village (5) → Harbour (1) → Lighthouse (2) = **8**. Via the Reef: 2 + 6 + 2 = 10.")],
            "regra": P("Com dois enlaces de saída, a ilha sobrevive a obras e quedas: a rota só fica mais cara.", "With two outbound links, the island survives works and failures: the route just gets costlier."),
        },
        {
            "pergunta": [P("Primeira semana do Mirante: chegaram quatro reclamações. Em que parte do projeto está cada uma?", "Lookout's first week: four complaints arrived. Which part of the design does each belong to?")],
            "bancada": {"tipo": "classificar", "titulo": P("As reclamações do Mirante", "Lookout's complaints"), "categorias": CAMADAS_PROB, "itens": [
                {"texto": P("um celular novo pegou o endereço 10.0.20.130 e não fala com ninguém", "a new phone got address 10.0.20.130 and talks to nobody"), "certa": "endereco", "fb": P("Em 10.0.20.0/25 os endereços vão até .127: o .130 está fora da sub-rede.", "In 10.0.20.0/25 addresses go up to .127: .130 is outside the subnet.")},
                {"texto": P("ping 10.0.2.7 funciona, mas “mural.farol.exemplo” não abre", "ping 10.0.2.7 works, but “mural.farol.exemplo” won't open"), "certa": "nome", "fb": P("IP responde, nome não: DNS.", "IP answers, name doesn't: DNS.")},
                {"texto": P("o traceroute para no Recife desde a tempestade", "traceroute stops at the Reef since the storm"), "certa": "rota", "fb": P("A rota para num salto: enlace ou rota.", "The route stops at a hop: link or route.")},
                {"texto": P("tudo funciona, mas fica lento às 19h, quando todos assistem à regata", "everything works, but it gets slow at 7pm, when everyone watches the regatta"), "certa": "capacidade", "fb": P("Lento só no pico: fila e capacidade.", "Slow only at peak: queue and capacity.")},
            ]},
            "resposta": {"tipo": "meta"},
            "pistas": [P("Funciona às vezes e às vezes não, conforme o horário? Pense em carga.", "Works sometimes and not others, depending on the time? Think load."),
                       P("Nome x IP é DNS; traceroute parando é rota.", "Name vs IP is DNS; traceroute stopping is route."),
                       P("Exemplo resolvido: .130 → endereço; nome → DNS; traceroute → rota; lento às 19h → capacidade.", "Worked example: .130 → address; name → DNS; traceroute → route; slow at 7pm → capacity.")],
            "regra": P("Cada sintoma tem uma camada provável: saber onde olhar é metade do conserto.", "Each symptom has a likely layer: knowing where to look is half the fix."),
        },
    ],
    "transferencia": {
        "quem": "beacon",
        "pergunta": [P("Uma escola vai abrir um laboratório com **50** computadores. Escolha o menor bloco que comporta todos.", "A school is opening a lab with **50** computers. Choose the smallest block that fits them all.")],
        "bancada": {"tipo": "subrede", "ip": "192.168.40.0", "prefixo": 24, "editavel": True, "min": 22, "max": 30, "meta": {"tipo": "prefixo", "precisa": 50}},
        "resposta": {"tipo": "meta"},
        "pistas": [P("/27 tem 30 endereços; /26 tem 62.", "/27 has 30 addresses; /26 has 62."),
                   P("Procure o menor bloco com 50 ou mais.", "Look for the smallest block with 50 or more."),
                   P("Exemplo resolvido: **/26** → 62 endereços ≥ 50.", "Worked example: **/26** → 62 addresses ≥ 50.")],
        "regra": P("O mesmo método serve para qualquer rede nova: comece pelos endereços.", "The same method works for any new network: start with the addresses."),
    },
    "revisao": [{"quem": "beacon", "pergunta": P("Numa rede 10.0.20.0/25, qual é o último endereço do bloco (broadcast)?", "On a 10.0.20.0/25 network, what is the block's last address (broadcast)?"),
                 "resposta": {"tipo": "escolha", "opcoes": [
                     op("10.0.20.127", "10.0.20.127", True, "Isso: /25 vai de .0 a .127.", "Right: /25 goes from .0 to .127."),
                     op("10.0.20.255", "10.0.20.255", False, "Esse seria o broadcast de um /24.", "That would be a /24's broadcast."),
                     op("10.0.20.128", "10.0.20.128", False, ".128 já é o começo do próximo bloco /25.", ".128 is already the start of the next /25 block.")]}}],
    "diario": P("Projetar uma rede: endereços (menor bloco que cabe), rotas (menor custo, com alternativa), redundância (sem ponto único, N+1) e capacidade (folga acima do pico). Na hora do problema, o sintoma diz a camada.",
                "Designing a network: addresses (smallest block that fits), routes (lowest cost, with an alternative), redundancy (no single point, N+1) and capacity (headroom above peak). When trouble comes, the symptom tells you the layer."),
}

MUNDOS_ATO4 = [
    {"numero": "09", "nome": "Balance", "tema": P("Distribuição de carga e redundância", "Load balancing and redundancy"),
     "resumo": P("Dividir pedidos por pesos, deixar folga e aguentar a queda de um servidor com N+1.", "Split requests by weights, leave headroom and survive a server failure with N+1."),
     "missoes": ["dividir-a-carga", "quando-um-servidor-cai"]},
    {"numero": "10", "nome": "Network", "tema": P("Projeto de rede", "Network design"),
     "resumo": P("Diagnosticar de ponta a ponta, tirar pontos únicos de falha e projetar a ligação de uma ilha nova.", "Troubleshoot end to end, remove single points of failure and design the connection of a new island."),
     "missoes": ["a-ilha-isolada", "a-nova-ilha"]},
]
MISSOES_ATO4 = [dividir, servidor_cai, isolada, nova_ilha]
