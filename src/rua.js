// A rua do Início é a cidade do EON: cada lugar do vault é uma construção de uma cidade do futuro, vista de lado,
// numa grade de pixels de 212 de altura. A estação de drones é a Entrada, a fábrica são os Projetos, as cápsulas
// são as Areas, o arquivo de dados os Resources, o cofre frio o Archive e o quiosque as Novidades; cada lugar
// próprio no menu ganha uma antena, e a placa no fim leva às Notas. No meio, atrás da rua, fica o núcleo: a torre
// do EON, com um farol no topo, que acende a cidade na abertura do dia e depois aponta o que precisa de você.
// As construções mostram o estado do vault: cartas na esteira, janelas acesas na fábrica, o telão do quiosque.
// O céu e as cores seguem a hora (aurora, dia, entardecer e noite) e o tempo da previsão: nuvens, garoa, chuva,
// neve, névoa e, à noite, os raios da tempestade. O atraso não vira chuva: o farol fica vermelho e aponta onde ele está.
// No dia limpo (todas as tarefas de hoje feitas) o farol solta fogos: um show quando o dia fecha e, à noite, de tempos
// em tempos, enquanto o dia seguir limpo.
// Aqui ficam as regras puras: o estado de cada construção, onde ela fica, como se pinta e cada quadro da abertura.

const ALTURA_DA_RUA = 212;
const CHAO_DA_RUA = 194;
const LARGURA_MINIMA_DA_RUA = 380;

// As construções, na ordem da rua. `alto` é a altura acima do chão, sem a plaqueta do lugar, que fica num poste
// acima do teto (o centro dela fica 9 pixels acima de `alto`).
const CONSTRUCOES_DA_RUA = {
  correio:{largura:40, alto:60}, oficina:{largura:50, alto:76}, vila:{largura:42, alto:48},
  biblioteca:{largura:46, alto:62}, sotao:{largura:32, alto:70}, banca:{largura:40, alto:44},
  torre:{largura:28, alto:92}, placa:{largura:14, alto:30}
};

const contarNaRua = (n, uma, varias) => n + ' ' + (n === 1 ? uma : varias);

// Os dados do vault viram as construções da rua, com o que cada uma mostra e diz.
// `dados`: {entrada:{total, cartas}, projetos:{ativos, atrasados, total}, areas:{pastas, notas},
// resources:{notas, recentes}, archive:{notas, recentes}, novidades:{total, hoje}, proprios:[{id, nome, notas}],
// notas:{total}, teclas:{entrada:'0', ...}, atrasadas:{entrada:1, ...}} (as tarefas atrasadas de cada lugar).
function construcoesDaRua(dados) {
  const {entrada, projetos, areas, resources, archive, novidades, proprios = [], notas, teclas = {}, atrasadas = {}} = dados;
  const lista = [
    {id:'entrada', arte:'correio', nome:'Entrada', predio:'Estação de drones', estado:entrada,
      rotulo:entrada.total ? contarNaRua(entrada.total, 'carta', 'cartas')+(entrada.cartas ? ' · carta da semana' : '') : 'Caixa vazia'},
    {id:'projetos', arte:'oficina', nome:'Projetos', predio:'Fábrica', estado:projetos,
      rotulo:projetos.ativos ? contarNaRua(projetos.ativos, 'ativo', 'ativos')+(projetos.atrasados ? ' · '+contarNaRua(projetos.atrasados, 'atrasado', 'atrasados') : '') :
        projetos.total ? contarNaRua(projetos.total, 'projeto', 'projetos') : 'Sem projetos'},
    {id:'areas', arte:'vila', nome:'Areas', predio:'Cápsulas', estado:areas,
      rotulo:areas.pastas ? contarNaRua(areas.pastas, 'área', 'áreas') : contarNaRua(areas.notas, 'nota', 'notas')},
    {id:'resources', arte:'biblioteca', nome:'Resources', predio:'Arquivo de dados', estado:resources,
      rotulo:contarNaRua(resources.notas, 'nota', 'notas')+(resources.recentes ? ' · '+contarNaRua(resources.recentes, 'nova', 'novas') : '')},
    {id:'archive', arte:'sotao', nome:'Archive', predio:'Cofre frio', estado:archive,
      rotulo:contarNaRua(archive.notas, 'nota', 'notas')+(archive.recentes ? ' · '+contarNaRua(archive.recentes, 'guardada', 'guardadas')+' na semana' : '')},
    {id:'novidades', arte:'banca', nome:'Novidades', predio:'Quiosque', estado:novidades,
      rotulo:novidades.hoje ? contarNaRua(novidades.hoje, 'edição nova', 'edições novas') : contarNaRua(novidades.total, 'edição', 'edições')},
    ...proprios.map((lugar, i) => ({id:lugar.id, arte:'torre', nome:lugar.nome, predio:'Antena', estado:{...lugar, cor:i},
      rotulo:contarNaRua(lugar.notas, 'nota', 'notas')})),
    {id:'notas', arte:'placa', nome:'Notas', predio:'Placa', estado:notas, rotulo:contarNaRua(notas.total, 'nota', 'notas')}
  ];
  return lista.map(c => {
    const tarefasAtrasadas = atrasadas[c.id] ?? 0;
    const rotulo = c.rotulo + (tarefasAtrasadas ? ' · ' + contarNaRua(tarefasAtrasadas, 'tarefa atrasada', 'tarefas atrasadas') : '');
    return {...c, rotulo, tarefasAtrasadas, tecla:teclas[c.id] ?? '', ...CONSTRUCOES_DA_RUA[c.arte]};
  });
}

// Os lugares com atraso, na ordem da rua, com o motivo: para onde o farol aponta, em vermelho, um de cada vez.
function alertasDaRua(construcoes) {
  return construcoes.flatMap(c => {
    const motivos = [];
    if (c.id === 'projetos' && c.estado?.atrasados) motivos.push(contarNaRua(c.estado.atrasados, 'projeto atrasado', 'projetos atrasados'));
    if (c.tarefasAtrasadas) motivos.push(contarNaRua(c.tarefasAtrasadas, 'tarefa atrasada', 'tarefas atrasadas'));
    return motivos.length ? [{id:c.id, motivo:c.nome + ': ' + motivos.join(' e ')}] : [];
  });
}

// A escala é inteira (cada pixel da arte vira um quadrado igual) e a rua ocupa a largura toda: a arte tem a
// largura que cabe, com as construções espalhadas por igual entre as bordas.
function medidasDaRua(larguraNaTela, larguras) {
  const ocupado = larguras.reduce((soma, l) => soma + l, 0) + 4 * (larguras.length + 1);
  const escala = Math.max(1, Math.floor(larguraNaTela / Math.max(LARGURA_MINIMA_DA_RUA, ocupado)));
  const largura = Math.max(ocupado, Math.floor(larguraNaTela / escala));
  const vao = (largura - larguras.reduce((soma, l) => soma + l, 0)) / (larguras.length + 1);
  let x = vao;
  const posicoes = larguras.map(l => { const aqui = Math.round(x); x += l + vao; return aqui; });
  return {escala, largura, posicoes, vao};
}

// O pinguim anda na rua com o pixel um degrau menor que o da cena (nunca menos de 1 px), para caber como gente
// na calçada: na escala 3 ele fica com o tamanho do dock (2 px).
const escalaDoPinguimNaRua = escala => Math.max(1, escala - 1);

// O pincel: retângulos de pixels inteiros numa grade.
function pincelDaRua(ctx) {
  const b = (x, y, w, h, cor) => { if (w > 0 && h > 0) { ctx.fillStyle = cor; ctx.fillRect(Math.round(x), Math.round(y), w, h); } };
  return {b};
}

