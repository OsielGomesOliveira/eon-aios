// Os lugares do PARA: cada raiz do menu tem a sua cena na grade de 288 × 96. A Caixa de entrada é um
// correio, as Áreas uma vila, os Recursos uma biblioteca, o Arquivo um sótão e as Novidades uma banca.
// O cabeçalho mostra a faixa do meio (mais ou menos de y 30 a 66): o que importa mora ali.

function vilaDasAreas({bloco,linha,forma,textura,estrelas,plano,serras,sortear,fino,anel,poeira,acaso,F}) {
  plano(0); bloco(0,20,288,12,1); bloco(0,28,288,8,4);
  estrelas(26,18);
  // Na tela fina: estrelas miúdas e o halo da lua.
  poeira(30,18,[3,4,2]);
  bloco(229,15,9,9,2); bloco(231,13,5,13,2); bloco(227,17,13,5,2); bloco(231,16,4,4,3);
  anel(233,19,8.5,8.5,2,3);
  serras(38,5,26,5);
  const casas = [[-6,40,36],[34,33,32],[70,38,38],[112,30,34],[150,36,44],[198,31,34],[236,37,30],[270,33,30]];
  for (const [x,topo,w] of casas) {
    const meio = x + Math.floor(w/2);
    if (sortear(0,1)) {
      bloco(x+w-11,topo-15,4,10,8);
      // A fumaça da chaminé.
      for (let k = 0; k < 5; k++) fino((x+w-10)*F+k*2+(k%2),(topo-15)*F-3-k*4,1+(k>>1),2,4);
    }
    forma([[x-3,topo+1],[meio,topo-11],[x+w+3,topo+1]],9);
    // As fiadas de telha, pontilhadas dentro do telhado.
    for (let fy = (topo-10)*F+3; fy < (topo+1)*F; fy += 4) {
      const t = (fy/F-(topo-11))/12, esquerda = (meio-(meio-x+3)*t)*F, direita = (meio+(x+w+3-meio)*t)*F;
      for (let fx = Math.ceil(esquerda)+3; fx < direita-3; fx += 3) fino(fx,fy,1,1,7);
    }
    linha(x-3,topo+1,meio,topo-11,8); linha(meio,topo-11,x+w+3,topo+1,8);
    bloco(x,topo,w,66-topo,6); bloco(x+w-3,topo,3,66-topo,7); bloco(x-3,topo,w+6,2,8);
    for (let y = topo+6; y < 52; y += 11) for (const wx of [x+5, x+w-12]) {
      const acesa = sortear(0,2);
      bloco(wx,y,7,7,8); bloco(wx+1,y+1,5,5,acesa ? 3 : 5); bloco(wx+3,y+1,1,5,8);
      // O caixilho deitado e, na janela acesa, as cortinas.
      fino((wx+1)*F,(y+3)*F+1,5*F,1,8);
      if (acesa) {fino((wx+1)*F,(y+1)*F,2,5*F,2); fino((wx+6)*F-2,(y+1)*F,2,5*F,2);}
    }
    bloco(meio-3,55,7,11,8); bloco(meio-2,56,5,10,7); bloco(meio+1,61,1,1,2);
    // As tábuas da porta.
    for (const dx of [-1,1]) fino((meio+dx)*F,56*F,1,10*F,8);
  }
  for (const x of [56,146,232]) {
    bloco(x,44,2,22,8); bloco(x-2,40,6,5,8); bloco(x-1,41,4,3,3); textura(8,x-6,37,x+7,48,1,2);
    // O chapéu do lampião e um halo pontilhado.
    fino((x-2)*F-1,40*F-1,6*F+2,1,8); anel(x,42,5,5,2,4);
  }
  bloco(0,66,288,30,7); bloco(0,66,288,2,4); textura(150,0,69,287,95,4,5);
  // Um caminho de pedras saindo de cada porta, e tufos de capim.
  for (const [x,,w] of casas) {
    const meio = x + Math.floor(w/2);
    for (let r = 0; r < 6; r++) for (let fx = Math.round((meio-3-r*0.6)*F); fx < (meio+4+r*0.6)*F; fx += 5) fino(fx+(r%2)*2,Math.round((69+r*1.6)*F),3,1,4);
  }
  for (let i = 0; i < 26; i++) {const fx = acaso(0,288*F), fy = acaso(72*F,94*F); fino(fx,fy,1,2,5); fino(fx+2,fy-1,1,3,5);}
}

