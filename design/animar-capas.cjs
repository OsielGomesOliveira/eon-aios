// Ferramenta de autoria das capas. Requer sharp 0.35; os WebP prontos acompanham o HTML.
const sharp = require('sharp');
const path = require('node:path');
const pasta = path.join(__dirname, '../capas');
const quadros = 80;
const volta = 2 * Math.PI;

// Recortes em coordenadas da ilustração de 960 px. O limite de cada faixa acompanha a margem
// da água, o caixilho ou o objeto que passa à frente da animação.
function faixas(pontos) {
  const linhas = [];
  const ys = pontos.map(p => p[1]);
  for (let y = Math.ceil(Math.min(...ys)); y < Math.max(...ys); y++) {
    const cortes = [];
    for (let i = 0; i < pontos.length; i++) {
      const [x1,y1] = pontos[i], [x2,y2] = pontos[(i+1)%pontos.length];
      if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) cortes.push(x1 + (x2-x1)*(y-y1)/(y2-y1));
    }
    cortes.sort((a,b) => a-b);
    for (let j = 0; j < cortes.length; j += 2) linhas.push([y, Math.ceil(cortes[j]), Math.ceil(cortes[j+1])]);
  }
  return linhas;
}

const ceu = faixas([[432,54],[815,6],[886,6],[879,103],[848,130],[815,143],[771,169],[737,186],[698,186],[680,178],[658,156],[646,159],[620,194],[574,199],[562,183],[523,181],[513,199],[468,193],[465,153],[432,148]]);
const baia = faixas([[431,224],[505,224],[534,217],[574,216],[565,222],[523,225],[505,232],[520,237],[587,236],[653,243],[630,250],[611,260],[591,267],[561,267],[548,263],[529,267],[511,264],[490,254],[473,243],[460,248],[452,258],[432,254]]);
const enseada = faixas([[697,153],[732,152],[800,150],[781,155],[772,158],[809,158],[826,161],[820,172],[800,171],[791,182],[765,187],[750,202],[723,195],[701,181],[698,173],[731,161],[757,159],[722,157],[698,160]]);

function animarSuperficie(cena, linhas, fase, agua) {
  const { origem, pixels, largura } = cena;
  for (const [y, de, ate] of linhas) {
    const onda = agua ? Math.sin(3*fase + y*0.92) : Math.sin(fase - y*0.018);
    for (let x = de; x < ate; x++) {
      const margem = Math.min(1, (x-de)/9, (ate-x-1)/9);
      const dx = Math.round(margem * onda * (agua ? 3.5 : 10));
      const dy = agua ? Math.round(margem * Math.sin(2*fase + x*.045 + y*.7)) : 0;
      const luz = agua ? 1 + 0.12*margem*Math.sin(2*fase + y*1.6 + x*.09) : 1;
      const alvo = 3*(y*largura+x), fonte = alvo + 3*(dy*largura+dx);
      for (let c = 0; c < 3; c++) pixels[alvo+c] = Math.min(255, Math.round(origem[fonte+c]*luz));
    }
  }
}

function retangulo(cena,x,y,w,h,cor) {
  const { pixels, largura } = cena;
  for (let j=Math.round(y); j<Math.round(y+h); j++) {
    for (let i=Math.round(x); i<Math.round(x+w); i++) {
      const dest = 3*(j*largura+i);
      pixels[dest]=cor[0]; pixels[dest+1]=cor[1]; pixels[dest+2]=cor[2];
    }
  }
}

function passaros(cena, t) {
  for (let i=0; i<5; i++) {
    const progresso=(t+i*.027)%1;
    const x=Math.round(425+progresso*514);
    const y=Math.round(119+i%3*8-20*progresso+5*Math.sin(volta*(2*t+i*.19)));
    // A revoada passa por trás das duas esquadrias e da lanterna.
    if (x<435 || x>929 || (x>879 && x<935 && y<120)) continue;
    const cor=[57+i*4,40+i*3,61+i*4];
    const batida=Math.round(2*Math.sin(volta*(7*t+i*.23)));
    retangulo(cena,x-1,y,3,1,cor);
    for (const lado of [-1,1]) {
      retangulo(cena,x+lado*2,y+Math.sign(batida),2,1,cor);
      retangulo(cena,x+lado*4,y+batida,2,1,cor);
    }
  }
}

function luzLocal(cena, cx, cy, rx, ry, intensidade) {
  const { pixels, largura } = cena;
  for(let y=cy-ry; y<=cy+ry; y++) for(let x=cx-rx; x<=cx+rx; x++) {
    const queda=Math.max(0, 1-((x-cx)/rx)**2-((y-cy)/ry)**2);
    const p=3*(y*largura+x);
    for(let c=0;c<3;c++) pixels[p+c]=Math.min(255,Math.round(pixels[p+c]*(1+queda*intensidade)));
  }
}

// A luminária central pende do teto; a ponta do ramo cai da prateleira à direita dela.
const pendente = faixas([[598,0],[610,0],[611,54],[616,62],[628,69],[627,89],[620,99],[610,104],[585,100],[580,88],[580,65],[597,52]]);
const ramo = faixas([[644,101],[667,101],[665,120],[660,141],[657,163],[641,163],[644,138],[637,116]]);

