# PokéLista — Projeto 01

Front-end em HTML + JavaScript puro (sem framework, sem build, sem dependência) que consome a
[PokéAPI](https://pokeapi.co/) para listar, buscar, detalhar e favoritar Pokémons.

**Integrantes:** Cauê Vergopolan Hanzen · Andre Luis Castelhano · Carlos Henrique da Silva Menger Neto · Pedro Pimentel Perdomo · Guilherme da Cunha Bonetto

---

## 1. Como rodar

O projeto é estático, mas **não abra pelo `file://`** — o navegador bloqueia requisições de rede
vindas de arquivo local. Suba um servidor simples na pasta do projeto:

```bash
# Python (já vem instalado na maioria das máquinas)
python3 -m http.server 8000

# ou Node
npx serve .
```

Depois abra `http://localhost:8000`.

Requer internet (RNF006), exceto a tela de favoritos, que funciona offline.

### Publicação

O site publicado fica em <https://grupo-optimus.github.io/Pokedex_Web_Pokemon_Browsing/>. A cada
push no `main`, o Action [publicar.yml](.github/workflows/publicar.yml) publica o projeto no
GitHub Pages.

O GitHub Pages manda o navegador guardar cada arquivo por 10 minutos. Logo depois de uma
publicação, uma página nova podia rodar com um script antigo guardado e quebrar, com erros como
`tiposDoPokemon is not defined`. Por isso, antes de publicar, o Action põe a versão (o começo do
código do commit) no endereço de cada script e CSS: `js/ui.js` vira `js/ui.js?v=1a2b3c4d`. Assim
o navegador não usa um script antigo que guardou. Nos arquivos do repositório, nada muda.

- As páginas ficam na raiz do projeto, com os endereços em aspas duplas e sem espaço perto do
  `=`: `src="js/arquivo.js"` e `href="css/arquivo.css"`. Com aspas simples, sem aspas ou com
  espaço, o Action para com erro e não publica. Em cada PR ele faz a mesma conferência.
- Quem abriu o site pouco antes ainda pode ver a página antiga por uns 10 minutos. Se algo
  quebrar nesse tempo, recarregue a página (F5). Se continuar, use Ctrl+F5 ou espere alguns
  minutos.
- No GitHub, em *Settings → Pages*, a fonte (*Source*) precisa ser **GitHub Actions**.

---

## 2. Estrutura dos arquivos

```
.
├── .github/workflows/
│   └── publicar.yml        Action que publica o site no GitHub Pages
├── index.html              Tela 1 — lista + busca
├── detalhes.html           Tela 2 — detalhes de um Pokémon
├── favoritos.html          Tela 3 — favoritos salvos
├── comparar.html           Tela 4 — comparação de até 6 Pokémon
├── sobre-projeto.html      Tela 5 — sobre o projeto
├── css/
│   └── style.css           Tema visual (FireRed/LeafGreen em modo escuro)
├── img/
│   ├── logo.svg
│   └── pokeicon.png        Ícone da aba e da marca no cabeçalho e no rodapé
├── js/
│   ├── textos.js           Textos da interface nos três idiomas (TEXTOS)
│   ├── i18n.js             Idioma atual, t(), tradução do HTML, seletor, peso e altura
│   ├── traducoes.js        Dicionários de dados por idioma (tipo, atributo, habilidade, item),
│   │                       frase de evolução, tradutor externo e normalização de texto
│   ├── dados-filtro.js     Tabelas fixas do filtro (regiões, categorias, lendários)
│   ├── api.js              ÚNICA camada que fala com a PokéAPI
│   ├── favoritos.js        Persistência local (localStorage)
│   ├── comparacao.js       Seleção da comparação (sessionStorage, máximo 6)
│   ├── ui.js               Pedaços de tela reutilizados (card, formatação, menu)
│   ├── pagina-lista.js     Controlador da tela 1
│   ├── pagina-detalhes.js  Controlador da tela 2
│   ├── pagina-favoritos.js Controlador da tela 3
│   └── pagina-comparacao.js Controlador da tela 4
└── testes/
    └── i18n.test.js        Testes da internacionalização (Node, sem dependência)
```

A regra de organização é simples: **nenhuma tela chama a rede diretamente.** Toda chamada à
PokéAPI passa por [js/api.js](js/api.js). Se a PokéAPI mudar de endereço ou de formato amanhã,
só esse arquivo precisa mudar. A única outra chamada, ao tradutor, é a de `traduzirTexto()`, em
[js/traducoes.js](js/traducoes.js).

---

## 3. O que é uma API?

**API** = *Application Programming Interface* (Interface de Programação de Aplicações).

É um **contrato**: um jeito combinado de um programa pedir dados ou ações para outro programa,
sem precisar saber como o outro funciona por dentro.

Analogia: um restaurante. Você (o front-end) não entra na cozinha. Você fala com o garçom pelo
cardápio (a API), pede "prato 27", e recebe o prato pronto. Como a cozinha preparou, com qual
fogão, com qual banco de dados — não é problema seu. O cardápio é o contrato.

### API Web / REST

A PokéAPI é uma **API REST sobre HTTP**. Isso significa que:

- Cada informação tem um **endereço (URL)**, chamado de *endpoint*.
  Ex.: `https://pokeapi.co/api/v2/pokemon/25` é o "endereço do Pikachu".
- Você faz um **pedido (request)** com um **método HTTP**:
  - `GET` — buscar dados (é o único que usamos aqui)
  - `POST` — criar, `PUT`/`PATCH` — atualizar, `DELETE` — apagar
- O servidor devolve uma **resposta (response)** com:
  - um **status code** (número que diz o que aconteceu)
  - um **corpo (body)**, quase sempre em **JSON**

### Status codes que importam para nós

| Faixa | Significado | Exemplo |
|---|---|---|
| `2xx` | Deu certo | `200 OK` |
| `4xx` | Erro **de quem pediu** | `404 Not Found` — Pokémon não existe |
| `5xx` | Erro **do servidor** | `500`, `503` — PokéAPI fora do ar |

### O que é JSON

**JSON** (*JavaScript Object Notation*) é o formato de texto em que os dados trafegam.
A resposta de `GET /pokemon/25` chega mais ou menos assim (bem resumida):

```json
{
  "id": 25,
  "name": "pikachu",
  "types": [ { "type": { "name": "electric" } } ],
  "abilities": [ { "ability": { "name": "static" } } ],
  "stats": [ { "base_stat": 35, "stat": { "name": "hp" } } ],
  "sprites": { "other": { "official-artwork": { "front_default": "https://..." } } }
}
```

É **texto**. O `response.json()` converte esse texto em objeto JavaScript de verdade,
que aí sim pode ser lido com `dados.name`, `dados.stats[0].base_stat` etc.

---

## 4. Como funciona a integração no navegador

### `fetch` + `async/await`

Pedido de rede é **lento** (dezenas ou centenas de milissegundos). Se o JavaScript ficasse
parado esperando, a página congelaria. Por isso a chamada é **assíncrona**: ela devolve na hora
uma *Promise* ("promessa de que o valor chega depois"), e a página continua funcionando.

O `async/await` é o açúcar sintático que deixa código assíncrono com cara de código normal:

```js
async function pedirJSON(url) {
  const resposta = await fetch(url);   // espera aqui, sem travar a página
  return resposta.json();              // converte o texto JSON em objeto
}
```

- `async` marca a função como assíncrona (ela sempre devolve uma Promise).
- `await` pausa **só aquela função** até a Promise resolver.

### Tratamento de erro — os dois tipos

Ponto que costuma confundir: **`fetch` só rejeita se o pedido nem saiu** (sem internet, DNS
quebrado, servidor mudo). Se o servidor responde `404` ou `500`, o `fetch` considera **sucesso** —
ele conseguiu falar com o servidor, a resposta é que foi ruim. Por isso são duas verificações:

```js
let resposta;
try {
  resposta = await fetch(url);
} catch (erro) {
  // 1) nem chegou a sair: falha de rede
  throw new Error(t('erro.rede'));
}

// 2) saiu e voltou, mas voltou ruim
if (resposta.status === 404) {
  const erro = new Error(t('erro.nao-encontrado'));
  erro.naoEncontrado = true;   // marca: quem chama reconhece o 404 sem comparar o texto
  throw erro;
}
if (!resposta.ok) throw new Error(t('erro.api', { status: resposta.status }));
```

As mensagens vêm de `t()`, no idioma do site (seção 7). Esse erro sobe até o controlador da tela,
que mostra a mensagem e o botão "Tentar novamente" (**RF007**). O 404 na busca é um caso à parte:
a marca `naoEncontrado` o separa dos outros (seção 9).

### CORS

Por segurança, o navegador só deixa uma página buscar dados de outro domínio se o servidor
autorizar, via cabeçalho `Access-Control-Allow-Origin`. A PokéAPI é pública e libera para todo
mundo, então funciona direto. É por isso, também, que abrir com `file://` não funciona: a origem
`null` não é aceita.

### Chave de API

A PokéAPI **não exige chave nem cadastro** — por isso não há segredo nenhum neste projeto.
Vale registrar a regra geral: **chave de API nunca vai em front-end**, porque todo o código-fonte
é visível para o usuário. Quando uma API exige chave, o pedido tem que sair de um back-end seu.

### Uso justo (fair use)

A PokéAPI pede que os dados sejam cacheados e que não se faça carga desnecessária. Nosso cache
(seção 6) atende a isso.

---

## 5. Os endpoints usados

Base: `https://pokeapi.co/api/v2`

| # | Endpoint | Para quê | Requisito |
|---|---|---|---|
| 1 | `GET /pokemon?limit=20&offset=N` | Uma página da lista | RF001 |
| 2 | `GET /pokemon/{id-ou-nome}` | Dados completos de um Pokémon | RF001, RF002, RF003 |
| 3 | `GET /pokemon?limit=100000&offset=0` | Índice com todos os nomes, para busca parcial | RF002 |
| 4 | `GET /pokemon-species/{id-ou-nome}` | Em qual cadeia de evolução o Pokémon está | Linha evolutiva |
| 5 | `GET /evolution-chain/{id}` | A cadeia inteira (o endereço vem do endpoint 4) | Linha evolutiva |
| 6 | `GET /type/{nome}` | Todo mundo de um tipo | Filtro |
| 7 | `GET /generation/{n}` | Todo mundo de uma região | Filtro |
| 8 | `GET /move/{nome}` | Tipo, poder e textos de um golpe (o endereço, com o número do golpe, vem do endpoint 2) | Golpes |

O tradutor é outro serviço, fora da PokéAPI: o **MyMemory**
(`GET https://api.mymemory.translated.net/get`), chamado por `traduzirTexto()`, em
[js/traducoes.js](js/traducoes.js), só para traduzir texto que a PokéAPI não tem no idioma da
página (seção 7).

### O detalhe importante: a lista vem "magra"

O endpoint 1 devolve **apenas nome e URL** de cada Pokémon:

```json
{ "count": 1302, "results": [ { "name": "bulbasaur", "url": "https://.../pokemon/1/" } ] }
```

Não vem imagem nem tipo — e o RF001 exige os dois no card. Então, para montar uma página,
são necessários **1 pedido da lista + 20 pedidos de detalhe**. Isso se chama **problema N+1**.

A solução aqui é disparar os 20 **em paralelo**, não um esperando o outro:

```js
const itens = await Promise.all(
  lista.results.map(entrada => obterPokemon(entrada.name))
);
```

`Promise.all` dispara todos de uma vez e só resolve quando o último chega. Em série, 20 pedidos
de ~100 ms levariam ~2 s; em paralelo, levam pouco mais que o mais lento deles. É o que sustenta
o **RNF003** (resultado em até 2 s).

---

## 6. Cache — pedir o mínimo possível

Dois caches em [js/api.js](js/api.js):

| Cache | O que guarda | Por quê |
|---|---|---|
| `cacheDetalhes` (`Map`) | Cada Pokémon já buscado, indexado por nome **e** por número | Voltar da tela de detalhes para a lista não refaz 20 pedidos |
| `cacheIndice` | A lista completa de nomes | É uma resposta grande; buscar duas vezes seria desperdício |

```js
async function obterPokemon(idOuNome) {
  const chave = normalizarTexto(idOuNome);
  if (cacheDetalhes.has(chave)) return cacheDetalhes.get(chave);   // já tenho, não peço
  const dados = await pedirJSON(BASE_URL + '/pokemon/' + chave);
  const pokemon = paraModelo(dados);
  cacheDetalhes.set(chave, pokemon);
  cacheDetalhes.set(String(pokemon.id), pokemon);
  return pokemon;
}
```

O cache vive na memória da aba: recarregar a página o zera. Os **favoritos**, esses sim, são
persistentes (seção 8).

---

## 7. Normalização — traduzindo a API para a nossa aplicação

A resposta da PokéAPI é enorme e aninhada (`stats[0].stat.name`, `types[1].type.name`...).
Deixar isso vazar para dentro das telas é ruim: qualquer mudança na API quebraria tudo.

Por isso existe `paraModelo()`, que converte o dado bruto num objeto simples **e já traduzido**:

```js
{
  id: 25,
  nome: 'Pikachu',
  imagem: 'https://...png',
  tiposIngles: ['electric'],
  tipos: ['Elétrico'],
  habilidades: ['Estática', 'Para-raios'],
  atributos: [ { nome: 'HP', valor: 35 }, ... ]
}
```

O exemplo é um resumo: o objeto tem mais campos (peso, altura, imagem shiny e outros). Esse é o
**único formato** de Pokémon que [js/api.js](js/api.js) entrega às telas. Esse padrão tem nome:
*Adapter* / *Anti-Corruption Layer*.

Os tipos aparecem em dois campos. `tiposIngles` guarda as chaves da API: é com elas que as telas
desenham o tipo (a cor e o texto, por `tiposDoPokemon()`) e que o site calcula fraquezas e
resistências. `tipos` é só um rótulo legado, escrito no idioma em que o objeto foi montado:
nenhuma tela desta versão lê o valor que `paraModelo()` grava ali. O campo fica porque o código
de antes dos três idiomas lê o `tipos` dos favoritos salvos e quebraria sem ele.

### Tradução e idiomas (RNF005)

O site funciona em três idiomas: **português do Brasil** (padrão), **inglês** e **espanhol**.
O visitante escolhe num seletor no topo de todas as páginas (dentro do menu lateral em tela
estreita), com a bandeira do Brasil, dos Estados Unidos ou da Espanha, desenhada em pixel no CSS.
De 801 a 949 px de largura, o botão mostra só a bandeira. A escolha fica no `localStorage`, na
chave `optimusdex:idioma`, e vale para todas as páginas e para as próximas visitas. Trocar o idioma
salva a escolha e recarrega a página: o
estado da lista (busca, filtros aplicados, página) mora na URL e não se perde; o que está só na
tela se perde (seção 11). A primeira visita abre sempre em português; valor salvo inválido também
cai em português.

Como funciona, em [js/i18n.js](js/i18n.js):

- `idiomaAtual` é lido uma vez, no carregamento, e ajusta o `<html lang>`. Logo em seguida o
  `<title>` da página, quando tem `data-i18n`, já é traduzido, para a aba não mostrar o título
  em português enquanto a página carrega.
- Fora do português, a classe `traduzindo` no `<html>` esconde o `<body>` até o
  `DOMContentLoaded`, para o texto em português do HTML não piscar antes da tradução.
- `t('chave', { nome: valor })` devolve o texto da chave no idioma atual e preenche os
  marcadores `{nome}`. Sem o texto no idioma atual, usa o de português; sem nenhum, mostra a
  própria chave.
- O HTML continua escrito em português (é o que aparece se o JavaScript falhar) e marca cada
  texto fixo com `data-i18n="chave"`; atributos usam `data-i18n-title`, `data-i18n-aria-label`,
  `data-i18n-placeholder` e `data-i18n-content`. `aplicarTraducoes()` troca esses textos por
  `textContent` e `setAttribute`, nunca `innerHTML`. Quem a chama é [js/ui.js](js/ui.js): é a
  primeira função que o arquivo chama (a chamada fica depois das definições de função, perto do
  fim do arquivo), seguida de `criarSeletorIdioma()`.
- Por isso a ordem dos scripts importa. `js/textos.js` e `js/i18n.js` vêm no `<head>`, depois do
  `<title>` e da folha de estilo e antes do `<body>`: assim a classe `traduzindo` entra antes de
  o corpo aparecer. Os outros scripts que a página usa (por exemplo `js/traducoes.js` e
  `js/api.js`, depois `js/ui.js` e por último o controlador da tela, se ela tiver um) vêm no fim
  do `<body>`, com o HTML já montado; `js/ui.js` roda antes do controlador, então nenhum
  controlador encontra texto ainda não traduzido. Uma página nova segue a mesma ordem.
- Página que volta do cache de voltar/avançar do navegador recarrega se o idioma salvo mudou
  enquanto ela estava fora da tela.
- Em inglês, peso e altura saem no sistema dos Estados Unidos (`13.2 lbs`, `1'04"`); em
  português e espanhol, em quilogramas e metros (`6,0 kg`, `0,4 m`). Números usam a região do
  idioma (`Intl.NumberFormat`).

#### De onde vem cada texto

| Texto | Português | Inglês | Espanhol |
|---|---|---|---|
| Interface (menus, botões, mensagens, títulos, `alert`) | `TEXTOS['pt-BR']` em [js/textos.js](js/textos.js) | `TEXTOS.en` | `TEXTOS.es` |
| Tipo (20) | `TIPOS` em [js/traducoes.js](js/traducoes.js) | a chave da API formatada (`fire` → `Fire`) | `TIPOS`, nomes oficiais lidos da PokéAPI |
| Atributo (6) | `ATRIBUTOS` | `ATRIBUTOS` | `ATRIBUTOS`, lidos da PokéAPI |
| Habilidade | `HABILIDADES`, só as mais comuns; o resto sai com o nome em inglês formatado | nome em inglês formatado; `HABILIDADES` só guarda os nomes oficiais que a formatação não acerta | `HABILIDADES`, lidos da PokéAPI |
| Item de evolução (46) | `ITENS` | `ITENS`, lidos da PokéAPI | `ITENS`, lidos da PokéAPI |
| Frase de evolução | modelos `evolucao.*` em `TEXTOS` | idem | idem |
| História da Pokédex | PokéAPI em português se existir; senão inglês + tradutor | PokéAPI | PokéAPI; sem entrada em espanhol, inglês + tradutor |
| Nome do golpe | PokéAPI em português se existir; senão inglês | PokéAPI | PokéAPI; sem entrada, inglês |
| Descrição do golpe | PokéAPI em português se existir; senão inglês + tradutor | PokéAPI | PokéAPI; sem entrada, inglês + tradutor |
| Efeito de batalha do golpe | inglês + tradutor | PokéAPI | inglês + tradutor |
| Método de aprendizagem, categoria do golpe, selo de forma, categoria do filtro | `TEXTOS` | `TEXTOS` | `TEXTOS` |
| Nome do Pokémon; local e golpe citados na frase de evolução | nome da API formatado | idem | idem |

"Tradutor" é o MyMemory (`traduzirTexto()` em [js/traducoes.js](js/traducoes.js)). Os dados do
Pokémon continuam vindo só da PokéAPI; o tradutor só traduz texto. Se o tradutor falhar ou
estiver sem cota, a descrição e o efeito do golpe aparecem em inglês, seguidos do aviso
"(texto original em inglês; tradução indisponível)" no idioma da página; a história não mostra
o inglês: aparece a mensagem de erro dela ("Não foi possível carregar a história deste
Pokémon."). Os dicionários "lidos da
PokéAPI" vêm do campo `names` de `/type`, `/stat`, `/ability` e `/item`, e cada um tem um
comentário com a origem e a data da leitura.

A cor da plaquinha de tipo não depende do idioma: o `data-tipo` leva a chave da API (`fire`) e o
CSS escolhe a cor por ela. Favoritos salvos antes desta mudança, só com o rótulo em português,
voltam para a chave por `tiposDoPokemon()`.

#### Como acrescentar um texto

1. Escolha uma chave em português, minúscula, com as áreas separadas por ponto e as palavras por
   hífen (`detalhes.historia.titulo`, `evolucao.usar-item`). Confira em
   [js/textos.js](js/textos.js) se ela já existe.
2. Acrescente a chave nos **três** blocos de [js/textos.js](js/textos.js) (`'pt-BR'`, `en`, `es`),
   na mesma posição, uma por linha, com os mesmos marcadores `{nome}`.
3. No HTML, marque o elemento: `<span data-i18n="minha.chave">Texto em português</span>`. O texto
   escrito no HTML tem de ser igual ao de `pt-BR`. Um elemento com `data-i18n` contém só texto;
   se dividir o elemento com outra tag, o texto ganha um `<span>` próprio.
4. No JavaScript, use `t('minha.chave')`, com a chave em aspas simples. Para chaves montadas com
   dado da API, só um prefixo terminado em ponto: `t('golpe.metodo.' + nome)`, conferido antes
   com `temTexto()`.
5. Rode `node testes/i18n.test.js`.

#### Como acrescentar um idioma

O exemplo usa o francês (`fr`). Os passos 1 e 2 vão juntos: com o idioma em `IDIOMAS` e sem o
bloco em `TEXTOS`, `t()` quebra.

1. Em [js/i18n.js](js/i18n.js), a última entrada de `IDIOMAS` é a do `es`, sem vírgula no fim.
   Ponha a vírgula e acrescente a linha nova depois dela:

   ```js
   'fr': { nome: 'Français', regiao: 'fr-FR', api: ['fr'], tradutor: 'fr', sistema: 'metrico' }
   ```

   - `nome`: o nome do idioma no próprio idioma, como aparece no seletor. O seletor é montado a
     partir desta lista.
   - `regiao`: a região do `Intl`, que escolhe vírgula ou ponto nos números.
   - `api`: os códigos de idioma da PokéAPI (campo `language.name` das entradas).
   - `tradutor`: o código de idioma do MyMemory para onde vai o texto em inglês. É usado quando a
     PokéAPI não tem a história ou o texto do golpe no idioma, e sempre no efeito de batalha, que
     só existe em inglês. Por isso só o inglês pode ter `null`.
   - `sistema`: `'metrico'` (kg e m) ou `'eua'` (libras, pés e polegadas).
2. Em [js/textos.js](js/textos.js), o bloco `es` também é o último: ponha uma vírgula depois do `}`
   que o fecha e, em seguida, acrescente um bloco `fr: { … }` com **todas** as chaves de `pt-BR`, na
   mesma ordem, uma por linha, em aspas simples e com os mesmos marcadores `{nome}`. O jeito mais
   seguro é copiar o bloco `es` e traduzir só os textos.
3. Em [js/traducoes.js](js/traducoes.js), acrescente `fr` em `TIPOS`, `ATRIBUTOS`, `HABILIDADES`
   e `ITENS` quando o nome em inglês formatado não servir (o dicionário pode ser parcial: chave
   sem entrada sai em inglês formatado). Se criar `ATRIBUTOS.fr` ou `ITENS.fr`, ponha neles
   **todas** as chaves do `pt-BR`.
4. Em [css/style.css](css/style.css), acrescente a bandeira junto das outras, com o mesmo código
   usado em `IDIOMAS`. O jeito mais fácil é copiar a do `es`, trocar `:lang(es)` por `:lang(fr)` e
   redesenhar. A bandeira é um SVG de 14×9 pontos: o primeiro `path` é a moldura escura, e os
   outros pintam as cores por cima, em retângulos. `M1 3h12v3H1z` começa na coluna 1, linha 3, e
   tem 12 pontos de largura e 3 de altura (o `H` repete a coluna do começo). A contagem começa em
   0, e a moldura ocupa a borda: o desenho vai da coluna 1 à 12 e da linha 1 à 7. Nas cores, `%23`
   fica no lugar do `#`. Sem a bandeira, ou com `#` nela, um teste falha.
5. Em [testes/i18n.test.js](testes/i18n.test.js), `en` e `es` aparecem escritos à mão em vários
   lugares, mas só três trechos do arquivo precisam mudar. Sem os ajustes abaixo, o francês certo
   quebra um teste, e o francês com marcador errado ou chave a mais passa sem aviso:
   - na função `verificarTextos`, troque a linha
     `for (const idioma of ['en', 'es']) {` por
     `for (const idioma of Object.keys(textos).filter(idioma => idioma !== 'pt-BR')) {`.
     Com a lista fixa, o teste não confere os marcadores nem as chaves a mais do idioma novo.
     Não basta acrescentar `'fr'` na lista: o teste "verificadores" usa a mesma função com um
     `TEXTOS` de exemplo que só tem `pt-BR`, `en` e `es`, e quebra;
   - no teste "dicionários de dados: mesmas chaves em todos os idiomas definidos", troque a
     linha `for (const idioma of ['en', 'es']) {` por
     ``for (const idioma of ler(ctx, `Object.keys(${nome})`).filter(idioma => idioma !== 'pt-BR')) {``.
     Assim ele confere `ATRIBUTOS.fr` e `ITENS.fr` se existirem, e não reclama se não existirem;
   - no teste "idioma: salvo válido vale; inválido cai em pt-BR", a lista de valores inválidos
     tem `'fr'`. Com o francês acrescentado, `'fr'` passa a ser válido e o teste falha: troque-o
     por um código que o site não tenha, como `'xx'`. Se o seu idioma for outro, confira se o
     código dele está nessa lista.
6. Rode `node testes/i18n.test.js`: todas as linhas `ok`. O teste não confere `TIPOS` nem
   `HABILIDADES` do idioma novo, nem o desenho da bandeira: confira os dois primeiros à mão e a
   bandeira no navegador.

#### Testes

```bash
node testes/i18n.test.js
```

Roda da raiz do projeto, só com o Node (`fs`, `path`, `vm` e `assert`), sem instalar nada.
Confere, entre outras coisas: os três dicionários com as mesmas chaves e marcadores e sem texto
vazio; toda chave usada no HTML e em `t('…')` existe; o texto do HTML é o de `pt-BR`; nenhuma
página tem texto fixo sem chave; em cada página, os scripts de idioma vêm no `<head>`, o
`js/ui.js` depois deles e o controlador depois do `js/ui.js`; nenhum arquivo de `js/` tem texto
com acento, menos `textos.js`, `i18n.js` e `traducoes.js`; cada idioma tem a sua bandeira no CSS;
peso e altura do Pikachu nos três idiomas. As páginas da raiz e os arquivos de `js/` são lidos do
disco: página ou script novo entra nos testes sozinho. Cada linha `ok` é um teste; código de saída
0 quando todos passam.

### Busca sem acento e sem maiúscula (RF002)

```js
function normalizarTexto(texto) {
  return String(texto)
    .toLowerCase()
    .normalize('NFD')                  // separa a letra do acento: "é" -> "e" + "´"
    .replace(/[\u0300-\u036f]/g, '')   // joga os acentos fora
    .trim();
}
```

Assim `"Pokémon"`, `"pokemon"` e `"POKÉMON"` viram todos `"pokemon"` e casam entre si.

### Como a busca decide o que fazer

```js
if (/^\d+$/.test(alvo)) {
  return [ await obterPokemon(alvo) ];        // só dígitos -> busca pelo número da Pokédex
}
const indice = await obterIndice();           // senão -> filtra o índice de nomes localmente
const achados = indice.filter(i => i.nomeNormalizado.includes(alvo)).slice(0, 20);
```

O filtro por nome é feito **no navegador**, sobre o índice já baixado. Vantagem: aceita busca
parcial (`"char"` acha Charmander, Charmeleon, Charizard), coisa que a API não oferece.
O `.slice(0, 20)` é um freio: sem ele, buscar `"a"` dispararia centenas de pedidos.

---

## 8. Persistência dos favoritos (RF005 / RNF001)

Favoritos ficam no **`localStorage`** do navegador — armazenamento local, por domínio, sem
tamanho fixo garantido (~5 MB na prática), que **sobrevive a fechar o navegador**. Não há login
nem back-end.

`localStorage` só guarda **texto**, então:

```js
localStorage.setItem(CHAVE, JSON.stringify(lista));   // objeto -> texto
JSON.parse(localStorage.getItem(CHAVE));              // texto  -> objeto
```

Guardamos o **objeto inteiro** (imagem, tipos, atributos), não só o id — é o que a **HU03** pede.
Consequência prática: a tela de favoritos **não faz nenhuma chamada de rede** e funciona offline.

Toda leitura está dentro de `try/catch`, porque o `localStorage` pode falhar (modo privado,
navegador bloqueando armazenamento, JSON corrompido). Na dúvida, devolve lista vazia — melhor
uma lista vazia do que uma tela quebrada.

### O outro armazenamento: `sessionStorage` e o botão Voltar

O estado da lista (busca, filtros, página) vive na **URL** — `index.html?q=charizard`,
`index.html?categoria=mitico&pagina=2`. A cada mudança, `sincronizarURL()` reescreve o endereço
com `history.replaceState` e anota esse endereço no **`sessionStorage`**.

O botão **Voltar** da tela de detalhes lê essa anotação e vai direto para lá. Não usamos apenas
`history.back()` porque `back()` depende de quem está atrás no histórico: se a pessoa pulou de um
Pokémon para outro pela linha evolutiva, o "atrás" é outro Pokémon, e não a lista. Quando a lista
*é* mesmo a tela anterior, aí sim usamos `back()`, que devolve a posição da rolagem de graça.

Diferença dos favoritos: `sessionStorage` morre ao fechar a aba, que é exatamente o tempo de vida
que essa informação precisa ter.

---

## 9. Estados de tela

Cada tela tem estados mutuamente exclusivos, controlados pelo atributo `hidden`:

| Estado | Quando |
|---|---|
| `carregando` | Pedido em andamento |
| `pronto` | Dados na tela |
| `vazio` | Deu certo, mas não veio nada (busca sem resultado / nenhum favorito) |
| `erro` | Falha de rede ou status ruim — mostra mensagem + "Tentar novamente" (RF007) |

O botão "Tentar novamente" guarda a **última ação** que falhou e a repete:

```js
let ultimaAcao = null;
async function carregarPagina(pagina) {
  ultimaAcao = () => carregarPagina(pagina);   // guarda como refazer
  ...
}
botaoTentar.addEventListener('click', () => { if (ultimaAcao) ultimaAcao(); });
```

Detalhe de UX: um número que não existe (`999999`) volta `404`. Isso é "não encontrado", não é
falha da API — então cai no estado `vazio`, não no `erro`. O que faz de um `404` um "não
encontrado" é a marca `naoEncontrado`, que `pedirJSON()` põe no erro (seção 4): a busca olha a
marca, e não o texto da mensagem, que muda com o idioma.

---

## 10. Rastreabilidade dos requisitos

| ID | Onde está implementado |
|---|---|
| RF001 | `listarPagina()` em [js/api.js](js/api.js) + paginação em [js/pagina-lista.js](js/pagina-lista.js) |
| RF002 | `buscarPokemons()` + `normalizarTexto()` |
| RF003 | `paraModelo()` + tabela de atributos em [js/pagina-detalhes.js](js/pagina-detalhes.js) |
| RF004 | `alternarFavorito()` — botão em detalhes, estrelinha no canto do card e botão remover nos favoritos |
| RF005 | `localStorage` em [js/favoritos.js](js/favoritos.js) |
| RF006 | `#estado-vazio` em [favoritos.html](favoritos.html) |
| RF007 | `pedirJSON()` + estado `erro` + botão "Tentar novamente" |
| RNF001 | `localStorage`, sem login |
| RNF002 | `meta viewport`, HTML fluido, sem largura fixa |
| RNF003 | `Promise.all` + cache em memória |
| RNF004 | PokéAPI como fonte única, isolada em [js/api.js](js/api.js) |
| RNF005 | Textos da interface em [js/textos.js](js/textos.js); idioma, `t()` e seletor em [js/i18n.js](js/i18n.js); dicionários de dados em [js/traducoes.js](js/traducoes.js); testes em [testes/i18n.test.js](testes/i18n.test.js) |
| RNF006 | Mensagem de erro de conexão em `pedirJSON()` |

---

## 11. Limitações conhecidas

- **Sprite de geração nova destoa.** O tema usa o sprite dos próprios jogos FireRed/LeafGreen,
  que só existe até o #386. Do #387 em diante cai no sprite padrão da PokéAPI (a ordem de escolha
  está em `escolherImagem()`, em [js/api.js](js/api.js)).
- **As três fontes vêm do Google Fonts** (a terceira, Tektur, desenha só os números). Sem
  internet, o navegador troca pelas fontes de sistema e o layout continua funcionando, só perde
  o desenho pixelado.
- **A lista de lendários e míticos está fixa no código.** A PokéAPI só informa
  `is_legendary` dentro de `/pokemon-species/{id}`, um pedido POR Pokémon — montar a lista
  inteira custaria mais de mil requisições a cada clique no filtro. Então os **números** ficam
  em [js/dados-filtro.js](js/dados-filtro.js) e o dado de cada Pokémon (nome, sprite, tipo)
  continua vindo todo da API. Se sair uma geração nova, é lá que se acrescenta.
- **Mega e Gigantamax não combinam com região.** São formas alternativas, cadastradas com
  número acima de 10000, e nenhuma delas aparece na lista de uma geração. A tela desmarca a
  região sozinha quando você escolhe uma dessas categorias, e avisa o porquê.
- **A linha evolutiva custa pedidos extras.** São duas requisições (espécie + cadeia) mais uma
  por Pokémon da cadeia. Tudo cacheado em `cacheEvolucao`, mas a seção aparece alguns instantes
  depois do resto da ficha.
- **Nem todo Pokémon tem sprite shiny cadastrado.** Quando falta, o botão "Ver shiny" mantém o
  desenho normal em vez de deixar o visor vazio.
- **Tradução de habilidades em português é parcial** — a PokéAPI não fornece PT-BR, então o
  dicionário cobre as mais comuns e o resto cai no *fallback* (nome em inglês formatado).
- **60 habilidades da PokéAPI não têm nome em espanhol.** São as de número 10001 a 10060
  (`mountaineer` … `shield`), do jogo Pokémon Conquest, marcadas na PokéAPI como fora dos jogos
  principais (`is_main_series: false`) e sem nenhum Pokémon. Como o site só mostra as
  habilidades de um Pokémon, elas não aparecem hoje. Se um dia aparecerem, sairão com o nome em
  inglês formatado.
- **O efeito de batalha do golpe só existe em inglês na PokéAPI.** Em português e em espanhol ele
  passa pelo tradutor automático (MyMemory), com a qualidade de uma tradução de máquina. Se o
  tradutor falhar ou estiver sem cota, aparece o texto em inglês com um aviso.
- **Nomes não são traduzidos:** o nome do Pokémon, e o local e o golpe citados na frase de
  evolução, saem do nome da API formatado nos três idiomas.
- **Com o `localStorage` bloqueado o site fica em português** e o seletor não consegue trocar o
  idioma (a página só recarrega). É a mesma limitação que os favoritos já têm.
- **Trocar de idioma recarrega a página:** a recarga mantém o que está no endereço, mas não o que
  está só na tela (a busca dos favoritos, filtros marcados e não aplicados, um golpe aberto e a
  vista Shiny).
- **Setas do teclado no seletor de idioma:** no Chrome e no Edge, desde a versão 135, as setas
  abrem a lista, e o idioma só muda quando a pessoa escolhe. Digitar uma letra com a lista fechada
  ainda troca o idioma na hora. Nas versões mais antigas e no Firefox, no Windows e no Linux, as
  setas num seletor fechado trocam o idioma a cada toque e recarregam a página; Alt+seta para baixo
  abre a lista e evita isso. Depois da recarga, o foco volta ao seletor (menos no menu lateral, que
  volta fechado).
- **Bandeiras na lista aberta:** só aparecem onde o navegador aceita `appearance: base-select`.
  Pelos dados da MDN (novembro de 2026), são o Chrome e o Edge desde a versão 135, o Safari desde a
  27 e outros navegadores baseados no Chromium, como o Opera e o Samsung Internet. No Firefox e nos
  mais antigos, a bandeira aparece só no botão, e a lista é a do sistema, com texto.
- **Unidades dos Estados Unidos só em inglês.** Espanhol usa quilogramas e metros, como o
  português.
- **A fonte pixel desenha maiúscula acentuada como minúscula** nos textos em caixa alta (o botão
  "◀ Pokédex" do menu aparece como "POKéDEX"). Vale para os três idiomas.
- **Busca depende de baixar o índice completo** na primeira vez (uma resposta grande, cacheada
  depois).
- O cache é por aba: recarregar a página refaz os pedidos.