function bibliotecaDosRecursos({bloco,linha,elipse,forma,textura,plano,sortear,fino,riscar,anel,acaso,F}) {
  plano(1); textura(70,0,0,287,95,4,5);
  bloco(122,12,44,56,8); elipse(144,13,22,13,8);
  bloco(125,14,38,52,0); elipse(144,15,19,11,0);
  textura(14,126,6,162,40,1,4); elipse(153,22,4,4,3);
  // Na tela fina: estrelas miúdas na janela e crateras na lua.
  for (let i = 0; i < 16; i++) fino(acaso(126*F,162*F),acaso(6*F,62*F),1,1,i%2?3:4);
  fino(151*F,21*F,2,2,2); fino(154*F,24*F,2,1,2); anel(153,22,5.5,5.5,3,3);
  bloco(143,3,2,63,8); bloco(125,38,38,2,8);
  for (const [x0,x1] of [[0,116],[172,288]]) {
    for (let y = 10; y < 66; y += 18) {
      let x = x0 + 4;
      while (x < x1 - 8) {
        const w = sortear(3,6), h = sortear(9,14), tom = [9,2,4,6,5,3,9,6][sortear(0,7)];
        bloco(x,y+15-h,w,h,tom); bloco(x+w-1,y+15-h,1,h,7);
        if (sortear(0,3) === 0) bloco(x+1,y+18-h,w-2,1,3);
        // As faixas da lombada e o título em pontinhos dourados.
        const lombada = acaso(0,3);
        if (lombada === 0) {fino(x*F,(y+15-h)*F+2,(w-1)*F,1,8); fino(x*F,(y+14)*F,(w-1)*F,1,8);}
        else if (lombada === 1) for (let fy = (y+15-h)*F+6; fy < (y+13)*F; fy += 3) fino(x*F+Math.floor((w-1)*F/2),fy,1,1,2);
        x += w + (sortear(0,7) === 0 ? 4 : 0);
      }
      bloco(x0,y+15,x1-x0,3,6); bloco(x0,y+18,x1-x0,1,8);
      // O friso da prateleira.
      fino(x0*F,(y+15)*F,(x1-x0)*F,1,4);
    }
    bloco(x0,6,3,66,6); bloco(x1-3,6,3,66,6);
  }
  bloco(0,4,288,4,6); bloco(0,7,288,1,8);
  bloco(0,70,288,26,7); for (let x = 0; x < 288; x += 18) bloco(x,70,1,26,8); textura(40,0,72,287,95,6,5);
  // Os pregos das tábuas do assoalho.
  for (let x = 0; x < 288; x += 18) for (const y of [74,86]) fino(x*F+3,y*F,1,1,8);
  linha(98,74,108,8,8); linha(104,74,114,8,8);
  for (let y = 66; y > 10; y -= 8) bloco(98+Math.round(10*(74-y)/66),y,7,1,6);
  bloco(118,58,52,4,6); bloco(118,61,52,1,8); bloco(122,62,3,10,8); bloco(163,62,3,10,8);
  bloco(130,49,2,9,8); forma([[124,50],[138,50],[134,42],[128,42]],9); textura(10,121,44,141,57,1,3);
  // O brilho na cúpula do abajur e poeira dançando na luz.
  riscar(128*F+1,42*F+1,125*F+1,50*F-1,2);
  for (let i = 0; i < 9; i++) fino(acaso(116,146)*F+acaso(0,1),acaso(36,56)*F+acaso(0,1),1,1,3);
  bloco(146,55,16,3,3); bloco(153,54,2,4,7); bloco(148,56,4,1,4); bloco(156,56,4,1,4);
  // Mais linhas de texto no livro aberto e uma xícara de chá fumegando.
  for (const fx of [147*F+1,155*F+1]) {fino(fx,55*F+1,9,1,4); fino(fx,57*F,7,1,4);}
  fino(166*F,55*F,5,6,3); fino(166*F+5,56*F,2,1,3); fino(166*F+6,56*F+1,1,2,3); fino(166*F+5,58*F,2,1,3);
  for (let k = 0; k < 3; k++) fino(166*F+1+(k%2),55*F-3-k*3,1,2,4);
}

