// Gravuras na grade de 288 × 96. Os números são posições na paleta de cada cena.
// A elipse e a forma traçam na tela fina (FINO_DAS_CAPAS pixels por unidade), com o mesmo contorno de antes.
function pincelDaIlustracao({bloco: retangulo, linha: segmento, cores, sortear, morros, fino}) {
  const F = FINO_DAS_CAPAS;
  function bloco(x, y, largura, altura, tom) {
    retangulo(x, y, Math.round(largura), Math.round(altura), cores[tom]);
  }
  function linha(x1,y1,x2,y2,tom) { segmento(x1,y1,x2,y2,cores[tom]); }
  function elipse(x,y,rx,ry,tom) {
    const cx = (x + 0.5) * F, cy = (y + 0.5) * F, ax = (rx + 0.5) * F, ay = (ry + 0.5) * F;
    for (let fy = Math.floor(cy - ay); fy < Math.ceil(cy + ay); fy++) {
      const dy = (fy + 0.5 - cy) / ay;
      if (Math.abs(dy) >= 1) continue;
      const meia = ax * Math.sqrt(1 - dy * dy), x0 = Math.round(cx - meia), x1 = Math.round(cx + meia);
      if (x1 > x0) fino(x0, fy, x1 - x0, 1, cores[tom]);
    }
  }
  function forma(pontos,tom) {
    const finos = pontos.map(([x, y]) => [x * F, y * F]), ys = finos.map(p => p[1]);
    for (let y=Math.floor(Math.min(...ys)); y<Math.max(...ys); y++) {
      const cruzamentos = [];
      for (let i=0; i<finos.length; i++) {
        const [x1,y1]=finos[i], [x2,y2]=finos[(i+1)%finos.length];
        if ((y1>y+0.5) !== (y2>y+0.5)) cruzamentos.push(x1+(x2-x1)*(y+0.5-y1)/(y2-y1));
      }
      cruzamentos.sort((a,b)=>a-b);
      for (let i=0;i+1<cruzamentos.length;i+=2) {
        const x=Math.round(cruzamentos[i]);
        fino(x,y,Math.round(cruzamentos[i+1])-x,1,cores[tom]);
      }
    }
  }
  function textura(n,x1,y1,x2,y2,largura,tom) {
    for(let i=0;i<n;i++) bloco(sortear(x1,x2),sortear(y1,y2),sortear(1,largura),1,tom);
  }
  function estrelas(n,limite) {
    textura(n,0,0,287,limite,1,4);
    for(let i=0;i<Math.ceil(n/18);i++) {
      const x=sortear(2,285), y=sortear(2,limite);
      bloco(x-1,y,3,1,2); bloco(x,y-1,1,3,2); bloco(x,y,1,1,3);
    }
  }
  function plano(tom) { bloco(0,0,288,96,tom); }
  function serras(y,altura,passo,tom) { morros(y,altura,passo,cores[tom]); }
  return {bloco,linha,elipse,forma,textura,estrelas,plano,serras,sortear};
}

function cascataDoBosque({bloco,linha,elipse,forma,textura,serras,plano,sortear}) {
  plano(1); serras(23,11,27,4); serras(32,12,21,5);
  bloco(0,68,288,28,5); textura(180,0,69,287,95,9,1);
  forma([[0,19],[32,16],[51,25],[82,26],[94,34],[157,34],[169,44],[201,39],[212,23],[259,27],[288,18],[288,76],[248,72],[227,78],[201,65],[168,76],[102,70],[80,80],[56,65],[0,73]],6);
  for(let i=0;i<65;i++) {
    const x=sortear(0,285),y=sortear(39,61);
    linha(x,y,x+sortear(2,9),y-1,5); bloco(x,y+1,1,sortear(2,7),7);
  }
  for(const [x,y,w,h] of [[98,34,43,29],[105,60,55,13],[161,43,10,25]]) {
    bloco(x,y,w,h,1);
    for(let i=0;i<w;i+=2) bloco(x+i,y+sortear(0,4),2,sortear(h-8,h-3),i%6===0?3:2);
    elipse(x+w/2,y+h,w/2+6,3,2); textura(18,x-3,y+h-2,x+w,y+h+2,4,3);
  }
  for(const [x,y,r] of [[6,19,31],[38,14,18],[64,21,17],[93,26,11],[198,26,16],[227,16,24],[267,14,35],[284,82,42],[11,87,40]]) {
    elipse(x,y,r,Math.ceil(r/2),7); elipse(x-3,y-3,r-2,Math.ceil(r/2)-2,6);
    textura(14,x-r/2|0,y-5,x+r/2|0,y,4,4);
  }
  for(let x=16;x<285;x+=sortear(22,42)) {const y=sortear(77,92);elipse(x,y,7,2,7);bloco(x-4,y-2,5,1,4);}
}