// O néon é o mesmo a qualquer hora; o resto (céu, aço, vidro, a cidade ao longe) muda com ela.
const NEON_DA_RUA = {ciano:'#5ff4ff', ciano2:'#2b9fc4', magenta:'#ff5fa8', ambar:'#f2c37f', vermelho:'#ff4d5e', gelo:'#9fdcff', verde:'#7fe0a0', creme:'#fff4d4'};
// `ceu`: as seis faixas, de cima para baixo. `estrelas`: quantas (1 é o céu da noite). `astro`: o sol ou a lua.
const HORAS_DA_RUA = {
  noite:{ceu:['#120f22', '#16122a', '#1b1631', '#211a39', '#2a1f44', '#36254c'], estrelas:1, astro:'lua',
    longe:'#1a162d', longeLado:'#221d38', longeLuz:['#3f7f9a', '#8a3a72', '#8a6a4a', '#3f7f9a'], longeApagada:'#1f1a33',
    meio:'#221c37', meioTopo:'#2e2747', meioLuz:'#9a7a4e', meioApagada:'#28223e', trilho:'#2e2747', pilar:'#1e1932',
    deque:'#17151f', dequeLinha:'#2a2938', aco:['#151222', '#1f1b31', '#2b2540', '#3a3354', '#4a4962', '#5a5974'], vidro:'#1c1930', apagado:'#2c2742'},
  aurora:{ceu:['#23244a', '#33355f', '#4f4a7a', '#7f6390', '#c48a98', '#efb79f'], estrelas:0.4, astro:'sol-nascendo',
    longe:'#3d3a64', longeLado:'#484470', longeLuz:['#ffd0a8', '#c9a6d6', '#ffd0a8', '#9fc4e0'], longeApagada:'#39365e',
    meio:'#2f2d54', meioTopo:'#3b3862', meioLuz:'#ffcf9a', meioApagada:'#34325a', trilho:'#3b3862', pilar:'#2a284c',
    deque:'#1b1b2c', dequeLinha:'#2e2d44', aco:['#18182e', '#22223e', '#2e2e50', '#3c3b62', '#504f78', '#66658d'], vidro:'#23223f', apagado:'#323156'},
  dia:{ceu:['#4f8fd6', '#5b9ce0', '#69a9e6', '#7ab6ea', '#8fc4ee', '#a9d4f0'], estrelas:0, astro:'sol',
    longe:'#86a6cc', longeLado:'#93b2d6', longeLuz:['#d6eeff', '#c4dcf4', '#e6f4ff', '#c4dcf4'], longeApagada:'#7c9bc2',
    meio:'#6582ad', meioTopo:'#7390b9', meioLuz:'#d9eeff', meioApagada:'#5d79a3', trilho:'#4c5e7d', pilar:'#55688a',
    deque:'#2b3246', dequeLinha:'#3b4560', aco:['#1d273c', '#2a3751', '#384865', '#485a7a', '#5e7397', '#768cb0'], vidro:'#2a4669', apagado:'#3a4a68'},
  entardecer:{ceu:['#2b1d4a', '#45285c', '#713866', '#ab4c69', '#dc765f', '#f2a061'], estrelas:0.3, astro:'sol-poente',
    longe:'#3a2346', longeLado:'#462b53', longeLuz:['#ffb36b', '#ff8fa8', '#ffd08a', '#ffb36b'], longeApagada:'#35203f',
    meio:'#2c1b3b', meioTopo:'#3b254d', meioLuz:'#ffc27a', meioApagada:'#2f1d3e', trilho:'#3b254d', pilar:'#261633',
    deque:'#1c1220', dequeLinha:'#33223a', aco:['#170e20', '#22142f', '#311e40', '#422951', '#563865', '#6a4878'], vidro:'#271830', apagado:'#382242'}
};
// A tinta que os pintores recebem: o pincel e as cores da hora.
const tintaDaRua = (ctx, hora) => {
  const h = HORAS_DA_RUA[hora] ?? HORAS_DA_RUA.noite;
  return {...pincelDaRua(ctx), A:h.aco, N:NEON_DA_RUA, VIDRO:h.vidro, NA:h.apagado};
};

// O ícone de cada lugar, em 9 × 9: aparece na plaqueta da construção e no ladrilho que voa na abertura.
const ICONES_DA_RUA = {
  correio:['.........', '#########', '##.....##', '#.#...#.#', '#..#.#..#', '#...#...#', '#.......#', '#########', '.........'],
  oficina:['.###.....', '#...####.', '#########', '#.......#', '#.......#', '#.......#', '#.......#', '#########', '.........'],
  vila:['...###...', '...###...', '....#....', '.#######.', '.#.....#.', '###...###', '###...###', '.........', '.........'],
  biblioteca:['.........', '##.##..#.', '##.##.##.', '##.##.##.', '##.##.##.', '##.##.##.', '##.##.##.', '#########', '.........'],
  sotao:['.........', '#########', '#########', '.#.....#.', '.#.###.#.', '.#.....#.', '.#.....#.', '.#######.', '.........'],
  banca:['.........', '########.', '#......##', '#.####.##', '#......##', '#.####.##', '#......##', '#########', '.........'],
  torre:['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.#.....#.', '.........'],
  placa:['.######..', '.#....##.', '.#.....#.', '.#.###.#.', '.#.....#.', '.#.###.#.', '.#.....#.', '.#######.', '.........']
};
function iconeDaRua(b, arte, x, y, cor) {
  ICONES_DA_RUA[arte].forEach((linha, j) => { for (let i = 0; i < 9; i++) if (linha[i] === '#') b(x + i, y + j, 1, 1, cor); });
}

