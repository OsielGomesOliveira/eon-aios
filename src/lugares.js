// Os lugares do PARA: cada raiz do menu tem a sua cena na grade de 288 × 96. A Caixa de entrada é um
// correio, as Áreas uma vila, os Recursos uma biblioteca, o Arquivo um sótão e as Novidades uma banca.
// O cabeçalho mostra a faixa do meio (mais ou menos de y 30 a 66): o que importa mora ali.

function vilaDasAreas({bloco,linha,forma,textura,estrelas,plano,serras,sortear}) {
  plano(0); bloco(0,20,288,12,1); bloco(0,28,288,8,4);
  estrelas(26,18);
  bloco(229,15,9,9,2); bloco(231,13,5,13,2); bloco(227,17,13,5,2); bloco(231,16,4,4,3);
  serras(38,5,26,5);
  const casas = [[-6,40,36],[34,33,32],[70,38,38],[112,30,34],[150,36,44],[198,31,34],[236,37,30],[270,33,30]];
  for (const [x,topo,w] of casas) {
    const meio = x + Math.floor(w/2);
    if (sortear(0,1)) bloco(x+w-11,topo-15,4,10,8);
    forma([[x-3,topo+1],[meio,topo-11],[x+w+3,topo+1]],9);
    linha(x-3,topo+1,meio,topo-11,8); linha(meio,topo-11,x+w+3,topo+1,8);
    bloco(x,topo,w,66-topo,6); bloco(x+w-3,topo,3,66-topo,7); bloco(x-3,topo,w+6,2,8);
    for (let y = topo+6; y < 52; y += 11) for (const wx of [x+5, x+w-12]) {
      bloco(wx,y,7,7,8); bloco(wx+1,y+1,5,5,sortear(0,2) ? 3 : 5); bloco(wx+3,y+1,1,5,8);
    }
    bloco(meio-3,55,7,11,8); bloco(meio-2,56,5,10,7); bloco(meio+1,61,1,1,2);
  }
  for (const x of [56,146,232]) {
    bloco(x,44,2,22,8); bloco(x-2,40,6,5,8); bloco(x-1,41,4,3,3); textura(8,x-6,37,x+7,48,1,2);
  }
  bloco(0,66,288,30,7); bloco(0,66,288,2,4); textura(150,0,69,287,95,4,5);
}

function bibliotecaDosRecursos({bloco,linha,elipse,forma,textura,plano,sortear}) {
  plano(1); textura(70,0,0,287,95,4,5);
  bloco(122,12,44,56,8); elipse(144,13,22,13,8);
  bloco(125,14,38,52,0); elipse(144,15,19,11,0);
  textura(14,126,6,162,40,1,4); elipse(153,22,4,4,3);
  bloco(143,3,2,63,8); bloco(125,38,38,2,8);
  for (const [x0,x1] of [[0,116],[172,288]]) {
    for (let y = 10; y < 66; y += 18) {
      let x = x0 + 4;
      while (x < x1 - 8) {
        const w = sortear(3,6), h = sortear(9,14), tom = [9,2,4,6,5,3,9,6][sortear(0,7)];
        bloco(x,y+15-h,w,h,tom); bloco(x+w-1,y+15-h,1,h,7);
        if (sortear(0,3) === 0) bloco(x+1,y+18-h,w-2,1,3);
        x += w + (sortear(0,7) === 0 ? 4 : 0);
      }
      bloco(x0,y+15,x1-x0,3,6); bloco(x0,y+18,x1-x0,1,8);
    }
    bloco(x0,6,3,66,6); bloco(x1-3,6,3,66,6);
  }
  bloco(0,4,288,4,6); bloco(0,7,288,1,8);
  bloco(0,70,288,26,7); for (let x = 0; x < 288; x += 18) bloco(x,70,1,26,8); textura(40,0,72,287,95,6,5);
  linha(98,74,108,8,8); linha(104,74,114,8,8);
  for (let y = 66; y > 10; y -= 8) bloco(98+Math.round(10*(74-y)/66),y,7,1,6);
  bloco(118,58,52,4,6); bloco(118,61,52,1,8); bloco(122,62,3,10,8); bloco(163,62,3,10,8);
  bloco(130,49,2,9,8); forma([[124,50],[138,50],[134,42],[128,42]],9); textura(10,121,44,141,57,1,3);
  bloco(146,55,16,3,3); bloco(153,54,2,4,7); bloco(148,56,4,1,4); bloco(156,56,4,1,4);
}

