/* ==========================================================================
   A PokeAPI responde em ingles. A tela fala o idioma escolhido (pt-BR, en
   ou es). Este arquivo e o tradutor. RNF005 manda traduzir tipo e habilidade;
   aqui tambem saem atributo, item e a frase de evolucao no idioma atual.
   Historia da Pokedex e texto de golpe sem entrada no idioma atual vem em
   ingles e passam pelo tradutor externo, para o idioma de destino.
   ========================================================================== */

/* Os 18 tipos de Pokemon. chave = ingles da API, valor = nosso idioma.
   A chave e tambem o data-tipo, por onde o CSS escolhe a cor. en nao tem
   entrada: o rotulo e a propria chave arrumada (fire vira Fire). */
const TIPOS = {
  'pt-BR': {
    normal: 'Normal',      fighting: 'Lutador',  flying: 'Voador',
    poison: 'Venenoso',    ground: 'Terrestre',  rock: 'Pedra',
    bug: 'Inseto',         ghost: 'Fantasma',    steel: 'Aço',
    fire: 'Fogo',          water: 'Água',        grass: 'Grama',
    electric: 'Elétrico',  psychic: 'Psíquico',  ice: 'Gelo',
    dragon: 'Dragão',      dark: 'Sombrio',      fairy: 'Fada',
    stellar: 'Estelar',    unknown: 'Desconhecido'
  },
  // Campo names de /type na PokeAPI, idioma es, lido em 2026-11-28.
  // unknown escrito a mao: a PokeAPI devolve '???'.
  es: {
    normal: 'Normal',      fighting: 'Lucha',    flying: 'Volador',
    poison: 'Veneno',      ground: 'Tierra',     rock: 'Roca',
    bug: 'Bicho',          ghost: 'Fantasma',    steel: 'Acero',
    fire: 'Fuego',         water: 'Agua',        grass: 'Planta',
    electric: 'Eléctrico', psychic: 'Psíquico',  ice: 'Hielo',
    dragon: 'Dragón',      dark: 'Siniestro',    fairy: 'Hada',
    stellar: 'Astral',     unknown: 'Desconocido'
  }
};

/* Os seis atributos-base pedidos no RF003. */
const ATRIBUTOS = {
  'pt-BR': {
    'hp': 'HP',
    'attack': 'Ataque',
    'defense': 'Defesa',
    'special-attack': 'Ataque Especial',
    'special-defense': 'Defesa Especial',
    'speed': 'Velocidade'
  },
  en: {
    'hp': 'HP',
    'attack': 'Attack',
    'defense': 'Defense',
    'special-attack': 'Special Attack',
    'special-defense': 'Special Defense',
    'speed': 'Speed'
  },
  // Campo names de /stat na PokeAPI, idioma es, lido em 2026-11-28.
  es: {
    'hp': 'PS',
    'attack': 'Ataque',
    'defense': 'Defensa',
    'special-attack': 'Ataque Especial',
    'special-defense': 'Defensa Especial',
    'speed': 'Velocidad'
  }
};

/* Habilidade e muita (mais de 300). pt-BR traduz as comuns; en so guarda os
   nomes oficiais que o texto arrumado nao acerta; es tem a lista inteira.
   O que nao tiver aqui vira texto arrumado, sem traco e com maiuscula. */
