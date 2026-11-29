/* ==========================================================================
   Testes da internacionalizacao. Sem dependencia: so node.
   Rodar da raiz do projeto: node testes/i18n.test.js
   Cada arquivo do site roda num contexto vm com um navegador minimo, do jeito
   que o <script src> faz: o const de um arquivo fica visivel para o seguinte.
   ========================================================================== */

const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RAIZ = path.join(__dirname, '..');

/* As paginas da raiz e os arquivos de js/ sao lidos do disco: pagina ou script
   novo entra nos testes sozinho. Toda pagina tem de estar completa: nenhum
   texto, title, aria-label, placeholder ou meta description sem chave. */
const PAGINAS = fs.readdirSync(RAIZ).filter(nome => nome.endsWith('.html'));

/* No JavaScript so o texto COM acento e cobrado; frase sem acento ('Total',
   'Empate') passa e fica para a revisao. Estes tres ficam de fora porque tem
   acento de proposito: textos.js guarda os textos da interface; i18n.js, o
   nome de cada idioma no proprio idioma ('Português', 'Español'); traducoes.js,
   os dicionarios de dados e os erros internos de traduzirTexto(), que quem a
   chama sempre captura e nunca mostra. */
const JS_COM_ACENTO = ['js/textos.js', 'js/i18n.js', 'js/traducoes.js'];

/* Textos do HTML que ficam iguais em todo idioma (Global Constraints). */
const SEM_CHAVE = [
  'Optimus', 'Dex', 'OptimusDex', 'PokéAPI', 'GitHub', 'Grupo Optimus',
  '© 2026 Grupo Optimus · OptimusDex', 'Pokédex', '◀ Pokédex', 'Comparar (0/6)',
  'PP', '—', '0', '×'
];

const ATRIBUTOS_TRADUZIDOS = ['title', 'aria-label', 'placeholder', 'content'];

/* ---------- Ajudantes ---------- */

function lerArquivo(relativo) {
  return fs.readFileSync(path.join(RAIZ, relativo), 'utf8');
}

function ehPropria(objeto, chave) {
  return Object.prototype.hasOwnProperty.call(objeto, chave);
}

/* Armazenamento em memoria com a mesma cara do localStorage. */
function criarArmazenamento() {
  const dados = {};
  return {
    getItem: chave => (ehPropria(dados, chave) ? dados[chave] : null),
    setItem(chave, valor) { dados[chave] = String(valor); },
    removeItem(chave) { delete dados[chave]; }
  };
}

/* idiomaSalvo: o valor guardado em 'optimusdex:idioma' (null = vazio; um Error
   faz getItem lancar, como navegador que bloqueia o armazenamento). As outras
   chaves comecam vazias e o setItem vale para o getItem seguinte. */
function contexto(idiomaSalvo, arquivos = [], extras = {}) {
  const localStorage = criarArmazenamento();
  if (idiomaSalvo instanceof Error) localStorage.getItem = () => { throw idiomaSalvo; };
  else if (idiomaSalvo !== null) localStorage.setItem('optimusdex:idioma', idiomaSalvo);
  const classes = new Set();
  const document = {
    readyState: 'loading', // Os scripts entram no <head>, com o HTML ainda sendo lido
    documentElement: {
      lang: '',
      classList: {
        add: nome => classes.add(nome),
        remove: nome => classes.delete(nome),
        contains: nome => classes.has(nome)
      }
    },
    addEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null
  };
  const ctx = vm.createContext({ localStorage, sessionStorage: criarArmazenamento(), document });
  ctx.window = ctx; // No navegador window e o proprio global
  ctx.addEventListener = () => {};
  Object.assign(ctx, extras);
  for (const arquivo of arquivos) {
    if (typeof arquivo === 'string') vm.runInContext(lerArquivo(arquivo), ctx, { filename: arquivo });
    else vm.runInContext(arquivo.codigo, ctx);
  }
  return ctx;
}

/* Copia por JSON: tira o valor do contexto vm para o deepStrictEqual comparar. */
function ler(ctx, trecho) {
  const valor = vm.runInContext(trecho, ctx);
  return valor === undefined ? undefined : JSON.parse(JSON.stringify(valor));
}

function executar(ctx, expressao) {
  return Promise.resolve(vm.runInContext(expressao, ctx));
}

const TESTES = [];
function teste(nome, fn) {
  TESTES.push({ nome, fn });
}

/* ---------- Verificadores do projeto inteiro ----------
   Cada um recebe o texto e devolve a lista de problemas (vazia = tudo certo). */

const MARCADOR = /\{\w+\}/g;

function marcadores(texto) {
  return [...new Set(texto.match(MARCADOR) || [])].sort().join(' ');
}

function semComentariosJs(codigo) {
  return codigo
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1');
}

/* fonte: o codigo de js/textos.js. Chave repetida num objeto literal nao da
   erro, a segunda apaga a primeira; por isso a busca e no codigo-fonte: cada
   chave de pt-BR, entre aspas e seguida de ':', aparece uma vez por idioma. */
function verificarTextos(fonte) {
  const problemas = [];
  const textos = vm.runInNewContext(`${fonte}\nTEXTOS`);
  const pt = textos['pt-BR'];
  for (const idioma of ['en', 'es']) {
    const dicionario = textos[idioma];
    for (const chave of Object.keys(pt)) {
      if (!ehPropria(dicionario, chave)) problemas.push(`${idioma}: falta a chave ${chave}`);
      else if (marcadores(dicionario[chave]) !== marcadores(pt[chave])) {
        problemas.push(`${idioma}: marcadores de ${chave} diferentes de pt-BR`);
      }
    }
    for (const chave of Object.keys(dicionario)) {
      if (!ehPropria(pt, chave)) problemas.push(`${idioma}: chave ${chave} nao existe em pt-BR`);
    }
  }
  for (const [idioma, dicionario] of Object.entries(textos)) {
    for (const [chave, texto] of Object.entries(dicionario)) {
      if (texto.trim() === '') problemas.push(`${idioma}: texto vazio em ${chave}`);
    }
  }
  const semComentario = fonte.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const idiomas = Object.keys(textos).length;
  for (const chave of Object.keys(pt)) {
    const escapada = chave.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const vezes = (semComentario.match(new RegExp(`(['"])${escapada}\\1\\s*:`, 'g')) || []).length;
    if (vezes !== idiomas) problemas.push(`chave ${chave} aparece ${vezes} vez(es) no codigo-fonte, esperava ${idiomas} (uma por idioma)`);
  }
  return problemas;
}

