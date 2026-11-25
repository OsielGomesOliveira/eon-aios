// Cada ilustrador recebe a mesma grade de 288 × 96 e o sorteio da pasta.
function palcoDeRock({bloco, disco, linha, sortear, cores}) {
  const [ceu, feixe, rubi, luz, fundo, pele, ferragem, sombra, tinta, ouro] = cores;
  bloco(0,0,288,96,ceu);
  const focos = [sortear(20,50),sortear(115,155),sortear(225,265)];
  for (const [i, x] of focos.entries()) {
    for (let y = 7; y < 72; y++) {
      const centro = x + Math.round((i % 2 ? -.43 : .48) * y);
      const raio = Math.floor(y / 5);
      bloco(centro - raio, y, 2 * raio + 1, 1, feixe);
      if (y % 3 === 0) bloco(centro - raio - 2, y, 2, 1, fundo);
    }
  }
  bloco(0,4,288,2,sombra);
  bloco(0,11,288,1,ferragem);
  for (let x = 0; x < 288; x += 14) {
    linha(x,5,x+7,10,pele); linha(x+7,10,x+14,5,pele);
  }
  for (const x of focos) {
    bloco(x-4,9,8,6,tinta); bloco(x-2,14,5,2,luz);
  }
  // Caixas acústicas, praticável e bateria vistos da plateia.
  for (const x of [sortear(8,30),sortear(235,253)]) {
    const w = sortear(18,25);
    for (const y of [32,57]) {
      bloco(x,y,w,24,tinta); bloco(x+2,y+2,w-4,20,sombra);
      disco(x+Math.floor(w/2),y+11,8,feixe);
      disco(x+Math.floor(w/2),y+11,6,tinta);
      disco(x+Math.floor(w/2),y+11,3,pele);
      bloco(x+3,y+2,4,1,ouro);
    }
  }
  const batera = sortear(69,111);
  bloco(batera-24,71,50,4,sombra);
  for (const lado of [-1,1]) {
    const prato = batera+lado*19;
    linha(prato,48,prato,71,pele);
    linha(prato-5,71,prato,66,pele); linha(prato,66,prato+5,71,pele);
    bloco(prato-7,48,14,1,ouro); bloco(prato-4,47,7,1,luz);
    bloco(batera+lado*9-4,54,9,7,rubi);
    bloco(batera+lado*9-5,53,11,2,luz);
  }
  disco(batera,64,10,ferragem); disco(batera,64,8,tinta); disco(batera,64,3,pele);
  bloco(0,80,288,3,ferragem); bloco(0,83,288,13,tinta);
  // Corpo de guitarra com dois recortes, escudo, captadores e tarraxas.
  const x = sortear(154,197), y = sortear(59,65);
  const guitarra = [
    '   rr      r', '  rrrr   rrr', '  rrrr  rrll', '   rrrrrrll ',
    '   rrrrrll  ', '  rrrrpppl  ', ' rrrrpppprr ', 'rrrrppbkprrr',
    'rrrppbkprrrrr','rrrpppprrrrrr','rrrbbprrrrrrr',' rrrrrrrrrrr ',
    '  rrrrrrrrr  ','    rrrrr    '
  ];
  const tintas = {r:rubi,p:luz,b:tinta,k:ferragem,l:ouro};
  for (const [fila, parte] of guitarra.entries()) {
    for (const [col, letra] of [...parte].entries()) {
      if (tintas[letra]) bloco(x+col*2,y-11+fila*2,2,2,tintas[letra]);
    }
  }
  for (let i=0; i<32; i++) {
    const bx=x+14+Math.floor(i*.72), by=y+2-i;
    bloco(bx,by,4,1,ouro); bloco(bx+1,by,2,1,i%4 ? sombra : luz);
  }
  const ponta=x+36;
  for (let i=0;i<8;i++) bloco(ponta+Math.floor(i/3), y-30-i, 5,1,rubi);
  for (let i=0;i<3;i++) bloco(ponta+4+Math.floor(i/2),y-30-i*3,3,1,luz);
  for (let px=-4; px<288; px+=sortear(7,15)) {
    const py=sortear(85,93); disco(px,py,sortear(2,4),sombra); bloco(px-4,py+2,9,10,sombra);
  }
}