function aldeiaNasArvores({bloco,linha,elipse,forma,plano,serras,sortear,textura}) {
  plano(1); serras(35,16,20,4); serras(64,18,18,5);
  for(let x=2;x<288;x+=sortear(13,21)) {const y=sortear(7,23);bloco(x,y,3,95-y,5);elipse(x,y,13,11,4);}
  const casas=[[51,46,34],[139,56,32],[229,36,33]];
  for(const [x,y,w] of casas) {
    forma([[x-4,0],[x+5,0],[x+4,60],[x+12,96],[x-11,96],[x-4,75]],7);
    linha(x-2,86,x+1,60,6); linha(x,30,x-20,10,7); linha(x,32,x+23,5,7);
    elipse(x,2,39,13,7); elipse(x-13,4,24,13,5);
    for(let k=0;k<14;k++){const dx=sortear(-29,23),dy=sortear(0,8);elipse(x+dx,dy,sortear(3,8),sortear(2,4),dx%3?5:4);}
    for(let k=0;k<4;k++){const dx=sortear(-23,26);bloco(x+dx,8,1,sortear(4,10),5);}
    bloco(x-w/2,y-16,w,16,6);
    for(let yy=y-14;yy<y;yy+=4) bloco(x-w/2,yy,w,1,7);
    forma([[x-w/2-4,y-15],[x-2,y-29],[x+7,y-28],[x+w/2+4,y-15]],9);
    linha(x-w/2-4,y-15,x-2,y-29,3); bloco(x-8,y-11,6,7,2); bloco(x+4,y-10,6,10,7);
    bloco(x-w/2-4,y,w+8,3,8); linha(x-12,y+3,x-1,y+13,7); linha(x+10,y+3,x+2,y+13,7);
  }
  for(let i=0;i<2;i++){
    const [x,y]=casas[i], [fim,base]=casas[i+1], inicio=x+21,vao=fim-20-inicio;
    for(let dx=0;dx<=vao;dx++){
      const t=dx/vao, h=Math.round(y+(base-y)*t+Math.sin(t*Math.PI)*10);
      bloco(inicio+dx,h,1,2,6); bloco(inicio+dx,h-5,1,1,7);
      if(dx%5===0) bloco(inicio+dx,h-5,1,7,8);
    }
  }
  for(let x=0;x<288;x+=sortear(6,13)) elipse(x,96,sortear(6,14),sortear(4,11),7);
  textura(35,4,80,282,93,2,6);
}

function grutaMarinha({bloco,linha,elipse,forma,textura,plano,serras}) {
  plano(1); elipse(169,36,13,13,3); serras(56,7,20,4); bloco(0,58,288,38,5);
  textura(170,0,59,284,94,10,1); textura(43,145,62,186,90,7,2);
  const teto=[[0,0],[288,0],[288,78],[270,67],[254,38],[232,33],[223,23],[218,38],[214,23],[188,18],[166,25],[148,19],[117,25],[113,38],[106,29],[83,35],[66,54],[58,68],[39,81],[0,89]];
  forma(teto,6); forma(teto.map(([x,y])=>[x,y===0?0:y-6]),7);
  forma([[0,0],[288,0],[288,38],[261,26],[234,20],[221,11],[181,8],[168,14],[131,11],[103,24],[79,23],[67,38],[42,48],[28,70],[0,79]],8);
  for(const [x,y] of [[40,50],[64,36],[86,27],[104,23],[230,18],[246,28]]) linha(x,y,x-6,y+9,5);
  forma([[125,69],[148,69],[144,73],[130,73]],8); linha(137,69,137,49,7);
  forma([[135,50],[135,67],[123,67]],3); forma([[139,54],[148,66],[139,66]],9); bloco(132,74,13,1,1);
  forma([[0,80],[27,74],[49,79],[65,88],[104,90],[136,96],[0,96]],8);
  forma([[288,70],[262,76],[250,85],[219,88],[202,96],[288,96]],7);
}

function naufragio({bloco,linha,elipse,forma,textura,plano,serras}) {
  plano(4); bloco(0,34,288,23,1); elipse(49,36,12,12,2); serras(52,6,26,5);
  bloco(0,56,288,40,6); textura(155,0,57,287,94,12,1);
  forma([[70,53],[93,61],[208,50],[220,42],[213,64],[192,77],[105,84],[82,73]],7);
  forma([[83,63],[110,70],[207,58],[201,67],[107,79],[87,71]],5);
  for(let i=0;i<3;i++) linha(100,68+i*5,200,57+i*5,7);
  for(const [x,y,h] of [[113,64,42],[158,60,54],[188,56,35]]) {
    linha(x,y,x-11,y-h,8); linha(x+1,y,x-10,y-h,7);
    linha(x-25,y-h+10,x+6,y-h+5,7); linha(x-12,y-h+3,x-34,y+1,5);
    forma([[x-23,y-h+11],[x+6,y-h+6],[x+8,y-h+25],[x+1,y-h+21],[x-3,y-h+25],[x-8,y-h+19],[x-11,y-h+24],[x-18,y-h+21]],2);
    linha(x-22,y-h+11,x+5,y-h+6,3);
  }
  for(const [x,y] of [[7,84],[47,75],[222,82],[252,72],[279,88]]) {
    forma([[x-16,y+5],[x-6,y-3],[x+3,y-8],[x+14,y+5]],7);bloco(x-11,y+5,31,1,2);
  }
}

