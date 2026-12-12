// Tern.net: ementa do curso em português e inglês.
// Fonte: GDD Tern.net v1.0 e documento mestre Code Fauna v2.0 (hub code-fauna, docs/).
// Todo texto é { pt, en }. Os testes conferem que nenhum lado fica vazio.

export const MUNDOS = [
  {
    n: '01', id: 'nodes', nome: 'Nodes', ato: 1, forma: 'hex',
    competencia: { pt: 'Topologia e cliente-servidor', en: 'Topology and client-server' },
    missao: { pt: 'Conectar dois clientes a um serviço e comparar topologias.', en: 'Connect two clients to a service and compare topologies.' },
    evidencia: { pt: 'Identificar papéis e pontos únicos de falha.', en: 'Identify roles and single points of failure.' },
    temas: { pt: ['nós e enlaces', 'cliente e servidor', 'estrela, anel e malha', 'ponto único de falha'], en: ['nodes and links', 'client and server', 'star, ring and mesh', 'single point of failure'] },
  },
  {
    n: '02', id: 'layers', nome: 'Layers', ato: 1, forma: 'tri',
    competencia: { pt: 'Modelos OSI e TCP/IP', en: 'OSI and TCP/IP models' },
    missao: { pt: 'Associar eventos de comunicação à camada apropriada.', en: 'Match communication events to the right layer.' },
    evidencia: { pt: 'Explicar responsabilidades sem tratar os dois modelos como idênticos.', en: 'Explain responsibilities without treating both models as identical.' },
    temas: { pt: ['camadas e responsabilidades', 'encapsulamento', 'OSI x TCP/IP'], en: ['layers and responsibilities', 'encapsulation', 'OSI vs TCP/IP'] },
  },
  {
    n: '03', id: 'address', nome: 'Address', ato: 2, forma: 'dia',
    competencia: { pt: 'Endereços IP e sub-redes', en: 'IP addresses and subnets' },
    missao: { pt: 'Distribuir endereços em duas redes didáticas.', en: 'Assign addresses across two teaching networks.' },
    evidencia: { pt: 'Identificar quais hosts pertencem à mesma sub-rede com a máscara dada.', en: 'Tell which hosts share a subnet under a given mask.' },
    temas: { pt: ['IPv4 e IPv6', 'máscara e prefixo', 'cálculo simples de sub-redes'], en: ['IPv4 and IPv6', 'mask and prefix', 'simple subnet math'] },
  },
  {
    n: '04', id: 'names', nome: 'Names', ato: 2, forma: 'pent',
    competencia: { pt: 'DNS', en: 'DNS' },
    missao: { pt: 'Resolver o nome de um serviço para um endereço simulado.', en: 'Resolve a service name to a simulated address.' },
    evidencia: { pt: 'Distinguir falha de resolução de falha de conectividade.', en: 'Tell a resolution failure from a connectivity failure.' },
    temas: { pt: ['nomes e endereços', 'resolução e cache', 'registros comuns'], en: ['names and addresses', 'resolution and caching', 'common records'] },
  },
  {
    n: '05', id: 'routes', nome: 'Routes', ato: 2, forma: 'oct',
    competencia: { pt: 'Roteamento', en: 'Routing' },
    missao: { pt: 'Escolher caminhos alternativos após um enlace ficar indisponível.', en: 'Choose alternative paths after a link goes down.' },
    evidencia: { pt: 'Explicar a rota segundo os custos configurados e identificar destinos sem rota.', en: 'Explain the route from configured costs and spot unreachable destinations.' },
    temas: { pt: ['tabelas de rotas', 'custo de caminho', 'rota padrão'], en: ['routing tables', 'path cost', 'default route'] },
  },
  {
    n: '06', id: 'transport', nome: 'Transport', ato: 3, forma: 'hex',
    competencia: { pt: 'TCP e UDP', en: 'TCP and UDP' },
    missao: { pt: 'Comparar a transmissão de dados com perda simulada.', en: 'Compare data transfer under simulated loss.' },
    evidencia: { pt: 'Justificar a escolha de transporte segundo os requisitos da aplicação.', en: 'Justify the transport choice from the application’s needs.' },
    temas: { pt: ['portas', 'conexão e confirmação', 'perda e retransmissão'], en: ['ports', 'connection and acknowledgment', 'loss and retransmission'] },
  },
  {
    n: '07', id: 'web', nome: 'Web', ato: 3, forma: 'tri',
    competencia: { pt: 'HTTP e HTTPS', en: 'HTTP and HTTPS' },
    missao: { pt: 'Acompanhar uma requisição e sua resposta, incluindo a proteção em trânsito.', en: 'Follow a request and its response, including protection in transit.' },
    evidencia: { pt: 'Distinguir a camada de aplicação da função do TLS.', en: 'Tell the application layer apart from what TLS does.' },
    temas: { pt: ['requisição e resposta', 'códigos de estado', 'TLS e certificados'], en: ['request and response', 'status codes', 'TLS and certificates'] },
  },
  {
    n: '08', id: 'traffic', nome: 'Traffic', ato: 3, forma: 'dia',
    competencia: { pt: 'Latência, vazão e congestionamento', en: 'Latency, throughput and congestion' },
    missao: { pt: 'Aumentar a carga em um enlace de capacidade limitada.', en: 'Raise the load on a link with limited capacity.' },
    evidencia: { pt: 'Interpretar atraso, filas e vazão sem confundir unidades.', en: 'Read delay, queues and throughput without mixing up units.' },
    temas: { pt: ['latência x vazão', 'filas', 'gargalos'], en: ['latency vs throughput', 'queues', 'bottlenecks'] },
  },
  {
    n: '09', id: 'balance', nome: 'Balance', ato: 4, forma: 'pent',
    competencia: { pt: 'Distribuição de carga e redundância', en: 'Load balancing and redundancy' },
    missao: { pt: 'Distribuir requisições entre serviços com capacidades distintas.', en: 'Spread requests across services with different capacities.' },
    evidencia: { pt: 'Reconhecer falhas e explicar a estratégia de redistribuição.', en: 'Recognize failures and explain the redistribution strategy.' },
    temas: { pt: ['balanceamento', 'verificação de saúde', 'redundância'], en: ['load balancing', 'health checks', 'redundancy'] },
  },
  {
    n: '10', id: 'network', nome: 'Network', ato: 4, forma: 'oct',
    competencia: { pt: 'Projeto de rede', en: 'Network design' },
    missao: { pt: 'Projetar a comunicação entre ilhas com requisitos de disponibilidade.', en: 'Design communication between islands with availability requirements.' },
    evidencia: { pt: 'Justificar topologia, endereçamento, redundância e testes de recuperação.', en: 'Justify topology, addressing, redundancy and recovery tests.' },
    temas: { pt: ['requisitos', 'plano de endereçamento', 'testes de recuperação'], en: ['requirements', 'addressing plan', 'recovery tests'] },
  },
];