function mansaoDeHorror({bloco, disco, linha, morros, sortear, cores}) {
  const [ceu, neblina, prata, luz, longe, fundo, telhado, sombra, tinta, janela] = cores;
  bloco(0,0,288,96,ceu);
  const casar = sortear(85,200), lua = casar < 141 ? sortear(196,246) : sortear(42,84);
  const luaY=sortear(21,31), raio=sortear(12,16);
  disco(lua,luaY,raio,prata); disco(lua-2,luaY-2,raio-4,luz);
  for (let i=0; i<31; i++) {
    const x=sortear(-15,274), y=sortear(5,52);
    bloco(x,y,sortear(6,23),1,neblina);
  }
  morros(60,11,22,longe); morros(68,10,17,fundo);
  // Torre inclinada, mansardas e janelas estreitas.
  function torre(x, chao, w, h) {
    const teto=chao-h;
    bloco(x,teto,w,h,sombra); bloco(x+w-4,teto,4,h,telhado);
    const altura=Math.floor(w*.88);
    for(let dy=0;dy<altura;dy++) {
      const raio=Math.floor((dy+1)*(w+6)/(2*altura));
      bloco(x+Math.floor(w/2)-raio,teto-altura+dy,raio*2+1,1,tinta);
    }
    bloco(x-3,teto,w+6,2,tinta);
    linha(x+Math.floor(w/2),teto-altura-5,x+Math.floor(w/2),teto-altura,tinta);
    for(let y=teto+5;y<chao-4;y+=9) {
      for(let dx=3;dx<w-3;dx+=6) {
        bloco(x+dx,y+1,3,4,tinta); bloco(x+dx+1,y,1,4,sortear(0,3) ? janela : luz);
      }
    }
  }
  bloco(casar-22,52,47,25,sombra);
  for(let y=0;y<11;y++) bloco(casar-19-y,42+y,36+y,1,telhado);
  torre(casar-26,78,13,34); torre(casar+11,78,17,sortear(36,42));
  torre(casar-4,76,11,24);
  morros(82,5,21,sombra);
  for (let i=0;i<7;i++) {
    const x=sortear(12,276), y=sortear(76,86);
    disco(x,y,3,telhado); bloco(x-3,y,7,7,telhado); bloco(x-5,y+7,11,2,tinta);
    bloco(x,y+1,1,4,sombra); bloco(x-1,y+2,3,1,sombra);
  }
  function galho(x,y,dx,dy,nivel) {
    const fx=x+dx, fy=y+dy;
    linha(x,y,fx,fy,tinta);
    if (nivel>1) linha(x+1,y,fx+1,fy,tinta);
    if (!nivel) return;
    galho(fx,fy,Math.round(dx*.55)+sortear(-4,4),Math.round(dy*.65),nivel-1);
    galho(fx,fy,sortear(5,11)*(sortear(0,1)?1:-1),sortear(-9,-3),nivel-1);
  }
  for(const x of [sortear(8,38),sortear(240,282)]) {
    bloco(x-2,60,5,34,tinta); galho(x,69,sortear(-6,6),-18,3);
    galho(x,63,-9,-8,2); galho(x,70,12,-13,2);
  }
  for (let x=0; x<288; x+=6) {
    if (Math.abs(x-casar)<17) continue;
    const y=83+Math.floor((x%15)/6);
    bloco(x,y,1,13,tinta); bloco(x-1,y+1,3,1,tinta); bloco(x,y+5,6,1,tinta);
  }
  morros(95,3,13,tinta);
}

function faseDeGame({bloco, disco, linha, morros, sortear, cores}) {
  const [ceu, bruma, claro, luz, distante, agua, grama, terra, tinta, capa] = cores;
  bloco(0,0,288,96,ceu);
  for(let i=0;i<7;i++) {
    const x=sortear(-12,280),y=sortear(8,33);
    bloco(x,y+3,27,4,claro); bloco(x+5,y,7,4,claro); bloco(x+11,y-3,9,7,claro);
    bloco(x-3,y+7,34,2,bruma);
  }
  morros(57,14,31,bruma); morros(65,11,23,distante);
  bloco(0,74,288,22,agua);
  for(let i=0;i<65;i++) bloco(sortear(0,285),sortear(75,95),sortear(2,8),1,bruma);
  function plataforma(x,y,w,h) {
    bloco(x,y+2,w,h,terra); bloco(x,y,w,3,claro); bloco(x,y+2,w,3,grama);
    for(let dx=2;dx<w-3;dx+=5) {
      const d=sortear(1,4);
      bloco(x+dx,y+4,3,d,grama);
      if (h>10) bloco(x+dx,y+sortear(8,h-2),2,1,distante);
    }
    bloco(x+2,y+h+1,w-4,1,tinta);
  }
  const inicio=sortear(37,55);
  plataforma(-2,69,inicio+6,29);
  for(let x=inicio+19;x<237;x+=sortear(43,54)) {
    const y=sortear(44,61),w=sortear(21,32);
    plataforma(x,y,w,sortear(7,13));
    if(sortear(0,1)) {
      linha(x+5,y+13,x+5,y+19,grama);
      bloco(x+3,y+16,3,2,grama);
    }
  }
  plataforma(221,65,69,32);
  const castelo=sortear(234,251);
  bloco(castelo,45,22,19,terra);
  for (let x=castelo-4;x<=castelo+22;x+=22) {
    bloco(x,38,8,27,tinta); bloco(x+1,39,6,25,distante);
    for(let dx=-1;dx<9;dx+=4) bloco(x+dx,35,3,4,terra);
    bloco(x+3,44,2,5,tinta);
  }
  bloco(castelo+6,55,9,10,tinta); bloco(castelo+8,53,5,4,tinta);
  linha(castelo+22,22,castelo+22,36,tinta);
  bloco(castelo+23,22,10,3,capa); bloco(castelo+23,25,6,2,capa);
  // Aventureira pixel a pixel, de capa ao vento, à beira da primeira plataforma.
  const x=inicio-14;
  bloco(x+2,51,6,2,tinta); bloco(x,53,9,3,capa); bloco(x+3,56,5,4,luz);
  bloco(x+7,57,1,1,tinta); bloco(x+2,60,5,5,tinta); bloco(x-1,60,4,3,capa);
  bloco(x-4,63,6,2,capa); bloco(x+1,65,2,4,tinta); bloco(x+5,65,2,4,tinta);
}

