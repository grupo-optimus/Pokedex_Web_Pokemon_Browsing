/* ==========================================================================
   Este arquivo fala com a PokeAPI. Nenhum outro fala.
   Tela nao sabe o que e HTTP; tela so pede Pokemon e recebe Pokemon pronto.
   RNF004: PokeAPI e a unica fonte de dado.
   ========================================================================== */

/* Endereco base da PokeAPI. Tudo comeca aqui. */
const BASE_URL = 'https://pokeapi.co/api/v2';

/* Quantos Pokemon por pagina (RF001 pede lista em blocos). */
const TAMANHO_PAGINA = 20;

/* Memoria curta. Pokemon ja pedido nao pede de novo.
   Isso ajuda o RNF003 (resposta rapida) e nao sobrecarrega a API de pedidos. */
const cacheDetalhes = new Map();
const cacheEvolucao = new Map(); // Linha evolutiva ja montada, por especie
const cacheHistoria = new Map(); // História da espécie, no idioma atual ou em inglês
const cacheFormasEspeciais = new Map(); // Mega/Gigantamax por especie-base
const cacheRelacoesTipo = new Map(); // Relacoes ofensivas/defensivas por tipo
const cacheListaMovimentos = new Map(); // Lista enxuta de movimentos por Pokémon
const cacheDetalhesMovimento = new Map(); // Dados completos de cada movimento
let cacheIndice = null; // Lista com o nome de TODOS os Pokemon

/* --------------------------------------------------------------------------
   A requisicao. Sai daqui, busca o JSON, volta.
   fetch = pedido HTTP. await = espera a resposta chegar.
   Se der ruim, lanca um erro no idioma atual (o RF007 mostra essa mensagem).
   -------------------------------------------------------------------------- */
async function pedirJSON(url) {
  let resposta;

  try {
    resposta = await fetch(url);
  } catch (erro) {
    // Nem chegou a sair. Sem internet ou servidor mudo (RNF006).
    throw new Error(t('erro.rede'));
  }

  // Chegou resposta, mas pode ser resposta ruim. Olha o numero.
  // O 404 leva uma marca: quem chama reconhece o caso sem comparar o texto.
  if (resposta.status === 404) {
    const erro = new Error(t('erro.nao-encontrado'));
    erro.naoEncontrado = true;
    throw erro;
  }
  if (!resposta.ok) {
    throw new Error(t('erro.api', { status: resposta.status }));
  }

  // Texto JSON vira objeto JavaScript aqui.
  return resposta.json();
}

/* --------------------------------------------------------------------------
   Qual desenho do Pokemon a tela mostra.
   O tema do site e FireRed/LeafGreen, entao o sprite DAQUELES jogos vem primeiro.
   Pokemon de geracao nova nao existia la: cai no sprite comum e, no pior caso,
   no desenho grande moderno. Quer o desenho grande de volta em todo mundo?
   Inverta a ordem do return: desenhoGrande primeiro.
   -------------------------------------------------------------------------- */
function escolherImagem(sprites, shiny) {
  const versoes  = sprites.versions || {};
  const geracao3 = versoes['generation-iii'] || {};
  const frlg     = geracao3['firered-leafgreen'] || {};
  const arte     = (sprites.other && sprites.other['official-artwork']) || {};

  // Shiny e o Pokemon de cor trocada. Mesma ordem, outra prateleira.
  if (shiny) {
    return frlg.front_shiny || sprites.front_shiny || arte.front_shiny || '';
  }

  return frlg.front_default || sprites.front_default || arte.front_default || '';
}

/* --------------------------------------------------------------------------
   A API manda MUITA coisa. Tela so precisa de um pouco.
   Aqui o dado bruto vira um Pokemon simples e ja traduzido.
   -------------------------------------------------------------------------- */