function teleferico({bloco,linha,elipse,forma,textura,plano,serras}) {
  plano(1); serras(43,25,33,4); serras(54,18,25,5);
  forma([[0,28],[29,14],[75,57],[107,73],[138,91],[0,96]],6);
  forma([[180,96],[222,60],[257,27],[288,18],[288,96]],6);
  for(const [x,y] of [[18,29],[43,34],[219,70],[260,40]]) linha(x,y,x+12,y+14,5);
  linha(0,8,288,41,7); linha(0,12,288,45,8);
  for(const [x,y] of [[84,22],[193,35]]) {
    bloco(x,y,2,6,8);linha(x,y+6,x-5,y+12,8);linha(x,y+6,x+6,y+12,8);
    forma([[x-10,y+11],[x+10,y+11],[x+13,y+15],[x+13,y+27],[x+9,y+30],[x-9,y+30],[x-12,y+26],[x-12,y+15]],9);
    bloco(x-9,y+14,18,9,8);bloco(x-8,y+14,7,7,1);bloco(x+1,y+14,7,7,2);bloco(x-7,y+26,14,1,3);
  }
  for(const [x,y] of [[33,11],[255,36]]) {
    bloco(x-8,y-2,18,3,7);linha(x-1,y,x-8,79,7);linha(x+2,y,x+11,79,7);
    for(let k=0;k<4;k++){const yy=y+k*10;linha(x-2-k,yy,x+3+k,yy+10,7);linha(x+3+k,yy,x-3-k,yy+10,7);}
  }
  serras(89,7,18,7); textura(26,0,89,287,95,5,6);
}

function viaduto({bloco,linha,elipse,plano,serras,textura}) {
  plano(1); elipse(212,18,9,9,3);serras(36,11,23,4);serras(59,17,31,5);serras(81,8,18,6);
  for(let x=-12;x<288;x+=43) {
    for(let dx=0;dx<43;dx++){
      const arco=Math.sqrt(Math.max(0,1-((dx-21)/17)**2));
      const y=dx>4 && dx<38 ? Math.round(76-28*arco) : 96;
      bloco(x+dx,42,1,y-42,6);bloco(x+dx,y-3,1,3,7);
    }
    for(let i=0;i<11;i++){
      const a=i*Math.PI/10;
      linha(x+21+Math.cos(a)*18,76-Math.sin(a)*28,x+21+Math.cos(a)*20,76-Math.sin(a)*31,2);
    }
    for(let y=49;y<96;y+=5) bloco(x+1,y,4,1,5);
  }
  bloco(0,37,288,6,7);bloco(0,38,288,2,2);
  for(let x=0;x<288;x+=7) bloco(x,34,1,4,7);bloco(0,34,288,1,5);
  for(let x=35;x<=138;x+=26){bloco(x,23,24,10,9);bloco(x,22,24,2,7);for(let i=3;i<23;i+=6)bloco(x+i,25,4,4,2);bloco(x+2,33,20,2,8);}
  bloco(163,25,16,7,7);bloco(175,19,4,9,8);bloco(159,21,6,12,8);
  for(const [x,y,r] of [[174,17,2],[167,13,3],[158,10,4],[147,7,5]])elipse(x,y,r,r-1,2);
  textura(30,0,89,287,95,4,7);
}

function feiraNoturna({bloco,linha,elipse,forma,plano,estrelas,textura,sortear}) {
  plano(0);estrelas(55,30);
  for(let x=0;x<288;x+=12){const y=sortear(14,37);bloco(x,y,11,60-y,7);for(let yy=y+5;yy<53;yy+=7)bloco(x+4,yy,2,2,4);}
  bloco(0,57,288,39,8);textura(115,0,68,287,95,8,7);
  for(const [x,y,w,tom] of [[8,52,53,9],[72,45,61,2],[152,51,47,6],[214,40,63,9]]) {
    bloco(x,y,w,25,7);bloco(x+3,y+2,w-6,18,5);
    for(let i=1;i<w-2;i+=7) {
      const cor=i%2?tom:3;
      forma([[x+i,y-9],[x+i+6,y-9],[x+i+3,y],[x+i-3,y]],cor);bloco(x+i-3,y,6,3,cor);
    }
    for(let i=4;i<w-3;i+=6){const h=sortear(2,7);bloco(x+i,y+16-h,4,h,i%3?9:2);}
    bloco(x,y+16,w,3,3);bloco(x+2,y+20,w-4,6,6);bloco(x+1,y+3,2,25,8);
  }
  for(let x=0;x<288;x++){const y=12+Math.round(11*Math.sin(x*Math.PI/145));bloco(x,y,1,1,7);
    if(x%16===5){bloco(x,y+1,1,2,6);elipse(x,y+4,2,2,9);bloco(x,y+4,1,2,3);}}
  for(const [x,y] of [[36,76],[88,84],[141,74],[205,76],[249,85]]) {
    elipse(x,y-12,2,3,8);bloco(x-3,y-9,6,9,8);bloco(x-2,y,1,4,8);bloco(x+1,y,2,4,8);
  }
}

function estacaoDeMetro({bloco,linha,forma,elipse,plano,textura}) {
  plano(7);forma([[0,0],[288,0],[194,29],[173,29]],5);
  forma([[0,0],[163,30],[163,62],[0,96]],6);
  for(let i=0;i<5;i++)linha(0,39+i*8,160,42+i*3,5);
  for(let i=0;i<10;i++){const x=Math.round(160*(1-Math.exp(-i/3)));linha(x,38+x*0.03,x,79-x*0.12,5);}
  for(let x=-50;x<120;x+=32){linha(x,0,157,30,7);linha(x,96,158,61,7);}
  forma([[0,83],[164,56],[221,56],[288,96],[0,96]],5);
  forma([[0,96],[170,59],[202,59],[252,96]],8);
  linha(39,95,172,61,2);linha(196,95,188,61,6);linha(17,94,163,60,9);
  for(const [x,y,w] of [[13,13,38],[71,24,25],[114,32,13]]) {
    bloco(x,y,w,Math.ceil(w/2),8);bloco(x+2,y+2,w-4,Math.ceil(w/2)-4,4);
    linha(x+3,y+w/3,x+w-6,y+5,9);
  }
  forma([[190,35],[267,8],[287,9],[287,70],[197,63]],6);
  for(let x=201;x<283;x+=14){const y=Math.round(35-(x-191)*0.33);bloco(x,y,9,12,8);bloco(x+2,y+2,5,7,1);}
  forma([[159,37],[169,31],[190,31],[199,37],[199,60],[195,66],[161,66],[157,61]],2);
  bloco(161,39,33,13,8);bloco(163,40,13,9,0);bloco(179,40,12,9,5);
  bloco(160,53,37,5,9);elipse(164,59,2,2,3);elipse(190,59,2,2,3);bloco(163,64,28,3,7);
  for(const [x,y,w] of [[26,1,45],[94,14,28],[133,23,17]]) {linha(x,y,x+w,y+6,3);linha(x,y+1,x+w,y+7,2);}
  textura(28,0,88,36,95,3,6);
}