// ---- As construções do futuro ----
// Cada uma recebe a tinta da hora, o estado do vault e `on`: se a energia já chegou nela.
const ARTES_DA_RUA = {
  correio({b, A, N, VIDRO, NA}, x, ch, {total = 0, cartas = 0}, on) {
    b(x, ch - 46, 40, 46, A[3]); b(x + 36, ch - 46, 4, 46, A[2]);
    for (let y = ch - 40; y < ch - 22; y += 6) b(x, y, 36, 1, A[2]);
    b(x - 2, ch - 48, 44, 2, A[4]); b(x - 2, ch - 46, 44, 1, on ? N.magenta : NA);
    // A plataforma dos drones no teto, com um drone pousado quando há cartas.
    b(x + 8, ch - 52, 24, 4, A[2]); b(x + 8, ch - 52, 24, 1, on ? N.ciano : NA);
    b(x + 8, ch - 49, 1, 1, on ? N.ambar : NA); b(x + 31, ch - 49, 1, 1, on ? N.ambar : NA);
    if (total) { b(x + 15, ch - 55, 10, 2, A[5]); b(x + 13, ch - 56, 4, 1, A[4]); b(x + 23, ch - 56, 4, 1, A[4]); b(x + 19, ch - 53, 2, 1, on ? N.ambar : A[4]); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      b(x + 3 + i * 8, ch - 41 + r * 9, 6, 6, A[1]); b(x + 4 + i * 8, ch - 40 + r * 9, 4, 4, on && total ? ((r + i) % 3 ? N.ambar : N.ciano) : VIDRO);
    }
    // A boca de entrega, com a esteira e as cartas que esperam (a carta da semana leva o selo).
    const borda = on ? N.ciano : NA;
    b(x + 10, ch - 20, 20, 20, A[1]); b(x + 9, ch - 21, 22, 1, borda); b(x + 9, ch - 21, 1, 21, borda); b(x + 30, ch - 21, 1, 21, borda);
    b(x + 11, ch - 3, 18, 1, A[4]);
    const pilha = Math.min(total, 6);
    for (let i = 0; i < pilha; i++) {
      const ex = x + 12 + (i % 3) * 6, ey = ch - 8 - Math.floor(i / 3) * 5;
      b(ex, ey, 5, 4, on ? N.creme : A[4]); b(ex, ey + 3, 5, 1, on ? '#d9c9a6' : A[3]);
      if (cartas && i === pilha - 1) b(ex + 2, ey + 1, 2, 2, on ? N.magenta : A[3]);
    }
    b(x + 35, ch - 60, 1, 12, A[4]); b(x + 34, ch - 60, 3, 1, on ? N.vermelho : NA);
  },
  oficina({b, A, N, VIDRO, NA}, x, ch, {ativos = 0, atrasados = 0}, on) {
    b(x, ch - 44, 50, 44, A[3]); b(x + 46, ch - 44, 4, 44, A[2]);
    b(x + 4, ch - 62, 30, 18, A[3]); b(x + 30, ch - 62, 4, 18, A[2]); b(x + 3, ch - 63, 32, 1, A[4]);
    b(x + 10, ch - 74, 18, 12, A[2]); b(x + 10, ch - 75, 18, 1, A[4]);
    for (let i = 0; i < 3; i++) b(x + 8 + i * 8, ch - 58, 5, 2, on ? N.ciano : NA);
    if (atrasados) b(x + 18, ch - 76, 2, 1, on ? N.vermelho : '#4a2430');
    // O guindaste, com uma carga quando há projeto em curso.
    b(x + 40, ch - 70, 2, 26, A[4]); b(x + 26, ch - 70, 24, 2, A[4]); b(x + 47, ch - 68, 1, 8, A[5]);
    if (ativos) b(x + 45, ch - 60, 5, 4, on ? N.ambar : A[4]);
    // Uma janela por projeto: vermelha se atrasado, acesa se em curso.
    for (let i = 0; i < 5; i++) {
      const wx = x + 3 + i * 9;
      b(wx, ch - 40, 8, 12, A[1]); b(wx + 1, ch - 39, 6, 10, on ? (i < atrasados ? N.vermelho : i < ativos ? N.ambar : VIDRO) : VIDRO); b(wx + 1, ch - 34, 6, 1, A[1]);
    }
    b(x, ch - 26, 46, 1, on ? N.magenta : NA);
    b(x + 14, ch - 20, 22, 20, A[1]); for (let y = ch - 18; y < ch; y += 3) b(x + 15, y, 20, 1, A[2]);
    b(x + 14, ch - 21, 22, 1, on ? N.ambar : NA);
  },
  vila({b, A, N, VIDRO, NA}, x, ch, {pastas = 0, notas = 0}, on) {
    const luzes = Math.min(pastas || (notas ? 1 : 0), 4);
    const luz = i => on && i < luzes ? N.ambar : VIDRO;
    b(x + 19, ch - 40, 4, 30, A[2]);
    b(x, ch - 10, 42, 10, A[3]); b(x, ch - 11, 42, 1, A[4]); b(x + 18, ch - 8, 6, 8, A[1]); b(x + 18, ch - 9, 6, 1, on ? N.ciano : NA);
    // As cápsulas: uma janela acesa por área, até quatro.
    const capsula = (px, py, w, h, i) => {
      b(px + 1, py, w - 2, h, A[4]); b(px, py + 1, w, h - 2, A[4]); b(px + 1, py + h - 2, w - 2, 1, A[3]);
      b(px + 3, py + 3, 4, 3, luz(i)); b(px + w - 7, py + 3, 4, 3, luz(i + 1)); b(px + 1, py + h, w - 2, 1, on ? N.ciano2 : NA);
    };
    capsula(x, ch - 26, 18, 9, 0); capsula(x + 24, ch - 32, 18, 9, 2);
    // A estufa no alto, com uma árvore.
    b(x + 11, ch - 44, 20, 8, A[4]); b(x + 13, ch - 46, 16, 2, A[4]); b(x + 16, ch - 48, 10, 2, A[4]);
    b(x + 13, ch - 44, 16, 6, on ? '#1f3a3a' : VIDRO); b(x + 17, ch - 45, 8, 4, on ? N.verde : '#24363a'); b(x + 20, ch - 41, 2, 3, A[2]);
    b(x + 11, ch - 37, 20, 1, on ? N.ciano : NA);
  },
  biblioteca({b, A, N, VIDRO, NA}, x, ch, {recentes = 0}, on) {
    b(x, ch - 20, 46, 20, A[3]); b(x + 5, ch - 36, 36, 16, A[3]); b(x + 10, ch - 50, 26, 14, A[3]);
    b(x, ch - 21, 46, 1, A[5]); b(x + 5, ch - 37, 36, 1, A[5]); b(x + 10, ch - 51, 26, 1, A[5]);
    b(x + 15, ch - 55, 16, 4, A[4]); b(x + 18, ch - 58, 10, 3, A[4]); b(x + 22, ch - 62, 2, 4, A[5]);
    b(x + 17, ch - 54, 12, 2, on ? (recentes ? N.ambar : N.ciano2) : VIDRO);
    // As lombadas viraram barras de dados.
    const cores = [N.ciano, N.magenta, N.ambar, '#c9c5ff'];
    const barras = (bx, by, w, h) => { for (let j = 0; j < w; j += 2) { const n = h - (j * 7 % 5); b(bx + j, by + h - n, 1, n, on ? cores[(j / 2) % 4] : NA); } };
    barras(x + 3, ch - 17, 14, 13); barras(x + 29, ch - 17, 14, 13); barras(x + 8, ch - 33, 30, 11); barras(x + 13, ch - 47, 20, 10);
    b(x + 19, ch - 14, 8, 14, A[1]); b(x + 18, ch - 15, 10, 1, on ? N.ciano : NA);
  },
  sotao({b, A, N, VIDRO, NA}, x, ch, {recentes = 0}, on) {
    b(x + 3, ch - 58, 26, 58, A[2]); b(x + 25, ch - 58, 4, 58, A[1]);
    for (let i = 0; i < 12; i++) b(x + 3 + i, ch - 59 - i, 26 - 2 * i, 1, A[2]);
    b(x + 15, ch - 70, 2, 1, A[4]);
    for (let y = ch - 54; y < ch - 20; y += 6) b(x + 4, y, 21, 1, '#34405e');
    for (let k = 0; k < 4; k++) for (const wx of [x + 8, x + 19]) b(wx, ch - 52 + k * 8, 4, 3, on ? (recentes && !k ? N.ambar : N.gelo) : VIDRO);
    b(x + 3, ch - 58, 1, 58, on ? N.ciano2 : NA);
    // O cofre frio na base.
    b(x + 8, ch - 18, 16, 16, A[4]); b(x + 10, ch - 16, 12, 12, A[1]); b(x + 15, ch - 15, 2, 10, A[4]); b(x + 11, ch - 11, 10, 2, A[4]);
    b(x + 15, ch - 11, 2, 2, on ? N.gelo : A[3]); b(x + 3, ch - 2, 26, 2, on ? '#6f86a8' : A[3]);
  },
  banca({b, A, N, VIDRO, NA}, x, ch, {total = 0, hoje = 0}, on) {
    b(x + 2, ch - 22, 36, 22, A[3]); b(x + 34, ch - 22, 4, 22, A[2]);
    const capsulas = [N.magenta, N.ambar, N.ciano, '#c9c5ff', N.verde];
    for (let k = 0; k < Math.min(7, Math.max(total, 3)); k++) b(x + 3 + k * 5, ch - 16, 3, 4, on ? capsulas[k % capsulas.length] : A[2]);
    b(x, ch - 12, 40, 3, A[4]); b(x, ch - 12, 40, 1, on ? N.magenta : NA); b(x + 4, ch - 9, 32, 9, A[2]);
    // O telão das novidades.
    b(x + 5, ch - 24, 2, 2, A[4]); b(x + 33, ch - 24, 2, 2, A[4]);
    b(x, ch - 44, 40, 20, A[1]); b(x + 1, ch - 43, 38, 18, on ? '#14203a' : VIDRO);
    if (on) {
      b(x + 3, ch - 41, 18, 2, N.ambar); for (const y of [ch - 37, ch - 35, ch - 33]) b(x + 3, y, 18 + (y % 3) * 2, 1, N.ciano2);
      b(x + 25, ch - 41, 11, 7, N.magenta); b(x + 27, ch - 40, 4, 3, '#ffd0e4');
      if (hoje) b(x + 3, ch - 30, 9, 3, N.vermelho);
    }
    b(x, ch - 44, 40, 1, on ? N.ciano : NA); b(x, ch - 25, 40, 1, on ? N.ciano : NA);
  },
  torre({b, A, N, VIDRO, NA}, x, ch, {cor = 0}, on) {
    const bandeiras = [N.magenta, N.ciano, N.ambar, '#c9c5ff', N.verde];
    b(x + 3, ch - 28, 22, 28, A[3]); b(x + 21, ch - 28, 4, 28, A[2]);
    b(x + 9, ch - 78, 10, 50, A[2]); b(x + 16, ch - 78, 3, 50, A[1]);
    b(x + 5, ch - 50, 18, 2, A[4]); b(x + 6, ch - 66, 16, 2, A[4]);
    b(x + 5, ch - 48, 18, 1, on ? N.ciano : NA); b(x + 6, ch - 64, 16, 1, on ? N.ciano : NA);
    for (let k = 0; k < 6; k++) b(x + 12, ch - 76 + k * 8, 2, 3, on ? N.ambar : VIDRO);
    b(x + 19, ch - 76, 4, 1, A[5]); b(x + 18, ch - 75, 6, 1, A[5]); b(x + 20, ch - 74, 1, 2, A[4]);
    b(x + 13, ch - 90, 2, 12, A[4]); b(x + 12, ch - 92, 4, 2, on ? bandeiras[cor % bandeiras.length] : NA);
    b(x + 6, ch - 24, 3, 3, on ? N.ambar : VIDRO); b(x + 19, ch - 24, 3, 3, on ? N.ambar : VIDRO);
    b(x + 10, ch - 12, 8, 12, A[1]); b(x + 9, ch - 13, 10, 1, on ? N.ciano : NA);
  },
  placa({b, A, N, VIDRO, NA}, x, ch, _, on) {
    const borda = on ? N.ciano : NA;
    b(x + 6, ch - 22, 2, 22, A[4]); b(x, ch - 30, 14, 9, A[1]);
    b(x, ch - 30, 14, 1, borda); b(x, ch - 22, 14, 1, borda); b(x, ch - 30, 1, 9, borda); b(x + 13, ch - 30, 1, 9, borda);
    b(x + 3, ch - 26, 7, 1, on ? N.ciano : A[3]); b(x + 8, ch - 27, 1, 3, on ? N.ciano : A[3]); b(x + 9, ch - 26, 1, 1, on ? N.ciano : A[3]);
  }
};


