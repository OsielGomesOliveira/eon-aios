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

// A letra fina: a mesma letra com o dobro de pixels (24 linhas), ampliada por Scale2x só para encher: o pixel
// cheio vira 2 × 2 inteiro (os cantos retos do D, do E e do L continuam retos) e o vazio no canto de uma curva ou
// diagonal ganha meio pixel. O traço fica com a mesma espessura.
const letrasFinas = new Map();
function letraFinaEmPixels(letra) {
  if (letrasFinas.has(letra)) return letrasFinas.get(letra);
  const m = letraEmPixels(letra), h = m.length, w = m[0].length;
  const em = (x, y) => y >= 0 && y < h && x >= 0 && x < w && m[y][x] === '#';
  const fina = Array.from({length:h * 2}, () => Array(w * 2).fill(' '));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = em(x, y), A = em(x, y - 1), B = em(x + 1, y), C = em(x - 1, y), D = em(x, y + 1);
    const cantos = [P, P, P, P];
    if (P) { cantos.forEach((_, k) => { fina[2 * y + (k >> 1)][2 * x + (k & 1)] = '#'; }); continue; }
    if (C === A && C !== D && A !== B) cantos[0] = A;
    if (A === B && A !== C && B !== D) cantos[1] = B;
    if (D === C && D !== B && C !== A) cantos[2] = C;
    if (B === D && B !== A && D !== C) cantos[3] = D;
    cantos.forEach((cheio, k) => { if (cheio) fina[2 * y + (k >> 1)][2 * x + (k & 1)] = '#'; });
  }
  const montada = fina.map(linha => linha.join(''));
  letrasFinas.set(letra, montada);
  return montada;
}

// Uma palavra vira faixas de pixels; o recorte é o mesmo para todas as palavras do letreiro,
// para que fiquem na mesma linha de base. `escala` 2 usa a letra fina (o recorte e o espaço dobram).
function palavraEmPixels(palavra, topo, fundo, escala = 1) {
  let x = 0;
  const faixas = [];
  for (const letra of palavra) {
    const linhas = escala === 2 ? letraFinaEmPixels(letra) : letraEmPixels(letra);
    for (let y = topo * escala; y < (fundo + 1) * escala; y++) for (const faixa of linhas[y].matchAll(/#+/g))
      faixas.push('M'+(x+faixa.index)+' '+(y-topo*escala)+'h'+faixa[0].length+'v1h-'+faixa[0].length+'z');
    x += linhas[0].length + escala;
  }
  return {largura:Math.max(x - escala, 1), caminho:faixas.join('')};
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
// A medida vem de --px (pixels da tela por pixel da letra), sempre inteira. Cada palavra leva a letra fina e a de
// sempre (com o pixel dobrado), no mesmo quadro; o CSS mostra a de sempre só em tela de densidade comum.
function letreiro(texto, classe = '') {
  const limpo = String(texto ?? '').trim();
  const {topo, fundo} = recorteDoLetreiro(limpo);
  const altura = fundo - topo + 1;
  const palavras = limpo.split(/\s+/).filter(Boolean).map(palavra => {
    const {largura, caminho} = palavraEmPixels(palavra, topo, fundo);
    const fina = palavraEmPixels(palavra, topo, fundo, 2);
    return '<svg aria-hidden="true" focusable="false" viewBox="0 0 '+fina.largura+' '+(2*altura)+'" style="--colunas:'+largura+';--linhas:'+altura+
      '" fill="currentColor" shape-rendering="crispEdges"><path class="letra-fina" d="'+fina.caminho+'"/><path class="letra-grossa" transform="scale(2)" d="'+caminho+'"/></svg>';
  });
  return '<span class="letreiro'+(classe ? ' '+classe : '')+'"><span class="texto-do-letreiro">'+escaparLetreiro(limpo)+'</span>'+palavras.join('')+'</span>';
}