function sotaoDoArquivo({bloco,linha,elipse,forma,textura,plano,sortear}) {
  plano(8);
  forma([[144,-6],[300,88],[-12,88]],1); textura(60,20,10,268,74,5,4);
  for (let t = 0; t < 4; t++) { linha(144,-6+t,-12,88+t,t < 2 ? 6 : 7); linha(144,-6+t,300,88+t,t < 2 ? 6 : 7); }
  for (const x of [96,192]) bloco(x-1,Math.round(Math.abs(x-144)*0.6)-4,3,80,7);
  elipse(144,30,14,14,8); elipse(144,30,12,12,2); elipse(144,30,10,10,3);
  bloco(143,18,2,25,8); bloco(132,29,25,2,8);
  for (let y = 44; y < 78; y++) for (let x = 132 - (y-44); x < 156 + (y-44); x++) if ((x + y) % 3 === 0) bloco(x,y,1,1,4);
  bloco(0,76,288,20,6); for (let x = 0; x < 288; x += 22) bloco(x,76,1,20,7); bloco(0,76,288,1,8); textura(30,0,78,287,95,7,7);
  const caixa = (x,y,w,h) => { bloco(x,y,w,h,9); bloco(x,y,w,2,2); bloco(x+w-2,y,2,h,7); bloco(x+Math.floor(w/2)-1,y,2,6,6); bloco(x+4,y+6,7,4,3); };
  caixa(14,56,30,20); caixa(48,60,26,16); caixa(20,38,24,18); caixa(222,54,32,22); caixa(258,62,24,14);
  bloco(176,60,38,16,6); bloco(176,57,38,5,9); bloco(176,57,38,1,2); bloco(182,57,3,19,8); bloco(205,57,3,19,8); bloco(193,64,4,4,2);
  for (let i = 0; i < 6; i++) linha(20+i*3,6+i*2,20+i*3+sortear(4,8),6+i*2+sortear(3,6),4);
  linha(254,10,276,4,4); linha(258,14,280,12,4); linha(262,6,268,20,4);
}

function correioDaEntrada({bloco,linha,elipse,forma,textura,plano}) {
  plano(1);
  for (let y = 0; y < 70; y += 6) for (let x = (y/6) % 2 ? -6 : 0; x < 288; x += 12) bloco(x+1,y+1,10,4,(x*7+y) % 5 ? 5 : 4);
  bloco(26,18,30,38,8); bloco(28,20,26,34,6); bloco(31,23,20,12,9); bloco(31,38,20,2,7); bloco(31,42,14,2,7); bloco(31,46,17,2,7);
  bloco(244,18,34,52,8); bloco(247,21,28,49,7); bloco(251,26,9,9,2); bloco(264,26,9,9,2); bloco(268,47,3,3,2);
  bloco(214,8,15,5,8); bloco(216,13,11,3,2); bloco(220,16,3,54,8); textura(12,210,14,234,30,1,2);
  bloco(0,70,288,26,7); bloco(0,70,288,2,6); textura(70,0,73,287,95,6,6);
  elipse(132,30,15,7,9); bloco(117,30,31,38,9); bloco(142,24,6,44,8); bloco(144,24,3,44,7);
  bloco(121,38,18,3,8); bloco(122,47,16,9,3); bloco(124,49,11,1,7); bloco(124,52,8,1,7);
  bloco(114,66,38,4,8);
  const envelope = (x,y) => { bloco(x,y,10,7,3); linha(x,y,x+5,y+4,7); linha(x+9,y,x+5,y+4,7); };
  envelope(92,30); envelope(74,40); envelope(100,16); envelope(66,22);
  forma([[160,60],[172,60],[174,70],[158,70]],8);
}

