// A mesma pasta conserva a composição, inclusive entre o cartão, o cabeçalho e os ajustes.
const temasDasCapas = {bosque:'Bosque', litoral:'Litoral', serra:'Serra', cidade:'Cidade',
  rock:'Rock and Roll', horror:'Horror', game:'Game', space:'Space', tecnologia:'Tecnologia'};
// As cenas são escritas numa grade de 288 × 96 e pintadas numa tela FINO_DAS_CAPAS vezes mais fina (576 × 192): os
// retângulos saem como antes, e os pincéis de curva e diagonal (discos, morros, linhas, elipses, formas) traçam em
// meio pixel. O contexto que chega aos pintores já vem escalado para a grade de 288 × 96.
const larguraDaArte = 288, alturaDaArte = 96, FINO_DAS_CAPAS = 2;
const cenariosPorTema = {
  bosque:['cabana','acampamento','cascata','aldeia-nas-arvores'],
  litoral:['farol','pier','gruta-marinha','naufragio'],
  serra:['chale','observatorio','teleferico','viaduto'],
  cidade:['caixa-dagua','trem-elevado','feira-noturna','estacao-de-metro'],
  rock:['palco','toca-discos','estrada-da-turne'],
  horror:['mansao','cripta','hotel-abandonado'],
  game:['plataformas','masmorra','autodromo'],
  space:['orbita','chuva-de-meteoros','estacao-solar','hangar'],
  tecnologia:['circuito','braco-robotico','arquivo-de-fitas']
};

function temasDasPastas(linhas) {
  const escolhas = new Map();
  for (const linha of Array.isArray(linhas) ? linhas : []) {
    if (typeof linha !== 'string') continue;
    const divisor = linha.indexOf('|');
    const tema = linha.slice(0, divisor);
    const caminho = linha.slice(divisor + 1).normalize('NFC');
    // Identificador visual vindo do índice. Até nomes com dois-pontos ou barra vertical são válidos.
    const visivel = caminho.split('/').every(parte => parte && !parte.startsWith('.'));
    if (divisor > 0 && Object.hasOwn(temasDasCapas, tema) && visivel) {
      escolhas.set(Dominio.paraComparar(caminho), {caminho, tema});
    }
  }
  return escolhas;
}

function linhasDosTemas(escolhas) {
  return Array.from(escolhas.values(), ({caminho, tema}) => tema + '|' + caminho);
}

function caminhoDaCapaDoProjeto(projeto) {
  const barra = projeto.caminho.lastIndexOf('/');
  return barra === -1 ? projeto.caminho : projeto.caminho.slice(0, barra);
}

function sementeDaCapa(caminho) {
  let valor = 2166136261;
  for (const letra of Dominio.paraComparar(caminho)) valor = Math.imul(valor ^ letra.codePointAt(0), 16777619);
  return valor >>> 0;
}

function sorteioDaCapa(semente) {
  let estado = semente;
  return (min, max) => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let n = Math.imul(estado ^ estado >>> 15, estado | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return min + Math.floor(((n ^ n >>> 14) >>> 0) / 4294967296 * (max - min + 1));
  };
}