function orbitaNoEspaco({bloco, disco, linha, morros, sortear, cores}) {
  const [ceu,nevoa,bruma,luz,distante,rocha,solo,sombra,tinta,ouro]=cores;
  bloco(0,0,288,96,ceu);
  const x=sortear(53,220), y=sortear(26,37), raio=sortear(14,22);
  for(let i=0;i<165;i++) {
    const bx=sortear(1,286), by=sortear(0,77);
    bloco(bx,by,1,1,i%4 ? distante : luz);
    if (i%26===0) { bloco(bx-1,by,3,1,bruma); bloco(bx,by-1,1,3,bruma); }
  }
  // Anel em duas metades: a de trás desaparece atrás do planeta.
  function anel(frente) {
    for(let i=0;i<=180;i++) {
      const a=(i+(frente?0:180))*Math.PI/180;
      const dx=Math.cos(a)*raio*1.73;
      const dy=Math.sin(a)*raio*.29 -dx*.23;
      bloco(x+dx,y+dy,2,2,frente?luz:bruma);
    }
  }
  anel(false);
  disco(x,y,raio,ouro);
  const listras=[bruma,bruma,ouro,ouro,luz,ouro,rocha];
  for(let dy=-raio+1;dy<raio;dy++) {
    const dx=Math.floor(Math.sqrt(raio*raio-dy*dy));
    const faixa=listras[Math.floor((dy+raio)/3)%listras.length];
    bloco(x-dx,y+dy,dx*2+1,1,faixa);
    const penumbra=Math.floor(dx*.29);
    bloco(x+dx-penumbra,y+dy,penumbra+1,1,dy%5?rocha:distante);
  }
  anel(true);
  const lua=x<140?sortear(194,252):sortear(35,82);
  disco(lua,18,5,bruma); disco(lua+2,16,4,nevoa);
  morros(73,10,29,distante); morros(80,5,19,solo);
  for(let i=0;i<45;i++) {
    const cx=sortear(2,282),cy=sortear(84,95),w=sortear(2,9);
    bloco(cx,cy,w,1,rocha); bloco(cx+1,cy+1,Math.max(1,w-2),1,bruma);
  }
  const nave=x<144?sortear(174,229):sortear(43,104);
  if(sortear(0,1)) {
    for(const dx of [-8,0,8]){disco(nave+dx,82,3,tinta);disco(nave+dx,82,1,solo);}
    bloco(nave-11,77,23,4,sombra); bloco(nave-6,72,11,5,luz);
    bloco(nave-4,73,6,2,nevoa); linha(nave+6,75,nave+9,65,bruma); bloco(nave+7,64,6,2,ouro);
  } else {
    bloco(nave-6,71,13,8,luz); bloco(nave-4,68,9,4,bruma); bloco(nave-3,71,5,3,nevoa);
    linha(nave-5,78,nave-13,85,tinta); linha(nave+5,78,nave+13,85,tinta);
    bloco(nave-16,85,7,2,sombra); bloco(nave+10,85,7,2,sombra);
    linha(nave+5,70,nave+7,64,ouro);
  }
  morros(97,5,21,sombra);
}