// A plaqueta de cada construção: um quadrado de 13 × 13 num poste acima do teto, onde o lugar pousa na abertura.
function plaquetaDaRua({b, A}, cx, cy, arte, aceso, cor) {
  b(cx, cy + 7, 1, 3, A[4]);
  b(cx - 5, cy - 6, 11, 13, cor); b(cx - 6, cy - 5, 13, 11, cor);
  b(cx - 5, cy - 5, 11, 11, aceso ? '#0d1a38' : A[0]);
  if (aceso) iconeDaRua(b, arte, cx - 4, cy - 4, '#e3f9ff');
}
const alturaDaPlaqueta = c => CHAO_DA_RUA - c.alto - 9;

// Um disco de pixels, linha a linha, com a cor de cada linha.
function discoDaRua(b, cx, cy, r, cor) {
  for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); b(cx - w, cy + dy, w * 2 + 1, 1, cor(dy)); }
}
// O sol ou a lua, atrás da cidade.
function pintarAstroDaRua(b, h, largura) {
  if (h.astro === 'lua') {
    const x = Math.round(largura * 0.84);
    discoDaRua(b, x, 22, 6, () => '#fff3c4'); discoDaRua(b, x + 3, 20, 5, () => h.ceu[0]);
    b(x - 4, 21, 1, 1, '#e8d9a8'); b(x - 3, 25, 1, 1, '#e8d9a8');
  } else if (h.astro === 'sol') {
    const x = Math.round(largura * 0.16);
    discoDaRua(b, x, 24, 10, () => '#fff7d6a0'); discoDaRua(b, x, 24, 7, dy => dy > 3 ? '#ffe7a0' : '#fff3c4');
  } else {
    // O sol do horizonte, em faixas, como num letreiro: sobe na aurora e se põe no entardecer.
    const poente = h.astro === 'sol-poente', x = Math.round(largura * (poente ? 0.76 : 0.22)), y = poente ? 108 : 98, r = poente ? 28 : 20;
    const tons = poente ? ['#ffe08a', '#ffc46e', '#ff9f64', '#ff7a5c', '#ff5f7a'] : ['#fff0c8', '#ffdcb0', '#ffc6a0', '#ffad96', '#f49a9a'];
    discoDaRua(b, x, y, r, dy => {
      const faixa = Math.min(4, Math.floor((dy + r) / (2 * r + 1) * 5));
      return dy > 2 && (dy % 5 === 0 || (dy > r / 2 && dy % 5 === 3)) ? h.ceu[4] : tons[faixa];
    });
  }
}

// O fundo: o céu, o sol ou a lua, os arranha-céus ao longe, o núcleo, os prédios do meio, o monotrilho e o deque.
// `sortear` deve começar da mesma semente na versão apagada e na acesa, para as duas casarem.
function pintarFundoDaRua(ctx, aceso, {largura, cx, topo, hora, sortear}) {
  const {b, A, N, NA} = tintaDaRua(ctx, hora), h = HORAS_DA_RUA[hora] ?? HORAS_DA_RUA.noite;
  const faixas = [0, 36, 72, 108, 140, 166].map((y, i) => [y, h.ceu[i]]);
  faixas.forEach(([y, cor], i) => {
    b(0, y, largura, (faixas[i + 1]?.[0] ?? CHAO_DA_RUA) - y, cor);
    if (i) for (let px = y % 2; px < largura; px += 2) b(px, y, 1, 1, faixas[i - 1][1]);
  });
  for (let i = 0; i < Math.round(largura / 7 * h.estrelas); i++) {
    const x = sortear(0, largura - 1), y = sortear(1, h.estrelas < 1 ? 40 : 110), tom = sortear(0, 3);
    b(x, y, 1, 1, tom ? '#fff3c499' : '#c9c5ff88');
  }
  pintarAstroDaRua(b, h, largura);
  // Os arranha-céus ao longe, com janelas que só acendem quando a energia chega.
  for (let x = -6; x < largura;) {
    const w = sortear(10, 24), alto = sortear(44, 118), antena = sortear(0, 3) === 0;
    b(x, CHAO_DA_RUA - alto, w, alto, h.longe); b(x, CHAO_DA_RUA - alto, 1, alto, h.longeLado);
    if (antena) { b(x + Math.floor(w / 2), CHAO_DA_RUA - alto - 6, 1, 6, h.longeLado); b(x + Math.floor(w / 2), CHAO_DA_RUA - alto - 7, 1, 1, aceso ? N.vermelho : h.longeLado); }
    for (let wy = CHAO_DA_RUA - alto + 3; wy < CHAO_DA_RUA - 4; wy += 4) for (let wx = x + 2; wx < x + w - 1; wx += 3) {
      if (sortear(0, 6) < 2) b(wx, wy, 1, 2, aceso ? h.longeLuz[(wx + wy) % 4] : h.longeApagada);
    }
    x += w + sortear(0, 4);
  }
  // O núcleo: a torre do EON, alargando até o chão, com o conduto de luz no meio.
  for (let y = topo; y < CHAO_DA_RUA; y++) {
    const meia = 6 + Math.floor((y - topo) * 16 / (CHAO_DA_RUA - topo));
    b(cx - meia, y, meia * 2, 1, A[1]); b(cx - meia, y, 1, 1, A[3]); b(cx + meia - 1, y, 1, 1, A[0]);
    if ((y - topo) % 10 === 4) { b(cx - meia + 1, y, meia * 2 - 2, 1, A[2]); b(cx - meia + 2, y - 1, 1, 1, aceso ? N.ambar : NA); b(cx + meia - 3, y - 1, 1, 1, aceso ? N.ambar : NA); }
  }
  b(cx - 1, topo, 2, CHAO_DA_RUA - topo, aceso ? N.ciano2 : NA);
  b(cx - 11, topo - 2, 22, 2, A[4]); b(cx - 7, topo - 4, 14, 2, A[5]); b(cx - 3, topo - 6, 6, 2, aceso ? '#e3f9ff' : A[3]);
  // Os prédios do meio.
  for (let x = -8; x < largura;) {
    const w = sortear(12, 28), alto = sortear(18, 62);
    b(x, CHAO_DA_RUA - alto, w, alto, h.meio); b(x, CHAO_DA_RUA - alto, w, 1, h.meioTopo);
    for (let wy = CHAO_DA_RUA - alto + 3; wy < CHAO_DA_RUA - 3; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) if (!sortear(0, 3)) b(wx, wy, 2, 2, aceso ? h.meioLuz : h.meioApagada);
    x += w + sortear(2, 10);
  }
  // O monotrilho, com os pilares.
  b(0, CHAO_DA_RUA - 36, largura, 2, h.trilho); b(0, CHAO_DA_RUA - 34, largura, 1, aceso ? '#2b9fc488' : h.pilar);
  for (let px = 12; px < largura; px += 44) b(px, CHAO_DA_RUA - 34, 2, 34, h.pilar);
  // O deque da rua.
  b(0, CHAO_DA_RUA, largura, ALTURA_DA_RUA - CHAO_DA_RUA, h.deque); b(0, CHAO_DA_RUA, largura, 2, A[4]); b(0, CHAO_DA_RUA + 2, largura, 1, aceso ? N.ciano2 : h.dequeLinha);
  for (let x = 4; x < largura; x += 8) b(x, CHAO_DA_RUA + 3, 1, 4, h.dequeLinha);
  b(0, CHAO_DA_RUA + 7, largura, 1, h.dequeLinha);
  for (let x = 6; x < largura; x += 16) b(x, CHAO_DA_RUA + 11, 3, 1, aceso ? '#5ff4ff66' : h.dequeLinha);
}