// Do céu mais alto à silhueta mais próxima. Cada lugar pode amanhecer ou anoitecer.
const tintasDasPaisagens = {
  bosque:[
    ['#577e82','#91b1a0','#dbcf9d','#ffe7ae','#729b88','#476f67','#345951','#253f40','#122e32','#de9590'],
    ['#465579','#77799b','#d4a5a0','#ffdcab','#728292','#4e707a','#33585f','#26444b','#142d37','#e7b277']
  ],
  litoral:[
    ['#566eaa','#9c94b6','#efb59d','#ffe7b8','#9b98b1','#6989a0','#4b748a','#345566','#23394e','#d97462'],
    ['#428594','#87b6b1','#f0d6a0','#fff0c1','#8ea9a3','#698f91','#477981','#2c5666','#19394d','#e68157']
  ],
  serra:[
    ['#586a98','#9995b5','#d6b9bd','#fce9d4','#b6abc5','#877f9f','#625e81','#484961','#2c334b','#dfa58b'],
    ['#407c8f','#86aeb5','#d4d8b4','#fff2cb','#97b5b5','#648c99','#4a6b7a','#345164','#233749','#e99d69']
  ],
  rock:[
    ['#271b34','#582643','#d45759','#ffe1a2','#5f2945','#824054','#943b49','#352332','#191826','#ec9967'],
    ['#201c36','#4b2c59','#ba5474','#fbe7b7','#482b4e','#6e3e68','#9c506f','#34263d','#151521','#ff9860']
  ],
  horror:[
    ['#282a3a','#515063','#a397a0','#ffe0a0','#666274','#565364','#413b51','#302d41','#1c1c2a','#b86e56'],
    ['#182d35','#34505a','#8aaba4','#ffda91','#577779','#45646b','#385259','#293e4b','#192933','#b57367']
  ],
  game:[
    ['#4785a4','#72b8bf','#b6eab4','#ffe383','#79aa99','#567f82','#659355','#4d4f5a','#303149','#e57c59'],
    ['#7473ab','#b2a0c7','#f0d0b2','#fff294','#9484ab','#766795','#719768','#5e536d','#37324e','#eb8466']
  ],
  space:[
    ['#171b35','#403958','#c78587','#ffe1ac','#58517b','#62517a','#7f607b','#3b3858','#211e38','#e69b6c'],
    ['#122335','#304959','#84b9b2','#ffdcad','#44607a','#546d84','#718999','#34465b','#192737','#d99375']
  ],
  tecnologia:[
    ['#102d32','#1b474a','#4dada1','#b6f4cd','#22514e','#35716b','#518a80','#223c40','#10252d','#e2ae67'],
    ['#182c42','#283f5b','#64abc0','#b7f6eb','#304b64','#446981','#557e96','#25364c','#142535','#dca779']
  ],
  cidade:[
    ['#595285','#a0799b','#e5aa99','#ffe3a4','#b592a1','#87788e','#69586e','#4c425b','#2e2c42','#e49b77'],
    ['#384568','#59658b','#b48b9e','#fbd8ac','#7f839e','#5e6c8b','#444e73','#343e5a','#222c42','#cb8d8b']
  ]
};

const palavrasDosTemas = [
  ['rock', /\b(rock|metal|punk|grunge|guitarras?|guitars?)\b/],
  ['horror', /\b(horr(or|ores)|terror|assombrad[oa]s?|halloween)\b/],
  ['game', /\b(games?|gaming|gamer|jogos?|videogames?|arcade)\b/],
  ['space', /\b(space|espaco|astronomia|espacial|cosmos|cosmico|galaxias?)\b/],
  ['tecnologia', /\b(tecnologia[s]?|technology|tecnology|tech|hardware|software|eletronica|robotica|computacao)\b/]
];

function temaPeloNome(caminho) {
  const partes = Dominio.paraComparar(caminho).normalize('NFD').replace(/\p{M}/gu,'').replace(/_/g,' ').split('/');
  for (const parte of partes.reverse()) {
    const entrada = palavrasDosTemas.find(([, palavras]) => palavras.test(parte));
    if (entrada) return entrada[0];
  }
}
function composicaoDaCapa(caminho, escolhas, distribuicao) {
  const semente = sementeDaCapa(caminho);
  const sortear = sorteioDaCapa(semente);
  const paisagensOriginais = ['bosque','litoral','serra','cidade'];
  const paisagem = paisagensOriginais[sortear(0, paisagensOriginais.length - 1)];
  const tema = escolhas.get(Dominio.paraComparar(caminho))?.tema ?? temaPeloNome(caminho) ?? paisagem;
  const cenarios = cenariosPorTema[tema];
  const chave = Dominio.paraComparar(caminho);
  const cenario = distribuicao?.get(chave) ?? cenarios[(semente >>> 8) % cenarios.length];
  const cores = ilustracoesDasPastas[cenario]?.cores ?? tintasDasPaisagens[tema][sortear(0, 1)];
  return {tema, cenario, semente, cores};
}

