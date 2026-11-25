// A letra do EON: um alfabeto em pixels, desenhado como os ícones. Cada letra mora numa grade de 12 linhas:
// 0–1 acento das maiúsculas, 3–9 corpo da maiúscula, 5–9 corpo da minúscula, 10–11 descendentes.
// Os títulos, os números e o relógio são desenhados com ela; o texto de verdade fica junto, escondido,
// para leitores de tela, busca e cópia.

const LINHAS_DA_LETRA = 12;
const TOPO_DA_MAIUSCULA = 3, BASE_DA_LETRA = 9;

// Maiúsculas, algarismos e sinais: 7 linhas a partir do topo da maiúscula (as que descem têm 9).
const DESENHOS_ALTOS = {
  A:[' ### ','#   #','#   #','#####','#   #','#   #','#   #'],
  B:['#### ','#   #','#   #','#### ','#   #','#   #','#### '],
  C:[' ### ','#   #','#    ','#    ','#    ','#   #',' ### '],
  D:['#### ','#   #','#   #','#   #','#   #','#   #','#### '],
  E:['#####','#    ','#    ','#### ','#    ','#    ','#####'],
  F:['#####','#    ','#    ','#### ','#    ','#    ','#    '],
  G:[' ### ','#   #','#    ','# ###','#   #','#   #',' ####'],
  H:['#   #','#   #','#   #','#####','#   #','#   #','#   #'],
  I:['###',' # ',' # ',' # ',' # ',' # ','###'],
  J:['  ###','    #','    #','    #','    #','#   #',' ### '],
  K:['#   #','#  # ','# #  ','##   ','# #  ','#  # ','#   #'],
  L:['#    ','#    ','#    ','#    ','#    ','#    ','#####'],
  M:['#   #','## ##','# # #','# # #','#   #','#   #','#   #'],
  N:['#   #','##  #','# # #','#  ##','#   #','#   #','#   #'],
  O:[' ### ','#   #','#   #','#   #','#   #','#   #',' ### '],
  P:['#### ','#   #','#   #','#### ','#    ','#    ','#    '],
  Q:[' ### ','#   #','#   #','#   #','# # #','#  # ',' ## #'],
  R:['#### ','#   #','#   #','#### ','# #  ','#  # ','#   #'],
  S:[' ####','#    ','#    ',' ### ','    #','    #','#### '],
  T:['#####','  #  ','  #  ','  #  ','  #  ','  #  ','  #  '],
  U:['#   #','#   #','#   #','#   #','#   #','#   #',' ### '],
  V:['#   #','#   #','#   #','#   #','#   #',' # # ','  #  '],
  W:['#   #','#   #','#   #','# # #','# # #','## ##','#   #'],
  X:['#   #','#   #',' # # ','  #  ',' # # ','#   #','#   #'],
  Y:['#   #','#   #',' # # ','  #  ','  #  ','  #  ','  #  '],
  Z:['#####','    #','   # ','  #  ',' #   ','#    ','#####'],
  0:[' ### ','#   #','#  ##','# # #','##  #','#   #',' ### '],
  1:['  #  ',' ##  ','  #  ','  #  ','  #  ','  #  ',' ### '],
  2:[' ### ','#   #','    #','   # ','  #  ',' #   ','#####'],
  3:['#####','   # ','  #  ','   # ','    #','#   #',' ### '],
  4:['   # ','  ## ',' # # ','#  # ','#####','   # ','   # '],
  5:['#####','#    ','#### ','    #','    #','#   #',' ### '],
  6:['  ## ',' #   ','#    ','#### ','#   #','#   #',' ### '],
  7:['#####','    #','   # ','  #  ',' #   ',' #   ',' #   '],
  8:[' ### ','#   #','#   #',' ### ','#   #','#   #',' ### '],
  9:[' ### ','#   #','#   #',' ####','    #','   # ',' ##  '],
  ':':[' ','#',' ',' ',' ','#',' '],
  '.':[' ',' ',' ',' ',' ',' ','#'],
  ',':['  ','  ','  ','  ','  ','  ',' #','# '],
  ';':['  ',' #','  ','  ','  ',' #','# '],
  '-':['   ','   ','   ','###','   ','   ','   '],
  '–':['     ','     ','     ','#####','     ','     ','     '],
  '·':[' ',' ',' ','#',' ',' ',' '],
  '!':['#','#','#','#','#',' ','#'],
  '?':[' ### ','#   #','    #','   # ','  #  ','     ','  #  '],
  '/':['  #','  #',' # ',' # ',' # ','#  ','#  '],
  '%':['##   ','##  #','   # ','  #  ',' #   ','#  ##','   ##'],
  '+':['     ','  #  ','  #  ','#####','  #  ','  #  ','     '],
  '=':['    ','    ','####','    ','####','    ','    '],
  '(':[' #','# ','# ','# ','# ','# ',' #'],
  ')':['# ',' #',' #',' #',' #',' #','# '],
  '[':['##','# ','# ','# ','# ','# ','##'],
  ']':['##',' #',' #',' #',' #',' #','##'],
  '&':[' ##  ','#  # ','# #  ',' #   ','# # #','#  # ',' ## #'],
  "'":['#','#'],
  '"':['# #','# #'],
  '°':[' # ','# #',' # '],
  '#':[' # # ','#####',' # # ',' # # ','#####',' # # ','     '],
  '_':['     ','     ','     ','     ','     ','     ','     ','#####'],
  '>':['#   ',' #  ','  # ','   #','  # ',' #  ','#   '],
  '<':['   #','  # ',' #  ','#   ',' #  ','  # ','   #'],
  '↗':[' ####','   ##','  # #',' #  #','#    ','     ','     ']
};