// As construções e as plaquetas; a das construções com atraso fica vermelha.
function pintarConstrucoesDaRua(ctx, aceso, {posicoes, construcoes, hora, emAlerta = []}) {
  const tinta = tintaDaRua(ctx, hora);
  construcoes.forEach((c, i) => {
    ARTES_DA_RUA[c.arte](tinta, posicoes[i], CHAO_DA_RUA, c.estado ?? {}, aceso);
    plaquetaDaRua(tinta, posicoes[i] + Math.floor(c.largura / 2), alturaDaPlaqueta(c), c.arte, aceso,
      aceso ? (emAlerta.includes(c.id) ? NEON_DA_RUA.vermelho : NEON_DA_RUA.ambar) : tinta.A[2]);
  });
}

// A cidade parada, inteira: o fundo e as construções.
function pintarRua(ctx, {largura, posicoes, construcoes, hora = 'noite', aceso = true, emAlerta = [], sortear}) {
  pintarFundoDaRua(ctx, aceso, {largura, ...nucleoDaRua(largura), hora, sortear});
  pintarConstrucoesDaRua(ctx, aceso, {posicoes, construcoes, hora, emAlerta});
}

// ---- A abertura do dia ----
// A cidade dorme; a energia corre pelo deque a partir do núcleo; o núcleo carrega; um clarão; a cidade acende em
// onda; os lugares saem do farol, giram em volta dele e voam, do meio para as pontas, até a plaqueta da sua
// construção, que acende piscando como néon. Os tempos, em milissegundos:
const TEMPOS_DA_ABERTURA = {escuro:400, energia:500, energiaDura:800, carga:1300, flash:2100, cidadeDura:1000, coluna:520,
  icones:2500, cadaIcone:70, entra:450, lanca:3700, cadaVoo:150, voo:520};
const GIRO_DA_ABERTURA = 2 * Math.PI / 5200;
const suaveNaRua = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const curvaNaRua = (a, b, c, u) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * b + u * u * c;

// O núcleo fica no meio; o farol, no topo dele; o anel dos lugares, em volta do farol.
function nucleoDaRua(largura) {
  const cx = Math.round(largura / 2), topo = 58;
  return {cx, topo, fy:topo - 13, rx:Math.min(70, cx - 14), ry:9};
}

// Os voos da abertura: um lugar por construção, do meio para as pontas. Devolve os voos e quando a abertura acaba.
function voosDaAbertura(construcoes, posicoes, cx) {
  const T = TEMPOS_DA_ABERTURA;
  const voos = construcoes.map((c, i) => ({id:c.id, arte:c.arte, i, sx:posicoes[i] + Math.floor(c.largura / 2), sy:alturaDaPlaqueta(c)}))
    .sort((a, b) => Math.abs(a.sx - cx) - Math.abs(b.sx - cx) || a.i - b.i)
    .map((v, ordem) => ({...v, ordem, sai:T.lanca + ordem * T.cadaVoo, pousa:T.lanca + ordem * T.cadaVoo + T.voo}));
  return {voos, fim:Math.max(...voos.map(v => v.pousa)) + 300};
}

function noAnelDaRua(cena, v, t) {
  const a = (t - TEMPOS_DA_ABERTURA.icones) * GIRO_DA_ABERTURA + (v.i / cena.voos.length) * 2 * Math.PI + Math.PI / 2;
  return {x:cena.cx + Math.cos(a) * cena.rx, y:cena.fy + Math.sin(a) * cena.ry, atras:Math.sin(a) < 0};
}
// Onde está o lugar no instante t: saindo do farol, em órbita ou em voo; null antes de nascer e depois de pousar.
function lugarNaAbertura(cena, v, t) {
  const T = TEMPOS_DA_ABERTURA, nasce = T.icones + v.i * T.cadaIcone;
  if (t < nasce || t >= v.pousa) return null;
  if (t < v.sai) {
    const orbita = noAnelDaRua(cena, v, t), u = suaveNaRua((t - nasce) / T.entra);
    if (u >= 1) return orbita;
    return {x:cena.cx + (orbita.x - cena.cx) * u, y:cena.fy + (orbita.y - cena.fy) * u - Math.sin(u * Math.PI) * 14, atras:false};
  }
  const de = noAnelDaRua(cena, v, v.sai), u = suaveNaRua((t - v.sai) / T.voo);
  return {x:curvaNaRua(de.x, (de.x + v.sx) / 2, v.sx, u), y:curvaNaRua(de.y, Math.min(de.y, v.sy) - 34, v.sy, u), atras:false, voando:true};
}

// O farol: um cristal em losango, apagado até o conduto chegar ao topo; aceso, pulsa e solta faíscas.
function pintarFarolDaRua(b, cena, t, alerta) {
  const T = TEMPOS_DA_ABERTURA, N = NEON_DA_RUA, A = HORAS_DA_RUA[cena.hora].aco, {cx, fy} = cena;
  const carregado = t >= T.flash, cheio = t >= T.carga ? Math.min(1, (t - T.carga) / (T.flash - T.carga)) : 0;
  const pulso = carregado ? (Math.floor(t / 180) % 6 === 0 ? 2 : 1) : 0;
  const nucleo = alerta && Math.floor(t / 400) % 2 ? N.vermelho : N.ciano;
  for (let dy = -6; dy <= 6; dy++) {
    const meia = 4 - Math.floor(Math.abs(dy) * 4 / 7);
    for (let dx = -meia; dx <= meia; dx++) {
      const borda = Math.abs(dx) === meia, centro = Math.abs(dx) + Math.abs(dy) <= 2;
      let cor = borda ? A[4] : A[3];
      if (!carregado && 6 - dy <= cheio * 13) cor = borda ? N.ciano2 : '#3a97de';
      if (carregado) cor = centro ? '#ffffff' : borda ? (dx < 0 ? '#e3f9ff' : N.ciano2) : (dx < 0 ? '#86d6ff' : nucleo);
      b(cx + dx, fy + dy, 1, 1, cor);
    }
  }
  if (!carregado) return;
  for (let k = 1; k < 16; k += 2) {
    const a = k / 16 * 2 * Math.PI, r = 8 + pulso;
    b(Math.round(cx + Math.cos(a) * r), Math.round(fy + Math.sin(a) * r), 1, 1, pulso > 1 ? '#e3f9ff' : '#5ff4ff66');
  }
  for (let k = 0; k < 3; k++) {
    const fase = ((t / 1300) + k / 3) % 1, x = cx + Math.round(Math.sin(k * 2.1 + t / 500) * 3);
    b(x, Math.round(fy - 9 - fase * 22), 1, 1, fase < 0.6 ? '#e3f9ff' : '#5ff4ff88');
  }
}
function ladrilhoDaRua(b, x, y, arte, atras, cor) {
  x = Math.round(x); y = Math.round(y);
  b(x - 5, y - 6, 11, 13, cor); b(x - 6, y - 5, 13, 11, cor);
  b(x - 5, y - 5, 11, 11, atras ? '#0a1430' : '#0d1a38');
  iconeDaRua(b, arte, x - 4, y - 4, atras ? '#86d6ff' : '#e3f9ff');
}
function linhaPontilhadaDaRua(b, x0, y0, x1, y1, avanco, cor, pulso) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const forte = Math.abs(i - (avanco % 1) * n) < 3;
    if (!forte && i % 2) continue;
    b(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, forte ? pulso : cor);
  }
}