function balancar(cena, recorte, ancora, ponta, deslocamento) {
  const {origem,pixels,largura} = cena;
  for (const [y,de,ate] of recorte) {
    const distancia = Math.max(0,Math.min(1,(y-ancora)/(ponta-ancora)));
    const base = deslocamento*distancia;
    for (let x=de; x<ate; x++) {
      // A transição nas bordas mantém os tijolos e a madeira imóveis longe do objeto.
      const margem = Math.min(1,(x-de)/5,(ate-1-x)/5,(ponta+9-y)/9);
      const dx = Math.round(base*Math.max(0,margem));
      if (!dx) continue;
      const dest = 3*(y*largura+x), fonte = dest-3*dx;
      pixels[dest]=origem[fonte]; pixels[dest+1]=origem[fonte+1]; pixels[dest+2]=origem[fonte+2];
    }
  }
}

function luzSobreAMesa(cena, oscilacao) {
  // O reflexo corre sobre o papel e a madeira na mesma direção que o pêndulo.
  luzLocal(cena,666,278,70,17,-oscilacao*.12);
  luzLocal(cena,747,287,71,19,oscilacao*.12);
}

function virarPagina(cena,t) {
  const p=Math.min(1,Math.max(0,(t-.10)/.39));
  if(p===0 || p===1)return;
  const passo=p*p*(3-2*p);
  const { origem,largura }=cena;
  // A folha dobra a partir da lombada. Cada ponto leva o papel e a tinta da página original.
  for(let v=0;v<=1;v+=.075) for(let u=0;u<=1;u+=.027) {
    const angulo=Math.PI*passo+.34*Math.sin(Math.PI*passo)*(1-u);
    const lombadaX=718+10*v, lombadaY=258+10*v;
    const altura=Math.sin(angulo)*u;
    const x=lombadaX+u*23*Math.cos(angulo), y=lombadaY-22*altura-2*Math.sin(Math.PI*u);
    const ox=Math.round(lombadaX+u*22), oy=Math.round(lombadaY-2*Math.sin(Math.PI*u));
    const fonte=3*(oy*largura+ox), tom=.98+.11*altura-.12*passo;
    const cor=[0,1,2].map(c=>Math.min(255, Math.round(origem[fonte+c]*tom)));
    retangulo(cena,x,y,1.5,1.4,cor);
  }
}

function estrelas(cena,t) {
  const brilho=(Math.sin(volta*2*t)+1)/2;
  for(const [x,y,f] of [[714,79,.19],[781,73,.47],[817,89,.76],[757,104,.03]]) {
    const luz=(1+Math.sin(volta*(2*t+f)))/2;
    if(luz>.48)retangulo(cena,x,y,1+(luz>.91),1,[130+Math.round(80*luz),145+Math.round(60*luz),197]);
  }
  const p=(t-.17)/.16;
  if(p>0 && p<1){
    const x=769+45*p, y=74+24*p;
    for(let i=0;i<7;i++){
      const intensidade=Math.sin(p*Math.PI)*(1-i/7);
      retangulo(cena,x-i,y-i*.5,1,1,[58+Math.round(169*intensidade),71+Math.round(131*intensidade),128+Math.round(85*intensidade)]);
    }
  }
  luzLocal(cena,742,228,24,16,.08*brilho);
}

function desenhar(cena,nome,t) {
  const fase=volta*t;
  if(nome==='tarefas'){
    animarSuperficie(cena,ceu,fase,false);
    animarSuperficie(cena,baia,fase,true);
    passaros(cena,t);
  }else if(nome==='projetos'){
    const oscilacao=Math.sin(2*fase);
    balancar(cena,pendente,0,95,5.5*oscilacao);
    balancar(cena,ramo,101,154,3.5*Math.sin(fase-.35));
    luzSobreAMesa(cena,oscilacao);
  }else{
    animarSuperficie(cena,enseada,fase,true);
    virarPagina(cena,t);
    estrelas(cena,t);
  }
}

async function criar(nome) {
  const {data:origem,info}=await sharp(path.join(pasta,nome+'.webp')).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const {width:largura,height:altura,channels}=info;
  if(largura!==960 || altura!==(nome==='notas'?370:369) || channels!==3)throw Error('As dimensões da capa mudaram. Confira os recortes antes de animar.');
  const filme=Buffer.allocUnsafe(origem.length*quadros);
  for(let i=0;i<quadros;i++){
    const pixels=filme.subarray(i*origem.length,(i+1)*origem.length);
    origem.copy(pixels);
    desenhar({pixels,origem,largura},nome,i/quadros);
  }
  await sharp(filme,{raw:{width:largura,height:altura*quadros,channels,pageHeight:altura}})
    .webp({loop:0,delay:100,quality:82,effort:4,minSize:true})
    .toFile(path.join(pasta,nome+'-animada.webp'));
}

const capas = ['tarefas','projetos','notas'];
const escolhidas = process.argv.slice(2);
(async()=>{
  for (const nome of escolhidas.length ? escolhidas : capas) {
    if (!capas.includes(nome)) throw new Error('Capa desconhecida: '+nome);
    await criar(nome);
  }
})().catch(erro=>{console.error(erro);process.exitCode=1;});
