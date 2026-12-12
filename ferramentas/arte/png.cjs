// Gera os PNG de ícone e a imagem de compartilhamento a partir do próprio site.
const { chromium } = require('playwright');
// Gera os PNG (ícones e img/og.png) a partir do ícone e da própria página.
// Uso: python3 -m http.server 8765 &  e depois  node ferramentas/arte/png.cjs
const raiz = require("path").resolve(__dirname, "../..");
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ bypassCSP: true }); const p = await ctx.newPage({ viewport: { width: 512, height: 512 } });
  const svg = require('fs').readFileSync(raiz + '/img/icone.svg', 'utf8');
  for (const [nome, tam, pad, fundo] of [['icone-512', 512, 0, 'transparent'], ['icone-192', 192, 0, 'transparent'], ['apple-touch-icon', 180, 14, '#132C3D'], ['favicon-48', 48, 0, 'transparent'], ['icone-mascaravel', 512, 70, '#234C66']]) {
    await p.setViewportSize({ width: tam, height: tam });
    await p.setContent(`<html><body style="margin:0;background:${fundo};display:grid;place-items:center;width:${tam}px;height:${tam}px">${svg.replace('width="100" height="100"', `width="${tam - 2 * pad}" height="${tam - 2 * pad}"`)}</body></html>`);
    await p.screenshot({ path: `${raiz}/img/${nome}.png`, omitBackground: fundo === 'transparent' });
  }
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.goto('http://localhost:8765/?lang=en');
  await p.addStyleTag({ content: 'header.topo,.heroi-texto,.mapa figcaption,.rastro{display:none!important} .heroi{display:block!important;padding:0!important;max-width:none!important} .mapa-svg{border-radius:0!important;box-shadow:none!important;width:1200px;height:630px} .arquipelago{position:absolute;left:400px;top:0;width:830px;height:531px} .mapa-svg::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#132C3D 0,#132C3Dcc 28%,transparent 45%);z-index:1;pointer-events:none} .marca-og{position:fixed;z-index:2;left:56px;top:50%;transform:translateY(-50%);font:700 80px "Space Grotesk";color:#F2F4EF;letter-spacing:-.03em;text-shadow:0 2px 12px rgba(0,0,0,.4)} .marca-og span{color:#E5BB57} .marca-og small{display:block;font:500 30px "Space Grotesk";color:#A9CBE6;letter-spacing:0}' });
  await p.evaluate(() => { const d = document.createElement('div'); d.className = 'marca-og'; d.innerHTML = 'Tern<span>.</span>net<small>Everything is connected.</small>'; document.body.append(d); });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: `${raiz}/img/og.png` });
  await b.close();
})();