// Minúsculas: 9 linhas a partir do topo da maiúscula (2 de haste, 5 de corpo, 2 que descem).
const DESENHOS_BAIXOS = {
  a:['     ','     ',' ### ','    #',' ####','#   #',' ####'],
  b:['#    ','#    ','#### ','#   #','#   #','#   #','#### '],
  c:['    ','    ',' ###','#   ','#   ','#   ',' ###'],
  d:['    #','    #',' ####','#   #','#   #','#   #',' ####'],
  e:['     ','     ',' ### ','#   #','#####','#    ',' ### '],
  f:['  ##',' #  ','### ',' #  ',' #  ',' #  ',' #  '],
  g:['     ','     ',' ####','#   #','#   #','#   #',' ####','    #',' ### '],
  h:['#    ','#    ','#### ','#   #','#   #','#   #','#   #'],
  i:['#',' ','#','#','#','#','#'],
  j:['  #','   ','  #','  #','  #','  #','  #','# #',' # '],
  k:['#   ','#   ','#  #','# # ','##  ','# # ','#  #'],
  l:['# ','# ','# ','# ','# ','# ',' #'],
  m:['     ','     ','#### ','# # #','# # #','# # #','# # #'],
  n:['    ','    ','### ','#  #','#  #','#  #','#  #'],
  o:['     ','     ',' ### ','#   #','#   #','#   #',' ### '],
  p:['     ','     ','#### ','#   #','#   #','#   #','#### ','#    ','#    '],
  q:['     ','     ',' ####','#   #','#   #','#   #',' ####','    #','    #'],
  r:['    ','    ','# ##','##  ','#   ','#   ','#   '],
  s:['    ','    ',' ###','#   ',' ## ','   #','### '],
  t:['   ',' # ','###',' # ',' # ',' # ','  #'],
  u:['    ','    ','#  #','#  #','#  #','#  #',' ###'],
  v:['     ','     ','#   #','#   #','#   #',' # # ','  #  '],
  w:['     ','     ','#   #','#   #','# # #','# # #',' # # '],
  x:['     ','     ','#   #',' # # ','  #  ',' # # ','#   #'],
  y:['    ','    ','#  #','#  #','#  #','#  #',' ###','   #','### '],
  z:['    ','    ','####','   #','  # ',' #  ','####']
};

const ACENTOS = {
  '́':['  #',' # '], '̀':['#  ',' # '], '̂':[' # ','# #'],
  '̃':[' ## #','#  # '], '̈':['   ','# #']
};
const CEDILHA = ['  #',' ##'];

