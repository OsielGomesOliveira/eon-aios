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
  // Os detalhes da tela fina sorteiam à parte, para não mexer na composição de cada pasta.
  const acaso = sorteioDaCapa(semente ^ 0x2f6e1d);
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
  // Linha de um pixel fino entre dois pontos da tela fina; com `salto` > 1 sai pontilhada.
  function riscar(x1, y1, x2, y2, cor, salto = 1) {
    const passos = Math.max(1, Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let i = 0; i <= passos; i += salto) {
      fino(Math.round(x1 + (x2 - x1) * i / passos), Math.round(y1 + (y2 - y1) * i / passos), 1, 1, cor);
    }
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
  // Os morros passam pelos mesmos pontos sorteados de antes, agora em rampas de meio pixel. `borda`, se vier, é a luz
  // pontilhada no cume.
  function morros(base, oscilacao, passo, cor, borda) {
    let anterior = base + sortear(-oscilacao, oscilacao);
    for (let inicio = 0; inicio < largura; inicio += passo) {
      const proximo = base + sortear(-oscilacao, oscilacao);
      for (let fx = 0; fx < passo * F; fx++) {
        const y = Math.round((anterior + (proximo - anterior) * fx / (passo * F)) * F);
        fino(inicio * F + fx, y, 1, altura * F - y, cor);
        if (borda && fx % 3 === 0) fino(inicio * F + fx, y, 1, 1, borda);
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
        // A cada degrau a fileira de baixo passa um pixel fino para cada lado: as pontas das agulhas.
        const asa = Math.floor(fy * 0.53) + (fy % 4 === 3 && fy > 4 ? 1 : 0);
        fino(x * F - asa, topo + fy, asa * 2 + 2 * F, 1, cor);
        if (brilho && asa > 2 && fy % 4 < 2) fino(x * F - asa, topo + fy, Math.ceil(asa * 0.7), 1, brilho);
      }
    }
  }
  function casa(x, base, w) {
    const h = Math.floor(w * 0.32), telhado = Math.floor(w * 0.36);
    bloco(x, base - h, w, h, sombra);
    // As tábuas da parede, em linhas finas.
    for (let fy = (base - h) * F + 5; fy < base * F; fy += 4) fino(x * F, fy, w * F, 1, meio);
    bloco(x + w - 7, base - h - telhado + 1, 3, telhado, tinta);
    // A fumaça da chaminé: fiapos que sobem, derivam e se abrem.
    for (let k = 0; k < 5; k++) fino((x + w - 6) * F + k * 2 + (k % 2), (base - h - telhado) * F - 3 - k * 4, 1 + (k >> 1), 2, bruma);
    for (let i = 0; i < telhado * F; i++) {
      const esquerda = (x + telhado - 2) * F - i, direita = (x + w - telhado + 2) * F + i, y = (base - h - telhado) * F + i;
      fino(esquerda, y, direita - esquerda, 1, i < 2 * F ? luz : telha);
      // As fiadas de telha: uma linha pontilhada a cada quatro linhas.
      if (i >= 2 * F && i % 4 === 3) for (let tx = esquerda + 2; tx < direita - 2; tx += 3) fino(tx, y, 1, 1, sombra);
    }
    bloco(x - 2, base - h, w + 4, 2, tinta);
    // A janela acesa, com caixilho em cruz e peitoril, e a porta com a maçaneta.
    bloco(x + 3, base - h + 3, 4, 3, luz);
    fino((x + 5) * F, (base - h + 3) * F, 1, 3 * F, tinta); fino((x + 3) * F, (base - h + 4) * F + 1, 4 * F, 1, tinta);
    fino((x + 3) * F - 1, (base - h + 6) * F, 4 * F + 2, 1, tinta);
    bloco(x + w - 6, base - h + 2, 3, h - 2, tinta);
    fino((x + w - 4) * F, (base - h + 2) * F + Math.floor((h - 2) * F / 2), 1, 1, luz);
  }

  const ilustracao = ilustracoesDasPastas[cenario];
  if (ilustracao || Object.hasOwn(cenasTematicas, tema)) {
    // A linha tem a espessura de um pixel da grade e anda em passos de meio pixel: as diagonais ficam lisas.
    const linha = (x1, y1, x2, y2, cor) => {
      const passos = Math.max(1, Math.abs(x2 - x1), Math.abs(y2 - y1)) * F;
      for (let i = 0; i <= passos; i++) fino(Math.round((x1 + (x2 - x1) * i / passos) * F), Math.round((y1 + (y2 - y1) * i / passos) * F), F, F, cor);
    };
    // O contorno de uma elipse em pixels finos, do ângulo `de` ao `ate`; centro e raios na grade, com `salto` pontilha.
    const aro = (x, y, rx, ry, cor, salto = 1, de = 0, ate = 2 * Math.PI) => {
      const cx = (x + 0.5) * F, cy = (y + 0.5) * F, passos = Math.ceil((ate - de) * Math.max(rx, ry) * F);
      let anterior = '';
      for (let i = 0; i <= passos; i += salto) {
        const a = de + (ate - de) * i / passos, px = Math.floor(cx + rx * F * Math.cos(a)), py = Math.floor(cy + ry * F * Math.sin(a));
        if (px + ',' + py !== anterior) fino(px, py, 1, 1, cor);
        anterior = px + ',' + py;
      }
    };
    const pincel = {bloco, disco, linha, morros, sortear, cores, fino, riscar, acaso, aro};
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
  const raioDoSol = sortear(7, 13);
  disco(solX, solY, raioDoSol, luz);
  // O halo do sol: um anel pontilhado logo fora do disco.
  {
    const cx = (solX + 0.5) * F, cy = (solY + 0.5) * F, r1 = (raioDoSol + 0.5) * F + 1.5, r2 = r1 + 2.5;
    for (let fy = Math.floor(cy - r2); fy < cy + r2; fy++) for (let fx = Math.floor(cx - r2); fx < cx + r2; fx++) {
      const d = Math.hypot(fx + 0.5 - cx, fy + 0.5 - cy);
      if (d >= r1 && d < r2 && (fx + fy) % 2 === 0) fino(fx, fy, 1, 1, luz);
    }
  }
  for (let i = 0, n = sortear(4, 8); i < n; i++) {
    const x = sortear(-25, largura - 8), y = sortear(9, 45), w = sortear(12, 36);
    bloco(x + 6, y - 2, Math.floor(w / 2), 2, bruma);
    bloco(x, y, w, 2, horizonte);
    bloco(x - 5, y + 2, w + 12, 1, horizonte);
  }
  // Na cidade os morros mal aparecem atrás dos prédios, e a luz no cume viraria um pontilhado solto.
  morros(51, 12, sortear(22, 40), distante, tema === 'cidade' ? undefined : luz);
  morros(60, 9, sortear(15, 30), fundo);
  const marco = sortear(42, largura - 42);
  const variante = cenariosPorTema[tema].indexOf(cenario);
  if (tema === 'bosque') {
    for (let x = -6; x < largura; x += sortear(4, 9)) pinheiro(x, 71, sortear(11, 23), meio);
    bloco(0, 70, largura, 26, fundo);
    for (let i = 0; i < 110; i++) bloco(sortear(0, largura), sortear(71, 94), sortear(2, 10), 1, meio);
    // Tufos de capim no chão da clareira.
    for (let i = 0; i < 90; i++) {
      const tx = acaso(0, largura * F), ty = acaso(72 * F, 94 * F);
      fino(tx, ty, 1, 2, meio); fino(tx + 1, ty + 1, 1, 1, meio);
    }
    morros(83, 5, 26, sombra);
    if (variante === 0) casa(marco, 81, sortear(19, 24));
    else {
      // Clareira com barraca canadense e uma fogueira, traçadas na tela fina: as rampas descem um pixel fino por linha.
      const ax = marco * F, ay = 70 * F;
      // A corda de espiar, da ponta da barraca a uma estaca no chão, e a ponta do mastro.
      riscar(ax, ay, ax - 34, ay + 23, tinta);
      fino(ax - 35, ay + 21, 1, 3, tinta);
      fino(ax, ay - 3, 1, 3, tinta);
      for (let fy = 0; fy < 12 * F; fy++) {
        fino(ax - fy, ay + fy, fy + F, 1, luz);
        // O pano lateral, com a cumeeira pegando luz e duas costuras paralelas à borda.
        fino(ax + F, ay + fy, 10 * F + fy, 1, fy === 0 ? luz : telha);
        if (fy % 2 === 0) for (const recuo of [7, 14]) fino(ax + 11 * F + fy - recuo, ay + fy, 1, 1, sombra);
        // A porta aberta, mais escura lá dentro.
        if (fy >= 5 * F) {
          const k = fy - 5 * F, esquerda = ax - F - (k >> 1), direita = ax + (k >> 1);
          fino(esquerda, ay + fy, direita - esquerda, 1, sombra);
          if (k >= 6) fino(esquerda + 2, ay + fy, direita - esquerda - 4, 1, tinta);
        }
      }
      // A fogueira: lenha cruzada, pedras em roda, a chama em gota com línguas soltas e faíscas subindo.
      const cx = (marco + 29) * F + 1, chao = 83 * F;
      for (const d of [0, 1]) {
        riscar(cx - 7, chao + 1 - d, cx + 7, chao - 6 - d, tinta);
        riscar(cx + 7, chao + 1 - d, cx - 7, chao - 6 - d, tinta);
      }
      for (const [dx, dy] of [[-11, 0], [-8, 2], [-4, 3], [1, 3], [5, 2], [8, 0]]) {
        fino(cx + dx, chao + dy, 3, 2, distante);
        fino(cx + dx, chao + dy, 1, 1, bruma);
      }
      const chama = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 3], miolo = [0, 0, 0, 0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1];
      chama.forEach((meia, r) => {
        fino(cx - meia, chao - 14 + r, meia * 2, 1, telha);
        if (miolo[r]) fino(cx - miolo[r], chao - 14 + r, miolo[r] * 2, 1, luz);
      });
      fino(cx, chao - 16, 1, 2, telha);
      fino(cx - 4, chao - 10, 1, 2, telha);
      fino(cx + 3, chao - 12, 1, 3, telha);
      for (let i = 0; i < 5; i++) fino(cx + acaso(-7, 7), chao - 18 - acaso(0, 12), 1, 1, i % 2 ? luz : telha);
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
    // Na tela fina: cintilas de sol na faixa refletida e cristas miúdas no resto da água.
    for (let i = 0; i < 46; i++) {
      const fy = acaso(63 * F, 95 * F), meia = Math.floor((fy / F - 50) / 2 * F);
      fino(solX * F + acaso(-meia, meia), fy, acaso(1, 3), 1, luz);
    }
    for (let i = 0; i < 40; i++) {
      const fx = acaso(0, largura * F), fy = acaso(64 * F, 95 * F);
      fino(fx, fy, 2, 1, fundo);
      fino(fx - 1, fy + 1, 1, 1, fundo);
      fino(fx + 2, fy + 1, 1, 1, fundo);
    }
    // A ilhota em rampa de meio pixel, com luz pontilhada no alto, pedras miúdas e espuma em volta.
    for (let fx = (marco - 31) * F; fx < (marco + 39) * F; fx++) {
      const borda = Math.round((69 + Math.abs(fx / F - marco) * 0.21) * F);
      fino(fx, borda, 1, 80 * F - borda, sombra);
      if (fx % 3 === 0) fino(fx, borda, 1, 1, fundo);
      if (fx % 4 < 2) fino(fx, 80 * F, 1, 1, bruma);
    }
    for (let i = 0; i < 16; i++) {
      const fx = acaso((marco - 26) * F, (marco + 34) * F), alto = Math.round((69 + Math.abs(fx / F - marco) * 0.21) * F);
      fino(fx, acaso(alto + 3, 80 * F - 3), 2, 1, tinta);
    }
    const base = 70, topo = sortear(38, 45), m = marco * F, T = topo * F;
    if (variante === 0) {
      bloco(marco - 3, topo, 7, base - topo, luz);
      bloco(marco + 2, topo, 2, base - topo, horizonte);
      bloco(marco - 3, topo + 9, 7, 5, telha);
      // Uma segunda faixa, as janelinhas da escada e a porta em arco.
      bloco(marco - 3, topo + 19, 7, 4, telha);
      fino(m - 1, T + 4 * F, 2, 3, tinta);
      fino(m - 1, T + 16 * F, 2, 3, tinta);
      fino(m - 2, base * F - 7, 4, 7, tinta);
      fino(m - 1, base * F - 8, 2, 1, tinta);
      bloco(marco - 5, topo, 11, 2, tinta);
      bloco(marco - 3, topo - 5, 7, 5, sombra);
      bloco(marco - 2, topo - 4, 4, 3, luz);
      // Os caixilhos da lanterna, o parapeito da galeria e os fachos de luz.
      fino(m - 2, T - 4 * F, 1, 3 * F, sombra);
      fino(m + 1, T - 4 * F, 1, 3 * F, sombra);
      fino(m - 5 * F, T - 2, 11 * F, 1, tinta);
      for (let fx = m - 5 * F; fx < m + 6 * F; fx += 3) fino(fx, T - 2, 1, 2, tinta);
      for (const lado of [-1, 1]) for (const abre of [-4, 4]) {
        const x0 = m + 1 + lado * 8;
        riscar(x0, T - 5, x0 + lado * 46, T - 5 + abre, luz, 3);
      }
      bloco(marco - 4, topo - 6, 9, 2, telha);
      bloco(marco - 2, topo - 8, 5, 2, telha);
      // O telhado cônico desce em rampa, e o para-raios fica no topo.
      for (let k = 1; k < 4; k++) fino(m - 2 * F - k, T - 8 * F + k, 5 * F + 2 * k, 1, telha);
      fino(m, T - 8 * F - 3, 1, 3, tinta);
      casa(marco + 7, 72, 14);
    } else {
      casa(marco - 12, base, 23);
      bloco(marco + 3, 70, 36, 2, tinta);
      // O parapeito do píer, a borda das tábuas pegando luz e o lampião com chapéu e reflexo na água.
      fino((marco + 12) * F, 70 * F - 4, 27 * F, 1, tinta);
      for (let fx = (marco + 12) * F; fx < (marco + 39) * F; fx += 5) fino(fx, 70 * F - 4, 1, 4, tinta);
      for (let fx = (marco + 3) * F; fx < (marco + 39) * F; fx++) if (fx % 3 !== 2) fino(fx, 70 * F, 1, 1, sombra);
      for (let dx = 4; dx < 39; dx += 8) bloco(marco + dx, 70, 2, 7, sombra);
      bloco(marco + 30, 64, 1, 6, tinta);
      bloco(marco + 28, 63, 3, 2, luz);
      fino((marco + 28) * F - 1, 63 * F - 1, 3 * F + 2, 1, tinta);
      const lx = (marco + 29) * F + 1;
      for (let k = 0; k < 5; k++) fino(lx - 3 + (k >> 1) - (k % 2), 81 * F + 1 + 3 * k, 6 - 2 * (k >> 1), 1, horizonte);
    }
    const barco = marco < largura / 2 ? sortear(182, 242) : sortear(35, 91);
    // O barco na tela fina: vela grande com costuras e bujarrona, mastro com flâmula, casco com friso, reflexo e esteira.
    const bx = (barco + 1) * F;
    for (let fy = 0; fy < 12 * F; fy++) {
      const esquerda = bx - F - (fy >> 1);
      fino(esquerda, 63 * F + fy, bx - esquerda, 1, luz);
      if (fy % 6 === 5) fino(esquerda + 1, 63 * F + fy, bx - esquerda - 1, 1, horizonte);
    }
    for (let fy = 0; fy < 9 * F; fy++) fino(bx + 1, 65 * F + fy, Math.floor(fy * 0.45) + 1, 1, bruma);
    fino(bx, 61 * F, 1, 15 * F, tinta);
    fino(bx + 1, 61 * F, 4, 1, telha);
    fino(bx + 1, 61 * F + 1, 2, 1, telha);
    bloco(barco - 8, 76, 15, 2, tinta);
    fino((barco - 8) * F, 76 * F + 1, 15 * F, 1, telha);
    fino((barco + 7) * F, 76 * F - 1, 2, 1, tinta);
    fino((barco + 7) * F + 1, 76 * F - 2, 2, 1, tinta);
    bloco(barco - 6, 78, 10, 1, sombra);
    for (let k = 0; k < 4; k++) fino(bx - 2 - (8 - 2 * k), 79 * F + 1 + 3 * k, 8 - 2 * k, 1, horizonte);
    for (let k = 0; k < 6; k++) fino((barco - 8) * F - 3 - 4 * k, 78 * F - (k % 2), 2, 1, bruma);
    morros(98, 6, 17, tinta);
  } else if (tema === 'serra') {
    for (let pico = -15; pico < largura + 30; pico += sortear(28, 50)) {
      const y = sortear(18, 43), h = 73 - y, px = pico * F, topo = y * F;
      // As encostas descem na tela fina, um pixel fino por linha.
      for (let fy = 0; fy < h * F; fy++) {
        const lado = Math.round(fy * 1.23);
        fino(px - lado, topo + fy, lado + F, 1, fy < 10 * F ? luz : fundo);
        fino(px + F, topo + fy, Math.round(fy * 0.87) + F, 1, fy < 6 * F ? bruma : meio);
        if (fy >= 6 * F && fy < 17 * F) fino(px - lado + 2 * F, topo + fy, 3 * F, 1, horizonte);
      }
      // A neve escorre em línguas desiguais nas duas encostas.
      for (const [inicio, fim, linha, cor] of [[px - Math.round(20 * 1.23), px + F, 20, luz],
        [px + F, px + 2 * F + Math.round(12 * 0.87), 12, bruma]]) {
        for (let fx = inicio; fx < fim; ) {
          const passo = acaso(1, 3), lingua = acaso(0, 5);
          if (lingua) fino(fx, topo + linha, Math.min(passo, fim - fx), lingua, cor);
          fx += passo;
        }
      }
      // Sulcos de pedra descem da linha da neve, na face clara e na sombreada.
      for (let i = 0; i < 2; i++) {
        let gx = px - acaso(4, 16), gy = topo + 10 * F + acaso(3, 8);
        for (let k = 0, fim = acaso(5, 12); k < fim && gy < topo + h * F; k++, gy++) {
          if (gx - (px - Math.round((gy - topo) * 1.23)) < 2) break;
          fino(gx, gy, 1, 1, meio);
          if (k % 3 === 2) gx--;
        }
      }
      let sx = px + F + acaso(3, 8), sy = topo + 6 * F + acaso(4, 10);
      for (let k = 0, fim = acaso(5, 12); k < fim && sy < topo + h * F; k++, sy++) {
        if (sx >= px + 2 * F + Math.round((sy - topo) * 0.87) - 1) break;
        fino(sx, sy, 1, 1, sombra);
        if (k % 3 === 2) sx++;
      }
    }
    morros(73, 8, 23, sombra);
    morros(84, 7, 27, meio);
    if (variante === 0) casa(marco, 79, 18);
    else {
      disco(marco + 8, 70, 8, luz);
      // As nervuras da cúpula, que se encontram no alto.
      {
        const cx = (marco + 8) * F + 1, cy = 70 * F + 1, r = 8 * F + 1;
        for (let fy = cy - r + 1; fy < 70 * F; fy++) {
          const meia = Math.sqrt(r * r - (fy + 0.5 - cy) ** 2);
          for (const k of [-0.74, -0.37, 0, 0.82]) fino(Math.round(cx + k * meia - 0.5), fy, 1, 1, distante);
        }
      }
      bloco(marco - 1, 70, 19, 9, sombra);
      bloco(marco - 2, 70, 21, 2, telha);
      bloco(marco + 11, 64, 2, 6, meio);
      // A fresta aberta com a luneta, a cornija pegando luz, a janela com caixilho e a porta.
      fino((marco + 11) * F + 1, 64 * F + 1, 2, 6 * F - 1, tinta);
      for (const d of [0, 1]) riscar((marco + 12) * F + d, 67 * F, (marco + 16) * F + 1 + d, 61 * F, tinta);
      fino((marco - 2) * F, 70 * F, 21 * F, 1, luz);
      bloco(marco + 3, 74, 4, 3, bruma);
      fino((marco + 5) * F, 74 * F, 1, 3 * F, sombra);
      fino((marco + 3) * F, 75 * F + 1, 4 * F, 1, sombra);
      bloco(marco + 12, 73, 3, 6, tinta);
      fino((marco + 14) * F, 76 * F, 1, 1, luz);
    }
    // A estrada na tela fina: a curva se abre de meio em meio pixel, com a faixa do meio tracejada.
    for (let fy = 80 * F; fy < altura * F; fy++) {
      const t = fy / F - 80, x = Math.round((marco + 9 + 0.1 * t * t) * F), w = Math.round((2 + t / 5) * F);
      fino(x, fy, w, 1, distante);
      if (Math.floor(fy / 3) % 2 === 0) fino(x + (w >> 1), fy, 1, 1, luz);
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
        // Na tela fina: os dentes da cornija e, em parte dos telhados, uma antena ou um respiro.
        for (let fx = x * F; fx < (x + w - 3) * F; fx += 2) fino(fx, (y + 1) * F, 1, 1, lateral);
        const telhado = acaso(0, 4);
        if (telhado === 0 && w > 9) {
          const ax = (x + acaso(2, w - 6)) * F;
          fino(ax, (y - 5) * F, 1, 5 * F, lateral);
          fino(ax - 2, (y - 4) * F, 5, 1, lateral);
          fino(ax - 1, (y - 3) * F + 1, 3, 1, lateral);
        } else if (telhado === 1 && w > 10) fino((x + acaso(1, w - 9)) * F, y * F - 3, 5, 3, lateral);
        if (sortear(0, 3) === 0) bloco(x + 3, y - 4, 4, 4, fachada);
        for (let fila = y + 4; fila < base - 1; fila += 5) {
          for (let col = x + 2; col < x + w - 4; col += 4) {
            if (!sortear(0, 2)) continue;
            const acesa = !sortear(0, 3);
            bloco(col, fila, 2, 2, acesa ? luz : lateral);
            // A janela acesa ganha o peitoril.
            if (acesa) fino(col * F - 1, (fila + 2) * F, 2 * F + 2, 1, lateral);
          }
        }
        x += w + sortear(1, 4);
      }
    }
    if (variante === 0) {
      // Caixa d'água sobre as empenas; o lugar e a altura mudam com a rua.
      const y = sortear(38, 49), m = marco * F, Y = y * F;
      bloco(marco, y + 7, 2, 79 - y, tinta);
      bloco(marco + 9, y + 7, 2, 79 - y, tinta);
      // Na tela fina: escoras em X entre as pernas e a escada de marinheiro ao lado.
      for (let p = Y + 9 * F; p + 14 <= 86 * F; p += 14) {
        riscar(m + 2 * F, p, m + 9 * F - 1, p + 13, tinta);
        riscar(m + 9 * F - 1, p, m + 2 * F, p + 13, tinta);
        fino(m + 2 * F, p, 7 * F, 1, tinta);
      }
      fino(m + 11 * F + 1, Y + 9 * F, 1, 86 * F - Y - 9 * F, tinta);
      fino(m + 11 * F + 4, Y + 9 * F, 1, 86 * F - Y - 9 * F, tinta);
      for (let fy = Y + 9 * F + 2; fy < 86 * F; fy += 3) fino(m + 11 * F + 1, fy, 4, 1, tinta);
      bloco(marco - 2, y, 15, 9, telha);
      bloco(marco + 8, y, 5, 9, sombra);
      // As aduelas e os aros do barril.
      for (let fx = m - 2 * F + 3; fx < m + 8 * F; fx += 5) fino(fx, Y, 1, 9 * F, horizonte);
      for (const aro of [3, 6]) fino(m - 2 * F, (y + aro) * F, 15 * F, 1, tinta);
      bloco(marco - 3, y - 1, 17, 2, tinta);
      // O telhado cônico em rampa de meio pixel, com o respiro no alto.
      for (let fr = 0; fr < 6; fr++) {
        const esquerda = Math.max(m, m + 7 - 2 * fr);
        fino(esquerda, Y - 4 * F + fr, 2 * (m + 11 - esquerda), 1, sombra);
      }
      fino(m + 10, Y - 4 * F - 2, 2, 2, tinta);
    } else {
      // Linha elevada com um trem que cruza a silhueta dos prédios.
      const trilho = sortear(67, 74), T = trilho * F;
      bloco(0, trilho, largura, 2, horizonte);
      bloco(0, trilho + 2, largura, 3, tinta);
      // Na tela fina: o brilho do trilho, os rebites da viga e as mãos-francesas em rampa lisa.
      fino(0, T, largura * F, 1, luz);
      for (let fx = 3; fx < largura * F; fx += 6) fino(fx, T + 2 * F + 3, 1, 1, sombra);
      for (let x = 8; x < largura; x += 42) {
        bloco(x, trilho + 5, 3, altura - trilho - 5, tinta);
        for (let fr = 0; fr < 5 * F; fr++) fino(x * F - 8 + fr, T + 5 * F + fr, 3 * F + 2 * (8 - fr), 1, tinta);
      }
      for (let i = 0; i < 3; i++) {
        const x = marco + 19 * i - 22, X = x * F;
        bloco(x, trilho - 6, 17, 5, telha);
        bloco(x + 1, trilho - 7, 15, 1, bruma);
        // Os cantos do teto arredondados, o friso, os passageiros nas janelas, os truques e os engates.
        fino(X + 1, T - 7 * F + 1, 1, 1, bruma);
        fino(X + 16 * F, T - 7 * F + 1, 1, 1, bruma);
        fino(X, T - 2 * F, 17 * F, 1, bruma);
        for (let j = 0; j < 3; j++) {
          bloco(x + 2 + 5 * j, trilho - 5, 3, 2, luz);
          if (acaso(0, 2) === 0) {
            const px = (x + 2 + 5 * j) * F + acaso(0, 2);
            fino(px + 1, T - 5 * F + 2, 2, 1, tinta);
            fino(px, T - 5 * F + 3, 4, 1, tinta);
          }
        }
        bloco(x + 2, trilho - 1, 14, 1, tinta);
        for (const roda of [3, 5, 12, 14]) fino(X + roda * F, T - 1, 2, 1, sombra);
        if (i < 2) fino(X + 17 * F, T - 3 * F, 2 * F, 1, tinta);
        else fino(X + 17 * F - 2, T - 4 * F, 2, 2, luz);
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
  // As gaivotas na tela fina: as asas em arco e o corpo no meio, na mesma caixa de 5 × 2 de antes.
  const f = 1 / FINO_DAS_CAPAS;
  for (let i = 0, n = sortear(3, 5); i < n; i++) {
    const bx = x + i * 6 + sortear(-2, 2), by = y + Math.abs(i - 1) * 2 + sortear(-1, 1);
    for (const [px, py, w] of [[1, 0, 2], [7, 0, 2], [0, 1, 1], [3, 1, 1], [6, 1, 1], [9, 1, 1], [4, 2, 2]]) {
      ctx.fillRect(bx + px * f, by + py * f, w * f, f);
    }
  }
}