// Um quadro da cidade no instante t (em ms desde o começo da abertura; depois de `cena.fim` ela está acesa e viva).
// `cena`: {largura, posicoes, construcoes, hora, tempo, emAlerta, diaLimpo, show (quando começa o show de fogos), voos, fim, camadas:{fundoApagado, fundoAceso,
// construcoesApagadas, construcoesAcesas}} e o núcleo (nucleoDaRua). `destaque`: o lugar para onde o farol aponta;
// `alerta`: se ele aponta um atraso (o farol e o feixe ficam vermelhos); `avanco`: o pulso que corre pelo feixe.
function pintarQuadroDaRua(ctx, cena, t, {destaque = null, alerta = false, avanco = 0} = {}) {
  const T = TEMPOS_DA_ABERTURA, N = NEON_DA_RUA, h = HORAS_DA_RUA[cena.hora], A = h.aco;
  const {largura, cx, fy, topo, voos, fim, camadas, construcoes, posicoes} = cena;
  const {b} = pincelDaRua(ctx), aberta = t >= fim, metade = largura / 2 + 4;
  ctx.save();
  ctx.fillStyle = h.ceu[0]; ctx.fillRect(0, 0, largura, ALTURA_DA_RUA);
  // O tranco do clarão.
  if (t >= T.flash && t < T.flash + 180) ctx.translate(Math.floor(t / 30) % 2 ? 1 : -1, Math.floor(t / 45) % 2 ? 1 : 0);
  ctx.drawImage(camadas.fundoApagado, 0, 0);
  // A energia corre pelo deque, do núcleo para as pontas.
  if (t >= T.energia) {
    const r = Math.round(suaveNaRua((t - T.energia) / T.energiaDura) * metade);
    ctx.drawImage(camadas.fundoAceso, cx - r, CHAO_DA_RUA, r * 2, ALTURA_DA_RUA - CHAO_DA_RUA, cx - r, CHAO_DA_RUA, r * 2, ALTURA_DA_RUA - CHAO_DA_RUA);
    if (t < T.energia + T.energiaDura) for (const x of [cx - r, cx + r]) { b(x - 1, CHAO_DA_RUA + 1, 3, 3, '#e3f9ff'); b(x - 3, CHAO_DA_RUA + 2, 7, 1, N.ciano); }
  }
  // Depois do clarão, a cidade acende em onda a partir do núcleo.
  if (t >= T.flash) {
    const r = Math.round(suaveNaRua((t - T.flash) / T.cidadeDura) * metade);
    ctx.drawImage(camadas.fundoAceso, cx - r, 0, r * 2, CHAO_DA_RUA, cx - r, 0, r * 2, CHAO_DA_RUA);
  }
  // O núcleo carrega: a luz sobe pelo conduto.
  if (t >= T.carga && t < T.flash + 200) {
    const u = Math.min(1, (t - T.carga) / (T.flash - T.carga)), y = Math.round(CHAO_DA_RUA - u * (CHAO_DA_RUA - topo + 6));
    b(cx - 1, y, 2, CHAO_DA_RUA - y, '#e3f9ff'); b(cx - 2, y, 1, CHAO_DA_RUA - y, '#5ff4ff88'); b(cx + 1, y, 1, CHAO_DA_RUA - y, '#5ff4ff88');
    b(cx - 2, y - 1, 4, 2, '#ffffff');
  }
  // O trem do monotrilho, a cada 9 segundos, e os carros voadores, quando a cidade já tem energia.
  if (aberta && ((t - fim) % 9000) < 2600) {
    const x = Math.round(-46 + ((t - fim) % 9000) / 2600 * (largura + 92));
    b(x, CHAO_DA_RUA - 41, 42, 5, A[5]); b(x + 40, CHAO_DA_RUA - 40, 3, 4, A[4]); b(x, CHAO_DA_RUA - 37, 42, 1, A[3]);
    for (let k = 0; k < 6; k++) b(x + 3 + k * 6, CHAO_DA_RUA - 40, 3, 2, N.ambar);
    b(x + 42, CHAO_DA_RUA - 39, 1, 1, N.creme);
  }
  if (t >= T.flash + 300) {
    [{y:28, v:0.028, n:3}, {y:44, v:-0.04, n:4}, {y:62, v:0.022, n:3}, {y:118, v:-0.03, n:3}].forEach((f, j) => {
      for (let k = 0; k < f.n; k++) {
        if (t < T.flash + 300 + (j * f.n + k) * 260) continue;
        const volta = largura + 40, base = (k * volta / f.n + j * 57 + (t - T.flash) * f.v) % volta;
        const x = Math.round((base + volta) % volta) - 20, frente = f.v > 0;
        b(x, f.y, 4, 1, A[5]); b(x + 1, f.y - 1, 2, 1, A[4]);
        b(frente ? x + 4 : x - 1, f.y, 1, 1, N.creme); b(frente ? x - 1 : x + 4, f.y, 1, 1, N.vermelho);
      }
    });
  }
  pintarCeuDoTempo(b, cena, t);
  // As construções: cada uma acende quando o seu lugar pousa, piscando como néon.
  ctx.drawImage(camadas.construcoesApagadas, 0, 0);
  for (const v of voos) {
    const d = t - v.pousa;
    if (d < 0 || (d < 200 && Math.floor(d / 50) % 2)) continue;
    const c = construcoes[v.i], x0 = posicoes[v.i] - 7, alto = CHAO_DA_RUA - c.alto - 17;
    ctx.drawImage(camadas.construcoesAcesas, x0, alto, c.largura + 14, CHAO_DA_RUA - alto + 1, x0, alto, c.largura + 14, CHAO_DA_RUA - alto + 1);
  }
  // A coluna de luz do clarão, do farol até o alto do céu.
  if (t >= T.flash && t < T.flash + T.coluna) {
    const u = (t - T.flash) / T.coluna, meia = Math.max(0, Math.round(5 * (1 - u)));
    b(cx - meia - 2, 0, meia * 2 + 4, fy, '#5ff4ff44');
    b(cx - meia, 0, meia * 2, fy, u < 0.5 ? '#ffffff' : '#e3f9ff');
  }
  // O anel e os lugares: atrás do farol, o farol, na frente. O anel some em pedaços quando o último lugar parte.
  const ultima = Math.max(...voos.map(v => v.sai)), some = (t - ultima) / 300;
  const anel = frente => {
    if (t < T.icones || some >= 1) return;
    for (let a = 0; a < 140; a++) {
      if (a % 4 || (some > 0 && (a * 37 % 100) / 100 < some)) continue;
      const ang = a / 140 * 2 * Math.PI + (t - T.icones) * GIRO_DA_ABERTURA;
      if ((Math.sin(ang) > 0) !== frente) continue;
      b(Math.round(cx + cena.rx * Math.cos(ang)), Math.round(fy + cena.ry * Math.sin(ang)), 1, 1, frente ? N.ciano : '#2b6f9a');
    }
  };
  const lugares = voos.map(v => [v, lugarNaAbertura(cena, v, t)]).filter(l => l[1]);
  anel(false);
  for (const [v, onde] of lugares) if (onde.atras) ladrilhoDaRua(b, onde.x, onde.y, v.arte, true, '#2b6f9a');
  pintarFarolDaRua(b, cena, t, alerta);
  anel(true);
  for (const [v, onde] of lugares) if (onde.voando) for (let k = 1; k <= 4; k++) {
    const antes = lugarNaAbertura(cena, v, t - k * 28);
    if (antes?.voando) b(Math.round(antes.x), Math.round(antes.y), 1, 1, k < 3 ? '#86d6ff' : '#3a97de');
  }
  for (const [v, onde] of lugares) if (!onde.atras) ladrilhoDaRua(b, onde.x, onde.y, v.arte, false, cena.emAlerta?.includes(v.id) ? N.vermelho : N.ciano);
  // O feixe do farol até a construção em destaque.
  const i = aberta && destaque ? construcoes.findIndex(c => c.id === destaque) : -1;
  if (i >= 0) {
    const cxDela = posicoes[i] + Math.floor(construcoes[i].largura / 2), y = CHAO_DA_RUA - construcoes[i].alto - 16;
    linhaPontilhadaDaRua(b, cx, fy + 7, cxDela, y, avanco, alerta ? '#ff4d5e99' : '#5ff4ff99', alerta ? '#ffd0d4' : '#ffffff');
    if (alerta && Math.floor(t / 400) % 2) b(cxDela - 7, y, 15, 1, N.vermelho);
  }
  // As faíscas de cada pouso e o anel de choque do clarão.
  for (const v of voos) {
    const d = t - v.pousa;
    if (d < 0 || d >= 360) continue;
    const raio = 6 + d / 360 * 12;
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + 0.3; b(Math.round(v.sx + Math.cos(a) * raio), Math.round(v.sy + Math.sin(a) * raio * 0.8), 1, 1, k % 2 ? N.creme : N.ambar); }
  }
  if (t >= T.flash && t < T.flash + 700) {
    const r = (t - T.flash) / 5;
    for (let k = 0; k < 64; k++) if ((k + Math.floor(t / 40)) % 3) {
      const a = k / 64 * 2 * Math.PI, y = Math.round(fy + Math.sin(a) * r * 0.45);
      if (y >= 0) b(Math.round(cx + Math.cos(a) * r), y, 1, 1, r > 90 ? '#2b6f9a' : '#86d6ff');
    }
  }
  pintarFogosDaRua(b, cena, t);
  pintarTempoNaFrente(b, cena, t);
  ctx.restore();
  // Os véus: a cidade sai do escuro, fica meio apagada até o clarão, e o clarão ofusca.
  const veu = t < T.escuro ? 1 - Math.floor(t / T.escuro * 3) / 3 : t < T.flash ? 0.35 : 0;
  if (veu) b(0, 0, largura, ALTURA_DA_RUA, 'rgba(8,6,18,' + veu.toFixed(2) + ')');
  if (t >= T.flash && t < T.flash + 70) b(0, 0, largura, ALTURA_DA_RUA, 'rgba(240,252,255,.85)');
  else if (t >= T.flash + 70 && t < T.flash + 170) b(0, 0, largura, ALTURA_DA_RUA, 'rgba(95,244,255,.25)');
}

