// Gerado por ferramentas/gerar_sw.py. Não edite à mão.
// Deixa o Tern.net disponível sem internet depois da primeira visita.
// Rede primeiro (para as atualizações chegarem); cópia guardada se estiver offline.
const VERSAO = 'tern-net-c61eb2c21b';
const BASICO = [
  "./",
  "index.html",
  "ementa/index.html",
  "manifest.webmanifest",
  "css/aula.css",
  "css/fontes.css",
  "css/jogo.css",
  "css/tern.css",
  "js/app.js",
  "js/arte.js",
  "js/ementa.js",
  "js/i18n.js",
  "js/jogo/app.js",
  "js/jogo/arquipelago.js",
  "js/jogo/bancadas-trafego.js",
  "js/jogo/bancadas.js",
  "js/jogo/certificado.js",
  "js/jogo/conquistas.js",
  "js/jogo/conta.js",
  "js/jogo/estado.js",
  "js/jogo/foco.js",
  "js/jogo/i18n.js",
  "js/jogo/jornada.js",
  "js/jogo/logica.js",
  "js/jogo/mascote.js",
  "js/jogo/metricas.js",
  "js/jogo/motor.js",
  "js/jogo/ordem.js",
  "js/jogo/projeto.js",
  "js/jogo/revisao.js",
  "js/jogo/ui.js",
  "js/mapa.js",
  "fontes/atkinson-hyperlegible-latin-400-normal.woff2",
  "fontes/atkinson-hyperlegible-latin-700-normal.woff2",
  "fontes/ibm-plex-mono-latin-500-normal.woff2",
  "fontes/space-grotesk-latin-500-normal.woff2",
  "fontes/space-grotesk-latin-700-normal.woff2",
  "img/apple-touch-icon.png",
  "img/favicon-48.png",
  "img/icone-192.png",
  "img/icone-512.png",
  "img/icone-mascaravel.png",
  "img/icone.svg",
  "img/ilhas/01.svg",
  "img/ilhas/02.svg",
  "img/ilhas/03.svg",
  "img/ilhas/04.svg",
  "img/ilhas/05.svg",
  "img/ilhas/06.svg",
  "img/ilhas/07.svg",
  "img/ilhas/08.svg",
  "img/ilhas/09.svg",
  "img/ilhas/10.svg",
  "img/ilhas/mar-1.svg",
  "img/ilhas/mar-2.svg",
  "img/ilhas/mar-3.svg",
  "img/ilhas/mar-4.svg",
  "conteudo/missoes/a-carta-em-camadas.json",
  "conteudo/missoes/a-ilha-isolada.json",
  "conteudo/missoes/a-nova-ilha.json",
  "conteudo/missoes/dividir-a-carga.json",
  "conteudo/missoes/dns-ou-rede.json",
  "conteudo/missoes/duas-ilhas-um-servico.json",
  "conteudo/missoes/duas-redes-uma-mascara.json",
  "conteudo/missoes/enderecos-do-arquipelago.json",
  "conteudo/missoes/latencia-nao-e-vazao.json",
  "conteudo/missoes/o-cadeado.json",
  "conteudo/missoes/o-caminho-mais-barato.json",
  "conteudo/missoes/o-enlace-que-caiu.json",
  "conteudo/missoes/o-nome-e-o-numero.json",
  "conteudo/missoes/o-ponto-que-derruba.json",
  "conteudo/missoes/o-porto-congestionado.json",
  "conteudo/missoes/portas-do-porto.json",
  "conteudo/missoes/quando-um-servidor-cai.json",
  "conteudo/missoes/quem-cuida-de-que.json",
  "conteudo/missoes/tcp-ou-udp.json",
  "conteudo/missoes/uma-requisicao-de-ida-e-volta.json",
  "conteudo/mundos.json",
  "conteudo/projeto.json"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(BASICO)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(e.request, copia)); }
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
