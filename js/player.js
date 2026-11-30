/* ==========================================================================
   PLAYER DE MUSICA
   Botao flutuante (pokebola) no canto inferior direito. Ao clicar abre um
   painel com: lista de faixas, play/pause, anterior/proxima, barra de tempo,
   volume e botao de recolher.

   Este arquivo e autossuficiente: ele cria o proprio HTML, entao funciona
   em qualquer pagina so com a tag <script src="js/player.js"></script>
   antes do </body>.

   As musicas ficam na pasta audio/ e os discos em img/. Para adicionar uma
   musica nova: coloque o mp3 em audio/ e acrescente uma linha em FAIXAS.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     CONFIGURACAO
     ------------------------------------------------------------------------ */

  // A ordem aqui e a ordem do player.
  const FAIXAS = [
    { nome: 'Game Freak Logo',      sub: 'Abertura',         url: 'audio/game-freak-logo.mp3' },
    { nome: 'Title Screen',         sub: 'Tela de título',   url: 'audio/title-screen.mp3' },
    { nome: 'Battle! Wild Pokémon', sub: 'Batalha selvagem', url: 'audio/battle-wild-pokemon.mp3' },
    { nome: 'Mt. Moon',             sub: 'Caverna',          url: 'audio/mt-moon.mp3' },
    { nome: 'Celadon City',         sub: 'Cidade',           url: 'audio/celadon-city.mp3' }
  ];

  // Os discos se revezam: faixa 1 = amarelo, faixa 2 = roxo, faixa 3 = amarelo...
  const DISCOS = ['img/disco-1.png', 'img/disco-2.png'];

  const CHAVE_VOLUME = 'optimusdex-player-volume';
  const VOLUME_PADRAO = 70;

  // Qual disco pertence a qual faixa. O resto do indice por 2 da 0, 1, 0, 1...
  function discoDaFaixa(indice) {
    return DISCOS[indice % DISCOS.length];
  }

  // Carrega os discos de antemao, para nao piscar na primeira troca de faixa.
  DISCOS.forEach(function (src) {
    new Image().src = src;
  });

  /* ------------------------------------------------------------------------
     ICONES (pixel art em grade 16x16, usam a cor do texto)
     ------------------------------------------------------------------------ */

  function icone(desenho) {
    return '<svg class="pm-icone" viewBox="0 0 16 16" aria-hidden="true" focusable="false" ' +
           'shape-rendering="crispEdges" fill="currentColor">' + desenho + '</svg>';
  }

  const ICONES = {
    nota:     icone('<path d="M9 2h2v10H9z M11 3h2v2h-2z M13 5h1v3h-1z M5 9h4v1H5z M4 10h6v3H4z M5 13h4v1H5z"/>'),
    play:     icone('<path d="M4 2h2v12H4z M6 4h2v8H6z M8 6h2v4H8z M10 7h2v2h-2z"/>'),
    pausa:    icone('<path d="M4 3h3v10H4z M9 3h3v10H9z"/>'),
    anterior: icone('<path d="M3 3h2v10H3z M11 3h2v10h-2z M9 4h2v8H9z M7 6h2v4H7z M5 7h2v2H5z"/>'),
    proxima:  icone('<path d="M11 3h2v10h-2z M3 3h2v10H3z M5 4h2v8H5z M7 6h2v4H7z M9 7h2v2H9z"/>'),
    volume:   icone('<path d="M2 6h3v4H2z M5 5h2v6H5z M7 3h2v10H7z M11 6h1v4h-1z M13 4h1v8h-1z"/>'),
    mudo:     icone('<path d="M2 6h3v4H2z M5 5h2v6H5z M7 3h2v10H7z"/>' +
                    '<path d="M10.5 6l4 4M14.5 6l-4 4" stroke="currentColor" stroke-width="1.5" fill="none"/>'),
    recolher: icone('<path d="M3 5h2v2H3z M5 7h2v2H5z M7 9h2v2H7z M9 7h2v2H9z M11 5h2v2h-2z"/>'),
    repetir:  icone('<path d="M2 5h10v2H2z M12 5h2v6h-2z M4 11h10v2H4z M2 7h2v6H2z"/>')
  };

  /* ------------------------------------------------------------------------
     ESTADO
     ------------------------------------------------------------------------ */

  const audio = new Audio();
  audio.preload = 'none';   // so baixa o mp3 quando a pessoa escolhe a faixa

  let indiceAtual = -1;     // -1 = nenhuma faixa escolhida ainda
  let idQuadro = 0;         // id do requestAnimationFrame da barra de tempo

  /* ------------------------------------------------------------------------
     HTML
     ------------------------------------------------------------------------ */

  const raiz = document.createElement('div');
  raiz.className = 'player-musica';
  raiz.innerHTML =
    '<section class="pm-painel" id="pm-painel" aria-label="Player de música" hidden>' +

      '<div class="pm-topo">' +
        '<h2 class="pm-titulo">Rádio Dex</h2>' +
        '<button type="button" class="pm-btn pm-btn-pequeno" data-pm="recolher" ' +
                'aria-label="Recolher o player">' + ICONES.recolher + '</button>' +
      '</div>' +

      '<div class="pm-agora">' +
        '<div class="pm-sprite"><img alt="" data-pm="disco" hidden></div>' +
        '<div class="pm-texto">' +
          '<p class="pm-nome" data-pm="nome">Escolha uma faixa</p>' +
          '<p class="pm-sub" data-pm="sub">&nbsp;</p>' +
        '</div>' +
      '</div>' +

      '<div class="pm-tempo">' +
        '<span class="pm-hora" data-pm="hora-atual">0:00</span>' +
        '<input type="range" class="pm-range pm-range-tempo" min="0" max="1000" value="0" ' +
               'step="1" aria-label="Posição da música" data-pm="tempo" disabled>' +
        '<span class="pm-hora" data-pm="hora-total">0:00</span>' +
      '</div>' +

      '<div class="pm-controles">' +
        '<button type="button" class="pm-btn" data-pm="anterior" aria-label="Faixa anterior">' + ICONES.anterior + '</button>' +
        '<button type="button" class="pm-btn pm-btn-play" data-pm="play" aria-label="Tocar" aria-pressed="false">' + ICONES.play + '</button>' +
        '<button type="button" class="pm-btn" data-pm="proxima" aria-label="Próxima faixa">' + ICONES.proxima + '</button>' +
        '<button type="button" class="pm-btn" data-pm="repetir" aria-label="Repetir esta faixa" aria-pressed="false">' + ICONES.repetir + '</button>' +
      '</div>' +

      '<div class="pm-volume">' +
        '<button type="button" class="pm-btn pm-btn-pequeno" data-pm="mudo" aria-label="Tirar o som" aria-pressed="false">' + ICONES.volume + '</button>' +
        '<input type="range" class="pm-range pm-range-volume" min="0" max="100" value="' + VOLUME_PADRAO + '" ' +
               'aria-label="Volume" data-pm="volume">' +
      '</div>' +

      '<p class="pm-aviso" data-pm="aviso" hidden></p>' +
      '<ul class="pm-lista" data-pm="lista" aria-label="Faixas"></ul>' +

    '</section>' +

    '<button type="button" class="pm-fab" data-pm="fab" aria-label="Abrir player de música" ' +
            'aria-expanded="false" aria-controls="pm-painel">' +
      '<span class="pm-fab-centro">' +
        '<span class="pm-fab-nota">' + ICONES.nota + '</span>' +
        '<span class="pm-fab-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '</span>' +
    '</button>';

  document.body.appendChild(raiz);

  // atalho para achar as pecas pelo data-pm
  function peca(nome) {
    return raiz.querySelector('[data-pm="' + nome + '"]');
  }

  const painel = raiz.querySelector('.pm-painel');
  const fab = peca('fab');
  const btnRecolher = peca('recolher');
  const btnPlay = peca('play');
  const btnAnterior = peca('anterior');
  const btnProxima = peca('proxima');
  const btnRepetir = peca('repetir');
  const btnMudo = peca('mudo');
  const barraTempo = peca('tempo');
  const barraVolume = peca('volume');
  const elHoraAtual = peca('hora-atual');
  const elHoraTotal = peca('hora-total');
  const elNome = peca('nome');
  const elSub = peca('sub');
  const elDisco = peca('disco');
  const elAviso = peca('aviso');
  const elLista = peca('lista');

  /* ------------------------------------------------------------------------
     ABRIR E RECOLHER
     Recolher so esconde o painel: a musica continua tocando (ou pausada)
     do jeito que estava. O botao flutuante mostra o estado.
     ------------------------------------------------------------------------ */

  function abrirPainel(abrir) {
    painel.hidden = !abrir;
    fab.setAttribute('aria-expanded', String(abrir));
    fab.setAttribute('aria-label', abrir ? 'Recolher o player de música' : 'Abrir player de música');

    if (abrir) btnPlay.focus();
  }

  fab.addEventListener('click', function () {
    abrirPainel(painel.hidden);
  });

  btnRecolher.addEventListener('click', function () {
    abrirPainel(false);
    fab.focus();
  });

  // Esc fecha o painel quando o foco esta dentro do player
  raiz.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && !painel.hidden) {
      abrirPainel(false);
      fab.focus();
    }
  });

  /* ------------------------------------------------------------------------
     LISTA DE FAIXAS
     ------------------------------------------------------------------------ */

  function mostrarAviso(texto) {
    elAviso.textContent = texto || '';
    elAviso.hidden = !texto;
  }

  function desenharLista() {
    FAIXAS.forEach(function (faixa, i) {
      const item = document.createElement('li');
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'pm-faixa';
      botao.dataset.indice = i;

      const miniatura = document.createElement('img');
      miniatura.alt = '';
      miniatura.src = discoDaFaixa(i);

      const nome = document.createElement('span');
      nome.className = 'pm-faixa-nome';
      nome.textContent = faixa.nome;

      const marca = document.createElement('span');
      marca.className = 'pm-faixa-marca';
      marca.setAttribute('aria-hidden', 'true');

      botao.append(miniatura, nome, marca);
      botao.addEventListener('click', function () {
        escolherFaixa(i, true);
      });

      item.appendChild(botao);
      elLista.appendChild(item);
    });
  }

  function marcarFaixaAtual() {
    elLista.querySelectorAll('.pm-faixa').forEach(function (botao) {
      const ativa = Number(botao.dataset.indice) === indiceAtual;
      botao.classList.toggle('ativa', ativa);
      botao.setAttribute('aria-current', ativa ? 'true' : 'false');
    });
  }

  /* ------------------------------------------------------------------------
     ESCOLHER E TOCAR
     ------------------------------------------------------------------------ */

  function escolherFaixa(indice, tocar) {
    // da a volta: depois da ultima vem a primeira e vice-versa
    indiceAtual = (indice + FAIXAS.length) % FAIXAS.length;
    const faixa = FAIXAS[indiceAtual];

    audio.src = faixa.url;
    audio.currentTime = 0;

    elNome.textContent = faixa.nome;
    elSub.textContent = faixa.sub || '';

    // o disco do card acompanha a faixa: amarelo, roxo, amarelo...
    elDisco.src = discoDaFaixa(indiceAtual);
    elDisco.hidden = false;

    mostrarAviso('');
    marcarFaixaAtual();
    atualizarProgresso();

    if (tocar) tocarAudio();
  }

  function tocarAudio() {
    // play() devolve uma Promise: ela falha se o arquivo nao carrega
    audio.play().catch(function () {
      mostrarAviso('Não foi possível tocar esta faixa.');
    });
  }

  btnPlay.addEventListener('click', function () {
    // sem faixa escolhida ainda: comeca pela primeira
    if (indiceAtual === -1) {
      escolherFaixa(0, true);
      return;
    }

    if (audio.paused) {
      // se a faixa ja terminou, recomeca do zero
      if (audio.ended) audio.currentTime = 0;
      tocarAudio();
    } else {
      audio.pause();
    }
  });

  btnAnterior.addEventListener('click', function () {
    // passou de 3s: volta pro comeco; senao vai pra faixa anterior
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
    } else {
      escolherFaixa(indiceAtual === -1 ? 0 : indiceAtual - 1, !audio.paused || indiceAtual === -1);
    }
  });

  btnProxima.addEventListener('click', function () {
    escolherFaixa(indiceAtual + 1, !audio.paused || indiceAtual === -1);
  });

  btnRepetir.addEventListener('click', function () {
    audio.loop = !audio.loop;
    btnRepetir.setAttribute('aria-pressed', String(audio.loop));
    btnRepetir.classList.toggle('ligado', audio.loop);
  });

  /* ------------------------------------------------------------------------
     ESTADO TOCANDO / PAUSADO
     Quem manda na interface sao os eventos do proprio <audio>.
     ------------------------------------------------------------------------ */

  function atualizarEstado() {
    const tocando = !audio.paused;

    raiz.classList.toggle('tocando', tocando);
    btnPlay.setAttribute('aria-pressed', String(tocando));
    btnPlay.setAttribute('aria-label', tocando ? 'Pausar' : 'Tocar');
    btnPlay.innerHTML = tocando ? ICONES.pausa : ICONES.play;

    cancelAnimationFrame(idQuadro);
    if (tocando) {
      idQuadro = requestAnimationFrame(quadro);
    } else {
      atualizarProgresso();
    }
  }

  audio.addEventListener('play', atualizarEstado);
  audio.addEventListener('pause', atualizarEstado);

  // acabou a faixa: se nao esta em repeticao, passa pra proxima
  audio.addEventListener('ended', function () {
    escolherFaixa(indiceAtual + 1, true);
  });

  audio.addEventListener('error', function () {
    // ignora o erro de "src vazio" do estado inicial
    if (!audio.getAttribute('src')) return;
    mostrarAviso('Não foi possível carregar esta faixa.');
    atualizarEstado();
  });

  audio.addEventListener('loadedmetadata', atualizarProgresso);
  audio.addEventListener('durationchange', atualizarProgresso);

  /* ------------------------------------------------------------------------
     BARRA DE TEMPO
     O max da barra e sempre 1000 (milesimos da duracao), assim ela nunca
     recebe NaN quando a duracao ainda nao carregou.
     ------------------------------------------------------------------------ */

  function formatarTempo(segundos) {
    if (!isFinite(segundos) || segundos < 0) segundos = 0;
    const m = Math.floor(segundos / 60);
    const s = Math.floor(segundos % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function atualizarProgresso() {
    const duracao = audio.duration;
    const temDuracao = isFinite(duracao) && duracao > 0;
    const fracao = temDuracao ? Math.min(audio.currentTime / duracao, 1) : 0;

    barraTempo.disabled = !temDuracao;
    barraTempo.value = Math.round(fracao * 1000);
    barraTempo.style.setProperty('--p', (fracao * 100) + '%');

    elHoraAtual.textContent = formatarTempo(audio.currentTime);
    elHoraTotal.textContent = formatarTempo(temDuracao ? duracao : 0);
  }

  // enquanto toca, redesenha a barra a cada quadro (fica mais suave que o
  // evento timeupdate, que so dispara umas 4 vezes por segundo)
  function quadro() {
    atualizarProgresso();
    if (!audio.paused) idQuadro = requestAnimationFrame(quadro);
  }

  // arrastar a barra muda o ponto da musica
  barraTempo.addEventListener('input', function () {
    const duracao = audio.duration;
    if (!isFinite(duracao) || duracao <= 0) return;
    audio.currentTime = (barraTempo.value / 1000) * duracao;
    atualizarProgresso();
  });

  /* ------------------------------------------------------------------------
     VOLUME
     ------------------------------------------------------------------------ */

  function lerVolumeSalvo() {
    try {
      const salvo = localStorage.getItem(CHAVE_VOLUME);
      if (salvo !== null && !isNaN(Number(salvo))) {
        return Math.min(100, Math.max(0, Number(salvo)));
      }
    } catch (erro) { /* localStorage bloqueado: usa o padrao */ }
    return VOLUME_PADRAO;
  }

  function salvarVolume(valor) {
    try { localStorage.setItem(CHAVE_VOLUME, String(valor)); } catch (erro) { /* ignora */ }
  }

  function atualizarVolume() {
    const valor = audio.muted ? 0 : Math.round(audio.volume * 100);

    barraVolume.value = valor;
    barraVolume.style.setProperty('--p', valor + '%');

    btnMudo.setAttribute('aria-pressed', String(audio.muted));
    btnMudo.setAttribute('aria-label', audio.muted ? 'Voltar o som' : 'Tirar o som');
    btnMudo.innerHTML = (audio.muted || valor === 0) ? ICONES.mudo : ICONES.volume;
    btnMudo.classList.toggle('ligado', audio.muted);
  }

  // volumechange acontece sempre que volume ou mudo mudam
  audio.addEventListener('volumechange', atualizarVolume);

  barraVolume.addEventListener('input', function () {
    audio.muted = false;
    audio.volume = barraVolume.value / 100;
    salvarVolume(barraVolume.value);
  });

  btnMudo.addEventListener('click', function () {
    audio.muted = !audio.muted;
  });

  /* ------------------------------------------------------------------------
     CONTINUAR ENTRE PAGINAS
     Cada pagina do site e um HTML separado, entao ao navegar o player e
     recriado. Para a musica nao recomecar, a faixa, o ponto da musica, se
     estava tocando, o repetir e o painel aberto ficam no sessionStorage
     (vale so para esta aba) e sao restaurados aqui.
     ------------------------------------------------------------------------ */

  const CHAVE_ESTADO = 'optimusdex-player-estado';

  function salvarEstado() {
    if (indiceAtual === -1) return;
    try {
      sessionStorage.setItem(CHAVE_ESTADO, JSON.stringify({
        indice: indiceAtual,
        tempo: audio.currentTime,
        tocando: !audio.paused && !audio.ended,
        repetir: audio.loop,
        aberto: !painel.hidden
      }));
    } catch (erro) { /* sessionStorage bloqueado: segue sem lembrar */ }
  }

  function restaurarEstado() {
    let salvo = null;
    try {
      salvo = JSON.parse(sessionStorage.getItem(CHAVE_ESTADO));
    } catch (erro) { /* ignora */ }

    if (!salvo || typeof salvo.indice !== 'number' ||
        salvo.indice < 0 || salvo.indice >= FAIXAS.length) return;

    audio.preload = 'metadata';
    escolherFaixa(salvo.indice, false);

    const tempo = Number(salvo.tempo) || 0;
    if (tempo > 0) {
      audio.currentTime = tempo;
      atualizarProgresso();
    }

    if (salvo.repetir) {
      audio.loop = true;
      btnRepetir.setAttribute('aria-pressed', 'true');
      btnRepetir.classList.add('ligado');
    }

    if (salvo.aberto) {
      painel.hidden = false;
      fab.setAttribute('aria-expanded', 'true');
      fab.setAttribute('aria-label', 'Recolher o player de música');
    }

    // O navegador pode barrar o play() automatico numa pagina nova. Se
    // barrar, o player fica pausado no mesmo ponto, sem mostrar erro.
    if (salvo.tocando) audio.play().catch(function () {});
  }

  window.addEventListener('pagehide', salvarEstado);
  audio.addEventListener('timeupdate', salvarEstado);
  audio.addEventListener('play', salvarEstado);
  audio.addEventListener('pause', salvarEstado);
  btnRepetir.addEventListener('click', salvarEstado);
  fab.addEventListener('click', salvarEstado);
  btnRecolher.addEventListener('click', salvarEstado);

  /* ------------------------------------------------------------------------
     INICIO
     ------------------------------------------------------------------------ */

  desenharLista();
  audio.volume = lerVolumeSalvo() / 100;
  atualizarVolume();
  atualizarProgresso();
  atualizarEstado();
  restaurarEstado();
})();