// ---- O tempo da previsão ----
// `cena.tempo` é o desenho do dia (ceu.js: limpo, parcial, nublado, nevoa, garoa, chuva, neve, trovoada); sem ele,
// o céu fica limpo. Tudo sai do instante t, então o quadro parado (sem animação) também mostra o tempo.
const acasoDaRua = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const CHUVOSOS_DA_RUA = ['garoa', 'chuva', 'trovoada'];
// Quantas nuvens e de que peso, por tempo.
const NUVENS_DO_TEMPO = {parcial:[3, 'clara'], nublado:[6, 'carregada'], nevoa:[2, 'carregada'], garoa:[5, 'carregada'], chuva:[6, 'carregada'], neve:[5, 'clara'], trovoada:[7, 'escura']};
const CORES_DAS_NUVENS = {
  clara:{dia:['#f4f2f8', '#d6d8e6'], noite:['#3c3858', '#2c2944'], tarde:['#f2c6b8', '#c98f98']},
  carregada:{dia:['#c3c8d6', '#9ea4b8'], noite:['#2f2c46', '#24213a'], tarde:['#8f6e86', '#6c5370']},
  escura:{dia:['#8a90a4', '#6c7286'], noite:['#24213a', '#1a1830'], tarde:['#5e4a66', '#47374f']}
};
const ENCOBERTO_DA_RUA = {dia:['rgba(132,142,164,.42)', 'rgba(96,104,126,.55)'], noite:['rgba(22,20,36,.3)', 'rgba(16,14,28,.42)'],
  tarde:['rgba(84,62,92,.3)', 'rgba(58,42,68,.42)']};
function nuvemDaRua(b, x, y, w, [cor, sombra]) {
  b(x + 5, y, w - 12, 2, cor); b(x + 2, y + 2, w - 5, 2, cor); b(x, y + 4, w, 3, cor); b(x + 1, y + 7, w - 2, 1, sombra);
}
// Um raio a cada 6 a 10 segundos, só à noite e na tempestade: dois lampejos curtos. Devolve o lampejo ou null.
function raioDaRua(cena, t) {
  if (cena.tempo !== 'trovoada' || cena.hora !== 'noite' || t < 0) return null;
  const k = Math.floor(t / 8000), comeco = k * 8000 + acasoDaRua(k + 0.5) * 4000, d = t - comeco;
  return (d >= 0 && d < 90) || (d >= 170 && d < 230) ? {k, forte:d < 90} : null;
}
// Atrás das construções: as nuvens que passam devagar e o risco do raio.
function pintarCeuDoTempo(b, cena, t) {
  const nuvens = NUVENS_DO_TEMPO[cena.tempo];
  if (!nuvens) return;
  const luz = cena.hora === 'dia' ? 'dia' : cena.hora === 'noite' ? 'noite' : 'tarde';
  const [quantas, peso] = nuvens, cores = CORES_DAS_NUVENS[peso][luz];
  // Com o tempo carregado o céu fica encoberto: o sol some e a cidade ao longe esmaece.
  if (peso !== 'clara') b(0, 0, cena.largura, CHAO_DA_RUA, ENCOBERTO_DA_RUA[luz][peso === 'escura' ? 1 : 0]);
  const volta = cena.largura + 80;
  for (let k = 0; k < quantas; k++) {
    const w = 22 + Math.floor(acasoDaRua(k + 1) * 26), y = 4 + Math.floor(acasoDaRua(k + 7) * 30);
    const x = Math.round((acasoDaRua(k + 3) * volta + t * (0.002 + acasoDaRua(k + 5) * 0.002)) % volta) - 40;
    nuvemDaRua(b, x, y, w, cores);
  }
  const raio = raioDaRua(cena, t);
  if (!raio) return;
  // O risco desce em zigue-zague de uma nuvem até a cidade ao longe.
  let x = Math.round(cena.largura * (0.1 + acasoDaRua(raio.k + 2) * 0.8)), y = 8;
  for (let passo = 0; y < 96; passo++) {
    const desvio = Math.round((acasoDaRua(raio.k * 31 + passo) - 0.5) * 6), comprimento = 5 + Math.floor(acasoDaRua(raio.k * 17 + passo) * 5);
    for (let i = 0; i < comprimento; i++) {
      const px = x + Math.round(desvio * i / comprimento);
      b(px - 1, y + i, 3, 1, '#9fc4ff55'); b(px, y + i, 1, 1, raio.forte ? '#ffffff' : '#dce8ff');
    }
    x += desvio; y += comprimento;
  }
}
// Na frente: a chuva (leve, para não tapar a cidade), a neve, a névoa e o clarão do raio.
function pintarTempoNaFrente(b, cena, t) {
  const {largura, tempo, hora} = cena;
  if (CHUVOSOS_DA_RUA.includes(tempo)) {
    const forca = {garoa:0.06, chuva:0.11, trovoada:0.14}[tempo], comprimento = tempo === 'garoa' ? 2 : 3;
    const cor = hora === 'dia' ? '#f4f8ff8c' : '#a9bde870', fundo = CHAO_DA_RUA + 2, queda = fundo + 12;
    for (let k = 0; k < Math.round(largura * forca); k++) {
      const v = 0.09 + acasoDaRua(k + 11) * 0.05;
      const y = (acasoDaRua(k + 13) * queda + t * v) % queda - 10;
      const x = Math.round((acasoDaRua(k + 17) * (largura + 40) - y * 0.2 + largura + 40) % (largura + 40)) - 20;
      if (y >= 0 && y + comprimento <= fundo) b(x, Math.round(y), 1, comprimento, cor);
      else if (y < fundo + 3 && tempo !== 'garoa') { b(x - 1, fundo - 1, 1, 1, cor); b(x + 1, fundo - 1, 1, 1, cor); }
    }
  } else if (tempo === 'neve') {
    for (let k = 0; k < Math.round(largura * 0.1); k++) {
      const v = 0.012 + acasoDaRua(k + 11) * 0.012, queda = CHAO_DA_RUA + 6;
      const y = (acasoDaRua(k + 13) * queda + t * v) % queda;
      const x = Math.round(acasoDaRua(k + 17) * largura + Math.sin(t / 900 + k) * 2);
      b(x, Math.round(y), 1, 1, '#ffffffcc');
    }
  } else if (tempo === 'nevoa') {
    for (const [y, v] of [[130, 0.004], [156, -0.003], [178, 0.005]]) {
      const desvio = Math.round(t * v) % 32;
      for (let x = -32 + desvio; x < largura; x += 32) b(x, y, 22, 3, hora === 'dia' ? '#f2f0f61f' : '#cfc9e01a');
    }
  }
  if (raioDaRua(cena, t)?.forte) b(0, 0, largura, ALTURA_DA_RUA, 'rgba(226,236,255,.22)');
}