function tocaDiscos({bloco,linha,elipse,forma,plano,textura,sortear}) {
  plano(7); for(let y=3;y<96;y+=5) {bloco(0,y,288,1,6);textura(8,0,y-1,287,y-1,17,5);}
  for(const [x,y,tom] of [[3,14,4],[12,21,9],[222,8,4]]) {
    forma([[x,y+12],[x+45,y],[x+56,y+48],[x+11,y+61]],tom);
    for(let i=0;i<5;i++) linha(x+6+i*5,y+16,x+23+i*5,y+38,7);
  }
  bloco(57,10,172,80,8);bloco(60,9,166,76,5);bloco(63,12,160,68,6);bloco(65,13,156,1,2);
  elipse(128,48,57,30,8);elipse(128,47,55,29,7);
  for(let r=51;r>18;r-=4){elipse(128,47,r,Math.round(r/2),5);elipse(128,47,r-1,Math.round(r/2)-1,8);}
  elipse(128,47,17,9,9);elipse(128,47,10,5,2);elipse(128,47,2,2,8);
  for(let i=0;i<8;i++){const x=sortear(86,103);bloco(x,sortear(37,45),3,1,5);}
  elipse(201,26,8,6,8);elipse(201,24,6,4,2);
  for(let i=0;i<3;i++){linha(201+i,25,195+i,54,3);linha(195+i,54,174+i,63,2);}
  forma([[169,62],[176,59],[181,63],[173,68]],8);
  bloco(71,73,11,4,2);for(let x=198;x<218;x+=5)bloco(x,72,3,4,9);
}

function estradaDaTurne({bloco,linha,elipse,forma,plano,serras,textura}) {
  plano(1);bloco(0,28,288,22,2);elipse(192,33,13,13,3);serras(54,9,26,4);
  forma([[0,63],[28,58],[35,42],[49,42],[50,50],[63,50],[76,64],[112,71],[0,75]],6);
  bloco(0,66,288,30,5);bloco(0,76,288,20,7);textura(35,0,67,287,74,4,6);
  for(let x=3;x<288;x+=44)bloco(x,89,21,2,2);
  bloco(42,28,3,42,7);forma([[18,16],[64,12],[69,20],[64,27],[18,32]],7);
  linha(21,17,64,13,9);linha(20,30,64,25,2);for(let x=24;x<59;x+=6){bloco(x,20,2,5,3);bloco(x+2,21,2,1,9);}
  bloco(30,34,27,5,6);bloco(32,35,21,1,9);
  elipse(155,79,47,3,8);
  forma([[103,57],[113,48],[170,47],[182,53],[193,65],[203,67],[204,76],[198,79],[104,79]],9);
  bloco(110,53,58,13,2);for(let x=113;x<166;x+=13){bloco(x,54,10,10,7);linha(x+1,62,x+7,55,5);}
  forma([[170,52],[179,55],[189,64],[170,64]],7);bloco(104,69,95,3,3);
  bloco(116,45,48,2,7);bloco(121,41,21,4,6);bloco(147,42,14,3,7);
  for(const x of [122,183]){elipse(x,78,7,7,8);elipse(x,78,3,3,5);bloco(x,77,2,1,2);}
  bloco(199,67,5,3,3);bloco(100,74,7,2,2);
}

function cripta({bloco,linha,elipse,forma,plano,textura}) {
  plano(8);
  for(const x of [20,87,154,221,288]){
    for(let i=0;i<6;i++){
      const t=i*Math.PI/12, u=(i+1)*Math.PI/12;
      for(const lado of [-1,1]) forma([[x+lado*29*Math.cos(t),47-36*Math.sin(t)],[x+lado*29*Math.cos(u),47-36*Math.sin(u)],[x+lado*34*Math.cos(u),47-43*Math.sin(u)],[x+lado*34*Math.cos(t),47-43*Math.sin(t)]],i%2?6:5);
    }
    bloco(x-35,45,7,30,6);bloco(x-37,44,11,4,5);bloco(x-38,73,13,4,7);
  }
  bloco(0,77,288,19,7);for(let x=-10;x<290;x+=32)linha(x,96,145+(x-145)*0.65,77,8);
  for(let y=80;y<96;y+=6)bloco(0,y,288,1,8);
  forma([[93,61],[113,52],[178,52],[198,60],[184,68],[108,68]],5);
  forma([[104,66],[187,66],[179,81],[112,81]],6);
  forma([[93,60],[112,53],[179,53],[198,60],[180,64],[110,64]],2);
  linha(119,57,176,57,5);bloco(110,82,73,3,8);bloco(139,70,12,2,7);bloco(144,68,2,10,7);
  for(const [x,y] of [[6,19],[70,18],[174,18],[274,16]]){
    linha(x,y,x+9,y+9,7);linha(x,y,x+11,y+5,7);linha(x,y,x+3,y+11,7);
    linha(x+2,y+5,x+6,y+4,7);linha(x+5,y+8,x+10,y+6,7);
  }
  for(const x of [64,78,207,221]){const y=x%2?55:59;bloco(x,y,2,17,2);bloco(x,y-3,2,3,9);bloco(x,y-4,1,3,3);bloco(x-3,y+17,8,2,5);}
  textura(35,3,80,284,94,3,6);
}