const HABILIDADES = {
  'pt-BR': {
    'overgrow': 'Supercrescimento',   'blaze': 'Chama Viva',
    'torrent': 'Torrente',            'shield-dust': 'Pó de Escudo',
    'chlorophyll': 'Clorofila',       'solar-power': 'Poder Solar',
    'rain-dish': 'Prato de Chuva',    'swarm': 'Enxame',
    'keen-eye': 'Olho Aguçado',       'run-away': 'Fuga',
    'static': 'Estática',             'lightning-rod': 'Para-raios',
    'sand-veil': 'Véu de Areia',      'intimidate': 'Intimidar',
    'poison-point': 'Ponto Venenoso', 'rivalry': 'Rivalidade',
    'cute-charm': 'Charme Fofo',      'flash-fire': 'Fogo Súbito',
    'inner-focus': 'Foco Interior',   'synchronize': 'Sincronizar',
    'guts': 'Coragem',                'levitate': 'Levitação',
    'water-absorb': 'Absorver Água',  'damp': 'Umidade',
    'thick-fat': 'Gordura Grossa',    'immunity': 'Imunidade',
    'pressure': 'Pressão',            'sturdy': 'Robustez',
    'rock-head': 'Cabeça Dura',       'huge-power': 'Poder Imenso',
    'technician': 'Técnico',          'adaptability': 'Adaptabilidade'
  },
  // Campo names de /ability na PokeAPI, idioma en, lido em 2026-11-28:
  // so os nomes diferentes do texto arrumado.
  en: {
    'soul-heart': 'Soul-Heart',
    'power-of-alchemy': 'Power of Alchemy',
    'rks-system': 'RKS System',
    'dragons-maw': 'Dragon’s Maw',
    'as-one-glastrier': 'As One',
    'as-one-spectrier': 'As One',
    'well-baked-body': 'Well-Baked Body',
    'zero-to-hero': 'Zero to Hero',
    'good-as-gold': 'Good as Gold',
    'vessel-of-ruin': 'Vessel of Ruin',
    'sword-of-ruin': 'Sword of Ruin',
    'tablets-of-ruin': 'Tablets of Ruin',
    'beads-of-ruin': 'Beads of Ruin',
    'minds-eye': 'Mind’s Eye',
    'high-rise': 'High-rise'
  },
  // Campo names de /ability na PokeAPI, idioma es, lido em 2026-11-28.
  // 60 habilidades nao tem nome em es (nenhum Pokemon as tem): ficam no
  // texto arrumado.
  es: {
    stench: 'Hedor',
    drizzle: 'Llovizna',
    'speed-boost': 'Impulso',
    'battle-armor': 'Armadura Batalla',
    sturdy: 'Robustez',
    damp: 'Humedad',
    limber: 'Flexibilidad',
    'sand-veil': 'Velo Arena',
    static: 'Electricidad Estática',
    'volt-absorb': 'Absorbe Electricidad',
    'water-absorb': 'Absorbe Agua',
    oblivious: 'Despiste',
    'cloud-nine': 'Aclimatación',
    'compound-eyes': 'Ojo Compuesto',
    insomnia: 'Insomnio',
    'color-change': 'Cambio Color',
    immunity: 'Inmunidad',
    'flash-fire': 'Absorbe Fuego',
    'shield-dust': 'Polvo Escudo',
    'own-tempo': 'Ritmo Propio',
    'suction-cups': 'Ventosas',
    intimidate: 'Intimidación',
    'shadow-tag': 'Sombra Trampa',
    'rough-skin': 'Piel Tosca',
    'wonder-guard': 'Superguarda',
    levitate: 'Levitación',
    'effect-spore': 'Efecto Espora',
    synchronize: 'Sincronía',
    'clear-body': 'Cuerpo Puro',
    'natural-cure': 'Cura Natural',
    'lightning-rod': 'Pararrayos',
    'serene-grace': 'Dicha',
    'swift-swim': 'Nado Rápido',
    chlorophyll: 'Clorofila',
    illuminate: 'Iluminación',
    trace: 'Calco',
    'huge-power': 'Potencia',
    'poison-point': 'Punto Tóxico',
    'inner-focus': 'Fuerza Mental',
    'magma-armor': 'Escudo Magma',
    'water-veil': 'Velo Agua',
    'magnet-pull': 'Imán',
    soundproof: 'Insonorizar',
    'rain-dish': 'Cura Lluvia',
    'sand-stream': 'Chorro Arena',
    pressure: 'Presión',
    'thick-fat': 'Sebo',
    'early-bird': 'Madrugar',
    'flame-body': 'Cuerpo Llama',
    'run-away': 'Fuga',
    'keen-eye': 'Vista Lince',
    'hyper-cutter': 'Corte Fuerte',
    pickup: 'Recogida',
    truant: 'Ausente',
    hustle: 'Entusiasmo',
    'cute-charm': 'Gran Encanto',
    plus: 'Más',
    minus: 'Menos',
    forecast: 'Predicción',
    'sticky-hold': 'Viscosidad',
    'shed-skin': 'Mudar',
    guts: 'Agallas',
    'marvel-scale': 'Escama Especial',
    'liquid-ooze': 'Lodo Líquido',
    overgrow: 'Espesura',
    blaze: 'Mar Llamas',
    torrent: 'Torrente',
    swarm: 'Enjambre',
    'rock-head': 'Cabeza Roca',
    drought: 'Sequía',
    'arena-trap': 'Trampa Arena',
    'vital-spirit': 'Espíritu Vital',
    'white-smoke': 'Humo Blanco',
    'pure-power': 'Energía Pura',
    'shell-armor': 'Caparazón',
    'air-lock': 'Bucle Aire',
    'tangled-feet': 'Tumbos',
    'motor-drive': 'Electromotor',
    rivalry: 'Rivalidad',
    steadfast: 'Impasible',
    'snow-cloak': 'Manto Níveo',
    gluttony: 'Gula',
    'anger-point': 'Irascible',
    unburden: 'Liviano',
    heatproof: 'Ignífugo',
    simple: 'Simple',
    'dry-skin': 'Piel Seca',
    download: 'Descarga',
    'iron-fist': 'Puño Férreo',
    'poison-heal': 'Antídoto',
    adaptability: 'Adaptable',
    'skill-link': 'Encadenado',
    hydration: 'Hidratación',
    'solar-power': 'Poder Solar',
    'quick-feet': 'Pies Rápidos',
    normalize: 'Normalidad',
    sniper: 'Francotirador',
    'magic-guard': 'Muro Mágico',
    'no-guard': 'Indefenso',
    stall: 'Rezagado',
    technician: 'Experto',
    'leaf-guard': 'Defensa Hoja',
    klutz: 'Zoquete',
    'mold-breaker': 'Rompemoldes',
    'super-luck': 'Afortunado',
    aftermath: 'Detonación',
    anticipation: 'Anticipación',
    forewarn: 'Alerta',
    unaware: 'Ignorante',
    'tinted-lens': 'Cromolente',
    filter: 'Filtro',
    'slow-start': 'Inicio Lento',
    scrappy: 'Intrépido',
    'storm-drain': 'Colector',
    'ice-body': 'Gélido',
    'solid-rock': 'Roca Sólida',
    'snow-warning': 'Nevada',
    'honey-gather': 'Recogemiel',
    frisk: 'Cacheo',
    reckless: 'Audaz',
    multitype: 'Multitipo',
    'flower-gift': 'Don Floral',
    'bad-dreams': 'Mal Sueño',
    pickpocket: 'Hurto',
    'sheer-force': 'Potencia Bruta',
    contrary: 'Respondón',
    unnerve: 'Nerviosismo',
    defiant: 'Competitivo',
    defeatist: 'Flaqueza',
    'cursed-body': 'Cuerpo Maldito',
    healer: 'Alma Cura',
    'friend-guard': 'Compiescolta',
    'weak-armor': 'Armadura Frágil',
    'heavy-metal': 'Metal Pesado',
    'light-metal': 'Metal Liviano',
    multiscale: 'Multiescamas',
    'toxic-boost': 'Ímpetu Tóxico',
    'flare-boost': 'Ímpetu Ardiente',
    harvest: 'Cosecha',
    telepathy: 'Telepatía',
    moody: 'Veleta',
    overcoat: 'Funda',
    'poison-touch': 'Toque Tóxico',
    regenerator: 'Regeneración',
    'big-pecks': 'Sacapecho',
    'sand-rush': 'Ímpetu Arena',
    'wonder-skin': 'Piel Milagro',
    analytic: 'Cálculo Final',
    illusion: 'Ilusión',
    imposter: 'Impostor',
    infiltrator: 'Allanamiento',
    mummy: 'Momia',
    moxie: 'Autoestima',
    justified: 'Justiciero',
    rattled: 'Cobardía',
    'magic-bounce': 'Espejo Mágico',
    'sap-sipper': 'Herbívoro',
    prankster: 'Bromista',
    'sand-force': 'Poder Arena',
    'iron-barbs': 'Punta Acero',
    'zen-mode': 'Modo Daruma',
    'victory-star': 'Tinovictoria',
    turboblaze: 'Turbollama',
    teravolt: 'Terravoltaje',
    'aroma-veil': 'Velo Aroma',
    'flower-veil': 'Velo Flor',
    'cheek-pouch': 'Carrillo',
    protean: 'Mutatipo',
    'fur-coat': 'Pelaje Recio',
    magician: 'Prestidigitador',
    bulletproof: 'Antibalas',
    competitive: 'Tenacidad',
    'strong-jaw': 'Mandíbula Fuerte',
    refrigerate: 'Piel Helada',
    'sweet-veil': 'Velo Dulce',
    'stance-change': 'Cambio Táctico',
    'gale-wings': 'Alas Vendaval',
    'mega-launcher': 'Megadisparador',
    'grass-pelt': 'Manto Frondoso',
    symbiosis: 'Simbiosis',
    'tough-claws': 'Garra Dura',
    pixilate: 'Piel Feérica',
    gooey: 'Baba',
    aerilate: 'Piel Celeste',
    'parental-bond': 'Amor Filial',
    'dark-aura': 'Aura Oscura',
    'fairy-aura': 'Aura Feérica',
    'aura-break': 'Rompeaura',
    'primordial-sea': 'Mar del Albor',
    'desolate-land': 'Tierra del Ocaso',
    'delta-stream': 'Ráfaga Delta',
    stamina: 'Firmeza',
    'wimp-out': 'Huida',
    'emergency-exit': 'Retirada',
    'water-compaction': 'Hidrorrefuerzo',
    merciless: 'Ensañamiento',
    'shields-down': 'Escudo Limitado',
    stakeout: 'Vigilante',
    'water-bubble': 'Pompa',
    steelworker: 'Acero Templado',
    berserk: 'Cólera',
    'slush-rush': 'Quitanieves',
    'long-reach': 'Remoto',
    'liquid-voice': 'Voz Fluida',
    triage: 'Primer Auxilio',
    galvanize: 'Piel Eléctrica',
    'surge-surfer': 'Cola Surf',
    schooling: 'Banco',
    disguise: 'Disfraz',
    'battle-bond': 'Fuerte Afecto',
    'power-construct': 'Agrupamiento',
    corrosion: 'Corrosión',
    comatose: 'Letargo Perenne',
    'queenly-majesty': 'Regia Presencia',
    'innards-out': 'Revés',
    dancer: 'Pareja de Baile',
    battery: 'Batería',
    fluffy: 'Peluche',
    dazzling: 'Cuerpo Vívido',
    'soul-heart': 'Coránima',
    'tangling-hair': 'Rizos Rebeldes',
    receiver: 'Receptor',
    'power-of-alchemy': 'Reacción Química',
    'beast-boost': 'Ultraimpulso',
    'rks-system': 'Sistema Alfa',
    'electric-surge': 'Electrogénesis',
    'psychic-surge': 'Psicogénesis',
    'misty-surge': 'Nebulogénesis',
    'grassy-surge': 'Herbogénesis',
    'full-metal-body': 'Guardia Metálica',
    'shadow-shield': 'Guardia Espectro',
    'prism-armor': 'Armadura Prisma',
    neuroforce: 'Fuerza Cerebral',
    'intrepid-sword': 'Espada Indómita',
    'dauntless-shield': 'Escudo Recio',
    libero: 'Líbero',
    'ball-fetch': 'Recogebolas',
    'cotton-down': 'Pelusa',
    'propeller-tail': 'Hélice Caudal',
    'mirror-armor': 'Coraza Reflejo',
    'gulp-missile': 'Tragamisil',
    stalwart: 'Acérrimo',
    'steam-engine': 'Combustible',
    'punk-rock': 'Punk Rock',
    'sand-spit': 'Expulsarena',
    'ice-scales': 'Escama de Hielo',
    ripen: 'Maduración',
    'ice-face': 'Cara de Hielo',
    'power-spot': 'Fuente Energía',
    mimicry: 'Mimetismo',
    'screen-cleaner': 'Antibarrera',
    'steely-spirit': 'Alma Acerada',
    'perish-body': 'Cuerpo Mortal',
    'wandering-spirit': 'Alma Errante',
    'gorilla-tactics': 'Monotema',
    'neutralizing-gas': 'Gas Reactivo',
    'pastel-veil': 'Velo Pastel',
    'hunger-switch': 'Mutapetito',
    'quick-draw': 'Mano Rápida',
    'unseen-fist': 'Puño Invisible',
    'curious-medicine': 'Medicina Extraña',
    transistor: 'Transistor',
    'dragons-maw': 'Mandíbula Dragón',
    'chilling-neigh': 'Relincho Blanco',
    'grim-neigh': 'Relincho Negro',
    'as-one-glastrier': 'Unidad Ecuestre',
    'as-one-spectrier': 'Unidad Ecuestre',
    'lingering-aroma': 'Olor Persistente',
    'seed-sower': 'Disemillar',
    'thermal-exchange': 'Termoconversión',
    'anger-shell': 'Coraza Ira',
    'purifying-salt': 'Sal Purificadora',
    'well-baked-body': 'Cuerpo Horneado',
    'wind-rider': 'Surcavientos',
    'guard-dog': 'Perro Guardián',
    'rocky-payload': 'Transportarrocas',
    'wind-power': 'Energía Eólica',
    'zero-to-hero': 'Cambio Heroico',
    commander: 'Comandar',
    electromorphosis: 'Dinamo',
    protosynthesis: 'Paleosíntesis',
    'quark-drive': 'Carga Cuark',
    'good-as-gold': 'Cuerpo Áureo',
    'vessel-of-ruin': 'Caldero Debacle',
    'sword-of-ruin': 'Espada Debacle',
    'tablets-of-ruin': 'Tablilla Debacle',
    'beads-of-ruin': 'Abalorio Debacle',
    'orichalcum-pulse': 'Latido Oricalco',
    'hadron-engine': 'Motor Hadrónico',
    opportunist: 'Oportunista',
    'cud-chew': 'Rumia',
    sharpness: 'Cortante',
    'supreme-overlord': 'General Supremo',
    costar: 'Unísono',
    'toxic-debris': 'Capa Tóxica',
    'armor-tail': 'Cola Armadura',
    'earth-eater': 'Geofagia',
    'mycelium-might': 'Poder Fúngico',
    'minds-eye': 'Ojo Mental',
    'supersweet-syrup': 'Néctar Dulce',
    hospitality: 'Hospitalidad',
    'toxic-chain': 'Cadena Tóxica',
    'embody-aspect': 'Evocarrecuerdos',
    'tera-shift': 'Teracambio',
    'tera-shell': 'Teracaparazón',
    'teraform-zero': 'Teraformación 0',
    'poison-puppeteer': 'Títere Tóxico',
    'piercing-drill': 'Turbotaladro',
    dragonize: 'Piel Dragontina',
    'mega-sol': 'Megasolar',
    'spicy-spray': 'Salpicante',
    eelevate: 'Impulso Anguila',
    'fire-mane': 'Crin de Fuego',
    'aura-guard': 'Aura Protectora'
  }
};

