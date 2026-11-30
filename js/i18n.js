/* ==========================================================================
   Idioma do site: pt-BR (padrao), en e es.
   Os textos moram em js/textos.js. Aqui fica a escolha do idioma, a funcao
   t() que busca o texto, a traducao do HTML e as unidades de peso e altura.
   A escolha fica no localStorage; trocar de idioma recarrega a pagina.
   ========================================================================== */

const CHAVE_IDIOMA = 'optimusdex:idioma';
const CHAVE_FOCO_IDIOMA = 'optimusdex:foco-idioma';
const IDIOMA_PADRAO = 'pt-BR';
const IDIOMAS = {
  // api: codigos de idioma da PokeAPI, que escreve o portugues do Brasil em minusculas (pt-br).
  'pt-BR': { nome: 'Português', regiao: 'pt-BR', api: ['pt-br', 'pt'], tradutor: 'pt-BR', sistema: 'metrico' },
  'en':    { nome: 'English',   regiao: 'en-US', api: ['en'],          tradutor: null,    sistema: 'eua' },
  'es':    { nome: 'Español',   regiao: 'es',    api: ['es'],          tradutor: 'es',    sistema: 'metrico' }
};

/* 'constructor', 'toString' e '__proto__' existem em todo objeto e nao sao
   idioma nem texto: so conta chave propria. hasOwnProperty.call e nao
   Object.hasOwn para o site seguir funcionando nos navegadores de hoje
   (Object.hasOwn so existe a partir do Chrome 93 e do Safari 15.4). */
function ehChavePropria(objeto, chave) {
  return Object.prototype.hasOwnProperty.call(objeto, chave);
}

function lerIdiomaSalvo() {
  try {
    const salvo = localStorage.getItem(CHAVE_IDIOMA);
    return ehChavePropria(IDIOMAS, salvo) ? salvo : IDIOMA_PADRAO;
  } catch (erro) {
    // Navegador bloqueando o armazenamento. Fica o portugues.
    return IDIOMA_PADRAO;
  }
}

const idiomaAtual = lerIdiomaSalvo();

document.documentElement.lang = idiomaAtual;

/* O <title> vem antes deste script no <head>, entao ja existe aqui. Traduzido
   agora, a aba nao mostra o titulo em portugues ate o js/ui.js rodar. Titulo
   sem data-i18n (o do index.html, "OptimusDex") fica como esta. */
const tituloComChave = document.querySelector('title[data-i18n]');
if (tituloComChave) document.title = t(tituloComChave.dataset.i18n);

/* Pagina restaurada do cache de voltar/avancar nao roda os scripts de novo:
   volta no idioma de antes mesmo que outra pagina tenha trocado o idioma.
   O js/ui.js ja trata essa mesma volta para o menu. Com o armazenamento
   bloqueado os dois lados dao pt-BR, entao nao entra em laco. */
window.addEventListener('pageshow', evento => {
  if (evento.persisted && lerIdiomaSalvo() !== idiomaAtual) window.location.reload();
});

/* O HTML vem em portugues. Fora do pt-BR, o CSS esconde o <body> enquanto a
   classe existir, para o texto em portugues nao piscar antes da traducao.
   Se o script rodar depois da leitura do HTML, o DOMContentLoaded ja passou e
   ninguem tiraria a classe; ai nao ha mais nada a esconder. */
if (idiomaAtual !== IDIOMA_PADRAO && document.readyState === 'loading') {
  document.documentElement.classList.add('traduzindo');
  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.classList.remove('traduzindo');
  });
}

/* Busca no idioma atual, depois em pt-BR, e por fim devolve a propria chave,
   que pelo menos mostra o que falta. O substituto e funcao para que '$&' e
   parecidos no valor nao virem padrao do replace. */
function t(chave, valores) {
  let texto = chave;
  if (ehChavePropria(TEXTOS[idiomaAtual], chave)) texto = TEXTOS[idiomaAtual][chave];
  else if (ehChavePropria(TEXTOS[IDIOMA_PADRAO], chave)) texto = TEXTOS[IDIOMA_PADRAO][chave];
  const dados = valores ?? {};
  return String(texto).replace(/\{(\w+)\}/g, (marcador, nome) => (
    ehChavePropria(dados, nome) ? String(dados[nome]) : marcador
  ));
}

function temTexto(chave) {
  return ehChavePropria(TEXTOS[IDIOMA_PADRAO], chave);
}