function sotaoDoArquivo({bloco,linha,elipse,forma,textura,plano,sortear,fino,riscar,acaso,F}) {
  plano(8);
  forma([[144,-6],[300,88],[-12,88]],1); textura(60,20,10,268,74,5,4);
  for (let t = 0; t < 4; t++) { linha(144,-6+t,-12,88+t,t < 2 ? 6 : 7); linha(144,-6+t,300,88+t,t < 2 ? 6 : 7); }
  // Na tela fina: os veios da madeira nos caibros.
  for (const lado of [-1,1]) for (let k = 0; k < 26; k++) {
    const t = acaso(5,95)/100, fx = Math.round((144+lado*156*t)*F), fy = Math.round((-6+94*t+1.5)*F);
    fino(fx,fy,3,1,5);
  }
  for (const x of [96,192]) bloco(x-1,Math.round(Math.abs(x-144)*0.6)-4,3,80,7);
  elipse(144,30,14,14,8); elipse(144,30,12,12,2); elipse(144,30,10,10,3);
  // O reflexo no vidro da janela redonda.
  riscar(136*F,27*F,141*F,22*F,2); riscar(137*F,29*F+1,142*F+1,24*F,2); riscar(147*F,36*F,151*F,32*F,2);
  bloco(143,18,2,25,8); bloco(132,29,25,2,8);
  for (let y = 44; y < 78; y++) for (let x = 132 - (y-44); x < 156 + (y-44); x++) if ((x + y) % 3 === 0) bloco(x,y,1,1,4);
  // Poeira flutuando no facho de luz.
  for (let i = 0; i < 16; i++) {const y = acaso(46,74), meia = 12+(y-44); fino((144+acaso(-meia,meia-1))*F+acaso(0,1),y*F+acaso(0,1),1,1,3);}
  bloco(0,76,288,20,6); for (let x = 0; x < 288; x += 22) bloco(x,76,1,20,7); bloco(0,76,288,1,8); textura(30,0,78,287,95,7,7);
  for (let x = 0; x < 288; x += 22) for (const y of [79,90]) fino(x*F+3,y*F,1,1,8);
  // As caixas ganham etiqueta escrita à mão e a beirada da fita.
  const caixa = (x,y,w,h) => {
    bloco(x,y,w,h,9); bloco(x,y,w,2,2); bloco(x+w-2,y,2,h,7); bloco(x+Math.floor(w/2)-1,y,2,6,6); bloco(x+4,y+6,7,4,3);
    fino((x+5)*F,(y+7)*F,9,1,7); fino((x+5)*F,(y+8)*F+1,6,1,7);
    fino((x+Math.floor(w/2)-1)*F,(y+6)*F,2*F,1,7);
    fino(x*F,(y+h)*F-1,(w-2)*F,1,7);
  };
  caixa(14,56,30,20); caixa(48,60,26,16); caixa(20,38,24,18); caixa(222,54,32,22); caixa(258,62,24,14);
  bloco(176,60,38,16,6); bloco(176,57,38,5,9); bloco(176,57,38,1,2); bloco(182,57,3,19,8); bloco(205,57,3,19,8); bloco(193,64,4,4,2);
  // O baú: tábuas, cantoneiras de metal, fivelas nas correias e o buraco da fechadura.
  for (const y of [66,71]) fino(176*F,y*F,38*F,1,7);
  for (const [x,y] of [[176,57],[211,57],[176,73],[211,73]]) fino(x*F,y*F,3*F,3*F,4);
  for (const x of [182,205]) fino(x*F+1,62*F,4,3,2);
  fino(195*F,65*F+1,1,3,8);
  // Um ratinho espiando atrás do baú.
  fino(170*F,80*F,6,3,8); fino(170*F+6,80*F+1,3,2,8); fino(170*F+7,80*F,1,1,8); riscar(170*F,81*F+1,170*F-6,83*F,8);
  for (let i = 0; i < 6; i++) linha(20+i*3,6+i*2,20+i*3+sortear(4,8),6+i*2+sortear(3,6),4);
  linha(254,10,276,4,4); linha(258,14,280,12,4); linha(262,6,268,20,4);
  // Fios de seda ligando os raios das teias.
  riscar(264*F,9*F,270*F,13*F,4); riscar(262*F,13*F,257*F,11*F,4); riscar(266*F,15*F,272*F,12*F,4);
  riscar(24*F,12*F,30*F,15*F,4); riscar(30*F,10*F,26*F,8*F,4);
}