function paraModelo(dadosBrutos) {
  return {
    id: dadosBrutos.id,
    nomeApi: dadosBrutos.name,
    nomeEspecie: dadosBrutos.species && dadosBrutos.species.name ? dadosBrutos.species.name : '',
    nome: arrumarTexto(dadosBrutos.name),

    // A PokéAPI informa o peso em hectogramas. O modelo guarda em kg.
    pesoKg: Number.isFinite(dadosBrutos.weight) ? dadosBrutos.weight / 10 : null,

    // A PokéAPI informa a altura em decímetros. O modelo guarda em metros.
    alturaMetros: Number.isFinite(dadosBrutos.height) ? dadosBrutos.height / 10 : null,

    imagem: escolherImagem(dadosBrutos.sprites, false),
    imagemShiny: escolherImagem(dadosBrutos.sprites, true),

    // Guarda os nomes da API em ingles: e com eles que a tela desenha o tipo
    // e faz os calculos de efetividade. O campo tipos leva o rotulo no idioma
    // atual, mas nenhuma tela desta versao le o valor gravado aqui: o favorito
    // antigo, sem tiposIngles, tem o seu proprio tipos. O campo fica porque o
    // codigo de antes dos tres idiomas le pokemon.tipos de um favorito salvo
    // e quebraria sem ele.
    tiposIngles: dadosBrutos.types.map(tipo => tipo.type.name),
    tipos: dadosBrutos.types.map(tipo => traduzirTipo(tipo.type.name)),

    habilidades: dadosBrutos.abilities.map(h => traduzirHabilidade(h.ability.name)),

    // Os seis atributos-base do RF003, ja com nome no idioma atual.
    atributos: dadosBrutos.stats.map(a => ({
      nome: traduzirAtributo(a.stat.name),
      valor: a.base_stat
    })),

    // Calculados somente na tela de detalhes, para nao adicionar
    // requisicoes extras a cada card da listagem.
    vantagens: [],
    fraquezas: [],
    imunidades: [],
    superEficazContra: []
  };
}

/* --------------------------------------------------------------------------
   EFETIVIDADE DE TIPOS
   Para cada tipo que poderia atacar o Pokemon, multiplica a relacao contra
   todos os tipos defensivos dele. Ex.: Agua/Fogo leva 2x de Eletrico?
   A conta final vem da multiplicacao das duas tabelas.
   2x = fraqueza, 0.5x = vantagem/resistencia, 0x = imunidade.
   -------------------------------------------------------------------------- */
async function obterRelacoesTipo(tipoIngles) {
  if (cacheRelacoesTipo.has(tipoIngles)) {
    return cacheRelacoesTipo.get(tipoIngles);
  }

  const dados = await pedirJSON(BASE_URL + '/type/' + tipoIngles);
  const relacoes = {
    fraco: new Set(dados.damage_relations.double_damage_from.map(item => item.name)),
    resistente: new Set(dados.damage_relations.half_damage_from.map(item => item.name)),
    imune: new Set(dados.damage_relations.no_damage_from.map(item => item.name)),
    superEficazContra: new Set(dados.damage_relations.double_damage_to.map(item => item.name))
  };

  cacheRelacoesTipo.set(tipoIngles, relacoes);
  return relacoes;
}

async function calcularVantagensEFraquezas(tiposIngles) {
  const todosOsTipos = Object.keys(TIPOS[IDIOMA_PADRAO])
    .filter(tipo => tipo !== 'unknown' && tipo !== 'stellar');

  const relacoesDefensivas = await Promise.all(
    tiposIngles.map(tipo => obterRelacoesTipo(tipo))
  );

  const multiplicadores = todosOsTipos.map(tipoAtacante => {
    let multiplicador = 1;

    relacoesDefensivas.forEach(relacao => {
      if (relacao.imune.has(tipoAtacante)) multiplicador *= 0;
      else if (relacao.fraco.has(tipoAtacante)) multiplicador *= 2;
      else if (relacao.resistente.has(tipoAtacante)) multiplicador *= 0.5;
    });

    return { tipo: tipoAtacante, multiplicador };
  });

  const tiposSuperEficazes = new Set();

  relacoesDefensivas.forEach(relacao => {
    relacao.superEficazContra.forEach(tipoAlvo => {
      if (todosOsTipos.includes(tipoAlvo)) {
        tiposSuperEficazes.add(tipoAlvo);
      }
    });
  });

  // Devolve chaves de tipo: a tela traduz na hora de desenhar.
  return {
    vantagens: multiplicadores
      .filter(item => item.multiplicador > 0 && item.multiplicador < 1)
      .map(item => item.tipo),
    fraquezas: multiplicadores
      .filter(item => item.multiplicador > 1)
      .map(item => item.tipo),
    imunidades: multiplicadores
      .filter(item => item.multiplicador === 0)
      .map(item => item.tipo),
    superEficazContra: todosOsTipos
      .filter(tipo => tiposSuperEficazes.has(tipo))
  };
}

