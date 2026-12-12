// Gera img/icone.svg a partir de js/arte.js:  node ferramentas/arte/icone.mjs
import { writeFileSync } from 'node:fs';
import { icone } from '../../js/arte.js';
writeFileSync(new URL('../../img/icone.svg', import.meta.url), icone());
console.log('img/icone.svg gerado');
