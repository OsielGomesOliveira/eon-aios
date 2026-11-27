// Cada ilustrador recebe a mesma grade de 288 × 96 e o sorteio da pasta. `fino`, `riscar` e `aro` desenham o
// detalhe à mão na tela fina, e o `acaso` sorteia esse detalhe à parte, sem mexer na composição.
function palcoDeRock({bloco, disco, linha, sortear, cores, fino, riscar, aro, acaso}) {
  const [ceu, feixe, rubi, luz, fundo, pele, ferragem, sombra, tinta, ouro] = cores;
  const F = FINO_DAS_CAPAS;
  bloco(0,0,288,96,ceu);
  const focos = [sortear(20,50),sortear(115,155),sortear(225,265)];
  for (const [i, x] of focos.entries()) {
    // Os fachos se abrem na tela fina, meio pixel por vez, com a borda pontilhada.
    const inclinacao = i % 2 ? -.43 : .48;
    for (let fy = 7 * F; fy < 72 * F; fy++) {
      const y = fy / F, centro = Math.round((x + 0.5 + inclinacao * y) * F), raio = Math.round((y / 5 + 0.1) * F);
      fino(centro - raio, fy, raio * 2, 1, feixe);
      if (fy % (3 * F) === 0) fino(centro - raio - 2 * F, fy, 2 * F, F, fundo);
    }
    // Poeira brilhando dentro do facho.
    for (let k = 0; k < 12; k++) {
      const y = acaso(14, 68), meia = Math.floor(y / 5) - 1;
      fino(Math.round((x + 0.5 + inclinacao * y) * F) + acaso(-meia, meia) * F, y * F, 1, 1, luz);
    }
  }
  bloco(0,4,288,2,sombra);
  bloco(0,11,288,1,ferragem);
  for (let x = 0; x < 288; x += 14) {
    linha(x,5,x+7,10,pele); linha(x+7,10,x+14,5,pele);
    // Os nós da treliça.
    fino(x * F, 5 * F, 2, 1, luz); fino((x + 7) * F, 10 * F + 1, 2, 1, luz);
  }
  for (const x of focos) {
    bloco(x-4,9,8,6,tinta); bloco(x-2,14,5,2,luz);
    // A forquilha, as aletas e o aro da lente de cada refletor.
    fino((x - 5) * F, 10 * F, 1, 3 * F, ferragem); fino((x + 4) * F, 10 * F, 1, 3 * F, ferragem);
    for (let k = 0; k < 4; k++) fino((x - 3) * F + 3 * k, 10 * F + 1, 2, 1, ferragem);
    fino((x - 2) * F - 1, 16 * F, 5 * F + 2, 1, ouro);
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
      // A borda do cone, o brilho da calota e os parafusos da caixa.
      const cx = x + Math.floor(w/2);
      aro(cx, y + 11, 7, 7, sombra, 2); fino(cx * F - 1, (y + 10) * F, 2, 1, luz);
      for (const [px, py] of [[x + 1, y + 1], [x + w - 2, y + 1], [x + 1, y + 22], [x + w - 2, y + 22]]) fino(px * F, py * F, 2, 2, ferragem);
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
    // O brilho no domo do prato e as canoplas do tom.
    fino(prato * F - 1, 47 * F - 1, 3, 1, luz); fino((prato - 6) * F, 48 * F + 1, 12 * F, 1, pele);
    for (const dx of [-3, 0, 3]) fino((batera + lado * 9 + dx) * F, 57 * F, 2, 2, luz);
  }
  disco(batera,64,10,ferragem); disco(batera,64,8,tinta); disco(batera,64,3,pele);
  // As tarraxas em roda no bumbo e o aro da pele.
  aro(batera, 64, 9.3, 9.3, luz, 15); aro(batera, 64, 6.5, 6.5, sombra, 2);
  bloco(0,80,288,3,ferragem); bloco(0,83,288,13,tinta);
  // A ribalta: lampadinhas na beira do palco.
  for (let fx = 3; fx < 288 * F; fx += 12) fino(fx, 80 * F + 1, 2, 2, ouro);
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
  // As cordas, do cavalete à cabeça, por cima dos trastes.
  for (const d of [1, 3]) riscar((x + 9) * F + d, (y + 9) * F, (x + 36) * F + d, (y - 29) * F, luz);
  for (let px=-4; px<288; px+=sortear(7,15)) {
    const py=sortear(85,93); disco(px,py,sortear(2,4),sombra); bloco(px-4,py+2,9,10,sombra);
    // Na plateia, braços erguidos com isqueiros e celulares acesos.
    if (acaso(0, 3) === 0) {
      const braco = px * F + (acaso(0, 1) ? 7 : -8);
      fino(braco, (py - 6) * F, 2, 9 * F, sombra); fino(braco, (py - 6) * F - 3, 2, 3, acaso(0, 1) ? luz : ouro);
    }
  }
}

