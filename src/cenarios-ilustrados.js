// Gravuras na grade de 288 × 96. Os números são posições na paleta de cada cena.
// A elipse e a forma traçam na tela fina (FINO_DAS_CAPAS pixels por unidade), com o mesmo contorno de antes.
// `fino`, `riscar` e `anel` desenham o detalhe à mão direto na tela fina; o `acaso` sorteia esse detalhe à parte,
// sem mexer na composição.
function pincelDaIlustracao({bloco: retangulo, linha: segmento, cores, sortear, morros, fino: pintarFino, riscar: riscarCor, acaso}) {
  const F = FINO_DAS_CAPAS;
  function bloco(x, y, largura, altura, tom) {
    retangulo(x, y, Math.round(largura), Math.round(altura), cores[tom]);
  }
  function linha(x1,y1,x2,y2,tom) { segmento(x1,y1,x2,y2,cores[tom]); }
  // Em pixels da tela fina (inteiros).
  function fino(x, y, largura, altura, tom) { pintarFino(x, y, largura, altura, cores[tom]); }
  function riscar(x1, y1, x2, y2, tom, salto) { riscarCor(x1, y1, x2, y2, cores[tom], salto); }
  // O contorno de uma elipse em pixels finos, do ângulo `de` ao `ate`; centro e raios na grade, com `salto` pontilha.
  function anel(x, y, rx, ry, tom, salto = 1, de = 0, ate = 2 * Math.PI) {
    const cx = (x + 0.5) * F, cy = (y + 0.5) * F, passos = Math.ceil((ate - de) * Math.max(rx, ry) * F);
    let anterior = '';
    for (let i = 0; i <= passos; i += salto) {
      const a = de + (ate - de) * i / passos;
      const px = Math.floor(cx + rx * F * Math.cos(a)), py = Math.floor(cy + ry * F * Math.sin(a));
      if (px + ',' + py === anterior) continue;
      anterior = px + ',' + py;
      pintarFino(px, py, 1, 1, cores[tom]);
    }
  }
  function elipse(x,y,rx,ry,tom) {
    const cx = (x + 0.5) * F, cy = (y + 0.5) * F, ax = (rx + 0.5) * F, ay = (ry + 0.5) * F;
    for (let fy = Math.floor(cy - ay); fy < Math.ceil(cy + ay); fy++) {
      const dy = (fy + 0.5 - cy) / ay;
      if (Math.abs(dy) >= 1) continue;
      const meia = ax * Math.sqrt(1 - dy * dy), x0 = Math.round(cx - meia), x1 = Math.round(cx + meia);
      if (x1 > x0) pintarFino(x0, fy, x1 - x0, 1, cores[tom]);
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
        pintarFino(x,y,Math.round(cruzamentos[i+1])-x,1,cores[tom]);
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
  // Estrelinhas de um pixel fino, mais delicadas que as da grade.
  function poeira(n, limite, tons) {
    for (let i = 0; i < n; i++) fino(acaso(0, 288 * F - 1), acaso(0, limite * F), 1, 1, tons[i % tons.length]);
  }
  return {bloco,linha,elipse,forma,textura,estrelas,plano,serras,sortear,fino,riscar,anel,poeira,acaso,F};
}

function cascataDoBosque({bloco,linha,elipse,forma,textura,serras,plano,sortear,fino,anel,acaso,F}) {
  plano(1); serras(23,11,27,4); serras(32,12,21,5);
  bloco(0,68,288,28,5); textura(180,0,69,287,95,9,1);
  // Na tela fina: cintilas no poço.
  for(let i=0;i<40;i++) fino(acaso(0,288*F),acaso(70*F,95*F),acaso(1,2),1,3);
  forma([[0,19],[32,16],[51,25],[82,26],[94,34],[157,34],[169,44],[201,39],[212,23],[259,27],[288,18],[288,76],[248,72],[227,78],[201,65],[168,76],[102,70],[80,80],[56,65],[0,73]],6);
  for(let i=0;i<65;i++) {
    const x=sortear(0,285),y=sortear(39,61);
    linha(x,y,x+sortear(2,9),y-1,5); bloco(x,y+1,1,sortear(2,7),7);
  }
  for(const [x,y,w,h] of [[98,34,43,29],[105,60,55,13],[161,43,10,25]]) {
    bloco(x,y,w,h,1);
    for(let i=0;i<w;i+=2) bloco(x+i,y+sortear(0,4),2,sortear(h-8,h-3),i%6===0?3:2);
    // Fios d'água mais finos, a borda da queda e a névoa subindo do pé.
    for(let k=0;k<w*F/3;k++) {const fx=x*F+acaso(0,w*F-1), fy=y*F+acaso(0,8); fino(fx,fy,1,acaso(6,h*F-14),k%3?2:3);}
    fino(x*F,y*F,w*F,1,3);
    for(let k=0;k<w;k++) fino(x*F-10+acaso(0,w*F+20),(y+h)*F-acaso(2,12),1,1,k%2?3:2);
    elipse(x+w/2,y+h,w/2+6,3,2); textura(18,x-3,y+h-2,x+w,y+h+2,4,3);
    // Ondas em roda no poço.
    for(const [r,ry] of [[w/2+9,5],[w/2+13,6.5]]) anel(x+w/2,y+h,r,ry,1,3,0.15,Math.PI-0.15);
  }
  for(const [x,y,r] of [[6,19,31],[38,14,18],[64,21,17],[93,26,11],[198,26,16],[227,16,24],[267,14,35],[284,82,42],[11,87,40]]) {
    elipse(x,y,r,Math.ceil(r/2),7); elipse(x-3,y-3,r-2,Math.ceil(r/2)-2,6);
    textura(14,x-r/2|0,y-5,x+r/2|0,y,4,4);
    // Folhas miúdas: luz no alto da copa e sombra na barra de baixo.
    for(let k=0;k<r;k++) {
      const a=Math.PI*(1.05+acaso(0,90)/100), d=acaso(40,92)/100;
      fino(Math.round((x-3+0.5+Math.cos(a)*(r-2)*d)*F),Math.round((y-3+0.5+Math.sin(a)*(Math.ceil(r/2)-2)*d)*F),2,1,4);
      const b=Math.PI*acaso(10,90)/100;
      fino(Math.round((x+0.5+Math.cos(b)*r*0.9)*F),Math.round((y+0.5+Math.sin(b)*Math.ceil(r/2)*0.9)*F),1,1,8);
    }
  }
  for(let x=16;x<285;x+=sortear(22,42)) {
    const y=sortear(77,92);elipse(x,y,7,2,7);bloco(x-4,y-2,5,1,4);
    anel(x,y+1,9,3,1,3,0.2,Math.PI-0.2);
  }
}

function aldeiaNasArvores({bloco,linha,elipse,forma,plano,serras,sortear,textura,fino,riscar,acaso,F}) {
  plano(1); serras(35,16,20,4); serras(64,18,18,5);
  for(let x=2;x<288;x+=sortear(13,21)) {
    const y=sortear(7,23);bloco(x,y,3,95-y,5);elipse(x,y,13,11,4);
    // Na tela fina: a casca dos troncos ao fundo.
    for(let fy=(y+12)*F;fy<95*F;fy+=acaso(5,11)) fino(x*F+acaso(1,4),fy,1,acaso(2,4),7);
  }
  const casas=[[51,46,34],[139,56,32],[229,36,33]];
  for(const [x,y,w] of casas) {
    forma([[x-4,0],[x+5,0],[x+4,60],[x+12,96],[x-11,96],[x-4,75]],7);
    linha(x-2,86,x+1,60,6); linha(x,30,x-20,10,7); linha(x,32,x+23,5,7);
    elipse(x,2,39,13,7); elipse(x-13,4,24,13,5);
    for(let k=0;k<14;k++){const dx=sortear(-29,23),dy=sortear(0,8);elipse(x+dx,dy,sortear(3,8),sortear(2,4),dx%3?5:4);}
    for(let k=0;k<4;k++){const dx=sortear(-23,26);bloco(x+dx,8,1,sortear(4,10),5);}
    // A casca do tronco grande e as folhas claras na copa.
    for(let k=0;k<16;k++) {const fy=acaso(62*F,94*F); fino(x*F+acaso(-6,8),fy,1,acaso(3,6),8);}
    for(let k=0;k<40;k++) fino((x+acaso(-34,28))*F+acaso(0,1),acaso(0,13*F),2,1,4);
    bloco(x-w/2,y-16,w,16,6);
    for(let yy=y-14;yy<y;yy+=4) bloco(x-w/2,yy,w,1,7);
    // Os pregos das tábuas.
    for(let yy=y-14;yy<y;yy+=4) for(let fx=(x-w/2)*F+3;fx<(x+w/2)*F;fx+=9) fino(fx,yy*F-2,1,1,7);
    forma([[x-w/2-4,y-15],[x-2,y-29],[x+7,y-28],[x+w/2+4,y-15]],9);
    // As fiadas de telha: pontilhado a cada quatro linhas finas, dentro do telhado.
    for(let fy=(y-28)*F+3;fy<(y-15)*F;fy+=4) {
      const t=(fy/F-(y-29))/14, esquerda=(x-2-(w/2+2)*t)*F, direita=(x+7+(w/2-3)*t)*F;
      for(let fx=Math.ceil(esquerda)+3;fx<direita-2;fx+=3) fino(fx,fy,1,1,6);
    }
    linha(x-w/2-4,y-15,x-2,y-29,3); bloco(x-8,y-11,6,7,2); bloco(x+4,y-10,6,10,7);
    // A janela com caixilho e peitoril, a maçaneta e um lampião pendurado no beiral.
    fino((x-5)*F,(y-11)*F,1,7*F,7); fino((x-8)*F,(y-8)*F,6*F,1,7); fino((x-8)*F-1,(y-4)*F,6*F+2,1,8);
    fino((x+5)*F,(y-5)*F,1,1,3);
    const lampiao=Math.round((x+w/2+2)*F);
    riscar(lampiao,(y-15)*F,lampiao,(y-12)*F,8);
    fino(lampiao-1,(y-12)*F,3,1,8); fino(lampiao-1,(y-12)*F+1,3,3,3); fino(lampiao-1,(y-12)*F+4,3,1,8);
    bloco(x-w/2-4,y,w+8,3,8); linha(x-12,y+3,x-1,y+13,7); linha(x+10,y+3,x+2,y+13,7);
  }
  for(let i=0;i<2;i++){
    const [x,y]=casas[i], [fim,base]=casas[i+1], inicio=x+21,vao=fim-20-inicio;
    let anterior=null;
    for(let dx=0;dx<=vao;dx++){
      const t=dx/vao, h=Math.round(y+(base-y)*t+Math.sin(t*Math.PI)*10);
      bloco(inicio+dx,h,1,2,6); bloco(inicio+dx,h-5,1,1,7);
      // As frestas entre as tábuas e a corda de baixo, entre o corrimão e o piso.
      if(dx%2) fino((inicio+dx)*F,h*F,1,2*F,8);
      if(anterior!==null) riscar((inicio+dx-1)*F,(anterior-2)*F,(inicio+dx)*F,(h-2)*F,7);
      anterior=h;
      if(dx%5===0) bloco(inicio+dx,h-5,1,7,8);
    }
  }
  for(let x=0;x<288;x+=sortear(6,13)) elipse(x,96,sortear(6,14),sortear(4,11),7);
  textura(35,4,80,282,93,2,6);
  // Samambaias miúdas no chão.
  for(let i=0;i<14;i++) {
    const fx=acaso(0,288*F), fy=acaso(86*F,94*F);
    riscar(fx,fy,fx-3,fy-4,5); riscar(fx,fy,fx+3,fy-4,5); riscar(fx,fy,fx,fy-5,5);
  }
}

function grutaMarinha({bloco,linha,elipse,forma,textura,plano,serras,fino,riscar,anel,acaso,F}) {
  plano(1); elipse(169,36,13,13,3);
  // Na tela fina: o halo do sol.
  anel(169,36,15.2,15.2,3,2); anel(169,36,17,17,3,3);
  serras(56,7,20,4); bloco(0,58,288,38,5);
  textura(170,0,59,284,94,10,1); textura(43,145,62,186,90,7,2);
  // Cintilas do sol na água e cristas miúdas.
  for(let i=0;i<36;i++) {const fy=acaso(60*F,92*F), meia=Math.round((fy/F-56)*0.7*F); fino(169*F+acaso(-meia,meia),fy,acaso(1,3),1,3);}
  for(let i=0;i<30;i++) {const fx=acaso(0,288*F), fy=acaso(60*F,94*F); fino(fx,fy,2,1,4); fino(fx-1,fy+1,1,1,4); fino(fx+2,fy+1,1,1,4);}
  const teto=[[0,0],[288,0],[288,78],[270,67],[254,38],[232,33],[223,23],[218,38],[214,23],[188,18],[166,25],[148,19],[117,25],[113,38],[106,29],[83,35],[66,54],[58,68],[39,81],[0,89]];
  forma(teto,6); forma(teto.map(([x,y])=>[x,y===0?0:y-6]),7);
  forma([[0,0],[288,0],[288,38],[261,26],[234,20],[221,11],[181,8],[168,14],[131,11],[103,24],[79,23],[67,38],[42,48],[28,70],[0,79]],8);
  for(const [x,y] of [[40,50],[64,36],[86,27],[104,23],[230,18],[246,28]]) linha(x,y,x-6,y+9,5);
  // A rocha molhada brilha na borda da boca, e estalactites pingam do teto.
  const borda=teto.slice(2);
  for(let i=0;i+1<borda.length;i++) {
    const [x1,y1]=borda[i],[x2,y2]=borda[i+1];
    riscar(x1*F,y1*F-1,x2*F,y2*F-1,4,3);
  }
  const alturaDaBorda=x=>{
    for(let i=0;i+1<borda.length;i++){const [x1,y1]=borda[i],[x2,y2]=borda[i+1]; if((x-x1)*(x-x2)<=0) return y1+(y2-y1)*(x-x1)/(x2-x1||1);}
    return 0;
  };
  for(const x of [75,96,124,140,158,176,197,240,262]) {
    const topo=Math.floor(alturaDaBorda(x)*F)-1, comprido=acaso(5,11);
    for(let k=0;k<comprido;k++) fino(x*F-(k<comprido/2?1:0),topo+k,k<comprido/2?3:k<comprido-2?2:1,1,6);
    if(acaso(0,1)) fino(x*F,topo+comprido+acaso(2,5),1,1,1);
  }
  forma([[125,69],[148,69],[144,73],[130,73]],8); linha(137,69,137,49,7);
  forma([[135,50],[135,67],[123,67]],3); forma([[139,54],[148,66],[139,66]],9); bloco(132,74,13,1,1);
  // O barco: costuras na vela, flâmula, friso no casco e o reflexo.
  for(let fy=54*F;fy<67*F;fy+=5) {const esquerda=Math.ceil((135-12*(fy/F-50)/17)*F)+1; fino(esquerda,fy,135*F-esquerda,1,2);}
  fino(137*F+2,49*F-1,4,1,9); fino(137*F+2,49*F,2,1,9);
  fino(130*F,70*F+1,15*F,1,2);
  for(let k=0;k<4;k++) fino((131+k)*F,(75+k*1.5)*F,(14-2*k)*F,1,k%2?9:3);
  forma([[0,80],[27,74],[49,79],[65,88],[104,90],[136,96],[0,96]],8);
  forma([[288,70],[262,76],[250,85],[219,88],[202,96],[288,96]],7);
  // Luz pontilhada no alto das pedras da frente.
  for(const [a,b] of [[[0,80],[27,74]],[[27,74],[49,79]],[[49,79],[65,88]],[[65,88],[104,90]]]) riscar(a[0]*F,a[1]*F+1,b[0]*F,b[1]*F+1,7,2);
  for(const [a,b] of [[[288,70],[262,76]],[[262,76],[250,85]],[[250,85],[219,88]]]) riscar(a[0]*F,a[1]*F+1,b[0]*F,b[1]*F+1,6,2);
}

function naufragio({bloco,linha,elipse,forma,textura,plano,serras,fino,riscar,acaso,F}) {
  plano(4); bloco(0,34,288,23,1); elipse(49,36,12,12,2); serras(52,6,26,5);
  bloco(0,56,288,40,6); textura(155,0,57,287,94,12,1);
  // Na tela fina: cristas miúdas na água e gaivotas ao longe.
  for(let i=0;i<34;i++) {const fx=acaso(0,288*F), fy=acaso(58*F,94*F); fino(fx,fy,2,1,1); fino(fx-1,fy+1,1,1,1); fino(fx+2,fy+1,1,1,1);}
  for(const [x,y] of [[228,14],[241,19],[218,22]]) for(const [px,py,w] of [[1,0,2],[7,0,2],[0,1,1],[3,1,1],[6,1,1],[9,1,1],[4,2,2]]) fino(x*F+px,y*F+py,w,1,8);
  // O cordame, do alto dos mastros à proa e à popa.
  riscar((113-11)*F,(64-42)*F,70*F,53*F,8); riscar((188-11)*F,(56-35)*F,220*F,42*F,8);
  riscar((158-11)*F,(60-54)*F,(113-11)*F,(64-42)*F,8); riscar((158-11)*F,(60-54)*F,(188-11)*F,(56-35)*F,8);
  forma([[70,53],[93,61],[208,50],[220,42],[213,64],[192,77],[105,84],[82,73]],7);
  forma([[83,63],[110,70],[207,58],[201,67],[107,79],[87,71]],5);
  for(let i=0;i<3;i++) linha(100,68+i*5,200,57+i*5,7);
  // As tábuas do convés e do casco, as escotilhas de latão e um rombo no costado.
  for(let i=0;i<3;i++) riscar(102*F,(70.5+i*5)*F,198*F,(59.5+i*5)*F,8,2);
  for(const x of [118,138,158,178]) {
    const cx=x*F, cy=Math.round((80.6-(x-118)*0.11)*F);
    fino(cx-1,cy-2,2,1,9); fino(cx-2,cy-1,1,2,9); fino(cx+1,cy-1,1,2,9); fino(cx-1,cy+1,2,1,9); fino(cx-1,cy-1,2,2,8);
  }
  for(const [dx,dy,w] of [[0,0,5],[-1,1,7],[0,2,6],[1,3,4]]) fino(184*F+dx,72*F+dy,w,1,8);
  for(const [x,y,h] of [[113,64,42],[158,60,54],[188,56,35]]) {
    linha(x,y,x-11,y-h,8); linha(x+1,y,x-10,y-h,7);
    linha(x-25,y-h+10,x+6,y-h+5,7); linha(x-12,y-h+3,x-34,y+1,5);
    forma([[x-23,y-h+11],[x+6,y-h+6],[x+8,y-h+25],[x+1,y-h+21],[x-3,y-h+25],[x-8,y-h+19],[x-11,y-h+24],[x-18,y-h+21]],2);
    linha(x-22,y-h+11,x+5,y-h+6,3);
    // As costuras da vela rasgada.
    for(const ox of [-17,-10,-3]) {
      const topo=(y-h+11)+(ox+23)*(-5/29);
      for(let fy=Math.ceil((topo+1.5)*F);fy<(topo+8.5)*F;fy+=2) fino((x+ox)*F,fy,1,1,6);
    }
  }
  // Uma flâmula esfarrapada no mastro do meio.
  for(const [px,py,w] of [[2,0,6],[2,1,5],[2,2,3],[7,2,1]]) fino((158-11)*F+px,(60-54)*F+py,w,1,9);
  for(const [x,y] of [[7,84],[47,75],[222,82],[252,72],[279,88]]) {
    forma([[x-16,y+5],[x-6,y-3],[x+3,y-8],[x+14,y+5]],7);bloco(x-11,y+5,31,1,2);
    riscar((x-15)*F,(y+5)*F-2,(x-6)*F,(y-3)*F+1,0,2); riscar((x-6)*F,(y-3)*F+1,(x+3)*F,(y-8)*F+1,0,2);
  }
}

function teleferico({bloco,linha,elipse,forma,textura,plano,serras,fino,riscar,acaso,F}) {
  plano(1); serras(43,25,33,4); serras(54,18,25,5);
  forma([[0,28],[29,14],[75,57],[107,73],[138,91],[0,96]],6);
  forma([[180,96],[222,60],[257,27],[288,18],[288,96]],6);
  for(const [x,y] of [[18,29],[43,34],[219,70],[260,40]]) linha(x,y,x+12,y+14,5);
  // Na tela fina: pinheirinhos espalhados pelas encostas, abaixo da crista.
  const crista=(pontos,x)=>{for(let i=0;i+1<pontos.length;i++){const [x1,y1]=pontos[i],[x2,y2]=pontos[i+1];if((x-x1)*(x-x2)<=0)return y1+(y2-y1)*(x-x1)/(x2-x1);}return 96;};
  const esquerda=[[0,28],[29,14],[75,57],[107,73],[138,91]], direita=[[180,96],[222,60],[257,27],[288,18]];
  for(let i=0;i<26;i++) {
    const lado=i%2?direita:esquerda, x=i%2?acaso(196,284):acaso(4,128), topo=crista(lado,x)+5;
    if(topo>84) continue;
    const base=acaso(Math.ceil(topo*F)+10,92*F), alto=acaso(8,16), px=x*F;
    for(let k=0;k<alto;k++) fino(px-(k>>1)+((k%4===3)?1:0),base-alto+k,(k>>1)*2+1-((k%4===3)?2:0),1,i%3?7:8);
    fino(px,base,1,2,8);
  }
  linha(0,8,288,41,7); linha(0,12,288,45,8);
  // O brilho de cima nos dois cabos.
  riscar(0,8*F,288*F,41*F,5); riscar(0,12*F,288*F,45*F,7);
  for(const [x,y] of [[84,22],[193,35]]) {
    bloco(x,y,2,6,8);linha(x,y+6,x-5,y+12,8);linha(x,y+6,x+6,y+12,8);
    // O carrinho de rodas que corre no cabo.
    fino(x*F-5,y*F-1,F*2+10,3,8); fino(x*F-4,y*F-3,3,2,7); fino(x*F+5,y*F-3,3,2,7);
    forma([[x-10,y+11],[x+10,y+11],[x+13,y+15],[x+13,y+27],[x+9,y+30],[x-9,y+30],[x-12,y+26],[x-12,y+15]],9);
    bloco(x-9,y+14,18,9,8);bloco(x-8,y+14,7,7,1);bloco(x+1,y+14,7,7,2);bloco(x-7,y+26,14,1,3);
    // Caixilhos, passageiros, a porta e os rebites da cabine.
    for(const [jx,tom] of [[x-8,1],[x+1,2]]) {
      fino(jx*F,(y+17)*F+1,7*F,1,8);
      fino((jx+2)*F+1,(y+19)*F,3,2,8); fino((jx+2)*F,(y+20)*F,5,F*2,8);
    }
    fino(x*F,(y+23)*F,1,3*F,8);
    for(let fx=(x-9)*F;fx<(x+10)*F;fx+=5) fino(fx,(y+24)*F+1,1,1,7);
    fino((x-10)*F+1,(y+11)*F+1,20*F-2,1,3);
  }
  for(const [x,y] of [[33,11],[255,36]]) {
    bloco(x-8,y-2,18,3,7);linha(x-1,y,x-8,79,7);linha(x+2,y,x+11,79,7);
    for(let k=0;k<4;k++){const yy=y+k*10;linha(x-2-k,yy,x+3+k,yy+10,7);linha(x+3+k,yy,x-3-k,yy+10,7);}
    // As polias nas pontas da travessa e a luz de aviso no topo.
    for(const px of [(x-7)*F,(x+8)*F]) {fino(px,(y-2)*F-2,4,2,8); fino(px+1,(y-2)*F-3,2,1,8); fino(px+1,(y-2)*F-1,2,1,4);}
    fino(x*F+1,(y-2)*F-4,2,4,8); fino(x*F+1,(y-2)*F-6,2,2,9);
  }
  serras(89,7,18,7); textura(26,0,89,287,95,5,6);
}

function viaduto({bloco,linha,elipse,plano,serras,textura,fino,anel,acaso,F}) {
  plano(1); elipse(212,18,9,9,3);
  // Na tela fina: o halo do sol.
  anel(212,18,11,11,3,2); anel(212,18,12.8,12.8,3,3);
  serras(36,11,23,4);serras(59,17,31,5);serras(81,8,18,6);
  for(let x=-12;x<288;x+=43) {
    const limite=[];
    for(let dx=0;dx<43;dx++){
      const arco=Math.sqrt(Math.max(0,1-((dx-21)/17)**2));
      const y=dx>4 && dx<38 ? Math.round(76-28*arco) : 96;
      bloco(x+dx,42,1,y-42,6);bloco(x+dx,y-3,1,3,7);
      for(let k=0;k<F;k++) limite.push((y-3)*F);
    }
    // As juntas da cantaria, em fiadas desencontradas, só onde há pedra.
    for(let fy=44*F,fila=0;fy<96*F;fy+=5,fila++){
      let inicio=-1;
      for(let fx=0;fx<=43*F;fx++){
        const pedra=fx<43*F && fy<limite[fx];
        if(pedra&&inicio<0) inicio=fx;
        if(!pedra&&inicio>=0){fino(x*F+inicio,fy,fx-inicio,1,5);inicio=-1;}
      }
      for(let fx=(fila%2)*5+2;fx<43*F;fx+=10) if(fy+5<limite[fx]) fino(x*F+fx,fy+1,1,4,5);
    }
    for(let i=0;i<11;i++){
      const a=i*Math.PI/10;
      linha(x+21+Math.cos(a)*18,76-Math.sin(a)*28,x+21+Math.cos(a)*20,76-Math.sin(a)*31,2);
    }
    for(let y=49;y<96;y+=5) bloco(x+1,y,4,1,5);
  }
  bloco(0,37,288,6,7);bloco(0,38,288,2,2);
  // Os dentes da cornija sob o tabuleiro e os balaústres entre os postes do parapeito.
  for(let fx=1;fx<288*F;fx+=3) fino(fx,42*F,1,1,8);
  for(let x=0;x<288;x+=7) bloco(x,34,1,4,7);bloco(0,34,288,1,5);
  for(let x=0;x<288;x+=7) fino(x*F+7,35*F,1,2*F,7);
  for(let x=35;x<=138;x+=26){
    bloco(x,23,24,10,9);bloco(x,22,24,2,7);for(let i=3;i<23;i+=6)bloco(x+i,25,4,4,2);bloco(x+2,33,20,2,8);
    // O friso, os passageiros, o brilho do teto e os engates entre os vagões.
    fino(x*F,31*F,24*F,1,2); fino(x*F+1,22*F,24*F-2,1,5);
    for(let i=3;i<23;i+=6) if(acaso(0,2)===0){const px=(x+i)*F+acaso(1,3); fino(px+1,27*F,2,1,8); fino(px,27*F+1,4,3,8);}
    if(x<138) fino((x+24)*F,30*F,2*F,1,8);
  }
  bloco(163,25,16,7,7);bloco(175,19,4,9,8);bloco(159,21,6,12,8);
  // A locomotiva: cintas na caldeira, farol, janela da cabine, rodas e limpa-trilhos.
  for(const bx of [167,171]) fino(bx*F,25*F,1,7*F,8);
  fino(178*F,26*F,2,2,3); fino(160*F+1,22*F+2,5,4,2); fino(160*F+3,22*F+2,1,4,8);
  for(const rx of [165,171]) {fino(rx*F+1,32*F,2,1,8); fino(rx*F,32*F+1,4,2,8); fino(rx*F+1,32*F+3,2,1,8); fino(rx*F+1,32*F+1,2,2,5);}
  for(let k=0;k<4;k++) fino(179*F+k,30*F+k,1,4-k,8);
  for(const [x,y,r] of [[174,17,2],[167,13,3],[158,10,4],[147,7,5]]) {
    elipse(x,y,r,r-1,2);
    anel(x,y,r-0.3,r-1.3,3,2,Math.PI*1.1,Math.PI*1.55);
  }
  textura(30,0,89,287,95,4,7);
}

function feiraNoturna({bloco,linha,elipse,forma,plano,estrelas,textura,sortear,fino,riscar,poeira,F}) {
  plano(0);estrelas(55,30);poeira(34,32,[4,3,1]);
  for(let x=0;x<288;x+=12){const y=sortear(14,37);bloco(x,y,11,60-y,7);for(let yy=y+5;yy<53;yy+=7)bloco(x+4,yy,2,2,4);}
  bloco(0,57,288,39,8);textura(115,0,68,287,95,8,7);
  for(const [x,y,w,tom] of [[8,52,53,9],[72,45,61,2],[152,51,47,6],[214,40,63,9]]) {
    bloco(x,y,w,25,7);bloco(x+3,y+2,w-6,18,5);
    for(let i=1;i<w-2;i+=7) {
      const cor=i%2?tom:3;
      forma([[x+i,y-9],[x+i+6,y-9],[x+i+3,y],[x+i-3,y]],cor);bloco(x+i-3,y,6,3,cor);
      // Na tela fina: o babado arredondado de cada gomo do toldo.
      fino((x+i-3)*F+1,(y+3)*F,6*F-2,1,cor); fino((x+i-3)*F+3,(y+3)*F+1,6*F-6,1,cor);
    }
    // A lâmpada pendurada no meio da barraca.
    const meio=Math.round((x+w/2)*F);
    riscar(meio,(y+3)*F+2,meio,(y+5)*F,8); fino(meio-1,(y+5)*F,3,1,7); fino(meio-1,(y+5)*F+1,3,2,3);
    for(let i=4;i<w-3;i+=6){
      const h=sortear(2,7);bloco(x+i,y+16-h,4,h,i%3?9:2);
      // Tampa e brilho em cada pote.
      fino((x+i)*F,(y+16-h)*F,4*F,1,7); if(h>1) fino((x+i)*F+1,(y+16-h)*F+2,1,h*F-3,3);
    }
    bloco(x,y+16,w,3,3);bloco(x+2,y+20,w-4,6,6);bloco(x+1,y+3,2,25,8);
    // As tábuas da saia do balcão.
    for(let fx=(x+2)*F+4;fx<(x+w-2)*F;fx+=6) fino(fx,(y+20)*F,1,6*F,7);
  }
  for(let x=0;x<288;x++){const y=12+Math.round(11*Math.sin(x*Math.PI/145));bloco(x,y,1,1,7);
    if(x%16===5){bloco(x,y+1,1,2,6);elipse(x,y+4,2,2,9);bloco(x,y+4,1,2,3);}
    // Bandeirinhas entre as lâmpadas.
    if(x%16===13) for(let k=0;k<5;k++) fino(x*F-2+(k>>1),(y+1)*F+k,5-2*(k>>1),1,(x>>4)%2?2:4);
  }
  for(const [x,y] of [[36,76],[88,84],[141,74],[205,76],[249,85]]) {
    elipse(x,y-12,2,3,8);bloco(x-3,y-9,6,9,8);bloco(x-2,y,1,4,8);bloco(x+1,y,2,4,8);
  }
  // Um balão preso à mão de quem passa.
  riscar(39*F,69*F,46*F+1,40*F,4); elipse(46,36,2,3,2); fino(45*F+1,34*F,1,2,3); fino(46*F,40*F,2,1,2);
}

function estacaoDeMetro({bloco,linha,forma,elipse,plano,textura,fino,riscar,F}) {
  plano(7);forma([[0,0],[288,0],[194,29],[173,29]],5);
  forma([[0,0],[163,30],[163,62],[0,96]],6);
  for(let i=0;i<5;i++)linha(0,39+i*8,160,42+i*3,5);
  for(let i=0;i<10;i++){const x=Math.round(160*(1-Math.exp(-i/3)));linha(x,38+x*0.03,x,79-x*0.12,5);}
  for(let x=-50;x<120;x+=32){linha(x,0,157,30,7);linha(x,96,158,61,7);}
  forma([[0,83],[164,56],[221,56],[288,96],[0,96]],5);
  forma([[0,96],[170,59],[202,59],[252,96]],8);
  // Na tela fina: os dormentes entre os trilhos, cada vez mais juntos ao longe.
  for(let i=0;i<22;i++) {
    const y=95-34*(1-0.86**i), xe=39+(95-y)*133/34, xd=196-(95-y)*8/34;
    fino(Math.round(xe*F),Math.round(y*F),Math.round((xd-xe)*F),y>80?2:1,7);
  }
  linha(39,95,172,61,2);linha(196,95,188,61,6);linha(17,94,163,60,9);
  // O piso tátil, pontilhado ao lado da faixa amarela, e dois passageiros esperando.
  riscar(10*F,91*F,158*F,60*F,2,3);
  for(const [x,pe,alto] of [[70,78,13],[125,67,9]]) {
    const topo=pe*F-alto;
    fino(x*F,topo,2,2,8); fino(x*F-1,topo+2,4,alto-5,8); fino(x*F-1,topo+alto-3,1,3,8); fino(x*F+2,topo+alto-3,1,3,8);
  }
  for(const [x,y,w] of [[13,13,38],[71,24,25],[114,32,13]]) {
    bloco(x,y,w,Math.ceil(w/2),8);bloco(x+2,y+2,w-4,Math.ceil(w/2)-4,4);
    linha(x+3,y+w/3,x+w-6,y+5,9);
    // O título e as linhas de texto de cada cartaz.
    const h=Math.ceil(w/2);
    fino((x+3)*F,(y+3)*F,Math.round((w-6)*0.45*F),1,8);
    for(const fila of [h-5,h-4]) for(let fx=(x+3)*F;fx<(x+w-3)*F-3;fx+=5) fino(fx,(y+fila)*F,3,1,7);
  }
  forma([[190,35],[267,8],[287,9],[287,70],[197,63]],6);
  for(let x=201;x<283;x+=14){const y=Math.round(35-(x-191)*0.33);bloco(x,y,9,12,8);bloco(x+2,y+2,5,7,1);}
  forma([[159,37],[169,31],[190,31],[199,37],[199,60],[195,66],[161,66],[157,61]],2);
  bloco(161,39,33,13,8);bloco(163,40,13,9,0);bloco(179,40,12,9,5);
  // Os limpadores e o reflexo no para-brisa, e a grade entre os faróis.
  riscar(165*F,48*F,171*F,42*F,7); riscar(181*F,48*F,187*F,42*F,7);
  riscar(164*F,43*F,167*F,40*F+1,4); riscar(180*F,43*F,183*F,40*F+1,2);
  bloco(160,53,37,5,9);elipse(164,59,2,2,3);elipse(190,59,2,2,3);bloco(163,64,28,3,7);
  for(const fy of [54*F+1,55*F+1,56*F+1]) fino(168*F,fy,18*F,1,7);
  for(const [x,y,w] of [[26,1,45],[94,14,28],[133,23,17]]) {linha(x,y,x+w,y+6,3);linha(x,y+1,x+w,y+7,2);}
  textura(28,0,88,36,95,3,6);
}

function tocaDiscos({bloco,linha,elipse,forma,plano,textura,sortear,fino,riscar,anel,F}) {
  plano(7); for(let y=3;y<96;y+=5) {bloco(0,y,288,1,6);textura(8,0,y-1,287,y-1,17,5);}
  for(const [x,y,tom] of [[3,14,4],[12,21,9],[222,8,4]]) {
    forma([[x,y+12],[x+45,y],[x+56,y+48],[x+11,y+61]],tom);
    for(let i=0;i<5;i++) linha(x+6+i*5,y+16,x+23+i*5,y+38,7);
  }
  bloco(57,10,172,80,8);bloco(60,9,166,76,5);bloco(63,12,160,68,6);bloco(65,13,156,1,2);
  // Na tela fina: os parafusos nos cantos do tampo.
  for(const [x,y] of [[66,15],[219,15],[66,76],[219,76]]) {fino(x*F,y*F,3,3,7); fino(x*F,y*F,1,1,2);}
  elipse(128,48,57,30,8);elipse(128,47,55,29,7);
  // Os pontos do estroboscópio na borda do prato.
  anel(128,47.5,56.3,29.6,4,4,0.05,Math.PI-0.05);
  for(let r=51;r>18;r-=4){elipse(128,47,r,Math.round(r/2),5);elipse(128,47,r-1,Math.round(r/2)-1,8);}
  // Sulcos finos entre os anéis do disco e o reflexo de luz em dois gomos.
  for(let r=49;r>18;r-=4) anel(128,47,r-0.4,Math.round(r/2)-1.4,7);
  for(let r=19;r<52;r+=1.5) {
    anel(128,47,r,r/2,4,1,Math.PI*1.13,Math.PI*1.22);
    anel(128,47,r,r/2,4,1,Math.PI*0.13,Math.PI*0.22);
  }
  elipse(128,47,17,9,9);elipse(128,47,10,5,2);elipse(128,47,2,2,8);
  // O selo: um anel pontilhado e as linhas do texto.
  anel(128,47,14,7.5,3,3);
  for(const [dx,dy,w] of [[-8,-6,7],[-14,-3,5],[6,6,5]]) fino((128+dx)*F,(47+dy)*F,w*F,1,3);
  for(let i=0;i<8;i++){const x=sortear(86,103);bloco(x,sortear(37,45),3,1,5);}
  elipse(201,26,8,6,8);elipse(201,24,6,4,2);
  // As estrias do contrapeso.
  for(const dx of [-4,-2,0,2,4]) fino((201+dx)*F+1,21*F,1,6*F,7);
  for(let i=0;i<3;i++){linha(201+i,25,195+i,54,3);linha(195+i,54,174+i,63,2);}
  // O volume do braço: sombra de um lado, brilho do outro, e a agulha.
  riscar(203*F+1,25*F,197*F+1,54*F,2); riscar(195*F,54*F+1,175*F,63*F,3);
  forma([[169,62],[176,59],[181,63],[173,68]],8);
  fino(173*F,68*F,1,2,3);
  bloco(71,73,11,4,2);for(let x=198;x<218;x+=5)bloco(x,72,3,4,9);
  // As marcas de 33 e 45 rotações ao lado do seletor.
  for(const fx of [71*F+2,76*F,80*F]) fino(fx,71*F,2,2,7);
  fino(72*F,74*F+1,9*F,1,7);
}

function estradaDaTurne({bloco,linha,elipse,forma,plano,serras,textura,fino,riscar,anel,acaso,F}) {
  plano(1);bloco(0,28,288,22,2);elipse(192,33,13,13,3);
  // Na tela fina: o halo do sol.
  anel(192,33,15,15,3,2);
  serras(54,9,26,4);
  // Dois cactos no horizonte.
  for(const [x,alto] of [[238,22],[259,15]]) {
    const base=66*F, px=x*F;
    fino(px,base-alto,3,alto,6); fino(px+1,base-alto-1,1,1,6);
    const y0=base-Math.round(alto*0.55), y1=base-Math.round(alto*0.75);
    fino(px-3,y0,3,2,6); fino(px-3,y0-6,2,6,6); fino(px+3,y1,3,2,6); fino(px+4,y1-5,2,5,6);
  }
  forma([[0,63],[28,58],[35,42],[49,42],[50,50],[63,50],[76,64],[112,71],[0,75]],6);
  // Os estratos da rocha na mesa.
  riscar(34*F+2,45*F,49*F-1,45*F,7,2); riscar(33*F+2,48*F,49*F,48*F,7,3);
  riscar(30*F,55*F,67*F,55*F,7,2); riscar(17*F,60*F,72*F,60*F,7,3);
  bloco(0,66,288,30,5);bloco(0,76,288,20,7);textura(35,0,67,287,74,4,6);
  // A borda do asfalto e o cascalho miúdo.
  fino(0,76*F+1,288*F,1,2);
  for(let i=0;i<46;i++) fino(acaso(0,288*F),acaso(78*F,95*F),1,1,i%3?8:5);
  for(let x=3;x<288;x+=44)bloco(x,89,21,2,2);
  bloco(42,28,3,42,7);forma([[18,16],[64,12],[69,20],[64,27],[18,32]],7);
  linha(21,17,64,13,9);linha(20,30,64,25,2);for(let x=24;x<59;x+=6){bloco(x,20,2,5,3);bloco(x+2,21,2,1,9);}
  bloco(30,34,27,5,6);bloco(32,35,21,1,9);
  // Parafusos no poste e o texto da placa de baixo.
  for(const y of [41,52,63]) fino(43*F+1,y*F,2,2,6);
  for(let fx=33*F;fx<54*F;fx+=acaso(5,8)) fino(fx,37*F,acaso(2,4),1,3);
  elipse(155,79,47,3,8);
  forma([[103,57],[113,48],[170,47],[182,53],[193,65],[203,67],[204,76],[198,79],[104,79]],9);
  bloco(110,53,58,13,2);for(let x=113;x<166;x+=13){bloco(x,54,10,10,7);linha(x+1,62,x+7,55,5);}
  forma([[170,52],[179,55],[189,64],[170,64]],7);bloco(104,69,95,3,3);
  // A porta corrediça com a maçaneta, o retrovisor e os adesivos da banda na traseira.
  for(const x of [139,153]) fino(x*F,66*F,1,13*F,8);
  fino(150*F,67*F,3,1,3);
  fino(189*F+1,58*F,3,3,7);
  fino(105*F,59*F,4,3,3); fino(105*F+1,63*F,5,2,4); fino(107*F,60*F,1,1,8);
  bloco(116,45,48,2,7);bloco(121,41,21,4,6);bloco(147,42,14,3,7);
  // As cintas da bagagem e os pés do bagageiro.
  for(const x of [127,136]) fino(x*F,41*F,1,4*F,8);
  fino(153*F,42*F,1,3*F,8);
  for(const x of [118,140,161]) fino(x*F,47*F,1,F,7);
  for(const x of [122,183]){
    // O para-lama em arco sobre a roda e as porcas na calota.
    anel(x,78,8.2,8.2,8,1,Math.PI*1.04,Math.PI*1.96);
    elipse(x,78,7,7,8);elipse(x,78,3,3,5);bloco(x,77,2,1,2);
    for(const [dx,dy] of [[-4,0],[4,0],[0,-4],[0,4]]) fino(x*F+dx,78*F+dy,2,2,2);
  }
  bloco(199,67,5,3,3);bloco(100,74,7,2,2);
  // A fumaça do escapamento.
  fino(97*F,76*F,3,2,4); fino(93*F,74*F+1,4,3,4); fino(88*F+1,73*F,3,2,4); fino(85*F,71*F+1,2,2,4);
}

function cripta({bloco,linha,elipse,forma,plano,textura,fino,riscar,acaso,F}) {
  plano(8);
  // Na tela fina: as juntas dos tijolos na parede do fundo, quase sumindo no escuro.
  for(let fy=3,fila=0;fy<77*F;fy+=6,fila++) {
    fino(0,fy,288*F,1,0);
    for(let fx=(fila%2)*6;fx<288*F;fx+=12) fino(fx,fy+1,1,5,0);
  }
  for(const x of [20,87,154,221,288]){
    for(let i=0;i<6;i++){
      const t=i*Math.PI/12, u=(i+1)*Math.PI/12;
      for(const lado of [-1,1]) forma([[x+lado*29*Math.cos(t),47-36*Math.sin(t)],[x+lado*29*Math.cos(u),47-36*Math.sin(u)],[x+lado*34*Math.cos(u),47-43*Math.sin(u)],[x+lado*34*Math.cos(t),47-43*Math.sin(t)]],i%2?6:5);
    }
    bloco(x-35,45,7,30,6);bloco(x-37,44,11,4,5);bloco(x-38,73,13,4,7);
    // As caneluras da coluna, o friso do capitel e da base.
    for(const dx of [2,6,10]) fino((x-35)*F+dx,48*F,1,24*F,7);
    fino((x-37)*F,47*F+1,11*F,1,7); fino((x-38)*F,73*F+1,13*F,1,6);
    // Uma rachadura no arco.
    if(x<280){let cx=(x-20)*F+acaso(0,8), cy=12*F+acaso(0,6); for(let k=0;k<7;k++){fino(cx,cy,1,2,8); cx+=acaso(-1,1); cy+=2;}}
  }
  bloco(0,77,288,19,7);for(let x=-10;x<290;x+=32)linha(x,96,145+(x-145)*0.65,77,8);
  for(let y=80;y<96;y+=6)bloco(0,y,288,1,8);
  // Lajes trincadas no chão.
  for(let i=0;i<7;i++){let cx=acaso(10,278)*F, cy=acaso(81,93)*F; for(let k=0;k<6;k++){fino(cx,cy,2,1,8); cx+=2; cy+=acaso(-1,1);}}
  forma([[93,61],[113,52],[178,52],[198,60],[184,68],[108,68]],5);
  forma([[104,66],[187,66],[179,81],[112,81]],6);
  // Os painéis entalhados no corpo do sarcófago.
  for(const [x1,x2] of [[118,133],[157,172]]) {
    riscar(x1*F,70*F,x2*F,70*F,7); riscar(x1*F,78*F,x2*F,78*F,7);
    riscar(x1*F,70*F,(x1-1)*F,78*F,7); riscar(x2*F,70*F,(x2+1)*F,78*F,7);
  }
  forma([[93,60],[112,53],[179,53],[198,60],[180,64],[110,64]],2);
  // A moldura pontilhada da tampa.
  riscar(104*F,60*F,114*F,56*F,5,2); riscar(176*F,56*F,187*F,60*F,5,2); riscar(114*F,61*F,176*F,61*F,5,2);
  linha(119,57,176,57,5);bloco(110,82,73,3,8);bloco(139,70,12,2,7);bloco(144,68,2,10,7);
  for(const [x,y] of [[6,19],[70,18],[174,18],[274,16]]){
    linha(x,y,x+9,y+9,7);linha(x,y,x+11,y+5,7);linha(x,y,x+3,y+11,7);
    linha(x+2,y+5,x+6,y+4,7);linha(x+5,y+8,x+10,y+6,7);
    // Fios de seda entre os raios.
    riscar((x+1)*F,(y+3)*F,(x+3)*F+1,(y+1)*F+1,5); riscar((x+7)*F,(y+7)*F,(x+8)*F+1,(y+3)*F+1,5);
    riscar((x+2)*F,(y+8)*F,(x+7)*F,(y+7)*F,5);
  }
  // Uma aranha descendo pelo fio de uma das teias.
  riscar(80*F,25*F,80*F,33*F,5); fino(80*F-1,33*F,3,3,1); fino(80*F,33*F+1,1,1,8);
  for(const dy of [0,2]) {fino(80*F-3,33*F+dy,2,1,1); fino(80*F+2,33*F+dy,2,1,1);}
  for(const x of [64,78,207,221]){
    const y=x%2?55:59;bloco(x,y,2,17,2);bloco(x,y-3,2,3,9);bloco(x,y-4,1,3,3);bloco(x-3,y+17,8,2,5);
    // Cera escorrida, a ponta da chama e um fiapo de fumaça.
    fino(x*F,(y+1)*F,1,acaso(3,7),3); fino(x*F+3,(y+2)*F,1,acaso(2,5),3);
    fino(x*F+1,(y-4)*F-2,1,2,9);
    for(let k=0;k<4;k++) fino(x*F+1+((k%2)?1:-1)*(k>>1),(y-5)*F-2-k*3,1,2,4);
  }
  textura(35,3,80,284,94,3,6);
}

function hotelAbandonado({bloco,linha,elipse,forma,plano,textura,fino,riscar,acaso,F}) {
  plano(5);forma([[0,0],[287,0],[173,31],[125,31]],7);
  forma([[0,96],[124,64],[176,64],[288,96]],7);
  bloco(125,31,49,34,6);bloco(139,35,20,29,8);bloco(142,37,14,27,2);
  // Na tela fina: a placa de saída sobre a porta do fundo e teias nos cantos.
  fino(145*F,32*F,9*F,4,9); for(const dx of [1,4,7,10,13]) fino(145*F+dx+1,32*F+1,2,2,3);
  for(const [cx,cy,sx] of [[125*F,31*F,1],[174*F,31*F,-1]]) {
    riscar(cx,cy,cx+sx*14,cy+2,4); riscar(cx,cy,cx+sx*10,cy+10,4); riscar(cx,cy,cx+sx*2,cy+14,4);
    riscar(cx+sx*7,cy+1,cx+sx*5,cy+5,4); riscar(cx+sx*5,cy+5,cx+sx*1,cy+7,4);
  }
  for(const lado of [-1,1]) {
    const x=d=>150+lado*d;
    // O papel de parede listrado em perspectiva, o lambri embaixo e manchas onde o papel descolou.
    for(let i=0;i<14;i++) {
      const d=24+126*0.8**i, px=Math.round(x(d)*F);
      const topo=(51-Math.round((d-20)*0.12)+2)*F, meio=Math.round((54+11*(d-24)/126)*F), chao=Math.round((64+32*(d-24)/126)*F);
      for(let fy=topo;fy<meio-2;fy+=2) fino(px,fy,1,1,4);
      fino(px,meio+4,1,chao-meio-6,1);
    }
    for(let i=0;i<4;i++) {
      const d=acaso(30,140), px=Math.round(x(d)*F), py=Math.round((40+acaso(0,12)-(d-20)*0.06)*F);
      fino(px,py,acaso(3,5),acaso(2,3),7); fino(px+1,py-1,2,1,4);
    }
    for(const [d,w,t,b] of [[117,29,6,89],[69,17,19,76],[40,10,27,69]]) {
      forma([[x(d),t],[x(d-w),t+6],[x(d-w),b-5],[x(d),b]],8);
      forma([[x(d-3),t+4],[x(d-w+2),t+8],[x(d-w+2),b-7],[x(d-3),b-3]],7);bloco(x(d-5),b-13,2,2,9);
      // A plaquinha com o número do quarto.
      const px=Math.round(x(d-w/2)*F);
      fino(px-(w>20?2:1),(t+10)*F,w>20?4:2,w>15?2:1,2);
    }
    for(let d=27;d<150;d+=6){
      const altura=Math.round((d-20)*0.12);
      bloco(x(d),46-altura,1,2,6);bloco(x(d),51-altura,1,2,6);
    }
    linha(x(150),65,x(24),54,6);linha(x(150),68,x(24),55,8);
  }
  forma([[65,96],[139,64],[158,64],[225,96]],6);linha(76,95,140,65,9);linha(211,95,158,65,9);
  // Os losangos do tapete, cada fileira menor e mais junta ao longe.
  for(let i=1;i<10;i++) {
    const y=96-32*(1-0.72**i), esquerda=65+(96-y)*74/32+8*(1-(96-y)/32), direita=225-(96-y)*67/32-8*(1-(96-y)/32);
    const braco=i<3?2:i<6?1:0, fy=Math.round(y*F);
    for(const t of [0.18,0.5,0.82]) {
      const fx=Math.round((esquerda+(direita-esquerda)*t)*F);
      fino(fx-braco,fy,braco*2+1,1,9); if(braco) fino(fx,fy-braco,1,braco*2+1,9);
    }
  }
  // Entulho miúdo rente às paredes.
  for(let i=0;i<24;i++) {const lado=i%2?1:-1, d=acaso(30,140); fino(Math.round((150+lado*d)*F)+acaso(-6,6),Math.round((64+32*(d-24)/126)*F)+acaso(1,8),acaso(1,2),1,i%3?1:4);}
  for(const [x,y,w] of [[149,7,19],[149,21,10],[149,28,5]]){bloco(x,y-5,1,5,8);elipse(x,y,w,2,6);bloco(x-w+2,y+1,w*2-4,1,2);}
  elipse(149,48,2,3,7);forma([[148,50],[151,50],[154,62],[145,62]],7);
  textura(35,7,76,50,92,2,6);
}

function masmorra({bloco,linha,forma,plano,elipse,sortear,fino,riscar,acaso,F}) {
  plano(8);
  const iso=(c,l)=>[142+(c-l)*11,19+(c+l)*4];
  for(let l=0;l<9;l++)for(let c=0;c<9;c++){
    const [x,y]=iso(c,l);
    forma([[x,y],[x+11,y+4],[x,y+8],[x-11,y+4]],sortear(0,5)===0?4:5);
    linha(x-10,y+4,x,y+7,7);
    if((c+l)%5===0) linha(x-2,y+3,x+2,y+4,6);
    // Na tela fina: a quina de cima de cada laje pega luz, e algumas têm trincas.
    riscar(x*F+2,y*F+1,(x+10)*F,(y+4)*F,4,3);
    if(acaso(0,6)===0){let cx=x*F+acaso(-8,8), cy=(y+4)*F+acaso(-2,2); for(let k=0;k<5;k++){fino(cx,cy,2,1,7); cx+=2; cy+=acaso(-1,1);}}
  }
  for(const lado of [-1,1]){
    for(let i=0;i<9;i++){
      const x=142+lado*i*11,y=19+i*4;
      forma([[x,y-12],[x+lado*11,y-8],[x+lado*11,y+4],[x,y]],lado===1?7:6);
      linha(x,y-12,x+lado*11,y-8,4);linha(x,y-5,x+lado*11,y-1,5);
      // As fiadas de pedra da parede, com as juntas desencontradas.
      const junta=lado===1?8:7;
      for(const dy of [-9,-2]) riscar(x*F,(y+dy)*F,(x+lado*11)*F,(y+dy+4)*F,junta,2);
      for(const [t,dy,alto] of [[0.3,-12,3],[0.75,-12,3],[0.55,-9,4],[0.2,-5,3],[0.65,-5,3],[0.4,-2,2]]) {
        fino(Math.round((x+lado*11*t)*F),Math.round((y+dy+4*t)*F)+1,1,alto*F-1,junta);
      }
      if(i%3===0){bloco(x-2,y-18,5,5,6);bloco(x-3,y-20,7,3,4);}
    }
  }
  for(const [x,y] of [[91,40],[186,36]]){
    bloco(x,y,3,6,8);elipse(x+1,y-2,3,4,9);bloco(x+1,y-4,1,4,3);
    // A chama da tocha em línguas e o suporte de ferro.
    fino((x+1)*F,(y-6)*F-2,1,3,9); fino((x-1)*F,(y-4)*F,1,2,9); fino((x+3)*F+1,(y-5)*F,1,2,9);
    fino(x*F-1,(y+2)*F,3*F+2,1,6);
  }
  for(const [x,y] of [[121,57],[143,65],[166,57]]){elipse(x,y+4,7,2,7);elipse(x,y,3,3,9);bloco(x,y-2,1,3,3);fino(x*F+1,(y-3)*F-1,1,3,9);}
  forma([[142,40],[156,36],[170,41],[170,52],[155,57],[142,51]],7);
  forma([[142,40],[156,35],[170,40],[155,46]],9);forma([[144,42],[154,46],[154,53],[144,49]],6);
  forma([[156,46],[169,41],[169,50],[156,55]],2);bloco(161,46,3,4,8);
  // As cintas de ferro do baú, por cima da tampa e na frente, e moedas caídas no chão.
  for(const [x0,y0] of [[158.75,44.5],[166.25,41.5]]) {
    riscar(Math.round(x0*F),Math.round(y0*F),Math.round((x0-13)*F),Math.round((y0-6)*F),8);
    riscar(Math.round(x0*F),Math.round(y0*F),Math.round(x0*F),Math.round((y0+9)*F),7);
  }
  for(const x of [147,151]) riscar(x*F,Math.round((42+(x-144)*0.4)*F),x*F,Math.round((49+(x-144)*0.4)*F),7);
  fino(162*F,47*F+1,2,2,3);
  for(const [x,y] of [[172,53],[175,55],[171,56],[139,54],[136,56]]) {fino(x*F,y*F,3,2,2); fino(x*F,y*F,1,1,3);}
}

function autodromo({bloco,linha,elipse,forma,plano,textura,fino,riscar,acaso,F}) {
  plano(6);for(let x=-80;x<300;x+=32)forma([[x,0],[x+12,0],[x+100,96],[x+88,96]],5);
  const pista=[[27,53],[47,23],[105,23],[138,57],[177,57],[194,29],[240,29],[262,55],[240,78],[164,78],[147,71],[112,71],[86,45],[64,45],[46,66],[27,53]];
  function asfalto(raio,tom){
    for(let i=1;i<pista.length;i++){
      const [x,y]=pista[i-1], [u,v]=pista[i], passos=Math.max(Math.abs(u-x),Math.abs(v-y));
      for(let k=0;k<=passos;k+=2)elipse(Math.round(x+(u-x)*k/passos),Math.round(y+(v-y)*k/passos),raio,raio,tom);
    }
  }
  asfalto(9,2);asfalto(7,7);textura(20,122,15,175,30,2,6);
  // Na tela fina: zebras vermelhas e brancas por fora das curvas fechadas.
  const vertices=pista.slice(0,-1);
  vertices.forEach((v,j)=>{
    const p=vertices[(j-1+vertices.length)%vertices.length], n=vertices[(j+1)%vertices.length];
    const d1=[v[0]-p[0],v[1]-p[1]], d2=[n[0]-v[0],n[1]-v[1]], l1=Math.hypot(...d1), l2=Math.hypot(...d2);
    const giro=Math.acos(Math.max(-1,Math.min(1,(d1[0]*d2[0]+d1[1]*d2[1])/(l1*l2))));
    if(giro<0.6) return;
    const s=d1[0]*d2[1]-d1[1]*d2[0]>0?1:-1;
    const a1=Math.atan2(-s*d1[0],s*d1[1]), a2=Math.atan2(-s*d2[0],s*d2[1]);
    let delta=a2-a1; while(delta>Math.PI) delta-=2*Math.PI; while(delta<-Math.PI) delta+=2*Math.PI;
    const cx=(v[0]+0.5)*F, cy=(v[1]+0.5)*F, comprimento=Math.ceil(Math.abs(delta)*9*F)*2;
    for(let k=0;k<=comprimento;k++){
      const a=a1+delta*k/comprimento, tom=Math.floor(k/8)%2?3:9;
      for(const r of [7.7,8.2,8.7,9.2]) fino(Math.floor(cx+r*F*Math.cos(a)),Math.floor(cy+r*F*Math.sin(a)),1,1,tom);
    }
  });
  // Marcas de pneu no asfalto.
  for(const [x1,y1,x2,y2] of [[121,40,130,49],[248,36,255,45],[214,76,200,77]]) {riscar(x1*F,y1*F,x2*F,y2*F,8); riscar(x1*F+3,y1*F-1,x2*F+3,y2*F-1,8);}
  for(let x=67;x<76;x+=2)for(let y=17;y<30;y+=2)bloco(x,y,2,2,((x+y)%4)?3:8);
  for(const [x,y,tom] of [[83,21,9],[55,25,2],[212,27,3],[185,77,9]]){
    bloco(x-4,y-3,2,2,8);bloco(x+2,y-3,2,2,8);bloco(x-4,y+2,2,2,8);bloco(x+2,y+2,2,2,8);
    bloco(x-4,y-2,9,4,tom);bloco(x-1,y-1,3,2,0);
    // As faixas de corrida, os aerofólios e o brilho do capacete.
    const faixa=tom===9?3:9;
    for(const fy of [y*F-2,y*F+1]) {fino((x-4)*F,fy,3*F,1,faixa); fino((x+2)*F,fy,3*F,1,faixa);}
    fino((x+5)*F,(y-3)*F,1,6*F,8); fino((x-4)*F-2,(y-2)*F,2,4*F,8);
    fino(x*F,(y-1)*F,1,1,1);
  }
  for(let x=116;x<173;x+=5){
    bloco(x,9,4,3,7);bloco(x,8,3,1,2);
    // A torcida na arquibancada.
    for(let fx=x*F;fx<(x+4)*F;fx+=2) fino(fx,9*F+acaso(0,2),1,2,[9,3,2,1,4][acaso(0,4)]);
  }
}

function chuvaDeMeteoros({bloco,linha,plano,textura,estrelas,sortear,fino,poeira,acaso,F}) {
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
  // Na tela fina: poeira de estrelas miúdas e algumas cintilando em cruz.
  poeira(90,78,[3,2,6,4]);
  for(let i=0;i<7;i++){const x=acaso(4,284)*F, y=acaso(4,74)*F; fino(x-1,y,3,1,2); fino(x,y-1,1,3,2); fino(x,y,1,1,3);}
  bloco(0,82,288,14,8);textura(95,0,83,287,94,7,7);textura(26,115,82,233,93,6,1);
  for(let x=0;x<288;x++){const y=81+Math.round(1.2*Math.sin(x/16)+1.8*Math.sin(x/41));bloco(x,y,1,84-y,8);}
  linha(26,25,33,20,4);bloco(26,25,2,1,2);
}

function estacaoSolar({bloco,linha,elipse,forma,estrelas,plano,textura,fino,riscar,anel,poeira,F}) {
  plano(0);estrelas(160,95);
  // Na tela fina: estrelas miúdas atrás de tudo.
  poeira(70,95,[2,3,4]);
  // O limbo do planeta atravessa só a parte baixa da imagem.
  elipse(235,157,178,98,4);elipse(238,161,179,99,1);elipse(243,165,176,99,5);
  // A atmosfera: um fio claro rente ao limbo e um véu pontilhado logo acima.
  {
    const cx=235.5*F, cy=157.5*F, ax=178.5*F, ay=98.5*F;
    let anterior=null;
    for(let fx=0;fx<288*F;fx++){
      const dx=(fx+0.5-cx)/ax; if(Math.abs(dx)>=1){anterior=null;continue;}
      const topo=Math.floor(cy-ay*Math.sqrt(1-dx*dx))-1;
      const de=anterior===null?topo:Math.min(topo,anterior+1), ate=anterior===null?topo:Math.max(topo,anterior-1);
      fino(fx,Math.min(de,ate),1,Math.abs(ate-de)+1,2);
      if(fx%3===0) fino(fx,topo-3,1,1,1);
      anterior=topo;
    }
  }
  for(const [x,y,w] of [[181,85,19],[216,72,12],[236,78,25],[257,84,23]]){bloco(x,y,w,2,4);bloco(x+3,y-1,w-6,1,1);}
  linha(77,65,211,29,2);linha(78,66,212,30,7);
  // Os nós da treliça.
  riscar(77*F,65*F,211*F,29*F,7,5);
  for(const [x,y] of [[65,48],[74,68],[171,19],[179,39]]) {
    forma([[x,y],[x+41,y-11],[x+45,y+1],[x+4,y+12]],2);
    forma([[x+2,y+1],[x+40,y-9],[x+43,y],[x+5,y+10]],6);
    // As células miúdas: linhas finas entre as linhas da grade.
    for(const v of [0.25,0.75]) riscar(Math.round((x+2+3*v)*F),Math.round((y+1+9*v)*F),Math.round((x+40+3*v)*F),Math.round((y-9+9*v)*F),7);
    for(let i=0;i<39;i+=7) riscar(Math.round((x+i+3.5)*F),Math.round((y-(i+3.5)/4+0.5)*F),Math.round((x+i+6.5)*F),Math.round((y+9-(i+3.5)/4)*F),7);
    for(let i=7;i<40;i+=7)linha(x+i,y-i/4,x+i+3,y+9-i/4,4);
    linha(x+3,y+5,x+41,y-5,4);
  }
  // Um reflexo de sol na quina de um painel.
  fino(212*F,9*F,1,5,3); fino(212*F-2,9*F+2,5,1,3);
  forma([[119,44],[142,38],[159,46],[156,54],[131,62],[118,56]],7);
  forma([[119,44],[142,38],[156,44],[132,51]],3);
  forma([[120,45],[131,51],[131,59],[120,54]],5);
  // A emenda do casco, a escotilha de acoplagem e as luzes de navegação.
  riscar(133*F,58*F,155*F,51*F+1,8);
  anel(125.5,52,2.5,3,2); fino(125*F+1,52*F+1,2,2,8);
  fino(158*F,46*F,2,2,9); fino(118*F+1,56*F-1,2,2,3);
  for(let i=0;i<4;i++)bloco(135+5*i,51-i,3,3,2);
  linha(143,40,151,24,2);forma([[145,21],[165,26],[156,29],[151,28]],3);linha(155,26,159,19,2);
  textura(13,198,86,279,94,6,4);
}

function hangarEspacial({bloco,linha,elipse,forma,plano,textura,estrelas,fino,riscar,anel,acaso,F}) {
  plano(7);bloco(51,10,183,57,0);estrelas(48,48);
  // Na tela fina: estrelas miúdas na janela.
  for(let i=0;i<34;i++) fino(acaso(52*F,233*F),acaso(11*F,64*F),1,1,[2,3,4][i%3]);
  elipse(181,26,11,11,4);elipse(186,23,9,9,0);
  // Crateras na lua crescente.
  for(const [x,y] of [[172,27],[175,33],[172,21]]) {fino(x*F,y*F,2,2,5); fino(x*F,y*F,1,1,7);}
  for(let x=0;x<288;x+=32){bloco(x,0,5,14,8);linha(x,14,x+20,0,6);}
  bloco(0,12,288,3,6);
  // Duas luminárias penduradas na viga.
  for(const x of [110,176]) {riscar(x*F,15*F,x*F,22*F,8); fino(x*F-3,22*F,7,2,8); fino(x*F-2,24*F,5,1,3); fino(x*F-1,24*F+1,3,1,2);}
  for(const x of [20,49,228,261]){
    bloco(x,0,7,76,6);bloco(x+4,0,3,76,8);
    for(let y=17;y<62;y+=13){bloco(x-4,y,12,2,5);linha(x-3,y+1,x+4,y+11,5);}
    // Os rebites do pilar.
    for(let y=3;y<75;y+=6) fino(x*F+2,y*F,1,1,5);
  }
  bloco(0,69,288,27,5);for(let x=-40;x<340;x+=24)linha(x,96,144+(x-144)*0.45,69,7);
  for(const y of [73,82,94])bloco(0,y,288,1,6);
  elipse(141,75,67,4,7);
  // O anel tracejado da plataforma de pouso, por trás da nave.
  for(let k=0;k<32;k+=2) anel(141,75,70,5.6,9,1,k*Math.PI/16,(k+1)*Math.PI/16);
  forma([[75,65],[108,55],[130,45],[140,36],[150,36],[147,48],[167,47],[195,54],[206,60],[185,65],[139,69],[95,70]],2);
  forma([[101,61],[150,51],[179,51],[195,55],[146,58],[115,67]],3);
  forma([[134,49],[142,40],[149,40],[148,48]],0);
  // As emendas do casco, a faixa de identificação, as escotilhas e o reflexo na cabine.
  riscar(110*F,57*F,128*F,50*F,6);
  riscar(150*F,49*F,180*F,50*F,9);
  for(const x of [158,162,166,170,174]) fino(x*F,53*F,2,2,0);
  riscar(137*F,47*F,143*F,41*F,1); fino(144*F,41*F,2,1,2);
  forma([[142,58],[182,69],[161,72],[118,65]],6);bloco(99,69,5,5,8);bloco(167,67,4,7,8);
  bloco(83,65,15,3,9);
  // O motor em marcha lenta: um bafo quente atrás do bocal.
  fino(80*F,66*F,5,2,3); fino(77*F,66*F,3,1,9); fino(74*F+1,66*F+1,2,1,9); fino(72*F,66*F,1,1,9);
  for(const [x,y,w] of [[6,59,20],[16,51,11],[242,60,24],[268,56,15]]) {
    bloco(x,y,w,11,7);bloco(x+1,y+1,w-2,2,9);linha(x+2,y+4,x+w-3,y+9,6);
    // Cantoneiras e o estêncil do caixote.
    fino(x*F,(y+11)*F-3,3,3,8); fino((x+w)*F-3,(y+11)*F-3,3,3,8);
    fino((x+2)*F,(y+5)*F,Math.min(6,w*F-8),1,2);
  }
  textura(25,0,76,287,95,3,6);
}

function bracoRobotico({bloco,linha,elipse,forma,plano,textura,fino,riscar,anel,acaso,F}) {
  plano(0);
  for(let x=0;x<288;x+=23){
    bloco(x,0,2,68,7);bloco(x+4,10,15,1,5);bloco(x+3,12,6,2,1);
    // Na tela fina: o brilho do cano e as luvas de emenda.
    fino(x*F,0,1,68*F,4); for(const y of [30,55]) fino(x*F-1,y*F,2*F+2,2,5);
  }
  for(const y of [12,19,46]){bloco(0,y,288,2,7);linha(0,y,78,y,4);}
  bloco(6,26,40,27,7);bloco(9,29,33,15,1);
  // As linhas de varredura do monitor e uma linha de texto no alto da tela.
  for(let fy=29*F+1;fy<44*F;fy+=3) fino(9*F,fy,33*F,1,0);
  fino(11*F,30*F+1,10,1,2); fino(11*F+12,30*F+1,6,1,4);
  for(let i=0;i<9;i++)bloco(12+3*i,40-i%4,2,1+i%4,2);
  bloco(0,79,288,17,8);bloco(13,69,256,11,5);bloco(13,69,256,2,2);
  // As emendas da esteira.
  for(let fx=13*F+5;fx<269*F;fx+=8) fino(fx,69*F,1,2*F,5);
  for(let x=20;x<268;x+=8){elipse(x,75,3,3,7);bloco(x,74,1,2,4);}
  for(const x of [35,88,185,243]){
    bloco(x,61,15,7,6);bloco(x+2,59,11,2,2);bloco(x+4,62,3,2,9);
    // A fita adesiva e a seta de "este lado para cima".
    fino((x+7)*F,59*F,2,9*F,2);
    fino((x+11)*F,63*F,1,3*F-2,8); fino((x+11)*F-1,63*F+1,3,1,8);
  }
  bloco(111,64,31,5,7);
  // As listras de advertência na base.
  for(let fx=111*F;fx<142*F;fx+=6) for(const d of [0,1]) riscar(fx+d,69*F-1,fx+d+8,64*F,9);
  elipse(126,62,13,5,6);
  // O pistão hidráulico entre a base e o braço de baixo.
  for(const d of [0,1]) riscar(138*F+d,62*F,122*F+d,46*F,8);
  riscar(138*F+2,62*F,131*F+2,55*F,2);
  forma([[119,60],[101,35],[108,27],[132,55],[134,62]],9);
  forma([[103,27],[145,12],[151,19],[110,37]],9);
  forma([[147,13],[155,14],[178,37],[172,42]],6);
  linha(106,31,145,16,3);linha(127,56,108,33,6);linha(152,19,174,38,2);
  // O cabo que acompanha o braço, preso em braçadeiras.
  riscar(132*F,58*F,114*F,36*F,8,2); riscar(114*F,36*F,140*F,24*F,8,2);
  for(const [x,y,r] of [[126,59,6],[106,32,6],[149,17,5],[175,40,4]]){
    elipse(x,y,r,r,7);elipse(x,y,r-2,r-2,2);bloco(x,y,1,1,8);
    // Os parafusos em roda em cada junta.
    if(r>4) anel(x,y,r-2.8,r-2.8,7,7);
  }
  bloco(174,43,3,6,2);linha(175,48,169,53,6);linha(169,53,171,57,2);linha(176,48,182,53,6);linha(182,53,180,57,2);
  // O LED da base e faíscas soltas da solda.
  fino(113*F,65*F+1,2,2,3);
  for(let i=0;i<9;i++) fino(acaso(168,186)*F+acaso(0,1),acaso(52,64)*F+acaso(0,1),1,1,i%3?3:9);
  textura(28,0,82,287,95,5,7);
}

function arquivoDeFitas({bloco,linha,elipse,plano,textura,fino,riscar,anel,F}) {
  plano(7);bloco(0,8,288,3,5);bloco(0,78,288,18,8);
  for(const [x,y,w] of [[-20,20,51],[34,15,62],[102,9,76],[184,16,65],[254,21,50]]) {
    const base=y+50;bloco(x+2,y+2,w,59,8);bloco(x,y,w,57,5);bloco(x+2,y+2,w-4,2,2);
    bloco(x+3,y+6,w-6,30,7);bloco(x+5,y+8,w-10,26,0);
    const rx=Math.floor(w/7), cy=y+19, e=x+w*0.31, d=x+w*0.69;
    for(const cx of [e,d]){
      elipse(cx,cy,rx,rx,6);elipse(cx,cy,rx-2,rx-2,2);
      // Na tela fina: o rolo de fita enrolada, cheio no carretel da esquerda e quase vazio no da direita.
      const rolo=cx===e?rx-3:rx-5;
      if(rolo>3){elipse(cx,cy,rolo,rolo,8); anel(cx,cy,rolo-0.2,rolo-0.2,4,1,Math.PI*1.1,Math.PI*1.5);}
      elipse(cx,cy,3,3,7);
      for(let i=0;i<3;i++){const a=i*Math.PI*2/3;elipse(cx+Math.cos(a)*(rx-4),cy+Math.sin(a)*(rx-4),2,2,5);}
      fino(Math.round(cx*F),cy*F,2,2,2);
    }
    linha(e-rx,cy+3,e+3,y+31,6);linha(e+3,y+31,d-2,y+31,6);linha(d-2,y+31,d+rx,cy+2,6);
    // Os roletes-guia, a cabeça de leitura e o reflexo no vidro.
    for(const gx of [e+3,d-2]) {const px=Math.round(gx*F); fino(px-2,(y+31)*F-2,4,4,2); fino(px-1,(y+31)*F-1,2,2,7);}
    const cabeca=Math.round((x+w/2)*F);
    fino(cabeca-3,(y+31)*F-5,6,4,4); fino(cabeca-1,(y+31)*F-2,2,1,3);
    riscar((x+7)*F,(y+14)*F,(x+13)*F,(y+9)*F,1); riscar((x+7)*F,(y+17)*F,(x+11)*F,(y+13)*F+1,1);
    // Dois mostradores de agulha entre a janela e o painel.
    for(const mx of [x+8,x+w-14]) {fino(mx*F,(y+36)*F,6*F,3*F,3); riscar(mx*F+2,(y+39)*F-1,mx*F+8,(y+36)*F+2,8); fino(mx*F,(y+39)*F-1,6*F,1,6);}
    bloco(x+6,y+40,w-12,5,7);for(let i=9;i<w-10;i+=6)bloco(x+i,y+41,3,2,i%3?2:9);
    for(let i=6;i<w-8;i+=4)bloco(x+i,base,2,4,7);
    // Os parafusos nos cantos de baixo do gabinete.
    for(const px of [x+1,x+w-2]) {fino(px*F,(y+54)*F,2,2,7); fino(px*F,(y+54)*F,1,1,2);}
  }
  // Um cabo serpenteando pelo chão.
  let anterior=88*F;
  for(let fx=0;fx<288*F;fx+=4){const fy=Math.round((88+2*Math.sin(fx/30))*F); riscar(fx,anterior,fx+4,fy,7); anterior=fy;}
  textura(32,0,84,287,94,6,7);
}

// Os pontos de luz pertencem à geometria de cada ilustração, inclusive no quadro parado.
function pintarDetalheAnimado(ctx,ilustracao,semente) {
  const {cores,efeito,sinais}=ilustracao;
  const sortear=sorteioDaCapa(semente ^ 0x4a97);
  function pixel(x,y,w,h,tom){ctx.fillStyle=cores[tom];ctx.fillRect(x,y,w,h);}
  if(efeito==='meteoros') {
    // O rastro anda de pixel fino em pixel fino: sobe liso e afina na cauda.
    const F=FINO_DAS_CAPAS;
    for(const [x,y,comprimento] of sinais){
      for(let j=comprimento*F;j>=0;j--){
        const i=j/F, tom=i>comprimento*0.65?4:i>comprimento*0.3?2:9, alto=i>comprimento*0.65?1:i<4?3:2;
        pixel(x+j/F,(Math.round(y*F-j*0.55)-(alto>2?1:0))/F,1/F,alto/F,tom);
      }
      // A cabeça: miolo claro e um brilho em cruz de braços finos.
      pixel(x-1,y+0.5,3,0.5,3);pixel(x+0.5,y-1,0.5,3,3);pixel(x,y,1,1,3);
    }
  } else {
    for(const [x,y,w,h,tom] of sinais) pixel(x,y,w,h,tom);
    // Vaga-lumes: um ponto aceso com o halo em cruz, na tela fina.
    if(efeito==='vagalumes') for(let i=0;i<6;i++){
      const x=sortear(15,275), y=sortear(41,74);
      pixel(x-0.5,y+0.5,2,0.5,2);pixel(x+0.5,y-0.5,0.5,2,2);pixel(x,y,1,1,3);
    }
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
