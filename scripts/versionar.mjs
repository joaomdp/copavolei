// Coloca uma versão (hash do conteúdo) no endereço de cada arquivo do site,
// ex.: js/app.js?v=1a2b3c4d. Quando um arquivo muda, o endereço muda, e o
// navegador é obrigado a buscar o novo em vez de usar a cópia do cache.
// O GitHub Pages manda guardar arquivos por 10 minutos; sem isso, logo depois
// de publicar alguém pode ficar com HTML novo e JavaScript antigo.
//
// Rode antes de cada commit que mude CSS ou JS:  npm run versionar

import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const ler = (f) => readFileSync(raiz + f, 'utf8');
const hash = (f) => createHash('sha256').update(ler(f)).digest('hex').slice(0, 8);

/** Troca, em `arquivo`, toda citação de `alvo` pela mesma com ?v=versao. */
function carimbar(arquivo, alvo, versao) {
  const nome = alvo.split('/').pop().replace('.', '\\.');
  const re = new RegExp(`((?:\\./|css/|js/)${nome})(\\?v=[0-9a-f]+)?(["'])`, 'g');
  const texto = ler(arquivo);
  if (!re.test(texto)) throw new Error(`${alvo} não é citado em ${arquivo}`);
  writeFileSync(raiz + arquivo, texto.replace(re, `$1?v=${versao}$3`));
}

// A ordem importa: o hash de quem importa é tirado depois de gravadas as
// versões do que ele importa. Assim, mudar logic.js muda também app.js.
const v = {};
v.logic = hash('js/logic.js');
carimbar('js/store.js', 'js/logic.js', v.logic);
carimbar('js/app.js', 'js/logic.js', v.logic);
v.store = hash('js/store.js');
carimbar('js/app.js', 'js/store.js', v.store);
v.app = hash('js/app.js');
carimbar('index.html', 'js/app.js', v.app);
v.css = hash('css/styles.css');
carimbar('index.html', 'css/styles.css', v.css);

console.log('versões:', v);