function mansaoDeHorror({bloco, disco, linha, morros, sortear, cores, fino, riscar, aro, acaso}) {
  const [ceu, neblina, prata, luz, longe, fundo, telhado, sombra, tinta, janela] = cores;
  const F = FINO_DAS_CAPAS;
  bloco(0,0,288,96,ceu);
  const casar = sortear(85,200), lua = casar < 141 ? sortear(196,246) : sortear(42,84);
  const luaY=sortear(21,31), raio=sortear(12,16);
  disco(lua,luaY,raio,prata); disco(lua-2,luaY-2,raio-4,luz);
  // Na tela fina: o halo da lua, as crateras e morcegos cruzando o disco.
  aro(lua, luaY, raio + 2, raio + 2, prata, 3);
  for (const [dx, dy, w] of [[-5, -2, 3], [1, -6, 2], [-1, 3, 4], [3, 0, 2]]) fino((lua - 2 + dx) * F, (luaY - 2 + dy) * F, w, 2, prata);
  const morcego = ['X.....X', 'XX.X.XX', '.XXXXX.', '..X.X..'];
  for (const [mx, my] of [[lua - 6, luaY - 3], [lua + raio + 6, luaY - raio + 2], [lua - raio - 9, luaY + 5]]) {
    morcego.forEach((fila, r) => [...fila].forEach((c, k) => { if (c === 'X') fino(mx * F + k, my * F + r, 1, 1, tinta); }));
  }
  for (let i=0; i<31; i++) {
    const x=sortear(-15,274), y=sortear(5,52);
    bloco(x,y,sortear(6,23),1,neblina);
  }
  morros(60,11,22,longe); morros(68,10,17,fundo);
  // Torre inclinada, mansardas e janelas estreitas.
  function torre(x, chao, w, h) {
    const teto=chao-h;
    bloco(x,teto,w,h,sombra); bloco(x+w-4,teto,4,h,telhado);
    // As tábuas da parede da torre.
    for (let fy = teto * F + 4; fy < chao * F; fy += 6) fino(x * F, fy, (w - 4) * F, 1, fundo);
    const altura=Math.floor(w*.88), centro=(x+Math.floor(w/2))*F+1;
    // O telhado cônico na tela fina, com as fiadas de ardósia.
    for (let fy = 0; fy < altura * F; fy++) {
      const raio = Math.round(((fy + 1) / F) * (w + 6) / (2 * altura) * F);
      fino(centro - raio - 1, (teto - altura) * F + fy, raio * 2 + 2, 1, tinta);
      if (fy % 4 === 3 && raio > 3) for (let fx = centro - raio + 2; fx < centro + raio; fx += 3) fino(fx, (teto - altura) * F + fy, 1, 1, sombra);
    }
    bloco(x-3,teto,w+6,2,tinta);
    linha(x+Math.floor(w/2),teto-altura-5,x+Math.floor(w/2),teto-altura,tinta);
    // O cata-vento no alto da ponta.
    fino(centro - 1, (teto - altura - 5) * F - 1, 6, 1, tinta); fino(centro + 3, (teto - altura - 5) * F - 2, 2, 3, tinta);
    for(let y=teto+5;y<chao-4;y+=9) {
      for(let dx=3;dx<w-3;dx+=6) {
        bloco(x+dx,y+1,3,4,tinta); bloco(x+dx+1,y,1,4,sortear(0,3) ? janela : luz);
        // O arco pontudo sobre a janela.
        fino((x + dx) * F + 2, y * F - 1, 2, 1, tinta);
      }
    }
  }
  bloco(casar-22,52,47,25,sombra);
  // O telhado da casa em rampa de meio pixel, com as fiadas.
  for (let fy = 0; fy < 11 * F; fy++) {
    const esquerda = (casar - 19) * F - fy;
    fino(esquerda, 42 * F + fy, (casar + 17) * F - esquerda, 1, telhado);
    if (fy % 4 === 3) for (let fx = esquerda + 3; fx < (casar + 16) * F; fx += 3) fino(fx, 42 * F + fy, 1, 1, sombra);
  }
  torre(casar-26,78,13,34); torre(casar+11,78,17,sortear(36,42));
  torre(casar-4,76,11,24);
  morros(82,5,21,sombra);
  for (let i=0;i<7;i++) {
    const x=sortear(12,276), y=sortear(76,86);
    disco(x,y,3,telhado); bloco(x-3,y,7,7,telhado); bloco(x-5,y+7,11,2,tinta);
    bloco(x,y+1,1,4,sombra); bloco(x-1,y+2,3,1,sombra);
    // A luz da lua na quina da lápide e uma rachadura.
    fino((x - 2) * F, (y - 2) * F + 1, 3, 1, prata); fino((x - 3) * F, y * F, 1, 4, prata);
    if (acaso(0, 1)) riscar((x + 2) * F, (y + 1) * F, (x + 1) * F, (y + 5) * F, sombra);
  }
  function galho(x,y,dx,dy,nivel) {
    const fx=x+dx, fy=y+dy;
    linha(x,y,fx,fy,tinta);
    if (nivel>1) linha(x+1,y,fx+1,fy,tinta);
    // Gravetos finos e retorcidos nas pontas.
    if (!nivel) {
      for (let k = 0; k < 2; k++) riscar(fx * F, fy * F, fx * F + acaso(-7, 7), fy * F - acaso(3, 8), tinta);
      return;
    }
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
    // A ponta de lança de cada barra da grade.
    fino(x * F, y * F - 1, 2, 1, tinta); fino(x * F, y * F - 2, 1, 1, tinta);
  }
  morros(95,3,13,tinta);
}