/* Tira traco, poe maiuscula. "solar-power" vira "Solar Power". */
function arrumarTexto(texto) {
  return texto
    .split('-')
    .map(pedaco => pedaco.charAt(0).toUpperCase() + pedaco.slice(1))
    .join(' ');
}

/* Procura no dicionario do idioma atual; sem entrada, o texto arrumado. */
function traduzirDado(dicionarios, nomeIngles) {
  const dicionario = dicionarios[idiomaAtual] || {};
  return ehChavePropria(dicionario, nomeIngles) ? dicionario[nomeIngles] : arrumarTexto(nomeIngles);
}

function traduzirTipo(nomeIngles) {
  return traduzirDado(TIPOS, nomeIngles);
}

/* As chaves de tipo do Pokemon. Favorito salvo antes do tiposIngles so tem
   os rotulos em portugues: volta para a chave pelo dicionario de pt-BR. Rotulo
   que nao esta la fica como veio. */
function tiposDoPokemon(pokemon) {
  if (Array.isArray(pokemon.tiposIngles)) return pokemon.tiposIngles;
  const portugues = TIPOS[IDIOMA_PADRAO];
  return (pokemon.tipos || []).map(rotulo => (
    Object.keys(portugues).find(chave => portugues[chave] === rotulo) || rotulo
  ));
}