// Cada grupo de irmãs do mesmo tema usa o repertório inteiro antes de repetir.
// A ordem independe de filtros, paginação e da ordem de leitura do disco.
function distribuirCenarios(caminhos, escolhas) {
  const pastas = new Set();
  for (const caminho of caminhos) {
    let pasta = Dominio.paraComparar(caminho);
    while (pasta && !pastas.has(pasta)) {
      pastas.add(pasta);
      const barra = pasta.lastIndexOf('/');
      pasta = barra < 0 ? '' : pasta.slice(0, barra);
    }
  }
  const distribuicao = new Map(), grupos = new Map();
  for (const pasta of [...pastas].sort()) {
    const {tema, cenario} = composicaoDaCapa(pasta, escolhas);
    const repertorio = cenariosPorTema[tema];
    const grupo = pasta.slice(0, pasta.lastIndexOf('/') + 1) + tema;
    if (!grupos.has(grupo)) grupos.set(grupo, new Set());
    const usados = grupos.get(grupo);
    if (usados.size === repertorio.length) usados.clear();
    let i = repertorio.indexOf(cenario);
    while (usados.has(repertorio[i])) i = (i + 1) % repertorio.length;
    usados.add(repertorio[i]);
    distribuicao.set(pasta, repertorio[i]);
  }
  return distribuicao;
}