async function obterVantagensEFraquezas(pokemon) {
  return calcularVantagensEFraquezas(pokemon.tiposIngles);
}

/* --------------------------------------------------------------------------
   HISTÓRIA / ENTRADA DA POKÉDEX
   Busca a espécie separadamente porque /pokemon/{id} não traz as entradas de
   texto da Pokédex. A entrada no idioma atual (sem ela, a em inglês) vai para
   o cache junto com o idioma dela: quem mostra decide se precisa traduzir.
   -------------------------------------------------------------------------- */

/* A PokeAPI repete os textos em varios idiomas e, para a mesma lingua, em
   varias versoes de jogo. Fica a ultima (a mais recente) no idioma atual; sem
   ela, a ultima em ingles; sem nenhuma, null. */
function entradaNoIdioma(entradas) {
  const lista = Array.isArray(entradas) ? entradas : [];
  const ultimaEm = idiomas => lista
    .filter(item => item.language && idiomas.includes(item.language.name))
    .pop();
  return ultimaEm(IDIOMAS[idiomaAtual].api) || ultimaEm(['en']) || null;
}

async function obterHistoriaPokemon(idOuNome) {
  let chave = normalizarTexto(idOuNome);

  if (/^\d+$/.test(chave)) {
    chave = String(Number(chave));
  }

  if (cacheHistoria.has(chave)) {
    return cacheHistoria.get(chave);
  }

  const pokemon = await obterPokemon(chave);
  const nomeEspecie = pokemon.nomeEspecie || chave;
  const dados = await pedirJSON(BASE_URL + '/pokemon-species/' + nomeEspecie);

  // A mesma entrada pode aparecer em várias versões. Escolhe a mais recente.
  const entrada = entradaNoIdioma(dados.flavor_text_entries);

  if (!entrada) {
    throw new Error(t('erro.sem-historia'));
  }

  const historia = {
    texto: String(entrada.flavor_text || '')
      .replace(/[\n\f\r]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
    idioma: entrada.language.name
  };

  cacheHistoria.set(chave, historia);
  cacheHistoria.set(nomeEspecie, historia);
  cacheHistoria.set(String(pokemon.id), historia);

  return historia;
}

/* --------------------------------------------------------------------------
   Pega UM Pokemon pelo numero ou pelo nome.
   Endpoint: GET /pokemon/{id-ou-nome}
   -------------------------------------------------------------------------- */
async function obterPokemon(idOuNome) {
  let chave = normalizarTexto(idOuNome);

  // A PokeAPI nao aceita zero a esquerda no numero (/pokemon/001 da 404).
  // "004" (como aparece na Pokedex) precisa virar "4" antes de montar a URL.
  if (/^\d+$/.test(chave)) {
    chave = String(Number(chave));
  }

  // Ja esta em memoria? entrega na hora, sem ir na rede.
  if (cacheDetalhes.has(chave)) {
    return cacheDetalhes.get(chave);
  }

  const dados = await pedirJSON(BASE_URL + '/pokemon/' + chave);
  const pokemon = paraModelo(dados);

  // A lista de movimentos fica fora do modelo principal para nao aumentar
  // desnecessariamente os dados salvos em favoritos e comparacoes.
  cacheListaMovimentos.set(String(pokemon.id), (dados.moves || []).map(function (item) {
    return {
      nome: item.move.name,
      url: item.move.url,
      detalhesAprendizagem: item.version_group_details || []
    };
  }));

  cacheDetalhes.set(chave, pokemon);
  cacheDetalhes.set(String(pokemon.id), pokemon); // Guarda tambem pelo numero
  return pokemon;
}

/* --------------------------------------------------------------------------
   MOVIMENTOS DO POKÉMON
   /pokemon/{id} informa quais movimentos ele aprende e como os aprende.
   /move/{id} completa tipo, poder, efeitos e textos descritivos.
   Os detalhes sao carregados em pequenos lotes e ficam em cache na memoria.
   -------------------------------------------------------------------------- */
function limparTextoMovimento(texto) {
  return String(texto || '')
    .replace(/[\n\f\r]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* Os metodos conhecidos estao em golpe.metodo.* no js/textos.js. Metodo fora
   da lista vira texto arrumado; sem metodo, "Desconhecido". */
function traduzirMetodoAprendizagem(nome) {
  const chave = 'golpe.metodo.' + nome;
  if (temTexto(chave)) return t(chave);
  return nome ? arrumarTexto(nome) : t('golpe.desconhecido');
}

function detalheDeAprendizagemMaisRecente(detalhes) {
  if (!Array.isArray(detalhes) || detalhes.length === 0) return null;

  // Quando existe um registro por nível, ele é mais útil nesta lista do que
  // uma ocorrência posterior do mesmo movimento via MT ou Tutor.
  const aprendizagemPorNivel = detalhes.slice().reverse().find(function (detalhe) {
    return detalhe.move_learn_method && detalhe.move_learn_method.name === 'level-up';
  });

  return aprendizagemPorNivel || detalhes[detalhes.length - 1];
}

/* As classes de dano estao em golpe.categoria.* no js/textos.js. Classe fora
   da lista vira texto arrumado; sem classe, "Desconhecida". */
function traduzirCategoriaMovimento(nome) {
  const chave = 'golpe.categoria.' + nome;
  if (temTexto(chave)) return t(chave);
  return nome ? arrumarTexto(nome) : t('golpe.categoria.desconhecida');
}

function paraModeloMovimento(dados, aprendizagem) {
  // Nome, efeito e descricao no idioma atual; sem ele, em ingles.
  const nomeEscolhido = entradaNoIdioma(dados.names);
  const efeitoEscolhido = entradaNoIdioma(dados.effect_entries);
  const descricaoEscolhida = entradaNoIdioma(dados.flavor_text_entries);

  let efeito = efeitoEscolhido ? efeitoEscolhido.effect : '';
  let efeitoCurto = efeitoEscolhido ? efeitoEscolhido.short_effect : '';
  const chance = dados.effect_chance;

  if (chance !== null && chance !== undefined) {
    efeito = String(efeito).replace(/\$effect_chance/g, String(chance));
    efeitoCurto = String(efeitoCurto).replace(/\$effect_chance/g, String(chance));
  }

  const nome = (nomeEscolhido && nomeEscolhido.name) || arrumarTexto(dados.name);
  const metodo = aprendizagem && aprendizagem.move_learn_method
    ? aprendizagem.move_learn_method.name
    : 'unknown';

  return {
    nomeApi: dados.name,
    nome: nome,
    tipo: dados.type ? dados.type.name : 'unknown',
    poder: Number.isFinite(dados.power) ? dados.power : null,
    precisao: Number.isFinite(dados.accuracy) ? dados.accuracy : null,
    pp: Number.isFinite(dados.pp) ? dados.pp : null,
    categoria: dados.damage_class ? traduzirCategoriaMovimento(dados.damage_class.name) : t('golpe.categoria.desconhecida'),
    metodoAprendizagem: metodo,
    metodoAprendizagemTexto: traduzirMetodoAprendizagem(metodo),
    nivelAprendizagem: aprendizagem && metodo === 'level-up'
      ? aprendizagem.level_learned_at
      : null,
    efeito: limparTextoMovimento(efeito),
    efeitoIdioma: efeitoEscolhido && efeitoEscolhido.language ? efeitoEscolhido.language.name : 'en',
    efeitoCurto: limparTextoMovimento(efeitoCurto),
    descricao: descricaoEscolhida ? limparTextoMovimento(descricaoEscolhida.flavor_text) : '',
    descricaoIdioma: descricaoEscolhida && descricaoEscolhida.language
      ? descricaoEscolhida.language.name
      : 'en',
    chanceEfeito: chance,
    alvo: dados.target ? arrumarTexto(dados.target.name) : '',
    prioridade: Number.isFinite(dados.priority) ? dados.priority : 0
  };
}

async function obterDetalheMovimento(movimento) {
  if (cacheDetalhesMovimento.has(movimento.url)) {
    return cacheDetalhesMovimento.get(movimento.url);
  }

  const dados = await pedirJSON(movimento.url);
  const aprendizagem = detalheDeAprendizagemMaisRecente(movimento.detalhesAprendizagem);
  const modelo = paraModeloMovimento(dados, aprendizagem);
  cacheDetalhesMovimento.set(movimento.url, modelo);
  return modelo;
}

async function obterMovimentosPokemon(idOuNome) {
  const pokemon = await obterPokemon(idOuNome);
  const movimentos = cacheListaMovimentos.get(String(pokemon.id)) || [];

  // Limita a concorrencia: alguns Pokémon possuem centenas de movimentos.
  // Cada trabalhador busca um detalhe por vez, sem disparar tudo de uma vez.
  const resultados = new Array(movimentos.length);
  let proximo = 0;

  async function trabalhador() {
    while (true) {
      const indice = proximo++;
      if (indice >= movimentos.length) return;

      const movimento = movimentos[indice];
      try {
        resultados[indice] = await obterDetalheMovimento(movimento);
      } catch (erro) {
        // Uma falha isolada nao impede a lista de mostrar os demais golpes.
        const aprendizagem = detalheDeAprendizagemMaisRecente(movimento.detalhesAprendizagem);
        const metodo = aprendizagem && aprendizagem.move_learn_method
          ? aprendizagem.move_learn_method.name
          : 'unknown';

        resultados[indice] = {
          nomeApi: movimento.nome,
          nome: arrumarTexto(movimento.nome),
          tipo: 'unknown',
          poder: null,
          precisao: null,
          pp: null,
          categoria: t('golpe.categoria.desconhecida'),
          metodoAprendizagem: metodo,
          metodoAprendizagemTexto: traduzirMetodoAprendizagem(metodo),
          nivelAprendizagem: aprendizagem && metodo === 'level-up'
            ? aprendizagem.level_learned_at
            : null,
          indisponivel: true
        };
      }
    }
  }

  const quantidadeTrabalhadores = Math.min(8, movimentos.length);
  await Promise.all(Array.from({ length: quantidadeTrabalhadores }, () => trabalhador()));

  return resultados.filter(Boolean).sort(function (a, b) {
    const nivelA = Number.isFinite(a.nivelAprendizagem) ? a.nivelAprendizagem : Number.MAX_SAFE_INTEGER;
    const nivelB = Number.isFinite(b.nivelAprendizagem) ? b.nivelAprendizagem : Number.MAX_SAFE_INTEGER;
    if (nivelA !== nivelB) return nivelA - nivelB;
    return a.nome.localeCompare(b.nome, IDIOMAS[idiomaAtual].regiao);
  });
}

/* --------------------------------------------------------------------------
   Pega uma PAGINA de Pokemon (RF001).
   Endpoint: GET /pokemon?limit=20&offset=0
   Essa lista so traz nome + link. Tipo e imagem nao vem junto.
   Entao precisa pedir o detalhe de cada um: 1 pedido da lista + 20 detalhes.
   Promise.all faz os 20 ao mesmo tempo, nao um atras do outro.
   -------------------------------------------------------------------------- */
async function listarPagina(pagina) {
  const deslocamento = (pagina - 1) * TAMANHO_PAGINA;

  const lista = await pedirJSON(
    BASE_URL + '/pokemon?limit=' + TAMANHO_PAGINA + '&offset=' + deslocamento
  );

  const itens = await Promise.all(
    lista.results.map(entrada => obterPokemon(entrada.name))
  );

  return {
    itens: itens,
    total: lista.count,
    totalPaginas: Math.ceil(lista.count / TAMANHO_PAGINA)
  };
}

/* --------------------------------------------------------------------------
   Lista com o nome de todo mundo, de uma vez so.
   Serve para buscar por pedaco do nome ("char" acha Charmander).
   Pede UMA vez e guarda; e lista grande, nao pede toda hora.
   -------------------------------------------------------------------------- */
async function obterIndice() {
  if (cacheIndice) {
    return cacheIndice;
  }

  const lista = await pedirJSON(BASE_URL + '/pokemon?limit=100000&offset=0');

  cacheIndice = lista.results.map(entrada => ({
    nome: entrada.name,
    nomeNormalizado: normalizarTexto(entrada.name),
    id: numeroDaURL(entrada.url)   // O filtro trabalha com numero
  }));

  return cacheIndice;
}

/* --------------------------------------------------------------------------
   A busca do RF002. Aceita numero ou nome, ignora maiuscula e acento.
   -------------------------------------------------------------------------- */
async function buscarPokemons(termo) {
  const alvo = normalizarTexto(termo);

  if (alvo === '') {
    return [];
  }

  // So numero? entao e busca pelo numero da Pokedex. Um resultado.
  if (/^\d+$/.test(alvo)) {
    const pokemon = await obterPokemon(alvo);
    return [pokemon];
  }

  // Nome (ou pedaco de nome). Filtra no indice, aqui mesmo, sem rede.
  const indice = await obterIndice();
  const achados = indice
    .filter(item => item.nomeNormalizado.includes(alvo))
    .slice(0, TAMANHO_PAGINA); // No maximo 20, senao vira 500 pedidos

  if (achados.length === 0) {
    return [];
  }

  return Promise.all(achados.map(item => obterPokemon(item.nome)));
}

/* --------------------------------------------------------------------------
   O nome da especie quase sempre serve de nome do Pokemon.
   Quando nao serve (a especie "wormadam" so existe como "wormadam-plant"),
   pergunta a propria especie qual e a forma padrao dela.
   Se nem assim achar, devolve null e o andar da evolucao segue sem esse.
   -------------------------------------------------------------------------- */
async function pokemonDaEspecie(nomeEspecie) {
  try {
    return await obterPokemon(nomeEspecie);
  } catch (erro) {
    // Nome de especie que nao vira Pokemon. Vai pro plano B.
  }

  try {
    const especie = await pedirJSON(BASE_URL + '/pokemon-species/' + nomeEspecie);
    const variedades = Array.isArray(especie.varieties) ? especie.varieties : [];
    const padrao = variedades.find(forma => forma.is_default);
    return padrao ? await obterPokemon(padrao.pokemon.name) : null;
  } catch (erro) {
    return null;
  }
}

/* --------------------------------------------------------------------------
   FORMAS ALTERNATIVAS DA ESPECIE

   A PokéAPI guarda as formas na lista "varieties" da espécie. Isso inclui
   muito mais do que Mega e Gigantamax: formas Primal, Ash-Greninja, regionais
   (Alola/Galar/Hisui/Paldea), formas de batalha, de origem, especiais etc.

   A regra aqui é simples: a variedade padrão representa o Pokemon-base; toda
   outra variedade da mesma espécie entra no mesmo estágio da evolução.
   -------------------------------------------------------------------------- */
async function obterFormasEspeciais(pokemon) {
  const base = pokemon.nomeEspecie || '';

  if (!base) return [];

  if (cacheFormasEspeciais.has(base)) {
    return cacheFormasEspeciais.get(base);
  }

  try {
    const especie = await pedirJSON(BASE_URL + '/pokemon-species/' + base);
    const variedades = Array.isArray(especie.varieties) ? especie.varieties : [];

    const nomesFormas = variedades
      .filter(variedade => !variedade.is_default)
      .map(variedade => variedade.pokemon && variedade.pokemon.name)
      .filter(Boolean);

    const formas = await Promise.all(nomesFormas.map(nome => obterPokemon(nome)));
    const unicas = [];
    const ids = new Set([pokemon.id]);

    formas.filter(Boolean).forEach(function (forma) {
      if (!ids.has(forma.id)) {
        ids.add(forma.id);
        unicas.push(forma);
      }
    });

    cacheFormasEspeciais.set(base, unicas);
    return unicas;
  } catch (erro) {
    console.error('Erro ao carregar formas alternativas de ' + base, erro);
    cacheFormasEspeciais.set(base, []);
    return [];
  }
}

/* --------------------------------------------------------------------------
   A PokeAPI guarda UM metodo de evolucao POR geracao de jogo. Leafeon, por
   exemplo, tem seis: cinco por local (a pedra de musgo de cada regiao) e um
   por item. O marcado is_default e o metodo atual; sem ele, fica o primeiro.
   -------------------------------------------------------------------------- */
function detalheAtualDaEvolucao(detalhes) {
  if (!Array.isArray(detalhes) || detalhes.length === 0) return null;
  return detalhes.find(detalhe => detalhe.is_default) || detalhes[0];
}

/* --------------------------------------------------------------------------
   A linha evolutiva, em duas partes separadas:

     estagios   a cadeia de verdade, so com a forma padrao de cada especie, na
                ordem em que evolui. E a fileira de cima da tela.
     variacoes  Mega, Gigantamax, regionais e afins de QUALQUER estagio, todas
                juntas. E a fileira de baixo.
     requisitos o que fazer para chegar em cada especie, indexado pelo nome
                dela. O primeiro estagio nao entra: ninguem evolui para ele.

   Antes as variacoes entravam no mesmo andar da especie-base, e o andar do
   Charizard vinha com quatro cards. Isso misturava duas coisas diferentes:
   quem evolui para quem, e quem e outra forma do mesmo bicho.
   -------------------------------------------------------------------------- */
async function obterLinhaEvolutiva(idOuNome) {
  let chave = normalizarTexto(idOuNome);

  // Descobrimos a especie real a partir do registro do Pokemon. Isso funciona
  // para qualquer forma cadastrada pela PokéAPI, sem depender de regex no nome.
  try {
    const pokemonInformado = await obterPokemon(chave);
    if (pokemonInformado.nomeEspecie) {
      chave = pokemonInformado.nomeEspecie;
    }
  } catch (erro) {
    // Se o valor recebido já for o nome de uma especie valida, o pedido abaixo
    // continua funcionando normalmente.
  }

  if (cacheEvolucao.has(chave)) {
    return cacheEvolucao.get(chave);
  }

  const especie = await pedirJSON(BASE_URL + '/pokemon-species/' + chave);

  // Especie sem cadeia cadastrada: nao evolui, mas ainda pode ter Mega/Gmax.
  if (!especie.evolution_chain || !especie.evolution_chain.url) {
    const base = await pokemonDaEspecie(chave);
    const linha = {
      estagios: base ? [[base]] : [],
      variacoes: base ? await obterFormasEspeciais(base) : [],
      requisitos: {}
    };
    cacheEvolucao.set(chave, linha);
    return linha;
  }

  const cadeia = await pedirJSON(especie.evolution_chain.url);

  // Anda a cadeia de andar em andar guardando o NO inteiro, e nao so o nome:
  // e dentro do no que vive o evolution_details, o "como chegar ate aqui".
  const andares = [];
  let atual = [cadeia.chain];

  while (atual.length > 0) {
    andares.push(atual);
    atual = atual.flatMap(no => no.evolves_to);
  }

  const estagios = [];
  const variacoes = [];
  const requisitos = {};

  for (const nos of andares) {
    const resultados = await Promise.all(nos.map(no => pokemonDaEspecie(no.species.name)));
    const estagio = [];

    for (let i = 0; i < resultados.length; i++) {
      const pokemon = resultados[i];
      if (!pokemon) continue;

      const comoEvoluir = descreverEvolucao(detalheAtualDaEvolucao(nos[i].evolution_details));
      if (comoEvoluir) requisitos[nos[i].species.name] = comoEvoluir;

      if (!estagio.some(item => item.id === pokemon.id)) {
        estagio.push(pokemon);
      }

      // A forma alternativa sai do andar e vai para a fileira de baixo.
      const formasEspeciais = await obterFormasEspeciais(pokemon);
      formasEspeciais.forEach(function (forma) {
        if (!variacoes.some(item => item.id === forma.id)) {
          variacoes.push(forma);
        }
      });
    }

    if (estagio.length > 0) estagios.push(estagio);
  }

  const linha = { estagios, variacoes, requisitos };
  cacheEvolucao.set(chave, linha);
  return linha;
}

/* ==========================================================================
   FILTROS
   cada filtro devolve um CONJUNTO DE NUMEROS (Set de id). Numero e a
   moeda comum: dai da pra cruzar filtro com filtro so vendo quem esta nos dois.
   ========================================================================== */

/* A API devolve link, nao numero. ".../pokemon/25/" vira 25. */
function numeroDaURL(url) {
  const pedacos = String(url).split('/').filter(Boolean);
  return Number(pedacos[pedacos.length - 1]);
}

/* Todo mundo de um tipo. Endpoint: GET /type/{nome-em-ingles} */
async function idsPorTipo(tipoIngles) {
  const dados = await pedirJSON(BASE_URL + '/type/' + tipoIngles);
  return new Set(dados.pokemon.map(item => numeroDaURL(item.pokemon.url)));
}

/* Todo mundo de uma regiao. Endpoint: GET /generation/{numero} */
async function idsPorRegiao(geracao) {
  const dados = await pedirJSON(BASE_URL + '/generation/' + geracao);
  return new Set(dados.pokemon_species.map(item => numeroDaURL(item.url)));
}

/* Mega e gmax sao Pokemon separado no cadastro, com sufixo no nome.
   Nao precisa de pedido novo: o indice ja esta na memoria. */
async function idsPorForma(sufixo) {
  const indice = await obterIndice();
  return new Set(
    indice.filter(item => item.nome.includes(sufixo)).map(item => item.id)
  );
}

/* --------------------------------------------------------------------------
   Junta tudo. Filtro escolhido vira conjunto; conjuntos se cruzam.
   Escolher "Fogo" + "Voador" devolve so quem e as duas coisas (Charizard).
   Devolve a lista de numero JA ORDENADA — a tela pagina em cima dela.
   Sem nenhum filtro marcado, devolve null (= mostra a Pokedex normal).
   -------------------------------------------------------------------------- */
async function filtrarPokemons(filtros) {
  const pedidos = [];

  (filtros.tipos || []).forEach(tipo => pedidos.push(idsPorTipo(tipo)));

  if (filtros.regiao) {
    pedidos.push(idsPorRegiao(filtros.regiao));
  }

  if (filtros.categoria === 'lendario') pedidos.push(Promise.resolve(new Set(IDS_LENDARIOS)));
  if (filtros.categoria === 'mitico')   pedidos.push(Promise.resolve(new Set(IDS_MITICOS)));
  if (filtros.categoria === 'mega')     pedidos.push(idsPorForma('-mega'));
  if (filtros.categoria === 'gmax')     pedidos.push(idsPorForma('-gmax'));

  if (pedidos.length === 0) {
    return null;
  }

  // Todos os pedidos saem juntos, nao um esperando o outro.
  const conjuntos = await Promise.all(pedidos);

  let numeros = Array.from(conjuntos[0]);
  for (let i = 1; i < conjuntos.length; i++) {
    numeros = numeros.filter(id => conjuntos[i].has(id));
  }

  return numeros.sort((a, b) => a - b);
}

/* Pega um pedaco da lista filtrada e traz o Pokemon inteiro de cada um. */
async function obterVariosPokemons(numeros) {
  return Promise.all(numeros.map(id => obterPokemon(id)));
}
