# Como contribuir

Obrigado por querer ajudar! *English summary at the end.*

- **Achou um erro?** Abra uma [issue](https://github.com/YUCAVALCANTE/tern-net/issues) dizendo onde estava, o que aconteceu e o que você esperava.
- **Texto ou tradução:** a ementa fica em `js/ementa.js` e os textos da página em `js/i18n.js`. Todo texto precisa existir em português e inglês, com o mesmo sentido.
- **Rigor técnico:** redes são o assunto do jogo. Se um conceito estiver simplificado demais ou errado, diga qual e sugira uma fonte.
- **Antes de enviar:** rode `node --test testes/ementa.test.mjs` e, se mexeu em arquivos do site, `python ferramentas/gerar_sw.py`.

Contribuições entram sob AGPL-3.0 (código) e CC BY-NC-SA 4.0 (textos e arte).

Mudanças de escopo, currículo ou identidade seguem o registro de decisões da Code Fauna, no repositório [code-fauna](https://github.com/YUCAVALCANTE/code-fauna/tree/main/decisoes).

**English:** open an issue for bugs; keep every text in both languages (`js/ementa.js`, `js/i18n.js`); run the tests before a pull request.