function correioDaEntrada({bloco,linha,elipse,forma,textura,plano,fino,riscar,anel,acaso,F}) {
  plano(1);
  for (let y = 0; y < 70; y += 6) for (let x = (y/6) % 2 ? -6 : 0; x < 288; x += 12) {
    const escuro = (x*7+y) % 5;
    bloco(x+1,y+1,10,4,escuro ? 5 : 4);
    // Na tela fina: a quina de cima de cada tijolo escuro pega luz.
    if (escuro) fino((x+1)*F,(y+1)*F,10*F,1,4);
  }
  // Tijolos lascados.
  for (let i = 0; i < 12; i++) fino(acaso(0,288*F),acaso(2*F,68*F),acaso(1,2),1,1);
  bloco(26,18,30,38,8); bloco(28,20,26,34,6); bloco(31,23,20,12,9); bloco(31,38,20,2,7); bloco(31,42,14,2,7); bloco(31,46,17,2,7);
  // Os percevejos do quadro de avisos e o título no cabeçalho.
  for (const [x,y] of [[29,21],[52,21],[29,52],[52,52]]) fino(x*F,y*F,2,2,9);
  for (let fx = 33*F; fx < 49*F; fx += acaso(5,7)) fino(fx,26*F,acaso(3,5),2,3);
  fino(33*F,30*F,10*F,1,3);
  bloco(244,18,34,52,8); bloco(247,21,28,49,7); bloco(251,26,9,9,2); bloco(264,26,9,9,2); bloco(268,47,3,3,2);
  // Os caixilhos das janelinhas da porta, as almofadas e a fresta de cartas.
  for (const x of [251,264]) {fino((x+4)*F,26*F,1,9*F,8); fino(x*F,30*F+1,9*F,1,8);}
  for (const [x,y,h] of [[251,40,6],[264,40,6],[251,55,12],[264,55,12]]) {
    riscar(x*F,y*F,(x+9)*F,y*F,8); riscar(x*F,(y+h)*F,(x+9)*F,(y+h)*F,8);
    riscar(x*F,y*F,x*F,(y+h)*F,8); riscar((x+9)*F,y*F,(x+9)*F,(y+h)*F,8);
  }
  fino(255*F,49*F,8*F,2,8); fino(255*F,49*F-1,8*F,1,6);
  bloco(214,8,15,5,8); bloco(216,13,11,3,2); bloco(220,16,3,54,8); textura(12,210,14,234,30,1,2);
  fino(214*F,8*F,15*F,1,7); anel(221,15,9,6,2,4,0,Math.PI);
  bloco(0,70,288,26,7); bloco(0,70,288,2,6); textura(70,0,73,287,95,6,6);
  elipse(132,30,15,7,9); bloco(117,30,31,38,9); bloco(142,24,6,44,8); bloco(144,24,3,44,7);
  // O brilho de verniz na caixa de correio e os rebites da emenda.
  anel(132,30,13,5.5,2,1,Math.PI*1.12,Math.PI*1.42);
  riscar(120*F+1,32*F,120*F+1,62*F,2);
  for (let x = 119; x < 142; x += 5) fino(x*F,30*F+1,1,1,8);
  bloco(121,38,18,3,8); bloco(122,47,16,9,3); bloco(124,49,11,1,7); bloco(124,52,8,1,7);
  // A boca da fenda com a beirada clara, e o selo na etiqueta.
  fino(121*F,41*F,18*F,1,4); fino(134*F,52*F,5,4,9); fino(134*F+1,52*F+1,3,1,3);
  bloco(114,66,38,4,8);
  // Cada envelope com selo e endereço.
  const envelope = (x,y) => {
    bloco(x,y,10,7,3); linha(x,y,x+5,y+4,7); linha(x+9,y,x+5,y+4,7);
    fino((x+7)*F,(y+4)*F+1,3*F-1,3,9); fino((x+1)*F,(y+5)*F,6,1,7); fino((x+1)*F,(y+6)*F,4,1,7);
  };
  envelope(92,30); envelope(74,40); envelope(100,16); envelope(66,22);
  forma([[160,60],[172,60],[174,70],[158,70]],8);
  // Paralelepípedos miúdos no chão.
  for (let i = 0; i < 40; i++) {const fx = acaso(0,288*F), fy = acaso(74*F,94*F); fino(fx,fy,3,1,i%2?6:8);}
}

