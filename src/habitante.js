// O habitante: um filhote de pinguim de pixel art que mora em cima do dock. As poses ficam num atlas
// (pinguim/pinguim.png, embutido pelo montar.mjs): uma linha por ação, células de 48 × 52 com os pés no meio
// da última linha. Aqui ficam as regras puras: o desenho do atlas e qual pose vale agora.

const ATLAS_DO_PINGUIM = {largura:48, altura:52, colunas:8, linhas:10};
const ACOES_DO_PINGUIM = {
  parado:{linha:0, quadros:3},          // base, respirando e piscando
  andando:{linha:1, quadros:8},
  'guarda-chuva':{linha:2, quadros:6},  // abre (1 a 4) e fecha (5 e 6)
  comemorando:{linha:3, quadros:6},
  'dia-limpo':{linha:4, quadros:8},
  dormindo:{linha:5, quadros:2},
  cafe:{linha:6, quadros:6},
  musica:{linha:7, quadros:6},
  escrevendo:{linha:8, quadros:8},      // senta ao notebook (1 e 2) e digita (3 a 6)
  sorvete:{linha:9, quadros:8}
};

// Sem comemoração em curso, a pose vem da hora e do tempo: dorme à noite, abre o guarda-chuva na chuva e toma
// sorvete acima de 28 °C.
function poseDoMomento(momento, tempo, temperatura = null) {
  if (momento === 'noite') return 'dormindo';
  if (['chuva', 'garoa', 'trovoada'].includes(tempo)) return 'guarda-chuva';
  if (Number.isFinite(temperatura) && temperatura > 28) return 'sorvete';
  return 'parado';
}

// De vez em quando, parado, ele toma café (das 5h às 11h) ou escuta música (no resto do dia).
function variacaoDoParado(hora) {
  return hora >= 5 && hora < 11 ? 'cafe' : 'musica';
}

// A pose da vez: a comemoração vale sobre tudo; enquanto você escreve, ele digita no notebook (até de noite);
// depois a noite, a chuva e o calor; a variação só troca o parado.
function poseDoHabitante({comemoracao = null, escrevendo = false, momento, tempo, temperatura = null, variacao = null} = {}) {
  if (comemoracao) return comemoracao;
  if (escrevendo) return 'escrevendo';
  const pose = poseDoMomento(momento, tempo, temperatura);
  return pose === 'parado' && variacao ? variacao : pose;
}