function hotelAbandonado({bloco,linha,elipse,forma,plano,textura}) {
  plano(5);forma([[0,0],[287,0],[173,31],[125,31]],7);
  forma([[0,96],[124,64],[176,64],[288,96]],7);
  bloco(125,31,49,34,6);bloco(139,35,20,29,8);bloco(142,37,14,27,2);
  for(const lado of [-1,1]) {
    const x=d=>150+lado*d;
    for(const [d,w,t,b] of [[117,29,6,89],[69,17,19,76],[40,10,27,69]]) {
      forma([[x(d),t],[x(d-w),t+6],[x(d-w),b-5],[x(d),b]],8);
      forma([[x(d-3),t+4],[x(d-w+2),t+8],[x(d-w+2),b-7],[x(d-3),b-3]],7);bloco(x(d-5),b-13,2,2,9);
    }
    for(let d=27;d<150;d+=6){
      const altura=Math.round((d-20)*0.12);
      bloco(x(d),46-altura,1,2,6);bloco(x(d),51-altura,1,2,6);
    }
    linha(x(150),65,x(24),54,6);linha(x(150),68,x(24),55,8);
  }
  forma([[65,96],[139,64],[158,64],[225,96]],6);linha(76,95,140,65,9);linha(211,95,158,65,9);
  for(const [x,y,w] of [[149,7,19],[149,21,10],[149,28,5]]){bloco(x,y-5,1,5,8);elipse(x,y,w,2,6);bloco(x-w+2,y+1,w*2-4,1,2);}
  elipse(149,48,2,3,7);forma([[148,50],[151,50],[154,62],[145,62]],7);
  textura(35,7,76,50,92,2,6);
}

function masmorra({bloco,linha,forma,plano,elipse,sortear}) {
  plano(8);
  const iso=(c,l)=>[142+(c-l)*11,19+(c+l)*4];
  for(let l=0;l<9;l++)for(let c=0;c<9;c++){
    const [x,y]=iso(c,l);
    forma([[x,y],[x+11,y+4],[x,y+8],[x-11,y+4]],sortear(0,5)===0?4:5);
    linha(x-10,y+4,x,y+7,7);
    if((c+l)%5===0) linha(x-2,y+3,x+2,y+4,6);
  }
  for(const lado of [-1,1]){
    for(let i=0;i<9;i++){
      const x=142+lado*i*11,y=19+i*4;
      forma([[x,y-12],[x+lado*11,y-8],[x+lado*11,y+4],[x,y]],lado===1?7:6);
      linha(x,y-12,x+lado*11,y-8,4);linha(x,y-5,x+lado*11,y-1,5);
      if(i%3===0){bloco(x-2,y-18,5,5,6);bloco(x-3,y-20,7,3,4);}
    }
  }
  for(const [x,y] of [[91,40],[186,36]]){bloco(x,y,3,6,8);elipse(x+1,y-2,3,4,9);bloco(x+1,y-4,1,4,3);}
  for(const [x,y] of [[121,57],[143,65],[166,57]]){elipse(x,y+4,7,2,7);elipse(x,y,3,3,9);bloco(x,y-2,1,3,3);}
  forma([[142,40],[156,36],[170,41],[170,52],[155,57],[142,51]],7);
  forma([[142,40],[156,35],[170,40],[155,46]],9);forma([[144,42],[154,46],[154,53],[144,49]],6);
  forma([[156,46],[169,41],[169,50],[156,55]],2);bloco(161,46,3,4,8);
}

function autodromo({bloco,linha,elipse,forma,plano,textura}) {
  plano(6);for(let x=-80;x<300;x+=32)forma([[x,0],[x+12,0],[x+100,96],[x+88,96]],5);
  const pista=[[27,53],[47,23],[105,23],[138,57],[177,57],[194,29],[240,29],[262,55],[240,78],[164,78],[147,71],[112,71],[86,45],[64,45],[46,66],[27,53]];
  function asfalto(raio,tom){
    for(let i=1;i<pista.length;i++){
      const [x,y]=pista[i-1], [u,v]=pista[i], passos=Math.max(Math.abs(u-x),Math.abs(v-y));
      for(let k=0;k<=passos;k+=2)elipse(Math.round(x+(u-x)*k/passos),Math.round(y+(v-y)*k/passos),raio,raio,tom);
    }
  }
  asfalto(9,2);asfalto(7,7);textura(20,122,15,175,30,2,6);
  for(let x=67;x<76;x+=2)for(let y=17;y<30;y+=2)bloco(x,y,2,2,((x+y)%4)?3:8);
  for(const [x,y,tom] of [[83,21,9],[55,25,2],[212,27,3],[185,77,9]]){
    bloco(x-4,y-3,2,2,8);bloco(x+2,y-3,2,2,8);bloco(x-4,y+2,2,2,8);bloco(x+2,y+2,2,2,8);
    bloco(x-4,y-2,9,4,tom);bloco(x-1,y-1,3,2,0);
  }
  for(let x=116;x<173;x+=5){bloco(x,9,4,3,7);bloco(x,8,3,1,2);}
}