// A grade é pequena: as formas são degraus de pixels inteiros, e as curvas e diagonais, degraus de meio pixel.
function pintarPaisagem(ctx, {tema, cenario, cores, semente}) {
  const [ceu, bruma, horizonte, luz, distante, fundo, meio, sombra, tinta, telha] = cores;
  const sortear = sorteioDaCapa(semente);
  const largura = larguraDaArte, altura = alturaDaArte, F = FINO_DAS_CAPAS;
  function bloco(x, y, w, h, cor) {
    ctx.fillStyle = cor;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  // Em pixels da tela fina (inteiros), para os pincéis de curva.
  function fino(x, y, w, h, cor) {
    ctx.fillStyle = cor;
    ctx.fillRect(x / F, y / F, w / F, h / F);
  }
  // O disco tem o mesmo contorno de antes (de x − raio a x + raio + 1), com degraus de meio pixel.
  function disco(x, y, raio, cor) {
    const cx = (x + 0.5) * F, cy = (y + 0.5) * F, r = (raio + 0.5) * F;
    for (let fy = Math.floor(cy - r); fy < Math.ceil(cy + r); fy++) {
      const dy = fy + 0.5 - cy;
      if (Math.abs(dy) >= r) continue;
      const meia = Math.sqrt(r * r - dy * dy), x0 = Math.round(cx - meia), x1 = Math.round(cx + meia);
      if (x1 > x0) fino(x0, fy, x1 - x0, 1, cor);
    }
  }
  // Os morros passam pelos mesmos pontos sorteados de antes, agora em rampas de meio pixel.
  function morros(base, oscilacao, passo, cor) {
    let anterior = base + sortear(-oscilacao, oscilacao);
    for (let inicio = 0; inicio < largura; inicio += passo) {
      const proximo = base + sortear(-oscilacao, oscilacao);
      for (let fx = 0; fx < passo * F; fx++) {
        const y = Math.round((anterior + (proximo - anterior) * fx / (passo * F)) * F);
        fino(inicio * F + fx, y, 1, altura * F - y, cor);
      }
      anterior = proximo;
    }
  }
  function pinheiro(x, base, tamanho, cor, brilho) {
    bloco(x, base - tamanho, 2, tamanho, cor);
    for (let faixa = 0; faixa < 3; faixa++) {
      const topo = (base - tamanho + faixa * Math.floor(tamanho / 5)) * F;
      const h = Math.floor(tamanho * (0.33 + faixa * 0.035));
      for (let fy = 0; fy < (h + 2) * F; fy++) {
        const asa = Math.floor(fy * 0.53);
        fino(x * F - asa, topo + fy, asa * 2 + 2 * F, 1, cor);
        if (brilho && asa > 2 && fy % 4 < 2) fino(x * F - asa, topo + fy, Math.ceil(asa * 0.7), 1, brilho);
      }
    }
  }
  function casa(x, base, w) {
    const h = Math.floor(w * 0.32), telhado = Math.floor(w * 0.36);
    bloco(x, base - h, w, h, sombra);
    bloco(x + w - 7, base - h - telhado + 1, 3, telhado, tinta);
    for (let i = 0; i < telhado * F; i++) {
      fino((x + telhado - 2) * F - i, (base - h - telhado) * F + i, (w - 2 * telhado + 4) * F + 2 * i, 1, i < 2 * F ? luz : telha);
    }
    bloco(x - 2, base - h, w + 4, 2, tinta);
    bloco(x + 3, base - h + 3, 4, 3, luz);
    bloco(x + w - 6, base - h + 2, 3, h - 2, tinta);
  }

  const ilustracao = ilustracoesDasPastas[cenario];
  if (ilustracao || Object.hasOwn(cenasTematicas, tema)) {
    // A linha tem a espessura de um pixel da grade e anda em passos de meio pixel: as diagonais ficam lisas.
    const linha = (x1, y1, x2, y2, cor) => {
      const passos = Math.max(1, Math.abs(x2 - x1), Math.abs(y2 - y1)) * F;
      for (let i = 0; i <= passos; i++) fino(Math.round((x1 + (x2 - x1) * i / passos) * F), Math.round((y1 + (y2 - y1) * i / passos) * F), F, F, cor);
    };
    const pincel = {bloco, disco, linha, morros, sortear, cores, fino};
    if (ilustracao) ilustracao.desenhar(pincelDaIlustracao(pincel));
    else cenasTematicas[tema](pincel);
    return;
  }
  const solX = sortear(38, largura - 38), solY = sortear(24, 42);
  bloco(0, 0, largura, altura, ceu);
  // Trama de duas linhas entre as faixas de cor, como numa gravura impressa.
  for (const [y, cor] of [[sortear(12, 20), bruma], [sortear(33, 43), horizonte]]) {
    for (let x = 0; x < largura; x += 4) {
      bloco(x, y - 2, 1, 1, cor);
      bloco(x + 2, y - 1, 2, 1, cor);
    }
    bloco(0, y, largura, altura - y, cor);
  }
  disco(solX, solY, sortear(7, 13), luz);
  for (let i = 0, n = sortear(4, 8); i < n; i++) {
    const x = sortear(-25, largura - 8), y = sortear(9, 45), w = sortear(12, 36);
    bloco(x + 6, y - 2, Math.floor(w / 2), 2, bruma);
    bloco(x, y, w, 2, horizonte);
    bloco(x - 5, y + 2, w + 12, 1, horizonte);
  }
  morros(51, 12, sortear(22, 40), distante);
  morros(60, 9, sortear(15, 30), fundo);
  const marco = sortear(42, largura - 42);
  const variante = cenariosPorTema[tema].indexOf(cenario);
  if (tema === 'bosque') {
    for (let x = -6; x < largura; x += sortear(4, 9)) pinheiro(x, 71, sortear(11, 23), meio);
    bloco(0, 70, largura, 26, fundo);
    for (let i = 0; i < 110; i++) bloco(sortear(0, largura), sortear(71, 94), sortear(2, 10), 1, meio);
    morros(83, 5, 26, sombra);
    if (variante === 0) casa(marco, 81, sortear(19, 24));
    else {
      // Clareira com barraca canadense e uma fogueira.
      for (let y = 0; y < 12; y++) {
        bloco(marco - y, 70 + y, 2 * y + 1, 1, luz);
        bloco(marco + 1, 70 + y, 10 + y, 1, telha);
        if (y > 4) bloco(marco - 1 - Math.floor((y - 4) / 2), 70 + y, y - 4, 1, sombra);
      }
      bloco(marco + 26, 83, 7, 1, tinta);
      bloco(marco + 28, 79, 3, 4, telha);
      bloco(marco + 29, 77, 1, 5, luz);
    }
    for (let x = -4; x < largura; x += sortear(6, 15)) {
      const alto = Math.abs(x - marco - 10) > 32;
      if (alto) pinheiro(x, sortear(88, 98), sortear(18, 40), tinta, sombra);
    }
  } else if (tema === 'litoral') {
    bloco(0, 61, largura, altura - 61, meio);
    bloco(0, 61, largura, 1, bruma);
    for (let i = 0; i < 175; i++) {
      const y = sortear(63, 95), x = sortear(-4, largura);
      bloco(x, y, sortear(2, 11), 1, Math.abs(x - solX) < (y - 50) / 2 ? horizonte : fundo);
    }
    for (let dx = -31; dx <= 38; dx += 2) {
      const borda = 69 + Math.round(Math.abs(dx) * 0.21);
      bloco(marco + dx, borda, 2, 80 - borda, sombra);
    }
    const base = 70, topo = sortear(38, 45);
    if (variante === 0) {
      bloco(marco - 3, topo, 7, base - topo, luz);
      bloco(marco + 2, topo, 2, base - topo, horizonte);
      bloco(marco - 3, topo + 9, 7, 5, telha);
      bloco(marco - 5, topo, 11, 2, tinta);
      bloco(marco - 3, topo - 5, 7, 5, sombra);
      bloco(marco - 2, topo - 4, 4, 3, luz);
      bloco(marco - 4, topo - 6, 9, 2, telha);
      bloco(marco - 2, topo - 8, 5, 2, telha);
      casa(marco + 7, 72, 14);
    } else {
      casa(marco - 12, base, 23);
      bloco(marco + 3, 70, 36, 2, tinta);
      for (let dx = 4; dx < 39; dx += 8) bloco(marco + dx, 70, 2, 7, sombra);
      bloco(marco + 30, 64, 1, 6, tinta);
      bloco(marco + 28, 63, 3, 2, luz);
    }
    const barco = marco < largura / 2 ? sortear(182, 242) : sortear(35, 91);
    for (let y = 0; y < 12; y++) bloco(barco - Math.floor(y / 2), 63 + y, Math.floor(y / 2) + 1, 1, luz);
    bloco(barco - 8, 76, 15, 2, tinta);
    bloco(barco - 6, 78, 10, 1, sombra);
    morros(98, 6, 17, tinta);
  } else if (tema === 'serra') {
    for (let pico = -15; pico < largura + 30; pico += sortear(28, 50)) {
      const y = sortear(18, 43), h = 73 - y;
      for (let dy = 0; dy < h; dy++) {
        const lado = Math.round(dy * 1.23);
        bloco(pico - lado, y + dy, lado + 1, 1, dy < 10 ? luz : fundo);
        bloco(pico + 1, y + dy, Math.round(dy * 0.87) + 1, 1, dy < 6 ? bruma : meio);
        if (dy > 5 && dy < 17) bloco(pico - lado + 2, y + dy, 3, 1, horizonte);
      }
    }
    morros(73, 8, 23, sombra);
    morros(84, 7, 27, meio);
    if (variante === 0) casa(marco, 79, 18);
    else {
      disco(marco + 8, 70, 8, luz);
      bloco(marco - 1, 70, 19, 9, sombra);
      bloco(marco - 2, 70, 21, 2, telha);
      bloco(marco + 11, 64, 2, 6, meio);
      bloco(marco + 3, 74, 4, 3, bruma);
    }
    for (let y = 80; y < altura; y++) {
      const x = marco + 9 + Math.round(0.1 * (y - 80) ** 2);
      bloco(x, y, 2 + Math.floor((y - 80) / 5), 1, distante);
    }
    for (let x = 0; x < largura; x += sortear(5, 10)) {
      if (Math.abs(x - marco - 15) > 38) pinheiro(x, sortear(86, 99), sortear(8, 25), tinta, sombra);
    }
  } else {
    for (const [base, fachada, lateral, max] of [[68, fundo, distante, 27], [84, sombra, meio, 38], [101, tinta, sombra, 28]]) {
      for (let x = -6; x < largura; ) {
        const w = sortear(8, 23), h = sortear(10, max), y = base - h;
        bloco(x, y, w, h, fachada);
        bloco(x + w - 3, y, 3, h, lateral);
        bloco(x - 1, y, w + 2, 1, lateral);
        if (sortear(0, 3) === 0) bloco(x + 3, y - 4, 4, 4, fachada);
        for (let fila = y + 4; fila < base - 1; fila += 5) {
          for (let col = x + 2; col < x + w - 4; col += 4) {
            if (sortear(0, 2)) bloco(col, fila, 2, 2, sortear(0, 3) ? lateral : luz);
          }
        }
        x += w + sortear(1, 4);
      }
    }
    if (variante === 0) {
      // Caixa d'água sobre as empenas; o lugar e a altura mudam com a rua.
      const y = sortear(38, 49);
      bloco(marco, y + 7, 2, 79 - y, tinta);
      bloco(marco + 9, y + 7, 2, 79 - y, tinta);
      bloco(marco - 2, y, 15, 9, telha);
      bloco(marco + 8, y, 5, 9, sombra);
      bloco(marco - 3, y - 1, 17, 2, tinta);
      bloco(marco, y - 3, 11, 2, sombra);
      bloco(marco + 3, y - 4, 5, 1, sombra);
    } else {
      // Linha elevada com um trem que cruza a silhueta dos prédios.
      const trilho = sortear(67, 74);
      bloco(0, trilho, largura, 2, horizonte);
      bloco(0, trilho + 2, largura, 3, tinta);
      for (let x = 8; x < largura; x += 42) {
        bloco(x, trilho + 5, 3, altura - trilho - 5, tinta);
        for (let i = 0; i < 5; i++) bloco(x - i, trilho + 9 - i, 2 * i + 3, 1, tinta);
      }
      for (let i = 0; i < 3; i++) {
        const x = marco + 19 * i - 22;
        bloco(x, trilho - 6, 17, 5, telha);
        bloco(x + 1, trilho - 7, 15, 1, bruma);
        for (let j = 0; j < 3; j++) bloco(x + 2 + 5 * j, trilho - 5, 3, 2, luz);
        bloco(x + 2, trilho - 1, 14, 1, tinta);
      }
    }
  }
}

function pintarMovimentoDaCapa(ctx, {tema, cenario, semente, cores}) {
  const ilustracao = ilustracoesDasPastas[cenario];
  if (ilustracao) {
    pintarDetalheAnimado(ctx, ilustracao, semente);
    return;
  }
  if (Object.hasOwn(cenasTematicas, tema)) {
    pintarEfeitoTematico(ctx, tema, semente, cores);
    return;
  }
  const sortear = sorteioDaCapa(semente ^ 0xa7189b);
  const x = sortear(52, 217), y = sortear(21, 32);
  ctx.fillStyle = cores[7];
  for (let i = 0, n = sortear(3, 5); i < n; i++) {
    const bx = x + i * 6 + sortear(-2, 2), by = y + Math.abs(i - 1) * 2 + sortear(-1, 1);
    ctx.fillRect(bx, by, 2, 1);
    ctx.fillRect(bx + 2, by + 1, 1, 1);
    ctx.fillRect(bx + 3, by, 2, 1);
  }
}