function decodificar(texto) {
  return texto
    .replace(/&#x([0-9a-f]+);/gi, (_, hexa) => String.fromCodePoint(parseInt(hexa, 16)))
    .replace(/&#(\d+);/g, (_, numero) => String.fromCodePoint(Number(numero)));
}

function normalizar(texto) {
  return decodificar(texto).replace(/\s+/g, ' ').trim();
}

/* Tira o que nao e conteudo: comentarios, doctype e o miolo de <script>. */
function limparHtml(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!doctype[^>]*>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '');
}

function lerTags(html) {
  const tags = [];
  const regex = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let achado;
  while ((achado = regex.exec(html))) {
    const atributos = {};
    for (const [, nome, aspas, apostrofo, solto] of achado[3].matchAll(/([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
      atributos[nome.toLowerCase()] = decodificar(aspas ?? apostrofo ?? solto ?? '');
    }
    tags.push({ fecha: achado[1] === '/', nome: achado[2].toLowerCase(), atributos, inicio: achado.index, fim: regex.lastIndex });
  }
  return tags;
}

function verificarHtml(html, pt) {
  const problemas = [];
  const limpo = limparHtml(html);
  const tags = lerTags(limpo);
  tags.forEach((tag, indice) => {
    const chave = tag.atributos['data-i18n'];
    if (chave !== undefined) {
      const seguinte = tags[indice + 1];
      const texto = normalizar(limpo.slice(tag.fim, seguinte ? seguinte.inicio : undefined));
      if (!ehPropria(pt, chave)) problemas.push(`data-i18n="${chave}": chave nao existe`);
      else if (texto !== pt[chave]) problemas.push(`data-i18n="${chave}": HTML "${texto}", pt-BR "${pt[chave]}"`);
      if (!seguinte || !seguinte.fecha || seguinte.nome !== tag.nome) {
        problemas.push(`data-i18n="${chave}": <${tag.nome}> tem tag dentro`);
      }
    }
    for (const atributo of ATRIBUTOS_TRADUZIDOS) {
      const chaveAtributo = tag.atributos[`data-i18n-${atributo}`];
      if (chaveAtributo === undefined) continue;
      if (!ehPropria(pt, chaveAtributo)) problemas.push(`data-i18n-${atributo}="${chaveAtributo}": chave nao existe`);
      else if (tag.atributos[atributo] !== pt[chaveAtributo]) {
        problemas.push(`data-i18n-${atributo}="${chaveAtributo}": ${atributo} "${tag.atributos[atributo]}", pt-BR "${pt[chaveAtributo]}"`);
      }
    }
  });
  return problemas;
}

function verificarPaginaCompleta(html) {
  const problemas = [];
  const limpo = limparHtml(html);
  const tags = lerTags(limpo);
  let anterior = null;
  for (const tag of [...tags, null]) {
    const texto = normalizar(limpo.slice(anterior ? anterior.fim : 0, tag ? tag.inicio : undefined));
    const traduzido = anterior && !anterior.fecha && anterior.atributos['data-i18n'] !== undefined;
    if (/[\p{L}\p{N}]/u.test(texto) && !traduzido && !SEM_CHAVE.includes(texto)) {
      problemas.push(`texto sem chave: "${texto}"`);
    }
    if (tag) {
      for (const atributo of ['title', 'aria-label', 'placeholder']) {
        if (tag.atributos[atributo] && tag.atributos[`data-i18n-${atributo}`] === undefined) {
          problemas.push(`<${tag.nome}> ${atributo}="${tag.atributos[atributo]}" sem data-i18n-${atributo}`);
        }
      }
      // A descricao da pagina (resultado de busca, cartao de link) tambem e texto.
      if (tag.nome === 'meta' && tag.atributos.name === 'description' && tag.atributos.content
          && tag.atributos['data-i18n-content'] === undefined) {
        problemas.push(`<meta name="description"> sem data-i18n-content`);
      }
    }
    anterior = tag;
  }
  return problemas;
}

/* Valida cada literal em aspas simples do primeiro argumento de t(), inclusive
   os dois lados de um ternario. Chave terminada em ponto e prefixo montado em
   tempo de execucao, t('tipo.' + nome): basta alguma chave comecar com ele.
   Literal que comeca com ponto e sufixo ('.' + x + '.nome') e fica de fora. */
function verificarChavesJs(codigo, pt) {
  const problemas = [];
  for (const [, argumento] of semComentariosJs(codigo).matchAll(/\bt\(\s*([^,)]*)/g)) {
    if (/^[`"]/.test(argumento)) problemas.push(`t(${argumento.slice(0, 30)}: a chave vai em aspas simples`);
    for (const [, chave] of argumento.matchAll(/'([^']+)'/g)) {
      if (chave.startsWith('.')) continue;
      const existe = chave.endsWith('.')
        ? Object.keys(pt).some(conhecida => conhecida.startsWith(chave))
        : ehPropria(pt, chave);
      if (!existe) problemas.push(`t('${chave}'): chave nao existe`);
    }
  }
  return problemas;
}

/* Heuristica: pega frase esquecida, nao pega palavra sem acento. O "//" so conta
   como comentario no comeco da linha ou depois de espaco, para nao comer 'https://'.
   Aspas duplas entram na busca so para o apostrofo de dentro delas nao confundir.
   × e ÷ ficam fora da faixa: sao simbolos, iguais em todo idioma. */
function verificarAcentosJs(codigo) {
  const problemas = [];
  for (const [literal] of semComentariosJs(codigo).matchAll(/'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|"(?:[^"\\\n]|\\.)*"/g)) {
    if (!literal.startsWith('"') && /[À-ÖØ-öø-ÿ…]/.test(literal)) problemas.push(`texto com acento: ${literal}`);
  }
  return problemas;
}

/* assert.fail e nao deepStrictEqual: o diff do node repetiria cada problema. */
function semProblemas(problemas) {
  if (problemas.length) assert.fail(`\n${problemas.join('\n')}`);
}

/* ---------- Testes ---------- */

const ARQUIVOS_I18N = ['js/textos.js', 'js/i18n.js'];

teste('idioma: salvo válido vale; inválido cai em pt-BR', () => {
  for (const salvo of [null, '', 'fr', 'EN', 'constructor', '__proto__', new Error('bloqueado')]) {
    assert.strictEqual(ler(contexto(salvo, ARQUIVOS_I18N), 'idiomaAtual'), 'pt-BR');
  }
  assert.strictEqual(ler(contexto('en', ARQUIVOS_I18N), 'idiomaAtual'), 'en');
  assert.strictEqual(ler(contexto('es', ARQUIVOS_I18N), 'idiomaAtual'), 'es');
});

teste('t: idioma atual, reserva em pt-BR, chave ausente e marcadores', () => {
  const falso = "const TEXTOS = { 'pt-BR': { a: 'Olá {nome}', b: 'só pt' }, en: { a: 'Hi {nome}' }, es: { a: 'Hola {nome}' } };";
  const ctx = contexto('en', [{ codigo: falso }, 'js/i18n.js']);
  assert.strictEqual(ler(ctx, "t('a', { nome: 'Ana' })"), 'Hi Ana');
  assert.strictEqual(ler(ctx, "t('b')"), 'só pt');
  assert.strictEqual(ler(ctx, "t('c')"), 'c');
  assert.strictEqual(ler(ctx, "t('a')"), 'Hi {nome}');
  assert.strictEqual(ler(ctx, "t('a', { nome: '$& {nome}' })"), 'Hi $& {nome}');
  assert.strictEqual(ler(ctx, "temTexto('b')"), true);
  assert.strictEqual(ler(ctx, "temTexto('c')"), false);
});

teste('unidades por idioma', () => {
  for (const idioma of ['pt-BR', 'es']) {
    const ctx = contexto(idioma, ARQUIVOS_I18N);
    assert.strictEqual(ler(ctx, 'formatarPeso(6)'), '6,0 kg');
    assert.strictEqual(ler(ctx, 'formatarAltura(0.4)'), '0,4 m');
  }
  const en = contexto('en', ARQUIVOS_I18N);
  assert.strictEqual(ler(en, 'formatarPeso(6)'), '13.2 lbs');
  assert.strictEqual(ler(en, 'formatarAltura(0.4)'), '1\'04"');
  assert.strictEqual(ler(en, 'formatarAltura(0.3)'), '1\'00"');
  assert.strictEqual(ler(en, 'formatarAltura(14.5)'), '47\'07"');
  assert.strictEqual(ler(en, 'formatarPeso(999.9)'), '2,204.4 lbs');
});

teste('trocarIdioma: salva e recarrega, mesmo sem localStorage', () => {
  const espia = `
    const salvos = []; let recargas = 0;
    window.location = { reload() { recargas += 1; } };
    localStorage.setItem = (chave, valor) => { salvos.push([chave, valor]); };`;
  const ctx = contexto('pt-BR', ['js/textos.js', 'js/i18n.js', { codigo: espia }]);
  ler(ctx, "trocarIdioma('es')");
  assert.deepStrictEqual(ler(ctx, 'salvos'), [['optimusdex:idioma', 'es']]);
  assert.strictEqual(ler(ctx, 'recargas'), 1);
  ler(ctx, "localStorage.setItem = () => { throw new Error('cheio'); }; trocarIdioma('en')");
  assert.strictEqual(ler(ctx, 'recargas'), 2);
});

teste('carregamento: lang e classe traduzindo no <html>', () => {
  const ouvintes = 'const ouvintes = {}; document.addEventListener = (tipo, fn) => { ouvintes[tipo] = fn; };';
  const estado = "[document.documentElement.lang, document.documentElement.classList.contains('traduzindo')]";
  const pt = contexto(null, [{ codigo: ouvintes }, ...ARQUIVOS_I18N]);
  assert.deepStrictEqual(ler(pt, estado), ['pt-BR', false]);
  assert.strictEqual(ler(pt, "'DOMContentLoaded' in ouvintes"), false);
  for (const idioma of ['en', 'es']) {
    const ctx = contexto(idioma, [{ codigo: ouvintes }, ...ARQUIVOS_I18N]);
    assert.deepStrictEqual(ler(ctx, estado), [idioma, true]);
    ler(ctx, 'ouvintes.DOMContentLoaded()');
    assert.deepStrictEqual(ler(ctx, estado), [idioma, false]);
  }
  // Script que roda depois da leitura do HTML: o DOMContentLoaded ja passou, nada a esconder.
  const tarde = contexto('en', [{ codigo: `${ouvintes} document.readyState = 'complete';` }, ...ARQUIVOS_I18N]);
  assert.deepStrictEqual(ler(tarde, estado), ['en', false]);
});

teste('carregamento: <title> com chave traduzido já no <head>', () => {
  const falso = "const TEXTOS = { 'pt-BR': { a: 'A-pt' }, en: { a: 'A-en' }, es: { a: 'A-es' } };";
  /* titulo: o <title> da pagina (null = pagina sem <title>). O querySelector
     falso so responde ao seletor que o js/i18n.js usa, e so se houver chave. */
  const pagina = titulo => ({ codigo: `
    document.title = ${JSON.stringify(titulo ? titulo.texto : '')};
    const elementoTitulo = ${JSON.stringify(titulo)};
    document.querySelector = seletor => (
      seletor === 'title[data-i18n]' && elementoTitulo && elementoTitulo.dataset.i18n !== undefined ? elementoTitulo : null);` });
  const comChave = { texto: 'A-pt', dataset: { i18n: 'a' } };
  assert.strictEqual(ler(contexto('en', [{ codigo: falso }, pagina(comChave), 'js/i18n.js']), 'document.title'), 'A-en');
  assert.strictEqual(ler(contexto('es', [{ codigo: falso }, pagina(comChave), 'js/i18n.js']), 'document.title'), 'A-es');
  // Titulo sem chave, como o do index.html: fica como esta.
  const semChave = { texto: 'OptimusDex', dataset: {} };
  assert.strictEqual(ler(contexto('en', [{ codigo: falso }, pagina(semChave), 'js/i18n.js']), 'document.title'), 'OptimusDex');
  // Pagina sem <title>: nao lanca erro.
  assert.strictEqual(ler(contexto('en', [{ codigo: falso }, pagina(null), 'js/i18n.js']), 'document.title'), '');
});

teste('t: dois marcadores, nome herdado, chave que não é texto e valores null', () => {
  const falso = "const TEXTOS = { 'pt-BR': { a: 'Oi {nome}', d: '{x}/{y}/{x}' }, en: { a: 'Hi {nome}', d: '{x}/{y}/{x}' }, es: {} };";
  const ctx = contexto('en', [{ codigo: falso }, 'js/i18n.js']);
  assert.strictEqual(ler(ctx, "t('d', { x: 1, y: 2 })"), '1/2/1');
  for (const herdado of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    assert.strictEqual(ler(ctx, `t('${herdado}')`), herdado);
  }
  assert.strictEqual(ler(ctx, 't(0)'), '0');
  assert.strictEqual(ler(ctx, "t('a', null)"), 'Hi {nome}');
  assert.strictEqual(ler(ctx, "temTexto('constructor')"), false);
});

teste('aplicarTraducoes: cada seletor e todos os elementos', () => {
  const falso = "const TEXTOS = { 'pt-BR': { a: 'A-pt', b: 'B-pt' }, en: { a: 'A-en', b: 'B-en' }, es: { a: 'A-es', b: 'B-es' } };";
  const elementos = `
    const comTexto = { dataset: { i18n: 'a' }, textContent: 'antigo' };
    const comTexto2 = { dataset: { i18n: 'b' }, textContent: 'antigo' };
    const elementoCom = atributos => ({
      atributos,
      getAttribute(nome) { return this.atributos[nome]; },
      setAttribute(nome, valor) { this.atributos[nome] = valor; }
    });
    const comAtributos = elementoCom({ 'data-i18n-title': 'a', 'data-i18n-aria-label': 'b', 'data-i18n-placeholder': 'a', 'data-i18n-content': 'b' });
    const comAtributos2 = elementoCom({ 'data-i18n-title': 'b', 'data-i18n-aria-label': 'a', 'data-i18n-placeholder': 'b', 'data-i18n-content': 'a' });
    const SELETORES = {
      '[data-i18n]': [comTexto, comTexto2], '[data-i18n-title]': [comAtributos, comAtributos2],
      '[data-i18n-aria-label]': [comAtributos, comAtributos2], '[data-i18n-placeholder]': [comAtributos, comAtributos2],
      '[data-i18n-content]': [comAtributos, comAtributos2]
    };
    document.querySelectorAll = seletor => SELETORES[seletor] || [];`;
  const ctx = contexto('en', [{ codigo: falso }, 'js/i18n.js', { codigo: elementos }]);
  ler(ctx, 'aplicarTraducoes()');
  assert.deepStrictEqual(ler(ctx, '[comTexto.textContent, comTexto2.textContent]'), ['A-en', 'B-en']);
  const atributosDe = nome => ler(ctx, `['title', 'aria-label', 'placeholder', 'content'].map(atributo => ${nome}.atributos[atributo])`);
  assert.deepStrictEqual(atributosDe('comAtributos'), ['A-en', 'B-en', 'A-en', 'B-en']);
  assert.deepStrictEqual(atributosDe('comAtributos2'), ['B-en', 'A-en', 'B-en', 'A-en']);
});

teste('pageshow: página restaurada do histórico recarrega se o idioma mudou', () => {
  const espia = `
    let recargas = 0; let aoMostrar = null;
    window.location = { reload() { recargas += 1; } };
    window.addEventListener = (tipo, fn) => { if (tipo === 'pageshow') aoMostrar = fn; };`;
  const recargas = (salvo, depois, persisted) => {
    const ctx = contexto(salvo, [{ codigo: espia }, ...ARQUIVOS_I18N]);
    vm.runInContext(depois, ctx);
    ler(ctx, `aoMostrar({ persisted: ${persisted} })`);
    return ler(ctx, 'recargas');
  };
  const trocaPara = idioma => `localStorage.setItem('optimusdex:idioma', '${idioma}')`;
  assert.strictEqual(recargas('en', trocaPara('es'), true), 1);
  assert.strictEqual(recargas(null, trocaPara('en'), true), 1);
  assert.strictEqual(recargas('es', trocaPara('pt-BR'), true), 1);
  assert.strictEqual(recargas('en', '', true), 0);
  // Nada salvo ou valor invalido e pt-BR dos dois lados: nao recarrega.
  assert.strictEqual(recargas(null, '', true), 0);
  assert.strictEqual(recargas('xx', '', true), 0);
  assert.strictEqual(recargas('en', trocaPara('es'), false), 0);
  assert.strictEqual(recargas(new Error('bloqueado'), '', true), 0);
});

teste('foco: volta ao seletor depois da troca de idioma, só no DOMContentLoaded', () => {
  /* O seletor falso anota cada focus() e se ele ainda estava escondido na hora
     (o navegador recusaria o foco): a classe traduzindo esconde o <body>, e a
     transicao que o CSS da ao <select> o segura escondido depois dela. */
  const espia = { codigo: `
    let recargas = 0; const ouvintes = []; const focos = [];
    window.location = { reload() { recargas += 1; } };
    document.addEventListener = (tipo, fn) => { if (tipo === 'DOMContentLoaded') ouvintes.push(fn); };
    const seletor = {
      style: { transition: '' },
      focus(opcoes) {
        const escondido = document.documentElement.classList.contains('traduzindo') || this.style.transition !== 'none';
        focos.push({ opcoes, escondido });
      }
    };` };
  const abrir = (idioma, sessionStorage) => {
    const ctx = contexto(idioma, [espia, ...ARQUIVOS_I18N], { sessionStorage });
    ler(ctx, 'devolverFocoAoSeletor(seletor)');
    assert.deepStrictEqual(ler(ctx, 'focos'), []); // Cedo demais: em en e es o <body> esta escondido
    ler(ctx, 'ouvintes.forEach(ouvinte => ouvinte())');
    return ctx;
  };
  const marca = ctx => ler(ctx, "sessionStorage.getItem('optimusdex:foco-idioma')");

  for (const idioma of ['pt-BR', 'en', 'es']) {
    const sessionStorage = criarArmazenamento();
    const semMarca = abrir(idioma, sessionStorage);
    assert.deepStrictEqual(ler(semMarca, 'focos'), []);

    ler(semMarca, `trocarIdioma('${idioma}')`);
    assert.notStrictEqual(marca(semMarca), null);
    assert.strictEqual(ler(semMarca, 'recargas'), 1);

    const comMarca = abrir(idioma, sessionStorage);
    assert.deepStrictEqual(ler(comMarca, 'focos'), [{ opcoes: { preventScroll: true }, escondido: false }]);
    assert.strictEqual(ler(comMarca, 'seletor.style.transition'), '');
    assert.strictEqual(marca(comMarca), null);
  }

  // criarSeletorIdioma() entrega o seletor que criou.
  const criado = contexto('en', [espia, { codigo: `
    sessionStorage.setItem('optimusdex:foco-idioma', '1');
    document.getElementById = () => ({ querySelector() {}, insertBefore() {} });
    document.createElement = () => ({ ...seletor, setAttribute() {}, addEventListener() {}, appendChild() {} });` }, ...ARQUIVOS_I18N]);
  ler(criado, 'criarSeletorIdioma(); ouvintes.forEach(ouvinte => ouvinte())');
  assert.strictEqual(ler(criado, 'focos.length'), 1);

  // sessionStorage bloqueado: nada quebra, e o idioma troca mesmo assim.
  const bloqueado = () => { throw new Error('bloqueado'); };
  const semSessao = abrir('en', { getItem: bloqueado, setItem: bloqueado, removeItem: bloqueado });
  assert.deepStrictEqual(ler(semSessao, 'focos'), []);
  ler(semSessao, "trocarIdioma('es')");
  assert.deepStrictEqual(ler(semSessao, "[localStorage.getItem('optimusdex:idioma'), recargas]"), ['es', 1]);
});

const ARQUIVOS_DADOS = ['js/textos.js', 'js/i18n.js', 'js/traducoes.js'];

teste('tipos: rótulo por idioma e chave a partir do favorito antigo', () => {
  assert.strictEqual(ler(contexto('pt-BR', ARQUIVOS_DADOS), "traduzirTipo('fire')"), 'Fogo');
  assert.strictEqual(ler(contexto('en', ARQUIVOS_DADOS), "traduzirTipo('fire')"), 'Fire');
  assert.strictEqual(ler(contexto('es', ARQUIVOS_DADOS), "traduzirTipo('fire')"), 'Fuego');
  assert.strictEqual(ler(contexto('es', ARQUIVOS_DADOS), "traduzirTipo('dark')"), 'Siniestro');
  assert.strictEqual(ler(contexto('es', ARQUIVOS_DADOS), "traduzirTipo('unknown')"), 'Desconocido');
  for (const idioma of ['pt-BR', 'en', 'es']) {
    const ctx = contexto(idioma, ARQUIVOS_DADOS);
    assert.deepStrictEqual(ler(ctx, "tiposDoPokemon({ tiposIngles: ['fire', 'flying'], tipos: ['Fogo', 'Voador'] })"), ['fire', 'flying']);
    assert.deepStrictEqual(ler(ctx, "tiposDoPokemon({ tipos: ['Fogo', 'Voador'] })"), ['fire', 'flying']);
    assert.deepStrictEqual(ler(ctx, "tiposDoPokemon({ tipos: ['Xyz'] })"), ['Xyz']);
    assert.deepStrictEqual(ler(ctx, 'tiposDoPokemon({})'), []);
  }
});

const ARQUIVOS_UI = [...ARQUIVOS_DADOS, 'js/favoritos.js', 'js/comparacao.js', 'js/ui.js'];

teste('card: favorito antigo mostra cada tipo com a cor e o rótulo do idioma', () => {
  // createElement minimo: guarda os filhos, para achar as plaquinhas no card.
  const criarElemento = { codigo: `
    document.createElement = () => ({
      dataset: {}, filhos: [],
      appendChild(filho) { this.filhos.push(filho); },
      setAttribute() {}, addEventListener() {}
    });
    const plaquinhas = el => (el.className === 'tipo' ? [[el.dataset.tipo, el.textContent]] : el.filhos.flatMap(filho => plaquinhas(filho)));` };
  const rotulos = { 'pt-BR': ['Fogo', 'Voador'], en: ['Fire', 'Flying'], es: ['Fuego', 'Volador'] };
  for (const [idioma, [fogo, voador]] of Object.entries(rotulos)) {
    const ctx = contexto(idioma, [criarElemento, ...ARQUIVOS_UI]);
    const card = tipos => ler(ctx, `plaquinhas(criarCardPokemon({ id: 6, nome: 'Charizard', tipos: ${JSON.stringify(tipos)} }))`);
    assert.deepStrictEqual(card(['Fogo', 'Voador']), [['fire', fogo], ['flying', voador]]);
    // Rotulo que nao esta no dicionario: aparece como veio, sem erro.
    assert.deepStrictEqual(card(['Xyz']), [['Xyz', 'Xyz']]);
  }
});

teste('tipos: mesmas chaves em TIPOS e nos seletores do CSS', () => {
  const ctx = contexto(null, ARQUIVOS_DADOS);
  const chaves = ler(ctx, "Object.keys(TIPOS['pt-BR'])");
  assert.deepStrictEqual(ler(ctx, 'Object.keys(TIPOS.es)').sort(), [...chaves].sort());
  const css = lerArquivo('css/style.css');
  const seletores = [...css.matchAll(/\[data-tipo="([^"]*)"\]/g)].map(([, valor]) => valor);
  assert.ok(seletores.length > 0, 'nenhum seletor [data-tipo] no CSS');
  // A cor da plaquinha e a regra que comeca a linha; o brilho do card usa o mesmo
  // seletor no meio da linha e nao conta. unknown fica sem cor propria de proposito.
  const comCor = [...css.matchAll(/^\[data-tipo="([^"]*)"\]\s*\{\s*background\b/gm)].map(([, valor]) => valor);
  semProblemas([
    ...seletores.filter(valor => !chaves.includes(valor)).map(valor => `[data-tipo="${valor}"] nao e chave de TIPOS`),
    ...chaves.filter(chave => chave !== 'unknown' && !comCor.includes(chave)).map(chave => `falta a regra [data-tipo="${chave}"] { background }`)
  ]);
});

teste('seletor: tem o próprio lang, que escolhe a bandeira do botão', () => {
  const falso = { codigo: `
    const criados = [];
    document.getElementById = () => ({ querySelector() {}, insertBefore() {} });
    document.createElement = nome => {
      const criado = { nome, atributos: {}, setAttribute(chave, valor) { this.atributos[chave] = valor; }, addEventListener() {}, appendChild() {} };
      criados.push(criado);
      return criado;
    };` };
  for (const idioma of ['pt-BR', 'en', 'es']) {
    const ctx = contexto(idioma, [falso, ...ARQUIVOS_I18N]);
    ler(ctx, 'criarSeletorIdioma()');
    assert.strictEqual(ler(ctx, "criados.find(criado => criado.nome === 'select').atributos.lang"), idioma);
  }
});

teste('seletor: cada idioma tem a sua bandeira no CSS', () => {
  const codigos = ler(contexto(null, ARQUIVOS_I18N), 'Object.keys(IDIOMAS)');
  const css = lerArquivo('css/style.css').replace(/\/\*[\s\S]*?\*\//g, '');
  // Cor com # no lugar de %23 corta o SVG ali: por isso o endereco nao pode ter #.
  const comBandeira = [...css.matchAll(/:lang\(([^)]+)\)\s*\{\s*--bandeira:\s*url\(\s*"[^"#\n]+"\s*\)/g)].map(([, codigo]) => codigo);
  semProblemas(codigos.filter(codigo => !comBandeira.includes(codigo))
    .map(codigo => `falta a regra :lang(${codigo}) { --bandeira: url("...") } no css/style.css, com %23 no lugar de #`));
});

teste('atributo, habilidade e item por idioma', () => {
  const pt = contexto('pt-BR', ARQUIVOS_DADOS), en = contexto('en', ARQUIVOS_DADOS), es = contexto('es', ARQUIVOS_DADOS);
  assert.strictEqual(ler(pt, "traduzirAtributo('special-attack')"), 'Ataque Especial');
  assert.strictEqual(ler(en, "traduzirAtributo('hp')"), 'HP');
  assert.strictEqual(ler(en, "traduzirAtributo('special-attack')"), 'Special Attack');
  assert.strictEqual(ler(es, "traduzirAtributo('hp')"), 'PS');
  assert.strictEqual(ler(pt, "traduzirHabilidade('overgrow')"), 'Supercrescimento');
  assert.strictEqual(ler(pt, "traduzirHabilidade('stench')"), 'Stench');
  assert.strictEqual(ler(en, "traduzirHabilidade('overgrow')"), 'Overgrow');
  assert.strictEqual(ler(en, "traduzirHabilidade('soul-heart')"), 'Soul-Heart');
  assert.strictEqual(ler(en, "traduzirHabilidade('rks-system')"), 'RKS System');
  assert.strictEqual(ler(es, "traduzirHabilidade('overgrow')"), 'Espesura');
  assert.strictEqual(ler(es, "traduzirHabilidade('soul-heart')"), 'Coránima');
  assert.strictEqual(ler(pt, "traduzirItem('kings-rock')"), 'a Coroa do Rei');
  assert.strictEqual(ler(en, "traduzirItem('kings-rock')"), 'King’s Rock');
  assert.strictEqual(ler(es, "traduzirItem('kings-rock')"), 'Roca del Rey');
  assert.strictEqual(ler(pt, "traduzirItem('strawberry-sweet')"), 'Strawberry Sweet');
  assert.strictEqual(ler(en, "traduzirItem('strawberry-sweet')"), 'Strawberry Sweet');
  assert.strictEqual(ler(es, "traduzirItem('strawberry-sweet')"), 'Confite Fresa');
});

teste('evolução (amostras): português igual ao de hoje; inglês e espanhol traduzidos', () => {
  const casos = [
    ["{ trigger: { name: 'use-item' }, item: { name: 'water-stone' } }", 'Usar a Pedra da Água'],
    ["{ trigger: { name: 'level-up' }, min_level: 16 }", 'Chegar ao nível 16'],
    ["{ trigger: { name: 'level-up' }, min_happiness: 160, time_of_day: 'night' }", 'Subir de nível com amizade alta (160+), à noite'],
    ["{ trigger: { name: 'trade' }, held_item: { name: 'kings-rock' } }", 'Trocar com outro treinador segurando a Coroa do Rei'],
    ["{ trigger: { name: 'trade' }, trade_species: { name: 'shelmet' } }", 'Trocar por Shelmet'],
    ["{ trigger: { name: 'level-up' }, min_affection: 2, known_move_type: { name: 'fairy' } }", 'Subir de nível com afeto 2+, sabendo um golpe do tipo Fada'],
    ["{ trigger: { name: 'xyz' } }", 'Método especial'],
    ['null', '']
  ];
  const pt = contexto('pt-BR', ARQUIVOS_DADOS);
  for (const [detalhe, esperado] of casos) {
    assert.strictEqual(ler(pt, `descreverEvolucao(${detalhe})`), esperado);
  }
  const en = contexto('en', ARQUIVOS_DADOS), es = contexto('es', ARQUIVOS_DADOS);
  assert.strictEqual(ler(en, `descreverEvolucao(${casos[0][0]})`), 'Use Water Stone');
  assert.strictEqual(ler(en, `descreverEvolucao(${casos[1][0]})`), 'Reach level 16');
  assert.strictEqual(ler(es, `descreverEvolucao(${casos[0][0]})`), 'Usar Piedra Agua');
  assert.strictEqual(ler(es, `descreverEvolucao(${casos[1][0]})`), 'Alcanzar el nivel 16');
});

teste('dicionários de dados: mesmas chaves em todos os idiomas definidos', () => {
  const ctx = contexto(null, ARQUIVOS_DADOS);
  for (const nome of ['ATRIBUTOS', 'ITENS']) {
    const chaves = ler(ctx, `Object.keys(${nome}['pt-BR']).sort()`);
    for (const idioma of ['en', 'es']) {
      assert.deepStrictEqual(ler(ctx, `Object.keys(${nome}.${idioma}).sort()`), chaves, `${nome}.${idioma}`);
    }
  }
});

const ARQUIVOS_API = ['js/textos.js', 'js/i18n.js', 'js/traducoes.js', 'js/api.js'];

teste('api: entrada da PokéAPI no idioma atual, com reserva em inglês', () => {
  const lista = "[{ language: { name: 'en' }, v: 'en1' }, { language: { name: 'es' }, v: 'es1' }, { language: { name: 'fr' }, v: 'fr1' }, { language: { name: 'en' }, v: 'en2' }]";
  assert.strictEqual(ler(contexto('pt-BR', ARQUIVOS_API), `entradaNoIdioma(${lista}).v`), 'en2');
  assert.strictEqual(ler(contexto('en', ARQUIVOS_API), `entradaNoIdioma(${lista}).v`), 'en2');
  assert.strictEqual(ler(contexto('es', ARQUIVOS_API), `entradaNoIdioma(${lista}).v`), 'es1');
  for (const vazio of ['[]', 'undefined', "[{ language: { name: 'fr' } }]"]) {
    assert.strictEqual(ler(contexto('es', ARQUIVOS_API), `entradaNoIdioma(${vazio})`), null);
  }
  // A PokeAPI escreve o portugues do Brasil como 'pt-br', em minusculas.
  for (const portugues of ['pt-br', 'pt']) {
    const comPortugues = `[{ language: { name: 'en' }, v: 'en1' }, { language: { name: '${portugues}' }, v: 'pt1' }, { language: { name: 'es' }, v: 'es1' }, { language: { name: 'en' }, v: 'en2' }]`;
    assert.strictEqual(ler(contexto('pt-BR', ARQUIVOS_API), `entradaNoIdioma(${comPortugues}).v`), 'pt1');
    assert.strictEqual(ler(contexto('en', ARQUIVOS_API), `entradaNoIdioma(${comPortugues}).v`), 'en2');
    assert.strictEqual(ler(contexto('es', ARQUIVOS_API), `entradaNoIdioma(${comPortugues}).v`), 'es1');
  }
});

teste('api: modelo do golpe por idioma', () => {
  const golpe = `({
    name: 'ember', type: { name: 'fire' }, damage_class: { name: 'special' },
    power: 40, accuracy: 100, pp: 25, priority: 0, effect_chance: 10,
    names: [{ language: { name: 'en' }, name: 'Ember' }, { language: { name: 'es' }, name: 'Ascuas' }],
    effect_entries: [{ language: { name: 'en' }, effect: 'Has a $effect_chance% chance to burn.', short_effect: 'May burn.' }],
    flavor_text_entries: [{ language: { name: 'en' }, flavor_text: 'A weak\\nfire attack.' }, { language: { name: 'es' }, flavor_text: 'Ataque de fuego débil.' }]
  })`;
  const aprendizagem = "({ move_learn_method: { name: 'level-up' }, level_learned_at: 9 })";
  const modelo = idioma => ler(contexto(idioma, ARQUIVOS_API), `paraModeloMovimento(${golpe}, ${aprendizagem})`);
  const pt = modelo('pt-BR'), en = modelo('en'), es = modelo('es');
  assert.strictEqual(pt.nome, 'Ember');
  assert.strictEqual(en.nome, 'Ember');
  assert.strictEqual(es.nome, 'Ascuas');
  for (const m of [pt, en, es]) {
    assert.strictEqual(m.tipo, 'fire');
    assert.strictEqual(m.efeito, 'Has a 10% chance to burn.');
    assert.strictEqual(m.efeitoIdioma, 'en');
    assert.strictEqual(m.nivelAprendizagem, 9);
  }
  assert.strictEqual(pt.descricao, 'A weak fire attack.');
  assert.strictEqual(pt.descricaoIdioma, 'en');
  assert.strictEqual(es.descricao, 'Ataque de fuego débil.');
  assert.strictEqual(es.descricaoIdioma, 'es');
  assert.strictEqual(pt.categoria, 'Especial');
  assert.strictEqual(en.categoria, 'Special');
  assert.strictEqual(es.categoria, 'Especial');
  assert.strictEqual(pt.metodoAprendizagemTexto, 'Por nível');
  assert.strictEqual(en.metodoAprendizagemTexto, 'Level up');

  const semTexto = ler(contexto('es', ARQUIVOS_API), "paraModeloMovimento({ name: 'new-move' }, null)");
  assert.strictEqual(semTexto.nome, 'New Move');
  assert.strictEqual(semTexto.tipo, 'unknown');
  assert.strictEqual(semTexto.efeito, '');
  assert.strictEqual(semTexto.descricao, '');
});

teste('api: método de aprendizagem por idioma, com reserva no nome formatado', () => {
  const metodo = (idioma, nome) => ler(contexto(idioma, ARQUIVOS_API), `traduzirMetodoAprendizagem('${nome}')`);
  assert.strictEqual(metodo('pt-BR', 'train'), 'Train');
  assert.strictEqual(metodo('en', 'train'), 'Train');
  assert.strictEqual(metodo('es', 'train'), 'Entrenamiento');
  for (const idioma of ['pt-BR', 'en', 'es']) assert.strictEqual(metodo(idioma, 'new-method'), 'New Method');
});

teste('api: erro de pedirJSON por idioma, com marca de não encontrado', async () => {
  const falha = async (fetch) => {
    const ctx = contexto('en', ARQUIVOS_API, { fetch });
    const erro = await executar(ctx, "pedirJSON('x')").then(() => null, e => e);
    return { ctx, erro };
  };
  const nao = await falha(async () => ({ status: 404, ok: false }));
  assert.strictEqual(nao.erro.naoEncontrado, true);
  assert.strictEqual(nao.erro.message, ler(nao.ctx, "t('erro.nao-encontrado')"));
  const rede = await falha(async () => { throw new Error('offline'); });
  assert.notStrictEqual(rede.erro.naoEncontrado, true);
  assert.strictEqual(rede.erro.message, ler(rede.ctx, "t('erro.rede')"));
  const servidor = await falha(async () => ({ status: 500, ok: false }));
  assert.ok(servidor.erro.message.includes('500'));
});

teste('tradutor: alvo na URL, e aviso de cota com HTTP 200 conta como falha', async () => {
  const urls = [];
  const responde = corpo => async (url) => { urls.push(url); return { ok: true, json: async () => corpo }; };
  const bom = contexto('es', ARQUIVOS_DADOS, { fetch: responde({ responseStatus: 200, responseData: { translatedText: 'Quema al objetivo.' } }) });
  assert.strictEqual(await executar(bom, "traduzirTexto('Burns the target.', 'es')"), 'Quema al objetivo.');
  assert.ok(urls[0].includes('langpair=en|es'));
  const cota = contexto('es', ARQUIVOS_DADOS, { fetch: responde({ responseStatus: 429, responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.' } }) });
  await assert.rejects(() => executar(cota, "traduzirTexto('Burns the target.', 'es')"));
});

/* Os testes abaixo valem para o projeto inteiro: toda pagina de PAGINAS e todo
   arquivo de js/, fora as excecoes que cada um diz. */

function textosPt() {
  return ler(contexto(null, ['js/textos.js']), "TEXTOS['pt-BR']");
}

function arquivosJs() {
  return fs.readdirSync(path.join(RAIZ, 'js'))
    .filter(nome => nome.endsWith('.js') && nome !== 'textos.js')
    .map(nome => `js/${nome}`);
}

teste('TEXTOS: mesmas chaves e mesmos marcadores nos três idiomas', () => {
  semProblemas(verificarTextos(lerArquivo('js/textos.js')));
});

teste('HTML: chaves existem e o texto do HTML é o de pt-BR', () => {
  const pt = textosPt();
  semProblemas(PAGINAS.flatMap(pagina => verificarHtml(lerArquivo(pagina), pt).map(problema => `${pagina}: ${problema}`)));
});

teste('HTML: nenhuma página tem texto sem chave', () => {
  assert.ok(PAGINAS.length > 0, 'nenhuma pagina .html na raiz do projeto');
  semProblemas(PAGINAS.flatMap(pagina => verificarPaginaCompleta(lerArquivo(pagina)).map(problema => `${pagina}: ${problema}`)));
});

teste('JS: toda chave literal de t() existe', () => {
  const pt = textosPt();
  semProblemas(arquivosJs().flatMap(arquivo => verificarChavesJs(lerArquivo(arquivo), pt).map(problema => `${arquivo}: ${problema}`)));
});

/* Parametro ou variavel chamado t esconde a funcao t(). Pega: t =>, (t) =>,
   (a, t) =>, function (t, function nome(a, t e const/let/var t. Nao pega a
   declaracao function t( do js/i18n.js nem uma chamada como lista.map(t). */
const NOME_T = [
  /(^|[^\w$.])t\s*=>/,
  /\((?:[^()]*,)?\s*t\s*(?:=[^,()]*)?(?:,[^()]*)?\)\s*=>/,
  /\bfunction\b[^(]*\((?:[^()]*,)?\s*t\s*[,)=]/,
  /\b(?:const|let|var)\s+t\b/
];

function usaTComoNome(codigo) {
  const limpo = semComentariosJs(codigo);
  return NOME_T.some(regex => regex.test(limpo));
}

teste('JS: t não é nome de parâmetro', () => {
  const ruins = ['x.map(t => t.a)', 'x.map((t) => 1)', 'x.map((a, t) => 1)', 'x.map(function (t) {})',
    'function nome(a, t) {}', 'function nome(t = 1) {}', 'const t = 1;', 'let t;', 'var t = 2;', 'for (const t of x) {}'];
  const bons = ['function t(chave, valores) {}', "t('a.b')", 'x.map(t)', 'x.map(tipo => tipo.a)',
    'const tipo = 1;', 'function nome(a, texto) {}', '(a, t2) => 1', 'obj.t => 1', '// const t = 1'];
  semProblemas([
    ...ruins.filter(codigo => !usaTComoNome(codigo)).map(codigo => `nao acusou: ${codigo}`),
    ...bons.filter(usaTComoNome).map(codigo => `acusou sem motivo: ${codigo}`),
    ...arquivosJs().filter(arquivo => usaTComoNome(lerArquivo(arquivo))).map(arquivo => `${arquivo}: parametro ou variavel t esconde a funcao t()`)
  ]);
});

teste('JS: nenhum texto com acento fora dos dicionários', () => {
  const arquivos = arquivosJs().filter(arquivo => !JS_COM_ACENTO.includes(arquivo));
  semProblemas(arquivos.flatMap(arquivo => verificarAcentosJs(lerArquivo(arquivo)).map(problema => `${arquivo}: ${problema}`)));
});

teste('ligação: scripts em ordem, js/ui.js traduz a página e todo selo de forma tem chave', () => {
  const problemas = [];
  for (const pagina of PAGINAS) {
    const tags = lerTags(lerArquivo(pagina).replace(/<!--[\s\S]*?-->/g, ''));
    const fimDoHead = tags.findIndex(tag => tag.fecha && tag.nome === 'head');
    const posicao = src => tags.findIndex(tag => tag.nome === 'script' && tag.atributos.src === src);
    const textos = posicao('js/textos.js'), i18n = posicao('js/i18n.js'), ui = posicao('js/ui.js');
    if (textos < 0 || i18n < textos || fimDoHead < i18n) problemas.push(`${pagina}: js/textos.js e depois js/i18n.js, dentro do <head>`);
    if (ui < 0 || ui < i18n) problemas.push(`${pagina}: js/ui.js depois de js/i18n.js`);
    tags.forEach(({ nome, atributos: { src } }, indice) => {
      if (nome === 'script' && src?.startsWith('js/pagina-') && indice < ui) problemas.push(`${pagina}: ${src} depois de js/ui.js`);
    });
  }

  const texto = { codigo: `
    const texto = { dataset: { i18n: 'menu.favoritos' }, textContent: 'antigo' };
    document.querySelectorAll = seletor => (seletor === '[data-i18n]' ? [texto] : []);` };
  const [lido, esperado] = ler(contexto('en', [texto, ...ARQUIVOS_UI]), "[texto.textContent, TEXTOS.en['menu.favoritos']]");
  if (lido !== esperado) problemas.push(`js/ui.js carregado em ingles: "${lido}" no lugar de "${esperado}"`);

  const pt = textosPt();
  const rotulos = [...semComentariosJs(lerArquivo('js/pagina-detalhes.js')).matchAll(/\brotulo:\s*(['"`])(.*?)\1/g)].map(achado => achado[2]);
  if (rotulos.length === 0) problemas.push('js/pagina-detalhes.js: nenhum rotulo de forma');
  for (const rotulo of rotulos) {
    if (!ehPropria(pt, `forma.${rotulo}`)) problemas.push(`js/pagina-detalhes.js: rotulo ${rotulo} sem a chave forma.${rotulo}`);
  }
  semProblemas(problemas);
});

teste('verificadores: cada um acusa o defeito que procura', () => {
  const fonte = (pt, en, es) => `const TEXTOS = {\n  'pt-BR': {\n${pt}\n  },\n  en: {\n${en}\n  },\n  es: {\n${es}\n  }\n};`;
  const acusa = (problemas, trecho) => assert.ok(
    problemas.some(problema => problema.includes(trecho)), `esperava "${trecho}" em ${JSON.stringify(problemas)}`);

  // TEXTOS
  assert.deepStrictEqual(verificarTextos(fonte("    'a.b': 'Oi {nome}'", "    'a.b': 'Hi {nome}'", "    'a.b': 'Hola {nome}'")), []);
  assert.deepStrictEqual(verificarTextos(
    "const TEXTOS = {\n  'pt-BR': { // referencia\n    'a.b': 'Oi', 'a.c': 'Tchau'\n  }, en: {\n    \"a.b\": 'Hi', 'a.c':\n      'Bye'\n  },\n  es: { 'a.b': 'Hola', /* 'a.b': 'velho', */ 'a.c': 'Adios' }\n};"), []);
  acusa(verificarTextos(fonte("    'a.b': 'Oi'", "    'a.b': 'Hi'", '')), 'es: falta a chave a.b');
  acusa(verificarTextos(fonte("    'a.b': 'Oi'", "    'a.b': 'Hi',\n    'a.c': 'Extra'", "    'a.b': 'Hola'")), 'en: chave a.c nao existe em pt-BR');
  acusa(verificarTextos(fonte("    'a.b': 'Oi'", "    'a.b': 'Hi'", "    'a.b': 'Hola',\n    'a.c': 'Extra'")), 'es: chave a.c nao existe em pt-BR');
  acusa(verificarTextos(fonte("    'a.b': 'Oi {nome}'", "    'a.b': 'Hi'", "    'a.b': 'Hola {nome}'")), 'en: marcadores de a.b');
  acusa(verificarTextos(fonte("    'a.b': 'Oi {nome}'", "    'a.b': 'Hi {name}'", "    'a.b': 'Hola {nome}'")), 'en: marcadores de a.b');
  acusa(verificarTextos(fonte("    'a.b': 'Oi {nome}'", "    'a.b': 'Hi {nome}'", "    'a.b': 'Hola {name}'")), 'es: marcadores de a.b');
  acusa(verificarTextos(fonte("    'a.b': 'Oi',\n    'a.b': 'Ola'", "    'a.b': 'Hi'", "    'a.b': 'Hola'")), 'chave a.b aparece 4 vez(es)');
  acusa(verificarTextos(fonte("    'a.b': 'Oi'", "    'a.b': 'Hi', \"a.b\": 'Hey'", "    'a.b': 'Hola'")), 'chave a.b aparece 4 vez(es)');
  acusa(verificarTextos(fonte("    'a.b': 'Oi'", "    'a.b': 'Hi'", "    'a.b': 'Hola',\n    'a.b': 'Buenas'")), 'chave a.b aparece 4 vez(es)');
  acusa(verificarTextos(fonte("    'a.b': ''", "    'a.b': 'Hi'", "    'a.b': 'Hola'")), 'pt-BR: texto vazio em a.b');
  acusa(verificarTextos(fonte("    'a.b': 'Oi'", "    'a.b': ''", "    'a.b': 'Hola'")), 'en: texto vazio em a.b');
  acusa(verificarTextos(fonte("    'a.b': 'Oi'", "    'a.b': 'Hi'", "    'a.b': '  '")), 'es: texto vazio em a.b');

  // HTML: chaves e texto pt-BR
  const pt = { 'a.titulo': 'Título', 'a.dica': 'Dica ★', 'a.longo': 'Uma frase em duas linhas' };
  assert.deepStrictEqual(verificarHtml('<h2 data-i18n="a.titulo">\n  Título\n</h2><a title="Dica &#9733;" data-i18n-title="a.dica">x</a>', pt), []);
  assert.deepStrictEqual(verificarHtml('<p data-i18n="a.longo">\n  Uma frase em\n  duas linhas\n</p><input placeholder="Dica &#x2605;" data-i18n-placeholder="a.dica"><nav aria-label="Título" data-i18n-aria-label="a.titulo"></nav><meta name="description" content="Título" data-i18n-content="a.titulo">', pt), []);
  acusa(verificarHtml('<h2 data-i18n="a.nada">Título</h2>', pt), 'a.nada": chave nao existe');
  acusa(verificarHtml('<h2 data-i18n="a.titulo">Titulo</h2>', pt), 'HTML "Titulo"');
  acusa(verificarHtml('<h2 data-i18n="a.titulo">Título <b>x</b></h2>', pt), 'tem tag dentro');
  acusa(verificarHtml('<h2 data-i18n="a.titulo">Título</p>', pt), 'tem tag dentro');
  for (const atributo of ['title', 'aria-label', 'placeholder', 'content']) {
    acusa(verificarHtml(`<a ${atributo}="Outra" data-i18n-${atributo}="a.dica">x</a>`, pt), `${atributo} "Outra"`);
    acusa(verificarHtml(`<a ${atributo}="Dica ★" data-i18n-${atributo}="a.nada">x</a>`, pt), `data-i18n-${atributo}="a.nada": chave nao existe`);
    acusa(verificarHtml(`<a data-i18n-${atributo}="a.dica">x</a>`, pt), `data-i18n-${atributo}="a.dica"`);
  }

  // HTML: pagina completa
  assert.deepStrictEqual(verificarPaginaCompleta('<!DOCTYPE html><!-- nota --><p data-i18n="a.titulo">Título</p><span>OptimusDex</span><script>const s = "solto";</script><a title="x" data-i18n-title="a.dica"></a><meta name="description" content="Título" data-i18n-content="a.titulo"><meta charset="utf-8">'), []);
  acusa(verificarPaginaCompleta('<p>Texto solto</p>'), 'texto sem chave: "Texto solto"');
  for (const atributo of ['title', 'aria-label', 'placeholder']) {
    acusa(verificarPaginaCompleta(`<a ${atributo}="Dica"></a>`), `sem data-i18n-${atributo}`);
  }
  acusa(verificarPaginaCompleta('<meta name="description" content="Sobre o projeto">'), '<meta name="description"> sem data-i18n-content');
  acusa(verificarPaginaCompleta('<a title="Dica" data-i18n-title="a.dica">Texto solto</a>'), 'texto sem chave: "Texto solto"');
  acusa(verificarPaginaCompleta('<p>(1/6)</p>'), 'texto sem chave: "(1/6)"');
  acusa(verificarPaginaCompleta('<p>Dex e mais</p>'), 'texto sem chave: "Dex e mais"');
  acusa(verificarPaginaCompleta('<p data-i18n="a.titulo">Título</p> sobra'), 'texto sem chave: "sobra"');

  // JS: chaves de t()
  assert.deepStrictEqual(verificarChavesJs("t('a.titulo'); t('a.' + nome); t(ligado ? 'a.titulo' : 'a.dica'); t('a.' + x + '.fim');\n// antes: t('a.antiga')\n/* exemplo: t('a.exemplo') */", pt), []);
  acusa(verificarChavesJs("t('a.nada')", pt), "t('a.nada')");
  acusa(verificarChavesJs("t('b.' + nome)", pt), "t('b.')");
  acusa(verificarChavesJs("t(\n  'a.nada'\n)", pt), "t('a.nada')");
  acusa(verificarChavesJs("t(ligado ? 'a.titulo' : 'a.nada')", pt), "t('a.nada')");
  acusa(verificarChavesJs('t(`a.titulo`)', pt), 'a chave vai em aspas simples');
  acusa(verificarChavesJs('t("a.titulo")', pt), 'a chave vai em aspas simples');
  acusa(verificarChavesJs('t(\n  "a.titulo")', pt), 'a chave vai em aspas simples');

  // JS: acento fora dos dicionarios
  assert.deepStrictEqual(verificarAcentosJs("/* Título */\n// Título\nconst a = t('a.titulo'); // Título\nconst b = 'https://x'; const c = \"d'água\";\nconst d = '×'; const e = `÷`;"), []);
  assert.deepStrictEqual(verificarAcentosJs("/* diz 'Título' */\n// diz 'Título'\nconst a = t('a.titulo'); // diz `Título`\nconst b = \"d'água\" + 'x';"), []);
  acusa(verificarAcentosJs("const a = 'Título';"), "'Título'");
  acusa(verificarAcentosJs('const a = `Carregando…`;'), 'Carregando…');
  acusa(verificarAcentosJs("const b = 'https://x'; const c = 'Título';"), "'Título'");
  assert.strictEqual(verificarAcentosJs("const a = 'Título'; const b = 'Próxima';").length, 2);

  // Os testes dos arquivos reais falham quando a lista tem problema.
  assert.throws(() => semProblemas(['defeito']), /defeito/);
});

/* ---------- Execucao ---------- */

(async () => {
  let falhas = 0;
  let emCurso = null;
  // Promessa que nunca resolve esvazia o laco de eventos e o node sai: sem isto sairia com 0.
  process.exitCode = 1;
  process.on('exit', () => {
    if (emCurso !== null) console.log(`FALHOU - ${emCurso}\n  o teste nao terminou (promessa pendente); os seguintes nao rodaram`);
  });
  for (const { nome, fn } of TESTES) {
    emCurso = nome;
    try {
      await fn();
      console.log(`ok - ${nome}`);
    } catch (erro) {
      falhas += 1;
      console.log(`FALHOU - ${nome}\n  ${String(erro?.message ?? erro).replace(/\n/g, '\n  ')}`);
    }
  }
  emCurso = null;
  process.exitCode = falhas ? 1 : 0;
})();