function traduzirAtributo(nomeIngles) {
  return traduzirDado(ATRIBUTOS, nomeIngles);
}

function traduzirHabilidade(nomeIngles) {
  return traduzirDado(HABILIDADES, nomeIngles);
}

/* RF002 manda ignorar maiuscula e acento na busca.
   normalize('NFD') separa a letra do acento; o regex joga acento fora.
   "Pokémon" vira "pokemon". Assim busca acha do mesmo jeito. */
function normalizarTexto(texto) {
  return String(texto)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}


/* --------------------------------------------------------------------------
   TRADUÇÃO DOS TEXTOS DA POKÉAPI (HISTÓRIA E GOLPES)
   Sem entrada no idioma da página, o texto vem em inglês da PokéAPI. Esta
   função traduz o texto para o idioma de destino (alvo: 'pt-BR', 'es') sem
   alterar o texto original recebido da API.

   O tradutor externo é usado somente para a tradução; os dados do Pokémon
   continuam vindo exclusivamente da PokéAPI.
   -------------------------------------------------------------------------- */
async function traduzirTexto(textoIngles, alvo) {
  const texto = String(textoIngles || '').trim();

  if (!texto) {
    return '';
  }

  // A API de tradução trabalha melhor com trechos curtos. Mantemos cada
  // requisição abaixo de aproximadamente 450 caracteres.
  const trechos = dividirTextoParaTraducao(texto, 450);
  const traducoes = [];

  for (const trecho of trechos) {
    try {
      const url = 'https://api.mymemory.translated.net/get?q=' +
        encodeURIComponent(trecho) + '&langpair=en|' + alvo;

      const resposta = await fetch(url);

      if (!resposta.ok) {
        throw new Error('Falha no serviço de tradução.');
      }

      const dados = await resposta.json();

      // O MyMemory avisa cota esgotada com HTTP 200 e o aviso no lugar da
      // tradução: o que vale é o responseStatus do corpo.
      if (!dados || Number(dados.responseStatus) !== 200) {
        throw new Error('O serviço de tradução recusou o pedido.');
      }

      const traduzido = dados.responseData
        ? dados.responseData.translatedText
        : '';

      if (!traduzido) {
        throw new Error('A tradução não retornou texto.');
      }

      traducoes.push(normalizarHistoriaTraduzida(traduzido));
    } catch (erro) {
      // Não esconde uma falha do tradutor: quem chama a função pode decidir
      // mostrar o texto original ou uma mensagem de erro.
      throw new Error('Não foi possível traduzir o texto para o idioma de destino.');
    }
  }

  return traducoes.join(' ');
}

