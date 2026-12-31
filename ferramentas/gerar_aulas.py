#!/usr/bin/env python3
"""Gera as páginas de aula (SEO) do Tern.net: aulas/<slug>/index.html, uma por missão jogável.

Cada página é estática, legível sem JavaScript e indexável: título com a busca do assunto
("endereço IP e máscara", "TCP x UDP"...), a ideia da lição, as palavras com exemplos,
o exemplo resolvido, a regra do diário de bordo e o convite para praticar a missão no jogo.
O conteúdo vem de conteudo/missoes/*.json (gerado por ferramentas/gerar_missoes.py).

    python3 ferramentas/gerar_aulas.py             # grava aulas/ e imprime as URLs para o sitemap do site
    python3 ferramentas/gerar_aulas.py --conferir  # falha se alguma página estiver desatualizada (CI)
"""
import html
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
URL = "https://yucavalcante.com/tern-net/"


def e(s):
    return html.escape(str(s), quote=True)


def rico(s):
    """Texto do conteúdo com **destaque** → HTML escapado com <strong>."""
    return re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", e(s))


def plano(s):
    return re.sub(r"\*\*([^*]+)\*\*", r"\1", str(s))


def carregar():
    mundos = json.loads((RAIZ / "conteudo/mundos.json").read_text(encoding="utf-8"))["mundos"]
    missoes = []
    for m in mundos:
        for mid in m["missoes"]:
            d = json.loads((RAIZ / f"conteudo/missoes/{mid}.json").read_text(encoding="utf-8"))
            d["_mundo"] = m
            missoes.append(d)
    return mundos, missoes


def lista_aulas(missoes, atual=None):
    itens = []
    for d in missoes:
        s = d["seo"]["slug"]
        rot = f'Mundo {d["mundo"]} · {e(plano(d["seo"]["titulo"]["pt"]).split(":")[0])}'
        if s == atual:
            itens.append(f'<li aria-current="page"><span>{rot}</span></li>')
        else:
            itens.append(f'<li><a href="../{s}/">{rot}</a></li>')
    return "\n".join(f"        {i}" for i in itens)


def json_ld(d):
    s = d["seo"]
    url = f'{URL}aulas/{s["slug"]}/'
    dado = [{
        "@context": "https://schema.org",
        "@type": "LearningResource",
        "name": plano(s["titulo"]["pt"]),
        "description": plano(s["descricao"]["pt"]),
        "url": url,
        "inLanguage": "pt-BR",
        "isAccessibleForFree": True,
        "learningResourceType": ["Lesson", "Game"],
        "educationalLevel": "Iniciante",
        "teaches": [plano(t["termo"]["pt"]) for t in d["licao"]["termos"]],
        "image": URL + "img/og.png",
        "isPartOf": {"@type": "Course", "name": "Curso de redes de computadores grátis · Tern.net", "url": URL,
                     "provider": {"@type": "Organization", "name": "Code Fauna", "url": "https://yucavalcante.com/code-fauna/"}},
        "license": "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    }, {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Code Fauna", "item": "https://yucavalcante.com/code-fauna/"},
            {"@type": "ListItem", "position": 2, "name": "Tern.net", "item": URL},
            {"@type": "ListItem", "position": 3, "name": plano(s["titulo"]["pt"]).split(":")[0], "item": url},
        ],
    }]
    return json.dumps(dado, ensure_ascii=False, indent=1).replace("</", "<\\/")


def pagina(d, missoes):
    s = d["seo"]
    L0 = d["licao"]
    url = f'{URL}aulas/{s["slug"]}/'
    titulo = plano(s["titulo"]["pt"])
    ideia = "\n".join(f"      <p>{rico(p['pt'])}</p>" for p in L0["ideia"])
    ideia_en = "\n".join(f"        <p>{rico(p['en'])}</p>" for p in L0["ideia"])
    termos = []
    for t in L0["termos"]:
        ex = ""
        if t.get("dia"):
            ex += f'<p class="ex"><span>No dia a dia:</span> {rico(t["dia"]["pt"])}</p>'
        if t.get("reserva"):
            ex += f'<p class="ex"><span>No arquipélago:</span> {rico(t["reserva"]["pt"])}</p>'
        termos.append(f'        <div class="termo"><dt>{e(t["termo"]["pt"])}</dt><dd><p>{rico(t["def"]["pt"])}</p>{ex}</dd></div>')
    passos = "\n".join(f"        <li>{rico(p['pt'])}</li>" for p in L0["exemplo"].get("passos", []))
    conclusao = f'      <p class="conclusao">{rico(L0["exemplo"]["conclusao"]["pt"])}</p>' if L0["exemplo"].get("conclusao") else ""
    regras = "\n".join(f"        <li>{rico(et['regra']['pt'])}</li>" for et in [*d["etapas"], d["transferencia"]] if et.get("regra"))
    mundo = d["_mundo"]
    jogar = f'../../#/licao/{d["id"]}'
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://*.goatcounter.com; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; connect-src 'self' https://*.goatcounter.com">
<title>{e(titulo)} · Tern.net</title>
<meta name="description" content="{e(plano(s["descricao"]["pt"]))}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#234C66">
<link rel="icon" href="../../img/favicon-48.png" type="image/png">
<link rel="icon" href="../../img/icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../../img/apple-touch-icon.png">
<meta property="og:type" content="article">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(plano(s["descricao"]["pt"]))}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{URL}img/og.png">
<meta property="og:locale" content="pt_BR">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="../../css/aula.css?v=1">
<script type="application/ld+json">
{json_ld(d)}
</script>
<script src="/code-fauna/js/medicao.js" defer></script>
</head>
<body>
<a class="pular" href="#aula">Pular para o conteúdo</a>
<header class="topo">
  <div class="topo-in">
    <a class="voltar-cf" href="/code-fauna/" aria-label="Voltar para a Code Fauna"><span aria-hidden="true">&lt; Code Fauna</span></a>
    <a class="marca" href="../../"><img src="../../img/icone.svg" alt="" width="32" height="32"><span>Tern<em>.net</em></span></a>
    <a class="b-jogar" href="{jogar}">Praticar no jogo</a>
  </div>