function bancaDeNovidades({bloco,textura,plano,estrelas,sortear}) {
  plano(0); estrelas(22,16);
  for (let x = -4; x < 288; x += 26) {
    const topo = sortear(4,22); bloco(x,topo,24,70-topo,7);
    for (let y = topo+4; y < 64; y += 7) for (let wx = x+3; wx < x+21; wx += 6) if (sortear(0,2)) bloco(wx,y,3,3,sortear(0,4) ? 4 : 2);
  }
  bloco(0,70,288,26,8); bloco(0,70,288,2,4); textura(50,0,73,287,95,6,7);
  bloco(54,22,180,5,8); bloco(56,26,176,4,5);
  for (let x = 56, i = 0; x < 232; x += 11, i++) bloco(x,30,11,6,i % 2 ? 3 : 9);
  for (let x = 56; x < 232; x += 11) bloco(x+3,36,5,2,x % 22 ? 9 : 3);
  bloco(60,36,168,34,5); bloco(60,36,168,2,7); bloco(225,36,3,34,7);
  for (const y of [40,53]) {
    bloco(64,y+12,160,1,8);
    for (let x = 66, k = 0; x < 220; x += 10, k++) {
      bloco(x,y,8,11,[9,6,2,4,3,6][k % 6]); bloco(x+1,y+2,6,2,8); bloco(x+1,y+6,sortear(2,6),1,7);
    }
  }
  bloco(64,64,52,6,3); for (let y = 65; y < 70; y += 2) bloco(66,y,48,1,4);
  bloco(160,63,60,7,6); bloco(160,63,60,1,2);
  for (const x of [72,112,152,192,222]) { bloco(x,30,1,5,8); bloco(x-1,35,3,3,2); }
}

Object.assign(ilustracoesDasPastas, {
  vila:gravura(vilaDasAreas,'#2f2a46 #574b70 #f6c27f #fff0bd #7d6c91 #5e5072 #8c6a72 #473b55 #221c30 #c9654e','pulso',[[39,45,5,5,3],[155,42,5,5,3],[241,48,5,5,3],[147,41,4,3,2]]),
  biblioteca:gravura(bibliotecaDosRecursos,'#182033 #4a3a4c #e9c48c #fff2c8 #7d6276 #5c4a5a #8e5d45 #382a37 #1b141c #b9573f','chama',[[127,48,8,1,3],[129,45,4,1,2],[124,51,3,1,9]]),
  sotao:gravura(sotaoDoArquivo,'#2b2731 #5c4f58 #e7c48f #fbeac0 #8b7a74 #6a5a5c #8b6b52 #3c333b #1d1820 #a9744f','reflexos',[[136,52,1,1,3],[150,58,1,1,3],[161,67,1,1,2],[141,71,1,1,3],[171,62,1,1,2],[129,63,1,1,2]]),
  correio:gravura(correioDaEntrada,'#24233a #3b3550 #f2c37f #fff4d4 #8a6f80 #6c5266 #9aa0b8 #4a4962 #1b1a29 #d8574a','reflexos',[[84,8,10,7,3],[85,9,1,1,7],[86,10,1,1,7],[87,11,4,1,7],[91,10,1,1,7],[92,9,1,1,7]]),
  banca:gravura(bancaDeNovidades,'#1d2a36 #3d5862 #f4d08f #fff5d2 #7e9a96 #3f6c5d #c4734f #2f4148 #172026 #e29c4c','pulso',[[71,35,3,3,3],[111,35,3,3,3],[151,35,3,3,3],[191,35,3,3,3],[221,35,3,3,3]])
});
const cenasDosLugares = {entrada:'correio', areas:'vila', resources:'biblioteca', archive:'sotao', novidades:'banca'};