function faseDeGame({bloco, disco, linha, morros, sortear, cores, fino, riscar, acaso}) {
  const [ceu, bruma, claro, luz, distante, agua, grama, terra, tinta, capa] = cores;
  const F = FINO_DAS_CAPAS;
  bloco(0,0,288,96,ceu);
  for(let i=0;i<7;i++) {
    const x=sortear(-12,280),y=sortear(8,33);
    bloco(x,y+3,27,4,claro); bloco(x+5,y,7,4,claro); bloco(x+11,y-3,9,7,claro);
    bloco(x-3,y+7,34,2,bruma);
  }
  morros(57,14,31,bruma); morros(65,11,23,distante);
  bloco(0,74,288,22,agua);
  for(let i=0;i<65;i++) bloco(sortear(0,285),sortear(75,95),sortear(2,8),1,bruma);
  // Na tela fina: cintilas na água.
  for (let i = 0; i < 34; i++) fino(acaso(0, 288 * F), acaso(75 * F, 95 * F), acaso(1, 3), 1, claro);
  function plataforma(x,y,w,h) {
    bloco(x,y+2,w,h,terra); bloco(x,y,w,3,claro); bloco(x,y+2,w,3,grama);
    // Os tijolos da terra, em fiadas desencontradas.
    for (let fy = (y + 5) * F + 3, fila = 0; fy < (y + h + 1) * F - 2; fy += 6, fila++) {
      fino(x * F, fy, w * F, 1, tinta);
      for (let fx = x * F + (fila % 2) * 5 + 2; fx < (x + w) * F; fx += 10) fino(fx, fy + 1, 1, 5, tinta);
    }
    // Folhas de grama passando da borda.
    for (let k = 0; k < w / 2; k++) fino(x * F + acaso(0, w * F - 1), y * F - acaso(1, 2), 1, 2, grama);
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
  // As pedras do muro do castelo.
  for (let fy = 45 * F + 3, fila = 0; fy < 64 * F; fy += 5, fila++) {
    fino(castelo * F, fy, 22 * F, 1, tinta);
    for (let fx = castelo * F + (fila % 2) * 4 + 1; fx < (castelo + 22) * F; fx += 8) fino(fx, fy + 1, 1, 4, tinta);
  }
  for (let x=castelo-4;x<=castelo+22;x+=22) {
    bloco(x,38,8,27,tinta); bloco(x+1,39,6,25,distante);
    for(let dx=-1;dx<9;dx+=4) bloco(x+dx,35,3,4,terra);
    bloco(x+3,44,2,5,tinta);
    // As pedras da torre.
    for (let fy = 50 * F, fila = 0; fy < 63 * F; fy += 5, fila++) {
      fino((x + 1) * F, fy, 6 * F, 1, bruma);
      fino((x + 1) * F + (fila % 2 ? 3 : 7), fy + 1, 1, 4, bruma);
    }
  }
  bloco(castelo+6,55,9,10,tinta); bloco(castelo+8,53,5,4,tinta);
  linha(castelo+22,22,castelo+22,36,tinta);
  bloco(castelo+23,22,10,3,capa); bloco(castelo+23,25,6,2,capa);
  // A bandeira ondulando, com o brasão, e o pomo do mastro.
  fino((castelo + 33) * F, 22 * F + 1, 1, 3, capa); fino((castelo + 26) * F, 23 * F, 2, 2, luz);
  fino((castelo + 22) * F - 1, 22 * F - 2, 3, 2, luz);
  // Aventureira pixel a pixel, de capa ao vento, à beira da primeira plataforma.
  const x=inicio-14;
  bloco(x+2,51,6,2,tinta); bloco(x,53,9,3,capa); bloco(x+3,56,5,4,luz);
  bloco(x+7,57,1,1,tinta); bloco(x+2,60,5,5,tinta); bloco(x-1,60,4,3,capa);
  bloco(x-4,63,6,2,capa); bloco(x+1,65,2,4,tinta); bloco(x+5,65,2,4,tinta);
  // O cinto com a fivela, a espada na mão e a ponta da capa esvoaçando.
  fino((x + 2) * F, 62 * F, 5 * F, 1, capa); fino((x + 4) * F, 62 * F, 2, 1, luz);
  riscar((x + 7) * F + 1, 62 * F, (x + 12) * F, 55 * F, claro); fino((x + 7) * F - 1, 62 * F - 1, 4, 1, terra);
  fino((x - 5) * F, 64 * F, 2, 1, capa); fino((x - 6) * F + 1, 65 * F, 2, 1, capa);
}

function orbitaNoEspaco({bloco, disco, linha, morros, sortear, cores, fino, riscar, aro, acaso}) {
  const [ceu,nevoa,bruma,luz,distante,rocha,solo,sombra,tinta,ouro]=cores;
  const F = FINO_DAS_CAPAS;
  bloco(0,0,288,96,ceu);
  const x=sortear(53,220), y=sortear(26,37), raio=sortear(14,22);
  for(let i=0;i<165;i++) {
    const bx=sortear(1,286), by=sortear(0,77);
    bloco(bx,by,1,1,i%4 ? distante : luz);
    if (i%26===0) { bloco(bx-1,by,3,1,bruma); bloco(bx,by-1,1,3,bruma); }
  }
  // Na tela fina: estrelas miúdas, de um pixel fino.
  for (let i = 0; i < 80; i++) fino(acaso(0, 288 * F - 1), acaso(0, 77 * F), 1, 1, [distante, luz, bruma][i % 3]);
  // Anel em duas metades: a de trás desaparece atrás do planeta. Na tela fina, com a divisão escura por dentro.
  function anel(frente) {
    for (const divisao of [false, true]) {
      for(let i=0;i<=360;i++) {
        const a=(i/2+(frente?0:180))*Math.PI/180;
        const dx=Math.cos(a)*raio*1.73;
        const dy=Math.sin(a)*raio*.29 -dx*.23;
        if (divisao) fino(Math.round((x+dx+1)*F),Math.round((y+dy+1)*F),1,1,frente?distante:nevoa);
        else fino(Math.round((x+dx)*F),Math.round((y+dy)*F),2*F,2*F,frente?luz:bruma);
      }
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
    // A borda entre as faixas ondula: a cor de cima desce em dentes miúdos.
    if ((dy+raio)%3===0 && dy>-raio+1) {
      const acima=listras[Math.floor((dy-1+raio)/3)%listras.length];
      for (let fx=(x-dx+1)*F; fx<(x+dx-penumbra)*F; fx+=2) if (((fx>>1)+dy)%4===0) fino(fx,(y+dy)*F,2,1,acima);
    }
  }
  // Uma tempestade oval na faixa de baixo.
  {
    const tx = (x + Math.round(raio * 0.25)) * F, ty = (y + Math.round(raio * 0.35)) * F;
    fino(tx - 2, ty - 1, 4, 1, rocha); fino(tx - 3, ty, 6, 1, rocha); fino(tx - 2, ty + 1, 4, 1, rocha); fino(tx - 1, ty, 2, 1, luz);
  }
  anel(true);
  const lua=x<140?sortear(194,252):sortear(35,82);
  disco(lua,18,5,bruma); disco(lua+2,16,4,nevoa);
  // Crateras na lua.
  for (const [dx, dy] of [[-3, 1], [-1, 4], [-4, -2]]) fino((lua + dx) * F, (18 + dy) * F, 2, 2, nevoa);
  morros(73,10,29,distante); morros(80,5,19,solo);
  for(let i=0;i<45;i++) {
    const cx=sortear(2,282),cy=sortear(84,95),w=sortear(2,9);
    bloco(cx,cy,w,1,rocha); bloco(cx+1,cy+1,Math.max(1,w-2),1,bruma);
  }
  // Pedrinhas no chão.
  for (let i = 0; i < 30; i++) fino(acaso(0, 288 * F), acaso(82 * F, 95 * F), acaso(1, 2), 1, i % 2 ? bruma : sombra);
  const nave=x<144?sortear(174,229):sortear(43,104);
  if(sortear(0,1)) {
    // O jipe lunar, com rastro de rodas na poeira.
    for (const d of [0, 3]) riscar((nave - 13) * F, 84 * F + d, (nave - 60) * F, 87 * F + d, sombra, 2);
    for(const dx of [-8,0,8]){disco(nave+dx,82,3,tinta);disco(nave+dx,82,1,solo); aro(nave+dx,82,3,3,rocha,3);}
    bloco(nave-11,77,23,4,sombra); bloco(nave-6,72,11,5,luz);
    bloco(nave-4,73,6,2,nevoa); linha(nave+6,75,nave+9,65,bruma); bloco(nave+7,64,6,2,ouro);
    // Painel solar no lombo, o farol e a antena parabólica.
    for (let fx = (nave - 10) * F; fx < (nave + 11) * F; fx += 3) fino(fx, 77 * F + 1, 2, 2, distante);
    fino((nave + 12) * F, 78 * F, 1, 2, luz); fino((nave + 7) * F + 1, 64 * F - 2, 2 * F + 4, 2, ouro);
  } else {
    bloco(nave-6,71,13,8,luz); bloco(nave-4,68,9,4,bruma); bloco(nave-3,71,5,3,nevoa);
    linha(nave-5,78,nave-13,85,tinta); linha(nave+5,78,nave+13,85,tinta);
    bloco(nave-16,85,7,2,sombra); bloco(nave+10,85,7,2,sombra);
    linha(nave+5,70,nave+7,64,ouro);
    // A manta dourada do módulo, a escada, a bandeira fincada e as pegadas.
    for (let fy = 74 * F + 1; fy < 79 * F; fy += 3) fino((nave - 6) * F, fy, 13 * F, 1, ouro);
    for (let k = 0; k < 4; k++) fino((nave - 9) * F + k, 79 * F + 2 * k, 3, 1, tinta);
    riscar((nave + 20) * F, 86 * F, (nave + 20) * F, 72 * F, luz);
    fino((nave + 20) * F + 1, 72 * F, 7, 4, ouro); fino((nave + 20) * F + 2, 73 * F, 2, 1, luz);
    for (let k = 0; k < 6; k++) fino((nave + 6 + k * 2) * F + (k % 2) * 2, (88 + (k % 2)) * F, 2, 1, sombra);
  }
  morros(97,5,21,sombra);
}

function placaDeTecnologia({bloco, linha, disco, sortear, cores, fino, riscar, acaso}) {
  const [placa,malha,cobre,luz,verniz,trilha,metal,sombra,tinta,ouro]=cores;
  const F = FINO_DAS_CAPAS;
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
    // Na tela fina: as faixas de cor do resistor.
    for (let k = 0; k < 3; k++) fino((x + 2) * F + 2 + 3 * k, y * F, 2, 3 * F, [cobre, ouro, luz, verniz][acaso(0, 3)]);
  }
  // Capacitores vistos de cima, com a cruz de alívio na tampa.
  for (let i = 0; i < 4; i++) {
    const px = acaso(10, 278), py = acaso(8, 86);
    if (Math.abs(px - cx) < 50 && Math.abs(py - cy) < 28) continue;
    disco(px, py, 3, metal); disco(px, py, 2, sombra);
    riscar(px * F - 2, py * F - 2, px * F + 3, py * F + 3, metal); riscar(px * F + 3, py * F - 2, px * F - 2, py * F + 3, metal);
    fino((px - 3) * F + 1, py * F - 2, 1, 6, malha);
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
  // Os fios de ouro que ligam a pastilha às pernas, e o texto gravado no encapsulamento.
  for (let k = 0; k < 5; k++) {
    riscar((cx - 11) * F, (cy - 7 + 4 * k) * F, (cx - 18) * F, (cy - 9 + 5 * k) * F, ouro);
    riscar((cx + 11) * F - 1, (cy - 7 + 4 * k) * F, (cx + 18) * F, (cy - 9 + 5 * k) * F, ouro);
  }
  for (const [dy, w] of [[11, 22], [13, 14]]) for (let fx = (cx - w / 2) * F; fx < (cx + w / 2) * F; fx += acaso(4, 7)) fino(fx, (cy + dy) * F, acaso(2, 3), 1, metal);
  bloco(cx-11,cy-9,22,18,verniz);
  for(let y=0;y<3;y++)for(let x=0;x<4;x++)bloco(cx-9+5*x,cy-7+5*y,3,3,x===y ? luz : cobre);
  // Um brilho no canto de cada célula da pastilha.
  for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) fino((cx - 9 + 5 * x) * F + 1, (cy - 7 + 5 * y) * F + 1, 1, 1, luz);
  const outro=cx<146?sortear(222,246):sortear(32,57);
  chip(outro-10,62,20,12);
  for (let fx = (outro - 6) * F; fx < (outro + 6) * F; fx += 4) fino(fx, 68 * F, 3, 1, metal);
  // Marcas de serigrafia ao lado dos chips.
  fino((cx + 25) * F, (cy - 21) * F, 6, 1, verniz); fino((cx + 25) * F, (cy - 21) * F + 2, 4, 1, verniz);
  fino((outro + 12) * F, 60 * F, 5, 1, verniz);
  for(let i=0;i<11;i++){bloco(13+i*5,90,3,6,i%4?ouro:metal); fino((13+i*5)*F,90*F,1,6*F,luz);}
}

const cenasTematicas = {rock:palcoDeRock, horror:mansaoDeHorror, game:faseDeGame, space:orbitaNoEspaco, tecnologia:placaDeTecnologia};

// Os efeitos desenham na tela fina: `fino` recebe pixels finos (FINO_DAS_CAPAS por unidade da grade).
function pintarEfeitoTematico(ctx, tema, semente, cores) {
  const sortear=sorteioDaCapa(semente ^ 0xa7189b), F=FINO_DAS_CAPAS;
  const fino=(x,y,w,h,cor)=>{ctx.fillStyle=cor;ctx.fillRect(x/F,y/F,w/F,h/F);};
  if(tema==='rock') {
    // Acompanha os três refletores posicionados no começo do desenho do palco: uma estrela de quatro pontas
    // em cada lente, de miolo claro e braços que afinam.
    const palco=sorteioDaCapa(semente);
    for(const x of [palco(20,50),palco(115,155),palco(225,265)]) {
      const cx=x*F+1, cy=15*F;
      fino(cx-8,cy,18,1,cores[9]); fino(cx-4,cy-1,10,3,cores[9]);
      fino(cx,cy-4,2,10,cores[3]); fino(cx-1,cy-1,4,3,cores[3]);
    }
  } else if(tema==='horror') {
    // Fiapos de névoa com as pontas afinando, em duas camadas.
    for(let i=0;i<15;i++) {
      const x=sortear(7,262), y=sortear(65,79),w=sortear(6,18), w2=Math.max(2,w-5);
      fino(x*F+2,y*F,w*F-4,1,cores[1]); fino(x*F,y*F+1,w*F,1,cores[1]);
      fino((x+3)*F+2,(y-1)*F,w2*F-4,1,cores[4]); fino((x+3)*F,(y-1)*F+1,w2*F,1,cores[4]);
    }
  } else if(tema==='game') {
    // Gemas lapidadas: coroa, cintura e pavilhão, com a faceta clara do lado da luz.
    const x=sortear(78,146), y=sortear(28,36);
    const larguras=[2,4,6,8,8,6,6,4,4,2,2];
    for(let i=0;i<3;i++) {
      const cx=(x+i*12)*F+2, topo=(y+Math.abs(1-i)*3-2)*F;
      larguras.forEach((w,r)=>fino(cx-w/2,topo+r,w,1,cores[3]));
      fino(cx-2,topo+1,2,1,cores[2]); fino(cx-3,topo+2,2,2,cores[2]); fino(cx-1,topo+5,2,3,cores[2]);
    }
  } else if(tema==='space') {
    // O meteoro: rastro liso que afina para trás e a cabeça com um brilho em cruz.
    const x=sortear(33,186),y=sortear(6,15);
    for(let j=0;j<20;j++) fino(x*F+j,y*F+Math.round(j/2),2,j<6?1:2,j<10?cores[4]:cores[2]);
    fino((x+10)*F,(y+5)*F,4,4,cores[3]); fino((x+10)*F-2,(y+5)*F+1,8,2,cores[3]); fino((x+10)*F+1,(y+5)*F-2,2,8,cores[3]);
  } else {
    // Os LEDs acesos na pastilha, com um halo em cruz, e o pulso correndo pelas pernas do chip.
    const chip=sorteioDaCapa(semente);
    const cx=chip(96,195),cy=chip(43,53);
    for(let i=0;i<4;i++){
      const lx=(cx-9+5*i)*F, ly=(cy-7+5*(i%3))*F;
      fino(lx-2,ly+1,8,2,cores[2]); fino(lx+1,ly-2,2,8,cores[2]); fino(lx,ly,4,4,cores[3]);
    }
    for(let i=0;i<8;i++){fino((cx-16+i*4)*F,(cy+18)*F,2,4,cores[2]); fino((cx-16+i*4)*F,(cy+18)*F+1,1,2,cores[3]);}
  }
}