</header>
<main id="aula">
  <article class="folha">
    <div class="cabeca-aula">
    <nav class="trilha" aria-label="Você está em"><a href="../../">Tern.net</a> › <a href="../../ementa/#ementa">Mundo {e(mundo["numero"])} · <span lang="en">{e(mundo["nome"])}</span></a></nav>
    <p class="rotulo">Aula grátis · Mundo {e(mundo["numero"])} · {e(mundo["tema"]["pt"])}</p>
    <h1>{e(titulo)}</h1>
    <p class="lead">{rico(s["descricao"]["pt"])}</p>
    <p><a class="cta" href="{jogar}">Praticar esta aula jogando: “{e(d["titulo"]["pt"])}”</a></p>
    </div>

    <section aria-labelledby="t-ideia">
      <h2 id="t-ideia">A ideia</h2>
{ideia}
    </section>

    <section aria-labelledby="t-termos">
      <h2 id="t-termos">Palavras desta aula</h2>
      <dl class="termos">
{chr(10).join(termos)}
      </dl>
    </section>

    <section aria-labelledby="t-ex">
      <h2 id="t-ex">Exemplo resolvido</h2>
      <p>{rico(L0["exemplo"]["contexto"]["pt"])}</p>
      <ol>
{passos}
      </ol>
{conclusao}
    </section>

    <section class="diario" aria-labelledby="t-diario">
      <h2 id="t-diario">Para levar no diário de bordo</h2>
      <p class="regra">{rico(d["diario"]["pt"])}</p>
      <ul>
{regras}
      </ul>
    </section>

    <section class="pratique" aria-labelledby="t-prat">
      <h2 id="t-prat">Agora, na prática</h2>
      <p>No jogo, antes de cada simulação você faz uma previsão e diz o quanto tem certeza. Depois mexe na rede (liga e derruba enlaces, escolhe rotas, divide sub-redes), compara com o que previu e resolve um caso novo sem ajuda. Grátis, sem instalar nada e com a primeira missão sem conta.</p>
      <p><a class="cta" href="{jogar}">Jogar “{e(d["titulo"]["pt"])}”</a> <a class="cta fantasma" href="../../">Ver o mapa do jogo</a></p>
    </section>

    <details class="em-ingles" lang="en">
      <summary>In English: {e(plano(s["titulo"]["en"]))}</summary>
      <div>
        <p>{rico(s["descricao"]["en"])}</p>
{ideia_en}
        <p class="regra">{rico(d["diario"]["en"])}</p>
        <p><a href="{jogar}">Practise it in the game</a></p>
      </div>
    </details>

    <nav class="outras" aria-labelledby="t-outras">
      <h2 id="t-outras">Outras aulas do Tern.net</h2>
      <ol>
{lista_aulas(missoes, s["slug"])}
      </ol>
      <p><a href="../../ementa/#ementa">Ver a ementa completa (10 mundos)</a></p>
    </nav>
  </article>
</main>
<footer class="rodape">
  <p>Tern.net faz parte da <a href="/code-fauna/">Code Fauna</a>: jogos educacionais gratuitos e open source. Conteúdo sob CC BY-NC-SA 4.0. As redes, endereços e tempos do arquipélago são simulados para ensinar.</p>
  <p><a href="/code-fauna/privacidade/">Privacidade</a> · <a href="/code-fauna/termos/">Termos de uso</a></p>
</footer>
</body>
</html>
'''


def arquivos():
    _, missoes = carregar()
    return {RAIZ / "aulas" / d["seo"]["slug"] / "index.html": pagina(d, missoes) for d in missoes}


def urls():
    _, missoes = carregar()
    return [URL, URL + "ementa/"] + [f'{URL}aulas/{d["seo"]["slug"]}/' for d in missoes]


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
    if conferir:
        if ruins:
            print("Páginas de aula desatualizadas (rode python3 ferramentas/gerar_aulas.py):", *ruins, sep="\n  ")
            sys.exit(1)
        print("páginas de aula em dia")
    else:
        print("URLs para o sitemap do site:", *urls(), sep="\n  ")


if __name__ == "__main__":
    main()
