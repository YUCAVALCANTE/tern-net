"""Gera sw.js com a lista de arquivos do site e uma versão derivada do conteúdo deles.

Rode depois de mudar qualquer arquivo do site:  python ferramentas/gerar_sw.py
O teste do CI confere se o sw.js está em dia.
"""
import hashlib
import pathlib
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
PASTAS = ["css", "js", "fontes", "img", "conteudo"]
SOLTOS = ["index.html", "ementa/index.html", "manifest.webmanifest"]
IGNORAR = {"img/og.png"}


def arquivos():
    lista = list(SOLTOS)
    for pasta in PASTAS:
        for p in sorted((RAIZ / pasta).rglob("*")):
            rel = p.relative_to(RAIZ).as_posix()
            if p.is_file() and rel not in IGNORAR and not rel.endswith(".txt") and not rel.startswith("js/vendor/"):
                lista.append(rel)
    return lista


def gerar():
    lista = arquivos()
    h = hashlib.sha256()
    for rel in lista:
        h.update(rel.encode())
        h.update((RAIZ / rel).read_bytes())
    versao = "tern-net-" + h.hexdigest()[:10]
    itens = ",\n".join(f'  "{x}"' for x in ["./"] + lista)
    return f"""// Gerado por ferramentas/gerar_sw.py. Não edite à mão.
// Deixa o Tern.net disponível sem internet depois da primeira visita.
// Rede primeiro (para as atualizações chegarem); cópia guardada se estiver offline.
const VERSAO = '{versao}';
const BASICO = [
{itens}
];

self.addEventListener('install', (e) => {{
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(BASICO)).then(() => self.skipWaiting()));
}});

self.addEventListener('activate', (e) => {{
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
}});

self.addEventListener('fetch', (e) => {{
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {{
        if (r.ok) {{ const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(e.request, copia)); }}
        return r;
      }})
      .catch(() => caches.match(e.request, {{ ignoreSearch: true }}).then((r) => r || caches.match('index.html')))
  );
}});
"""


if __name__ == "__main__":
    novo = gerar()
    alvo = RAIZ / "sw.js"
    if "--conferir" in sys.argv:
        if not alvo.exists() or alvo.read_text(encoding="utf-8") != novo:
            print("sw.js desatualizado: rode python ferramentas/gerar_sw.py")
            sys.exit(1)
        print("sw.js em dia")
    else:
        alvo.write_text(novo, encoding="utf-8")
        print("sw.js gerado")