function placaDeTecnologia({bloco, linha, disco, sortear, cores}) {
  const [placa,malha,cobre,luz,verniz,trilha,metal,sombra,tinta,ouro]=cores;
  bloco(0,0,288,96,placa);
  for(let x=2;x<288;x+=7) for(let y=2;y<96;y+=7) bloco(x,y,1,1,malha);
  function via(x,y,cor) {disco(x,y,2,cor); bloco(x,y,1,1,tinta);}
  const cx=sortear(96,195),cy=sortear(43,53);
  for(const lado of [-1,1]) {
    for(let i=0;i<12;i++) {
      const yy=cy-18+i*3, distancia=sortear(12,39);
      const inicio=cx+lado*25, dobra=inicio+lado*distancia;
      const fimY=yy+(i-5)*sortear(3,6),fimX=dobra+lado*Math.abs(fimY-yy);
      const ponta=fimX+lado*sortear(12,66);
      const cor=i%4===0?cobre:trilha;
      linha(inicio,yy,dobra,yy,cor); linha(dobra,yy,fimX,fimY,cor);
      linha(fimX,fimY,ponta,fimY,cor);via(ponta,fimY,i%4===0?ouro:metal);
    }
  }
  for(let i=0;i<13;i++) {
    const x=cx-19+i*3;
    for(const d of [-1,1]){
      const y=cy+d*19, fim=y+d*sortear(7,17);
      linha(x,y,x,fim,trilha); linha(x,fim,x+(i-6),fim+d*Math.abs(i-6),trilha);
    }
  }
  for(let i=0;i<21;i++) {
    const x=sortear(8,277), y=sortear(6,87);
    if(Math.abs(x-cx)<45 && Math.abs(y-cy)<24) continue;
    bloco(x,y,8,3,sombra);bloco(x,y,2,3,metal);bloco(x+6,y,2,3,metal);
  }
  function chip(x,y,w,h) {
    for(let dx=3;dx<w-1;dx+=3) {
      bloco(x+dx,y-3,1,3,ouro); bloco(x+dx,y+h,1,3,metal);
    }
    for(let dy=3;dy<h-1;dy+=3){bloco(x-3,y+dy,3,1,metal);bloco(x+w,y+dy,3,1,ouro);}
    bloco(x,y,w,h,tinta);bloco(x+1,y+1,w-2,1,metal);bloco(x+1,y+1,1,h-2,trilha);
    bloco(x+4,y+4,w-8,h-8,sombra);bloco(x+5,y+5,2,2,ouro);
  }
  chip(cx-23,cy-18,46,36);
  bloco(cx-11,cy-9,22,18,verniz);
  for(let y=0;y<3;y++)for(let x=0;x<4;x++)bloco(cx-9+5*x,cy-7+5*y,3,3,x===y ? luz : cobre);
  const outro=cx<146?sortear(222,246):sortear(32,57);
  chip(outro-10,62,20,12);
  for(let i=0;i<11;i++)bloco(13+i*5,90,3,6,i%4?ouro:metal);
}

const cenasTematicas = {rock:palcoDeRock, horror:mansaoDeHorror, game:faseDeGame, space:orbitaNoEspaco, tecnologia:placaDeTecnologia};

function pintarEfeitoTematico(ctx, tema, semente, cores) {
  const sortear=sorteioDaCapa(semente ^ 0xa7189b);
  const bloco=(x,y,w,h,cor)=>{ctx.fillStyle=cor;ctx.fillRect(x,y,w,h);};
  if(tema==='rock') {
    // Acompanha os três refletores posicionados no começo do desenho do palco.
    const palco=sorteioDaCapa(semente);
    for(const x of [palco(20,50),palco(115,155),palco(225,265)]) {
      bloco(x-4,15,9,1,cores[9]);bloco(x,14,2,5,cores[3]);
    }
  } else if(tema==='horror') {
    for(let i=0;i<15;i++) {
      const x=sortear(7,262), y=sortear(65,79),w=sortear(6,18);
      bloco(x,y,w,1,cores[1]);bloco(x+3,y-1,Math.max(2,w-5),1,cores[4]);
    }
  } else if(tema==='game') {
    const x=sortear(78,146), y=sortear(28,36);
    for(let i=0;i<3;i++) {
      const bx=x+i*12,by=y+Math.abs(1-i)*3;
      bloco(bx,by-2,2,6,cores[3]);bloco(bx-1,by,4,2,cores[3]);bloco(bx,by,1,1,cores[2]);
    }
  } else if(tema==='space') {
    const x=sortear(33,186),y=sortear(6,15);
    for(let i=0;i<10;i++)bloco(x+i,y+Math.floor(i/2),2,1,i<5?cores[4]:cores[2]);
    bloco(x+10,y+5,2,2,cores[3]);
  } else {
    const chip=sorteioDaCapa(semente);
    const cx=chip(96,195),cy=chip(43,53);
    for(let i=0;i<4;i++){bloco(cx-9+5*i,cy-7+5*(i%3),2,2,cores[3]);}
    for(let i=0;i<8;i++){bloco(cx-16+i*4,cy+18,1,2,cores[2]);}
  }
}