// A letra montada na grade inteira, com o acento ou a cedilha da forma decomposta.
const letrasMontadas = new Map();
function letraEmPixels(letra) {
  if (letrasMontadas.has(letra)) return letrasMontadas.get(letra);
  const [base, ...marcas] = letra.normalize('NFD');
  const baixa = DESENHOS_BAIXOS[base];
  const desenho = baixa ?? DESENHOS_ALTOS[base] ?? DESENHOS_ALTOS[base.toLocaleUpperCase('pt-BR')] ??
    ['#####','#   #','#   #','#   #','#   #','#   #','#####'];
  const acento = marcas.map(m => ACENTOS[m]).find(Boolean);
  const largura = Math.max(desenho[0].length, acento?.[0].length ?? 0);
  const recuo = Math.floor((largura - desenho[0].length) / 2);
  const grade = Array.from({length:LINHAS_DA_LETRA}, () => Array(largura).fill(' '));
  const pintar = (linhas, topo, x0) => linhas.forEach((linha, y) => [...linha].forEach((c, x) => {
    if (c === '#' && grade[topo+y]) grade[topo+y][x0+x] = '#';
  }));
  // Na minúscula acentuada o acento toma o lugar do pingo do i.
  pintar(acento && baixa ? desenho.map((linha, y) => y < 2 ? linha.replace(/#/g, ' ') : linha) : desenho, TOPO_DA_MAIUSCULA, recuo);
  if (acento) pintar(acento, baixa ? 2 : 0, Math.floor((largura - acento[0].length) / 2));
  if (marcas.includes('̧')) pintar(CEDILHA, BASE_DA_LETRA + 1, Math.floor((largura - CEDILHA[0].length) / 2));
  const montada = grade.map(linha => linha.join(''));
  letrasMontadas.set(letra, montada);
  return montada;
}

// Uma palavra vira faixas de pixels; o recorte é o mesmo para todas as palavras do letreiro,
// para que fiquem na mesma linha de base.
function palavraEmPixels(palavra, topo, fundo) {
  let x = 0;
  const faixas = [];
  for (const letra of palavra) {
    const linhas = letraEmPixels(letra);
    for (let y = topo; y <= fundo; y++) for (const faixa of linhas[y].matchAll(/#+/g))
      faixas.push('M'+(x+faixa.index)+' '+(y-topo)+'h'+faixa[0].length+'v1h-'+faixa[0].length+'z');
    x += linhas[0].length + 1;
  }
  return {largura:Math.max(x - 1, 1), caminho:faixas.join('')};
}

// O recorte vertical do letreiro: só as linhas que alguma letra usa (acento em cima, descendente embaixo).
function recorteDoLetreiro(texto) {
  const usadas = [...texto.replace(/\s+/g, '')].map(letraEmPixels);
  const usa = y => usadas.some(linhas => linhas[y].includes('#'));
  const topo = usa(0) || usa(1) ? 0 : usa(2) ? 2 : TOPO_DA_MAIUSCULA;
  const fundo = usa(10) || usa(11) ? LINHAS_DA_LETRA - 1 : BASE_DA_LETRA;
  return {topo, fundo};
}

function escaparLetreiro(texto) {
  return String(texto).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
}

// O letreiro: o texto escondido e uma imagem por palavra, para quebrar a linha entre as palavras.
// A medida vem de --px (pixels da tela por pixel da letra), sempre inteira.
function letreiro(texto, classe = '') {
  const limpo = String(texto ?? '').trim();
  const {topo, fundo} = recorteDoLetreiro(limpo);
  const altura = fundo - topo + 1;
  const palavras = limpo.split(/\s+/).filter(Boolean).map(palavra => {
    const {largura, caminho} = palavraEmPixels(palavra, topo, fundo);
    return '<svg aria-hidden="true" focusable="false" viewBox="0 0 '+largura+' '+altura+'" style="--colunas:'+largura+';--linhas:'+altura+
      '" fill="currentColor" shape-rendering="crispEdges"><path d="'+caminho+'"/></svg>';
  });
  return '<span class="letreiro'+(classe ? ' '+classe : '')+'"><span class="texto-do-letreiro">'+escaparLetreiro(limpo)+'</span>'+palavras.join('')+'</span>';
}