function dividirTextoParaTraducao(texto, limite) {
  const palavras = texto.split(/(\s+)/);
  const partes = [];
  let atual = '';

  palavras.forEach(function (palavra) {
    if (atual.length + palavra.length <= limite) {
      atual += palavra;
      return;
    }

    if (atual.trim()) {
      partes.push(atual.trim());
    }

    atual = palavra.trimStart();
  });

  if (atual.trim()) {
    partes.push(atual.trim());
  }

  return partes;
}

function normalizarHistoriaTraduzida(texto) {
  return String(texto)
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .trim();
}

/* --------------------------------------------------------------------------
   ITENS DE EVOLUCAO
   So os itens que fazem alguem evoluir. O resto do saco de itens da PokeAPI
   nao interessa aqui. O que faltar cai no arrumarTexto, igual habilidade.
   -------------------------------------------------------------------------- */
const ITENS = {
  'pt-BR': {
    'fire-stone': 'a Pedra do Fogo',        'water-stone': 'a Pedra da Água',
    'thunder-stone': 'a Pedra do Trovão',   'leaf-stone': 'a Pedra da Folha',
    'moon-stone': 'a Pedra da Lua',         'sun-stone': 'a Pedra do Sol',
    'shiny-stone': 'a Pedra Brilhante',     'dusk-stone': 'a Pedra do Crepúsculo',
    'dawn-stone': 'a Pedra da Aurora',      'ice-stone': 'a Pedra do Gelo',
    'oval-stone': 'a Pedra Oval',           'kings-rock': 'a Coroa do Rei',
    'metal-coat': 'o Revestimento de Metal','dragon-scale': 'a Escama de Dragão',
    'up-grade': 'o Upgrade',                'dubious-disc': 'o Disco Duvidoso',
    'protector': 'o Protetor',              'electirizer': 'o Eletrizador',
    'magmarizer': 'o Magmatizador',         'reaper-cloth': 'o Manto do Ceifador',
    'razor-claw': 'a Garra Afiada',         'razor-fang': 'a Presa Afiada',
    'deep-sea-tooth': 'o Dente do Mar Profundo',
    'deep-sea-scale': 'a Escama do Mar Profundo',
    'prism-scale': 'a Escama Prismática',   'sachet': 'o Sachê',
    'whipped-dream': 'o Creme Chantili',    'tart-apple': 'a Maçã Azeda',
    'sweet-apple': 'a Maçã Doce',           'syrupy-apple': 'a Maçã Melada',
    'cracked-pot': 'o Bule Rachado',        'chipped-pot': 'o Bule Lascado',
    'galarica-cuff': 'o Bracelete de Galarica',
    'galarica-wreath': 'a Coroa de Galarica',
    'black-augurite': 'a Augurita Negra',   'peat-block': 'o Bloco de Turfa',
    'linking-cord': 'o Cordão de Ligação',  'metal-alloy': 'a Liga de Metal',
    'auspicious-armor': 'a Armadura Auspiciosa',
    'malicious-armor': 'a Armadura Maliciosa',
    'scroll-of-darkness': 'o Pergaminho das Trevas',
    'scroll-of-waters': 'o Pergaminho das Águas',
    'leaders-crest': 'o Brasão do Líder',   'gimmighoul-coin': 'a Moeda de Gimmighoul',
    // Estes dois ficam com o nome em ingles que o site ja mostrava.
    'strawberry-sweet': 'Strawberry Sweet', 'unremarkable-teacup': 'Unremarkable Teacup'
  },
  // Campo names de /item na PokeAPI, idioma en, lido em 2026-11-28
  // (os dois ultimos itens, em 2026-11-29).
  en: {
    'fire-stone': 'Fire Stone',
    'water-stone': 'Water Stone',
    'thunder-stone': 'Thunder Stone',
    'leaf-stone': 'Leaf Stone',
    'moon-stone': 'Moon Stone',
    'sun-stone': 'Sun Stone',
    'shiny-stone': 'Shiny Stone',
    'dusk-stone': 'Dusk Stone',
    'dawn-stone': 'Dawn Stone',
    'ice-stone': 'Ice Stone',
    'oval-stone': 'Oval Stone',
    'kings-rock': 'King’s Rock',
    'metal-coat': 'Metal Coat',
    'dragon-scale': 'Dragon Scale',
    'up-grade': 'Upgrade',
    'dubious-disc': 'Dubious Disc',
    protector: 'Protector',
    electirizer: 'Electirizer',
    magmarizer: 'Magmarizer',
    'reaper-cloth': 'Reaper Cloth',
    'razor-claw': 'Razor Claw',
    'razor-fang': 'Razor Fang',
    'deep-sea-tooth': 'Deep Sea Tooth',
    'deep-sea-scale': 'Deep Sea Scale',
    'prism-scale': 'Prism Scale',
    sachet: 'Sachet',
    'whipped-dream': 'Whipped Dream',
    'tart-apple': 'Tart Apple',
    'sweet-apple': 'Sweet Apple',
    'syrupy-apple': 'Syrupy Apple',
    'cracked-pot': 'Cracked Pot',
    'chipped-pot': 'Chipped Pot',
    'galarica-cuff': 'Galarica Cuff',
    'galarica-wreath': 'Galarica Wreath',
    'black-augurite': 'Black Augurite',
    'peat-block': 'Peat Block',
    'linking-cord': 'Linking Cord',
    'metal-alloy': 'Metal Alloy',
    'auspicious-armor': 'Auspicious Armor',
    'malicious-armor': 'Malicious Armor',
    'scroll-of-darkness': 'Scroll of Darkness',
    'scroll-of-waters': 'Scroll of Waters',
    'leaders-crest': 'Leader’s Crest',
    'gimmighoul-coin': 'Gimmighoul Coin',
    'strawberry-sweet': 'Strawberry Sweet',
    'unremarkable-teacup': 'Unremarkable Teacup'
  },
  // Campo names de /item na PokeAPI, idioma es, lido em 2026-11-28
  // (os dois ultimos itens, em 2026-11-29).
  es: {
    'fire-stone': 'Piedra Fuego',
    'water-stone': 'Piedra Agua',
    'thunder-stone': 'Piedra Trueno',
    'leaf-stone': 'Piedra Hoja',
    'moon-stone': 'Piedra Lunar',
    'sun-stone': 'Piedra Solar',
    'shiny-stone': 'Piedra Día',
    'dusk-stone': 'Piedra Noche',
    'dawn-stone': 'Piedra Alba',
    'ice-stone': 'Piedra Hielo',
    'oval-stone': 'Piedra Oval',
    'kings-rock': 'Roca del Rey',
    'metal-coat': 'Revest. Metálico',
    'dragon-scale': 'Escama Dragón',
    'up-grade': 'Mejora',
    'dubious-disc': 'Disco Extraño',
    protector: 'Protector',
    electirizer: 'Electrizador',
    magmarizer: 'Magmatizador',
    'reaper-cloth': 'Tela Terrible',
    'razor-claw': 'Garra Afilada',
    'razor-fang': 'Colmillo Agudo',
    'deep-sea-tooth': 'Diente Marino',
    'deep-sea-scale': 'Escama Marina',
    'prism-scale': 'Escama Bella',
    sachet: 'Saquito Fragante',
    'whipped-dream': 'Dulce de Nata',
    'tart-apple': 'Manzana Ácida',
    'sweet-apple': 'Manzana Dulce',
    'syrupy-apple': 'Manzana Melosa',
    'cracked-pot': 'Tetera Agrietada',
    'chipped-pot': 'Tetera Rota',
    'galarica-cuff': 'Brazal Galanuez',
    'galarica-wreath': 'Corona Galanuez',
    'black-augurite': 'Mineral Negro',
    'peat-block': 'Bloque de Turba',
    'linking-cord': 'Cordón Unión',
    'metal-alloy': 'Metal Compuesto',
    'auspicious-armor': 'Armadura Auspiciosa',
    'malicious-armor': 'Armadura Maldita',
    'scroll-of-darkness': 'Manuscrito Sombras',
    'scroll-of-waters': 'Manuscrito Aguas',
    'leaders-crest': 'Distintivo de Líder',
    'gimmighoul-coin': 'Moneda de Gimmighoul',
    'strawberry-sweet': 'Confite Fresa',
    'unremarkable-teacup': 'Cuenco Mediocre'
  }
};