function chuvaDeMeteoros({bloco,linha,plano,textura,estrelas,sortear}) {
  // Nuvem longa e irregular, com filamentos separados por veios de poeira escura.
  plano(0);
  const fase=sortear(0,14);
  function ruido(x,y,passo) {
    const nx=Math.floor(x/passo), ny=Math.floor(y/passo);
    const fracao=n=>{const v=n-Math.floor(n);return v*v*(3-2*v);};
    const fx=fracao(x/passo), fy=fracao(y/passo);
    function canto(a,b){let n=Math.imul(a+107+fase,374761393)+Math.imul(b+53,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
    return (canto(nx,ny)*(1-fx)+canto(nx+1,ny)*fx)*(1-fy)+(canto(nx,ny+1)*(1-fx)+canto(nx+1,ny+1)*fx)*fy;
  }
  for(let x=0;x<288;x++) {
    const centro=45-0.07*x+8*Math.sin(x/32)+3*Math.sin(x/13);
    for(let y=3;y<77;y++) {
      const ondulacao=ruido(x,y,25);
      const n=ondulacao*0.52+ruido(x+17, y*1.6+ondulacao*8,9)*0.32+ruido(x,y,3)*0.16;
      const distancia=y-centro+(n-0.5)*30;
      const trama=((x%2)*2+(y%2))/4-0.375;
      const nuvem=0.74-Math.abs(distancia)/32 + (n-0.49)*1.7 + trama*0.07;
      const veio=Math.abs(distancia+4+Math.sin(x/13)*4);
      let tom=0;
      if(nuvem>0.02)tom=7;
      if(nuvem>0.23)tom=1;
      if(nuvem>0.43)tom=5;
      if(nuvem>0.63)tom=4;
      if(nuvem>0.82)tom=6;
      if(nuvem>0.94)tom=2;
      if(nuvem>0.49 && Math.abs(distancia-3.4*Math.sin(x/22)-6)<1.1 && n>0.42)tom=2;
      if(veio<2.6 && n<0.55 && tom!==0)tom=5;
      if(tom)bloco(x,y,1,1,tom);
    }
  }
  estrelas(153,78);textura(85,15,16,273,67,1,6);textura(42,0,8,287,72,1,2);
  bloco(0,82,288,14,8);textura(95,0,83,287,94,7,7);textura(26,115,82,233,93,6,1);
  for(let x=0;x<288;x++){const y=81+Math.round(1.2*Math.sin(x/16)+1.8*Math.sin(x/41));bloco(x,y,1,84-y,8);}
  linha(26,25,33,20,4);bloco(26,25,2,1,2);
}

function estacaoSolar({bloco,linha,elipse,forma,estrelas,plano,textura}) {
  plano(0);estrelas(160,95);
  // O limbo do planeta atravessa só a parte baixa da imagem.
  elipse(235,157,178,98,4);elipse(238,161,179,99,1);elipse(243,165,176,99,5);
  for(const [x,y,w] of [[181,85,19],[216,72,12],[236,78,25],[257,84,23]]){bloco(x,y,w,2,4);bloco(x+3,y-1,w-6,1,1);}
  linha(77,65,211,29,2);linha(78,66,212,30,7);
  for(const [x,y] of [[65,48],[74,68],[171,19],[179,39]]) {
    forma([[x,y],[x+41,y-11],[x+45,y+1],[x+4,y+12]],2);
    forma([[x+2,y+1],[x+40,y-9],[x+43,y],[x+5,y+10]],6);
    for(let i=7;i<40;i+=7)linha(x+i,y-i/4,x+i+3,y+9-i/4,4);
    linha(x+3,y+5,x+41,y-5,4);
  }
  forma([[119,44],[142,38],[159,46],[156,54],[131,62],[118,56]],7);
  forma([[119,44],[142,38],[156,44],[132,51]],3);
  forma([[120,45],[131,51],[131,59],[120,54]],5);
  for(let i=0;i<4;i++)bloco(135+5*i,51-i,3,3,2);
  linha(143,40,151,24,2);forma([[145,21],[165,26],[156,29],[151,28]],3);linha(155,26,159,19,2);
  textura(13,198,86,279,94,6,4);
}

function hangarEspacial({bloco,linha,elipse,forma,plano,textura,estrelas}) {
  plano(7);bloco(51,10,183,57,0);estrelas(48,48);elipse(181,26,11,11,4);elipse(186,23,9,9,0);
  for(let x=0;x<288;x+=32){bloco(x,0,5,14,8);linha(x,14,x+20,0,6);}
  bloco(0,12,288,3,6);for(const x of [20,49,228,261]){
    bloco(x,0,7,76,6);bloco(x+4,0,3,76,8);
    for(let y=17;y<62;y+=13){bloco(x-4,y,12,2,5);linha(x-3,y+1,x+4,y+11,5);}
  }
  bloco(0,69,288,27,5);for(let x=-40;x<340;x+=24)linha(x,96,144+(x-144)*0.45,69,7);
  for(const y of [73,82,94])bloco(0,y,288,1,6);
  elipse(141,75,67,4,7);
  forma([[75,65],[108,55],[130,45],[140,36],[150,36],[147,48],[167,47],[195,54],[206,60],[185,65],[139,69],[95,70]],2);
  forma([[101,61],[150,51],[179,51],[195,55],[146,58],[115,67]],3);
  forma([[134,49],[142,40],[149,40],[148,48]],0);
  forma([[142,58],[182,69],[161,72],[118,65]],6);bloco(99,69,5,5,8);bloco(167,67,4,7,8);
  bloco(83,65,15,3,9);for(const [x,y,w] of [[6,59,20],[16,51,11],[242,60,24],[268,56,15]]) {
    bloco(x,y,w,11,7);bloco(x+1,y+1,w-2,2,9);linha(x+2,y+4,x+w-3,y+9,6);
  }
  textura(25,0,76,287,95,3,6);
}

function bracoRobotico({bloco,linha,elipse,forma,plano,textura}) {
  plano(0);
  for(let x=0;x<288;x+=23){bloco(x,0,2,68,7);bloco(x+4,10,15,1,5);bloco(x+3,12,6,2,1);}
  for(const y of [12,19,46]){bloco(0,y,288,2,7);linha(0,y,78,y,4);}
  bloco(6,26,40,27,7);bloco(9,29,33,15,1);
  for(let i=0;i<9;i++)bloco(12+3*i,40-i%4,2,1+i%4,2);
  bloco(0,79,288,17,8);bloco(13,69,256,11,5);bloco(13,69,256,2,2);
  for(let x=20;x<268;x+=8){elipse(x,75,3,3,7);bloco(x,74,1,2,4);}
  for(const x of [35,88,185,243]){bloco(x,61,15,7,6);bloco(x+2,59,11,2,2);bloco(x+4,62,3,2,9);}
  bloco(111,64,31,5,7);elipse(126,62,13,5,6);
  forma([[119,60],[101,35],[108,27],[132,55],[134,62]],9);
  forma([[103,27],[145,12],[151,19],[110,37]],9);
  forma([[147,13],[155,14],[178,37],[172,42]],6);
  linha(106,31,145,16,3);linha(127,56,108,33,6);linha(152,19,174,38,2);
  for(const [x,y,r] of [[126,59,6],[106,32,6],[149,17,5],[175,40,4]]){elipse(x,y,r,r,7);elipse(x,y,r-2,r-2,2);bloco(x,y,1,1,8);}
  bloco(174,43,3,6,2);linha(175,48,169,53,6);linha(169,53,171,57,2);linha(176,48,182,53,6);linha(182,53,180,57,2);
  textura(28,0,82,287,95,5,7);
}

function arquivoDeFitas({bloco,linha,elipse,plano,textura}) {
  plano(7);bloco(0,8,288,3,5);bloco(0,78,288,18,8);
  for(const [x,y,w] of [[-20,20,51],[34,15,62],[102,9,76],[184,16,65],[254,21,50]]) {
    const base=y+50;bloco(x+2,y+2,w,59,8);bloco(x,y,w,57,5);bloco(x+2,y+2,w-4,2,2);
    bloco(x+3,y+6,w-6,30,7);bloco(x+5,y+8,w-10,26,0);
    const rx=Math.floor(w/7), cy=y+19, e=x+w*0.31, d=x+w*0.69;
    for(const cx of [e,d]){
      elipse(cx,cy,rx,rx,6);elipse(cx,cy,rx-2,rx-2,2);elipse(cx,cy,3,3,7);
      for(let i=0;i<3;i++){const a=i*Math.PI*2/3;elipse(cx+Math.cos(a)*(rx-4),cy+Math.sin(a)*(rx-4),2,2,5);}
    }
    linha(e-rx,cy+3,e+3,y+31,6);linha(e+3,y+31,d-2,y+31,6);linha(d-2,y+31,d+rx,cy+2,6);
    bloco(x+6,y+40,w-12,5,7);for(let i=9;i<w-10;i+=6)bloco(x+i,y+41,3,2,i%3?2:9);
    for(let i=6;i<w-8;i+=4)bloco(x+i,base,2,4,7);
  }
  textura(32,0,84,287,94,6,7);
}

// Os pontos de luz pertencem à geometria de cada ilustração, inclusive no quadro parado.
function pintarDetalheAnimado(ctx,ilustracao,semente) {
  const {cores,efeito,sinais}=ilustracao;
  const sortear=sorteioDaCapa(semente ^ 0x4a97);
  function pixel(x,y,w,h,tom){ctx.fillStyle=cores[tom];ctx.fillRect(x,y,w,h);}
  if(efeito==='meteoros') {
    for(const [x,y,comprimento] of sinais){
      for(let i=comprimento;i>=0;i--){
        const tom=i>comprimento*0.65?4:i>comprimento*0.3?2:9;
        pixel(x+i,y-Math.round(i*0.55),i<4?2:1,1,tom);
      }
      pixel(x-1,y,3,1,3);pixel(x,y-1,1,3,3);
    }
  } else {
    for(const [x,y,w,h,tom] of sinais) pixel(x,y,w,h,tom);
    if(efeito==='vagalumes') for(let i=0;i<6;i++)pixel(sortear(15,275),sortear(41,74),1,1,3);
  }
}

function gravura(desenhar,paleta,efeito,sinais) {
  return {desenhar,cores:paleta.split(' '),efeito,sinais};
}

const ilustracoesDasPastas = {
  cascata:gravura(cascataDoBosque,'#37565a #87bcb5 #b8e7ce #eff5d3 #72967b #41766d #466858 #293f42 #1b3036 #edbb86','cascata',[[106,42,1,7,3],[120,48,2,6,3],[132,39,1,5,2],[148,63,2,3,3],[167,53,1,5,3]]),
  'aldeia-nas-arvores':gravura(aldeiaNasArvores,'#56696d #9caca0 #f5c880 #ffe6a5 #779886 #546e65 #956950 #493e42 #262b34 #cc8060','vagalumes',[[47,37,2,2,3],[132,46,2,2,3],[223,26,2,2,3]]),
  'gruta-marinha':gravura(grutaMarinha,'#537e9a #8bc6cb #e2c786 #ffebba #749da9 #477f93 #657c80 #364857 #232c41 #d78760','reflexos',[[152,72,7,1,3],[171,79,5,1,2],[119,75,4,1,2],[181,86,4,1,2]]),
  naufragio:gravura(naufragio,'#6f8494 #9db5ac #ddc7a0 #ffebbe #819299 #766c6a #50767a #3f3945 #262936 #bd794f','reflexos',[[111,83,9,1,2],[190,78,7,1,2],[204,73,4,1,3]]),
  teleferico:gravura(teleferico,'#56788b #a3cbd0 #cee0cc #fff0c1 #8eaab3 #688b98 #456777 #32475b #233447 #c95f44','pulso',[[78,37,3,1,3],[188,50,3,1,3]]),
  viaduto:gravura(viaduto,'#60727d #a6b7a3 #dfc799 #fff0bf #8fa999 #737f74 #8a7967 #554d4e #36343d #a74e42','fumaca',[[145,6,7,2,3],[157,9,4,2,3],[166,12,3,1,2]]),
  'feira-noturna':gravura(feiraNoturna,'#252640 #454664 #dc977f #ffe8a8 #6d6881 #996768 #694f66 #413950 #232335 #ec9358','pulso',[[53,26,1,2,3],[101,25,1,2,3],[197,6,1,2,3],[229,6,1,2,3]]),
  'estacao-de-metro':gravura(estacaoDeMetro,'#375361 #779fa4 #bed5c8 #ffebae #77939a #62777b #756d71 #424550 #272938 #d78a58','pulso',[[163,58,3,2,3],[189,58,3,2,3],[176,34,4,1,9]]),
  'toca-discos':gravura(tocaDiscos,'#34273e #705672 #dfb792 #ffedc5 #86677a #806775 #aa7c6a #493c4e #252432 #dc795b','pulso',[[199,72,2,2,3],[204,72,2,2,2],[209,72,2,2,9]]),
  'estrada-da-turne':gravura(estradaDaTurne,'#705c78 #bc8792 #f4c798 #ffebbc #bf9090 #ad7e71 #88666a #504451 #2c293a #c4614a','pulso',[[22,18,10,1,2],[42,15,11,1,9],[200,68,4,1,3]]),
  cripta:gravura(cripta,'#292938 #524657 #a99895 #ffe3a1 #675a67 #827078 #514957 #393443 #221f2e #ea9469','chama',[[64,54,1,4,3],[78,54,1,4,2],[207,50,1,4,3],[221,50,1,4,2]]),
  'hotel-abandonado':gravura(hotelAbandonado,'#343344 #655866 #b6ae96 #e5d5a3 #716671 #63565f #70525b #423b49 #262430 #b5846c','pulso',[[142,38,2,11,3],[145,9,7,1,3]]),
  masmorra:gravura(masmorra,'#242a42 #4d5478 #ebbc67 #fff1ae #8e93ae #666d89 #7d7191 #42445d #26283d #db8953','chama',[[92,35,1,4,3],[187,31,1,4,3],[159,43,3,1,3]]),
  autodromo:gravura(autodromo,'#344657 #768e9f #e8d7ba #fff0c4 #7ba89a #709879 #82a081 #495063 #252e41 #e57559','pulso',[[125,8,3,2,9],[130,8,3,2,9],[135,8,3,2,3]]),
  'chuva-de-meteoros':gravura(chuvaDeMeteoros,'#160e31 #34205a #e2a1fb #fff1d1 #7444ac #4d2c82 #a465d7 #251646 #120e24 #ffbd87','meteoros',[[45,41,25],[104,19,13],[173,57,24],[224,35,35],[264,67,17]]),
  'estacao-solar':gravura(estacaoSolar,'#192537 #3c677c #a7bec7 #f2dfb4 #7597aa #355267 #705b86 #4c4d67 #192938 #e19f6f','pulso',[[150,46,2,1,3],[154,40,1,1,9],[106,44,2,1,3]]),
  hangar:gravura(hangarEspacial,'#253446 #475765 #d5c3a4 #fae0ad #986e72 #706971 #9e7969 #4b4753 #2a2b39 #eaa165','pulso',[[80,66,12,1,9],[13,60,4,1,3],[254,61,3,1,3]]),
  'braco-robotico':gravura(bracoRobotico,'#233645 #3a5867 #acd3c5 #ffdfaa #53798c #637c81 #8f8380 #3c4954 #25303c #df945e','solda',[[176,54,2,2,3],[173,58,1,2,9],[178,59,1,2,2],[180,52,1,1,3]]),
  'arquivo-de-fitas':gravura(arquivoDeFitas,'#344951 #688382 #c8d8b7 #f5e7ac #839b99 #82938d #a3a597 #4a585d #2e363e #d8a066','pulso',[[113,50,3,2,3],[125,50,3,2,9],[194,57,3,1,3],[55,56,3,2,9]])
};