function bancaDeNovidades({bloco,textura,plano,estrelas,sortear,fino,riscar,anel,poeira,acaso,F}) {
  plano(0); estrelas(22,16);
  // Na tela fina: estrelas miúdas.
  poeira(26,18,[3,4]);
  for (let x = -4; x < 288; x += 26) {
    const topo = sortear(4,22); bloco(x,topo,24,70-topo,7);
    // Antena ou caixa-d'água em parte dos telhados.
    if (acaso(0,2) === 0) {const ax = (x+acaso(4,18))*F; fino(ax,topo*F-8,1,8,7); fino(ax-2,topo*F-6,5,1,7);}
    for (let y = topo+4; y < 64; y += 7) for (let wx = x+3; wx < x+21; wx += 6) if (sortear(0,2)) bloco(wx,y,3,3,sortear(0,4) ? 4 : 2);
  }
  bloco(0,70,288,26,8); bloco(0,70,288,2,4); textura(50,0,73,287,95,6,7);
  bloco(54,22,180,5,8); bloco(56,26,176,4,5);
  // Lampadinhas de letreiro ao longo da testeira.
  for (let fx = 58*F; fx < 231*F; fx += 6) fino(fx,27*F+1,2,2,2);
  for (let x = 56, i = 0; x < 232; x += 11, i++) bloco(x,30,11,6,i % 2 ? 3 : 9);
  for (let x = 56; x < 232; x += 11) {
    bloco(x+3,36,5,2,x % 22 ? 9 : 3);
    // O babado arredondado embaixo de cada gomo do toldo.
    fino((x+3)*F+1,38*F,5*F-2,1,x % 22 ? 9 : 3);
  }
  bloco(60,36,168,34,5); bloco(60,36,168,2,7); bloco(225,36,3,34,7);
  for (const y of [40,53]) {
    bloco(64,y+12,160,1,8);
    for (let x = 66, k = 0; x < 220; x += 10, k++) {
      const capa = [9,6,2,4,3,6][k % 6];
      bloco(x,y,8,11,capa); bloco(x+1,y+2,6,2,8); bloco(x+1,y+6,sortear(2,6),1,7);
      // O título em letrinhas e a foto da capa.
      fino((x+1)*F+1,(y+2)*F+1,acaso(5,9),1,3);
      fino((x+1)*F+1,(y+8)*F,9,4,[3,4,1,2].filter(c => c !== capa)[acaso(0,2)]);
    }
  }
  bloco(64,64,52,6,3); for (let y = 65; y < 70; y += 2) bloco(66,y,48,1,4);
  // A manchete do jornal de cima.
  for (let fx = 68*F; fx < 110*F; fx += acaso(5,8)) fino(fx,64*F+1,acaso(3,5),1,8);
  bloco(160,63,60,7,6); bloco(160,63,60,1,2);
  // No balcão, um café fumegando e umas moedas.
  fino(200*F,60*F,5,6,3); fino(200*F+5,61*F,2,1,3); fino(200*F+6,61*F+1,1,2,3); fino(200*F+5,63*F-1,2,1,3);
  for (let k = 0; k < 3; k++) fino(200*F+1+(k%2),60*F-3-k*3,1,2,4);
  for (const [x,dy] of [[180,0],[183,1],[186,0]]) fino(x*F,62*F+dy,3,1,2);
  for (const x of [72,112,152,192,222]) {
    bloco(x,30,1,5,8); bloco(x-1,35,3,3,2);
    // Um halo pontilhado em volta de cada lâmpada e o reflexo no chão molhado.
    anel(x,36,3.8,3.8,2,4);
    fino(x*F-2,74*F,5,1,9); fino(x*F-1,76*F,3,1,2); fino(x*F,78*F,1,1,9);
  }
}