/* Troca o texto do HTML pelo do idioma atual. Roda tambem em pt-BR: o caminho
   de codigo e um so. */
function aplicarTraducoes() {
  for (const elemento of document.querySelectorAll('[data-i18n]')) {
    elemento.textContent = t(elemento.dataset.i18n);
  }
  for (const atributo of ['title', 'aria-label', 'placeholder', 'content']) {
    for (const elemento of document.querySelectorAll(`[data-i18n-${atributo}]`)) {
      elemento.setAttribute(atributo, t(elemento.getAttribute(`data-i18n-${atributo}`)));
    }
  }
}

/* Seletor no menu, antes do botao de fundo que fecha o menu. */
function criarSeletorIdioma() {
  const menu = document.getElementById('menu');
  if (!menu) return null;

  const seletor = document.createElement('select');
  seletor.id = 'seletor-idioma';
  seletor.className = 'seletor-idioma';
  seletor.setAttribute('autocomplete', 'off');
  // O CSS escolhe a bandeira do botao por este lang. So o do <html> nao basta:
  // o tradutor do navegador pode troca-lo.
  seletor.setAttribute('lang', idiomaAtual);
  seletor.setAttribute('aria-label', t('idioma.rotulo'));
  // Trocar recarrega a pagina: o aviso antes da troca e o que pede a WCAG 3.2.2.
  seletor.setAttribute('title', t('idioma.aviso'));

  for (const [codigo, idioma] of Object.entries(IDIOMAS)) {
    const opcao = document.createElement('option');
    opcao.value = codigo;
    opcao.setAttribute('lang', codigo);
    opcao.textContent = idioma.nome;
    opcao.selected = codigo === idiomaAtual;
    seletor.appendChild(opcao);
  }

  seletor.addEventListener('change', () => trocarIdioma(seletor.value));
  menu.insertBefore(seletor, menu.querySelector('.menu-fundo'));
  devolverFocoAoSeletor(seletor);
  return seletor;
}

/* A recarga da troca de idioma tira o foco do seletor, e quem usa o teclado
   recomecaria do topo da pagina. trocarIdioma() deixa uma marca; a pagina que
   abre em seguida le a marca, apaga e devolve o foco. So no DOMContentLoaded:
   em en e es o <body> fica escondido ate la (classe traduzindo), e elemento
   escondido nao recebe foco. O ouvinte que tira a classe foi registrado antes,
   entao roda antes deste. */
function devolverFocoAoSeletor(seletor) {
  try {
    if (!sessionStorage.getItem(CHAVE_FOCO_IDIOMA)) return;
    sessionStorage.removeItem(CHAVE_FOCO_IDIOMA);
  } catch (erro) {
    // Navegador bloqueando o armazenamento. O foco fica no topo da pagina.
    return;
  }
  document.addEventListener('DOMContentLoaded', () => {
    // O transition: all que o CSS da ao <select> atrasa ate o visibility: se a
    // pagina ja foi pintada, ele ainda esta escondido quando a classe sai.
    seletor.style.transition = 'none';
    seletor.focus({ preventScroll: true });
    seletor.style.transition = '';
  });
}

function trocarIdioma(codigo) {
  try {
    localStorage.setItem(CHAVE_IDIOMA, codigo);
    sessionStorage.setItem(CHAVE_FOCO_IDIOMA, '1');
  } catch (erro) {
    // ponytail: sem localStorage o idioma nao troca; a pagina so recarrega no mesmo idioma.
    // Sem sessionStorage o idioma troca; so o foco nao volta ao seletor.
  }
  window.location.reload();
}

function formatarNumero(valor) {
  return new Intl.NumberFormat(IDIOMAS[idiomaAtual].regiao, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(valor);
}

/* A PokeAPI manda em kg e metros. Unidades dos Estados Unidos so em en.
   As duas recebem numero finito: quem chama mantem o seu Number.isFinite. */
function formatarPeso(kg) {
  if (IDIOMAS[idiomaAtual].sistema === 'eua') return `${formatarNumero(kg * 2.20462)} lbs`;
  return `${formatarNumero(kg)} kg`;
}

/* Em en a altura sai em pes e polegadas, no formato dos jogos: 1'04". */
function formatarAltura(metros) {
  if (IDIOMAS[idiomaAtual].sistema === 'eua') {
    const polegadas = Math.round(metros * 39.3701);
    return `${Math.floor(polegadas / 12)}'${String(polegadas % 12).padStart(2, '0')}"`;
  }
  return `${formatarNumero(metros)} m`;
}