export const ATOS = [
  { n: 1, nome: { pt: 'Ilhas', en: 'Islands' }, texto: { pt: 'Descobrir nós, topologias e papéis de comunicação.', en: 'Discover nodes, topologies and communication roles.' } },
  { n: 2, nome: { pt: 'Endereços', en: 'Addresses' }, texto: { pt: 'Conectar comunidades por nomes, endereços e rotas.', en: 'Connect communities through names, addresses and routes.' } },
  { n: 3, nome: { pt: 'Tráfego', en: 'Traffic' }, texto: { pt: 'Observar transporte, requisições e congestionamento.', en: 'Watch transport, requests and congestion.' } },
  { n: 4, nome: { pt: 'Conectividade', en: 'Connectivity' }, texto: { pt: 'Projetar redundância e restaurar serviços com evidências.', en: 'Design redundancy and restore services with evidence.' } },
];

export const CICLO = [
  { pt: 'Receber a solicitação de comunicação', en: 'Receive the communication request' },
  { pt: 'Inspecionar a topologia e a camada', en: 'Inspect the topology and the layer' },
  { pt: 'Prever o caminho e as possíveis falhas', en: 'Predict the path and possible failures' },
  { pt: 'Simular a transmissão e medir', en: 'Simulate the transmission and measure' },
  { pt: 'Diagnosticar e confirmar a recuperação', en: 'Diagnose and confirm recovery' },
];

export const PERSONAGENS = [
  { id: 'tern', nome: 'Tern', papel: { pt: 'Mensageira. Acompanha o percurso de cada mensagem, da origem ao destino.', en: 'Messenger. Follows every message from source to destination.' } },
  { id: 'beacon', nome: 'Beacon', papel: { pt: 'Cartógrafo. Explica endereços, nomes e rotas.', en: 'Cartographer. Explains addresses, names and routes.' } },
  { id: 'gale', nome: 'Gale', papel: { pt: 'Operador de enlaces. Traz falhas, atrasos e cenários de capacidade.', en: 'Link operator. Brings failures, delays and capacity scenarios.' } },
];