Object.assign(ilustracoesDasPastas, {
  vila:gravura(vilaDasAreas,'#2f2a46 #574b70 #f6c27f #fff0bd #7d6c91 #5e5072 #8c6a72 #473b55 #221c30 #c9654e','pulso',[[39,45,5,5,3],[155,42,5,5,3],[241,48,5,5,3],[147,41,4,3,2]]),
  biblioteca:gravura(bibliotecaDosRecursos,'#182033 #4a3a4c #e9c48c #fff2c8 #7d6276 #5c4a5a #8e5d45 #382a37 #1b141c #b9573f','chama',[[127,48,8,1,3],[129,45,4,1,2],[124,51,3,1,9]]),
  sotao:gravura(sotaoDoArquivo,'#2b2731 #5c4f58 #e7c48f #fbeac0 #8b7a74 #6a5a5c #8b6b52 #3c333b #1d1820 #a9744f','reflexos',[[136,52,1,1,3],[150,58,1,1,3],[161,67,1,1,2],[141,71,1,1,3],[171,62,1,1,2],[129,63,1,1,2]]),
  correio:gravura(correioDaEntrada,'#24233a #3b3550 #f2c37f #fff4d4 #8a6f80 #6c5266 #9aa0b8 #4a4962 #1b1a29 #d8574a','reflexos',[[84,8,10,7,3],[85,9,1,1,7],[86,10,1,1,7],[87,11,4,1,7],[91,10,1,1,7],[92,9,1,1,7]]),
  banca:gravura(bancaDeNovidades,'#1d2a36 #3d5862 #f4d08f #fff5d2 #7e9a96 #3f6c5d #c4734f #2f4148 #172026 #e29c4c','pulso',[[71,35,3,3,3],[111,35,3,3,3],[151,35,3,3,3],[191,35,3,3,3],[221,35,3,3,3]])
});
const cenasDosLugares = {entrada:'correio', areas:'vila', resources:'biblioteca', archive:'sotao', novidades:'banca'};