// ---- Os fogos do farol ----
// Cada foguete sai do farol, sobe até um ponto do céu deixando rastro e estoura num anel de faíscas que cai e se
// apaga, com um segundo anel de outra cor por dentro. O show tem 12 foguetes: oito em sequência e o final, quatro
// quase juntos. À noite, com o dia limpo, sobem de 1 a 3 a cada 14 segundos.
const FOGOS_DA_RUA = {subida:720, estouro:1250, show:12, intervalo:380, ciclo:14000};
const CORES_DOS_FOGOS = ['#5ff4ff', '#ff5fa8', '#f2c37f', '#7fe0a0', '#fff4d4', '#c9c5ff', '#ff8a5c'];
function fogueteDaRua(cena, sai, k) {
  return {sai, k, x1:Math.round(cena.cx + (acasoDaRua(k * 3.1 + 1) - 0.5) * Math.min(cena.largura * 0.8, 320)),
    y1:24 + Math.round(acasoDaRua(k * 5.3 + 2) * 32), cor:CORES_DOS_FOGOS[Math.floor(acasoDaRua(k * 7.7 + 3) * CORES_DOS_FOGOS.length)],
    dentro:CORES_DOS_FOGOS[Math.floor(acasoDaRua(k * 4.1 + 6) * CORES_DOS_FOGOS.length)], n:20 + Math.floor(acasoDaRua(k * 2.9 + 4) * 12)};
}
// Os foguetes vivos no instante t (subindo ou estourando).
function foguetesDaRua(cena, t) {
  const F = FOGOS_DA_RUA, vida = F.subida + F.estouro, lista = [];
  if (Number.isFinite(cena.show)) for (let k = 0; k < F.show; k++) {
    const sai = cena.show + (k < 8 ? k * F.intervalo : 8 * F.intervalo + (k - 8) * 110) + acasoDaRua(k + 0.3) * 160;
    if (t >= sai && t < sai + vida) lista.push(fogueteDaRua(cena, sai, k));
  }
  if (cena.diaLimpo && cena.hora === 'noite' && t >= cena.fim) {
    const agora = Math.floor((t - cena.fim) / F.ciclo);
    for (const ciclo of [agora - 1, agora]) {
      if (ciclo < 0) continue;
      const quantos = 1 + Math.floor(acasoDaRua(ciclo + 0.7) * 3);
      for (let j = 0; j < quantos; j++) {
        const sai = cena.fim + ciclo * F.ciclo + 2000 + j * 600 + acasoDaRua(ciclo * 13 + j) * 400;
        if (t >= sai && t < sai + vida) lista.push(fogueteDaRua(cena, sai, 100 + ciclo * 7 + j));
      }
    }
  }
  return lista;
}
function pintarFogosDaRua(b, cena, t) {
  const F = FOGOS_DA_RUA, x0 = cena.cx, y0 = cena.fy - 8;
  const ponto = (x, y, cor) => { if (y >= 0) b(Math.round(x), Math.round(y), 1, 1, cor); };
  for (const f of foguetesDaRua(cena, t)) {
    const d = t - f.sai;
    if (d < F.subida) {
      // A subida: a cabeça clara e um rastro que esmaece; o farol pisca na saída.
      if (d < 80) b(x0 - 2, y0 - 1, 5, 3, '#ffffff');
      const onde = dd => { const u = 1 - (1 - Math.max(0, dd) / F.subida) ** 2; return [x0 + (f.x1 - x0) * u, y0 + (f.y1 - y0) * u]; };
      for (let i = 4; i >= 1; i--) { const [x, y] = onde(d - i * 30); ponto(x, y, f.cor + ['', 'cc', '99', '66', '33'][i]); }
      const [x, y] = onde(d);
      ponto(x, y, '#ffffff');
      continue;
    }
    // O estouro: as faíscas abrem rápido, caem com o peso e cintilam antes de apagar.
    const e = (d - F.subida) / F.estouro;
    if (e < 0.08) {
      // O clarão do estouro: uma cruz branca com um halo da cor.
      b(f.x1 - 3, f.y1 - 3, 7, 7, f.cor + '44'); b(f.x1 - 2, f.y1, 5, 1, '#ffffff'); b(f.x1, f.y1 - 2, 1, 5, '#ffffff');
    }
    const abre = 1 - (1 - e) ** 3, alcance = (12 + f.n * 0.8) * abre, queda = e * e * 14;
    const alfa = Math.max(24, Math.round((1 - e * e) * 255)).toString(16).padStart(2, '0');
    for (let p = 0; p < f.n; p++) {
      if (e > 0.6 && (p + Math.floor(t / 90)) % 3 === 0) continue;
      const a = p / f.n * 2 * Math.PI + f.k, cx = Math.cos(a), cy = Math.sin(a) * 0.9;
      const cor = (e < 0.12 ? '#ffffff' : f.cor) + alfa;
      ponto(f.x1 + cx * alcance, f.y1 + cy * alcance + queda, cor);
      // No começo cada faísca é um risco, que encolhe até virar ponto.
      if (e < 0.45) { ponto(f.x1 + cx * (alcance - 1.5), f.y1 + cy * (alcance - 1.5) + queda, cor); ponto(f.x1 + cx * (alcance - 3), f.y1 + cy * (alcance - 3) + queda, f.cor + '77'); }
      if (p % 2 === 0 && e < 0.7) ponto(f.x1 + cx * alcance * 0.55, f.y1 + cy * alcance * 0.55 + queda * 0.8, f.dentro + alfa);
    }
  }
}