function traduzirItem(nomeIngles) {
  return traduzirDado(ITENS, nomeIngles);
}

/* --------------------------------------------------------------------------
   O "COMO EVOLUIR" EM UMA FRASE.

   A PokeAPI descreve a evolucao como uma ficha de campos soltos: gatilho,
   nivel minimo, item, hora do dia, amizade, local... Quase todos vem nulos.
   Aqui os que sobraram viram uma frase so: uma acao principal (o gatilho)
   mais as condicoes penduradas nela.

   Eevee e o caso que mais aparece: Vaporeon sai de "use-item + water-stone",
   Umbreon de "level-up + min_happiness 160 + night".
   -------------------------------------------------------------------------- */
function descreverEvolucao(detalhe) {
  if (!detalhe) return '';

  const gatilho = (detalhe.trigger && detalhe.trigger.name) || '';
  const condicoes = [];

  // A acao principal. Quando o gatilho ja carrega o dado que interessa
  // (o item usado, o nivel exigido), ele entra logo na frase de abertura.
  let frase;
  if (gatilho === 'use-item' && detalhe.item) {
    frase = t('evolucao.usar-item', { item: traduzirItem(detalhe.item.name) });
  } else if (gatilho === 'level-up' && detalhe.min_level) {
    frase = t('evolucao.nivel', { nivel: detalhe.min_level });
  } else if (gatilho === 'trade' && detalhe.trade_species) {
    frase = t('evolucao.trocar-por', { pokemon: arrumarTexto(detalhe.trade_species.name) });
  } else {
    // Os gatilhos sao a lista fechada do /evolution-trigger, em evolucao.gatilho.*
    // no js/textos.js. Gatilho fora dela vira o "other".
    const chave = 'evolucao.gatilho.' + gatilho;
    frase = temTexto(chave) ? t(chave) : t('evolucao.gatilho.other');
  }

  // As condicoes penduradas. Cada if so entra se a API mandou o campo.
  if (gatilho !== 'use-item' && detalhe.item) {
    condicoes.push(t('evolucao.cond.usando', { item: traduzirItem(detalhe.item.name) }));
  }
  if (gatilho !== 'level-up' && detalhe.min_level) {
    condicoes.push(t('evolucao.cond.nivel', { nivel: detalhe.min_level }));
  }
  if (detalhe.held_item) {
    condicoes.push(t('evolucao.cond.segurando', { item: traduzirItem(detalhe.held_item.name) }));
  }
  if (detalhe.min_happiness) {
    condicoes.push(t('evolucao.cond.amizade', { valor: detalhe.min_happiness }));
  }
  if (detalhe.min_affection) {
    condicoes.push(t('evolucao.cond.afeto', { valor: detalhe.min_affection }));
  }
  if (detalhe.min_beauty) {
    condicoes.push(t('evolucao.cond.beleza', { valor: detalhe.min_beauty }));
  }
  const momento = 'evolucao.momento.' + detalhe.time_of_day;
  if (detalhe.time_of_day && temTexto(momento)) {
    condicoes.push(t(momento));
  }
  if (detalhe.known_move) {
    condicoes.push(t('evolucao.cond.golpe', { golpe: arrumarTexto(detalhe.known_move.name) }));
  }
  if (detalhe.known_move_type) {
    condicoes.push(t('evolucao.cond.tipo-golpe', { tipo: traduzirTipo(detalhe.known_move_type.name) }));
  }
  if (detalhe.location) {
    condicoes.push(t('evolucao.cond.local', { local: arrumarTexto(detalhe.location.name) }));
  }
  if (detalhe.near_special_rock) {
    condicoes.push(t('evolucao.cond.pedra'));
  }
  if (detalhe.gender === 1) condicoes.push(t('evolucao.cond.femea'));
  if (detalhe.gender === 2) condicoes.push(t('evolucao.cond.macho'));
  if (detalhe.needs_overworld_rain) {
    condicoes.push(t('evolucao.cond.chuva'));
  }
  if (detalhe.party_species) {
    condicoes.push(t('evolucao.cond.pokemon-equipe', { pokemon: arrumarTexto(detalhe.party_species.name) }));
  }
  if (detalhe.party_type) {
    condicoes.push(t('evolucao.cond.tipo-equipe', { tipo: traduzirTipo(detalhe.party_type.name) }));
  }
  if (detalhe.relative_physical_stats === 1)  condicoes.push(t('evolucao.cond.ataque-maior'));
  if (detalhe.relative_physical_stats === 0)  condicoes.push(t('evolucao.cond.ataque-igual'));
  if (detalhe.relative_physical_stats === -1) condicoes.push(t('evolucao.cond.defesa-maior'));
  if (detalhe.turn_upside_down) {
    condicoes.push(t('evolucao.cond.cabeca-para-baixo'));
  }

  return condicoes.length > 0 ? frase + ' ' + condicoes.join(', ') : frase;
}
