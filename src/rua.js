// A rua do Início é a cidade do EON: cada lugar do vault é uma construção de uma cidade do futuro, vista de lado,
// numa rua de 212 unidades de altura. A estação de drones é a Entrada, a fábrica são os Projetos, as cápsulas
// são as Areas, o arquivo de dados os Resources, o cofre frio o Archive e o quiosque as Novidades; cada lugar
// próprio no menu ganha uma antena, e a placa no fim leva às Notas. No meio, atrás da rua, fica o núcleo: a torre
// do EON, com um farol no topo, que acende a cidade na abertura do dia e depois aponta o que precisa de você.
// As construções mostram o estado do vault: cartas na esteira, janelas acesas na fábrica, o telão do quiosque.
// O céu e as cores seguem a hora (aurora, dia, entardecer e noite) e o tempo da previsão: nuvens, garoa, chuva,
// neve, névoa e, à noite, os raios da tempestade. O atraso não vira chuva: o farol fica vermelho e aponta onde ele está.
// No dia limpo (todas as tarefas de hoje feitas) o farol solta fogos: um show quando o dia fecha e, à noite, de tempos
// em tempos, enquanto o dia seguir limpo.
// Aqui ficam as regras puras: o estado de cada construção, onde ela fica, como se pinta e cada quadro da abertura.
//
// Duas grades: as medidas da rua (posições, alturas, portas, o pinguim) são em unidades da rua, e a tela mostra cada
// unidade com a escala inteira de sempre. A arte é pintada numa grade FINO_DA_RUA vezes mais fina: cada unidade tem
// 2 × 2 pixels da arte, então o pixel fica com metade do tamanho e a cena continua do mesmo tamanho na tela.

const ALTURA_DA_RUA = 212;
const CHAO_DA_RUA = 194;
const LARGURA_MINIMA_DA_RUA = 380;
const FINO_DA_RUA = 2;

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

// O pincel: retângulos de pixels inteiros na grade da arte (FINO_DA_RUA pixels por unidade da rua).
function pincelDaRua(ctx) {
  const b = (x, y, w, h, cor) => { if (w > 0 && h > 0) { ctx.fillStyle = cor; ctx.fillRect(Math.round(x), Math.round(y), w, h); } };
  return {b};
}
// De unidades da rua para pixels da arte.
const fina = v => Math.round(v * FINO_DA_RUA);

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

// O ícone de cada lugar, em traço de 1 pixel da arte: aparece na plaqueta da construção e no ladrilho que voa na abertura.
const ICONES_DA_RUA = {
  correio:['##################', '##..............##', '#.#............#.#', '#..#..........#..#', '#...#........#...#', '#....#......#....#',
    '#.....#....#.....#', '#......#..#......#', '#.......##.......#', '#................#', '#................#', '#................#',
    '#................#', '##################'],
  oficina:['.######...........', '#......#..........', '#.......########..', '#...............#.', '##################', '#................#',
    '#................#', '#................#', '#................#', '#................#', '#................#', '#................#', '##################'],
  vila:['......#####......', '......#...#......', '......#####......', '........#........', '........#........', '..#############..',
    '..#.....#.....#..', '..#.....#.....#..', '#####.#####.#####', '#...#.#...#.#...#', '#...#.#...#.#...#', '#####.#####.#####'],
  biblioteca:['###..............', '#.#..###.........', '#.#..#.#..###....', '#.#..#.#..#.#.###', '###..#.#..#.#.#.#', '#.#..###..#.#.#.#',
    '#.#..#.#..###.#.#', '#.#..#.#..#.#.#.#', '#.#..#.#..#.#.###', '#.#..#.#..#.#.#.#', '#.#..#.#..#.#.#.#', '#################'],
  sotao:['#################', '#...............#', '#################', '.#.............#.', '.#....#####....#.', '.#....#...#....#.',
    '.#....#####....#.', '.#.............#.', '.#.............#.', '.#.............#.', '.###############.'],
  banca:['##############..', '#............###', '#.####.#####.#.#', '#.#..#.......#.#', '#.####.#####.#.#', '#............#.#',
    '#.##########.#.#', '#............#.#', '#.##########.#.#', '#............#.#', '################'],
  torre:['........#........', '..#....###....#..', '.#..#...#...#..#.', '.#.#....#....#.#.', '.#.#...###...#.#.', '.#..#..#.#..#..#.',
    '..#....#.#....#..', '......#...#......', '......#####......', '.....#.....#.....', '.....#.....#.....', '....#.#####.#....',
    '....#.......#....', '...#.........#...', '...#.........#...'],
  placa:['##########...', '#........##..', '#........#.#.', '#........####', '#...........#', '#.########..#',
    '#...........#', '#.########..#', '#...........#', '#.######....#', '#...........#', '#############']
};
function iconeDaRua(b, arte, x, y, cor) {
  ICONES_DA_RUA[arte].forEach((linha, j) => { for (let i = 0; i < linha.length; i++) if (linha[i] === '#') b(x + i, y + j, 1, 1, cor); });
}

// ---- As construções do futuro ----
// Cada uma recebe a tinta da hora, `x` (a borda esquerda) e `ch` (o chão) em pixels da arte, o estado do vault e
// `on`: se a energia já chegou nela. As medidas abaixo são pixels da arte (o dobro das unidades da rua).
const ARTES_DA_RUA = {
  correio({b, A, N, VIDRO, NA}, x, ch, {total = 0, cartas = 0}, on) {
    // O corpo: fachada, a lateral na sombra, as juntas das placas, os rebites e a calha.
    b(x, ch - 92, 80, 92, A[3]); b(x + 72, ch - 92, 8, 92, A[2]); b(x + 78, ch - 92, 2, 92, A[1]); b(x, ch - 92, 1, 92, A[4]);
    for (let y = ch - 80; y < ch - 44; y += 12) { b(x + 1, y, 71, 1, A[2]); b(x + 1, y + 1, 71, 1, '#ffffff0d'); }
    for (const rx of [x + 3, x + 68]) for (let y = ch - 88; y < ch - 4; y += 12) { b(rx, y, 1, 1, A[4]); b(rx, y + 1, 1, 1, A[2]); }
    b(x + 75, ch - 89, 2, 52, A[1]); b(x + 75, ch - 89, 1, 52, A[3]); b(x + 75, ch - 38, 5, 2, A[1]);
    // O beiral com o tubo de néon magenta.
    b(x - 4, ch - 96, 88, 4, A[4]); b(x - 4, ch - 96, 88, 1, A[5]); b(x - 4, ch - 93, 88, 1, A[3]);
    b(x - 4, ch - 92, 88, 2, on ? N.magenta : NA);
    if (on) { b(x - 4, ch - 92, 88, 1, '#ff9ccb'); b(x - 4, ch - 90, 88, 1, '#ff5fa833'); }
    // O respiro e a plataforma dos drones, com as luzes de pouso.
    b(x + 5, ch - 101, 8, 5, A[2]); b(x + 5, ch - 101, 8, 1, A[4]); b(x + 6, ch - 99, 6, 1, A[1]); b(x + 6, ch - 97, 6, 1, A[1]);
    b(x + 16, ch - 104, 48, 8, A[2]); b(x + 16, ch - 104, 48, 1, on ? N.ciano : NA); b(x + 16, ch - 97, 48, 1, A[1]);
    if (on) b(x + 16, ch - 103, 48, 1, '#5ff4ff33');
    for (let lx = x + 18; lx <= x + 60; lx += 6) b(lx, ch - 100, 2, 1, on ? (lx === x + 18 || lx === x + 60 ? N.ambar : '#f2c37f55') : NA);
    // O drone pousado quando há cartas: casco, cabine, braços, hélices girando e o farolete.
    if (total) {
      b(x + 30, ch - 110, 20, 4, A[5]); b(x + 30, ch - 110, 20, 1, '#8a89a6'); b(x + 30, ch - 107, 20, 1, A[3]);
      b(x + 35, ch - 113, 10, 3, A[4]); b(x + 37, ch - 112, 6, 1, on ? N.gelo : A[3]);
      b(x + 23, ch - 111, 8, 1, A[4]); b(x + 49, ch - 111, 8, 1, A[4]);
      b(x + 18, ch - 113, 16, 1, '#b8bdd655'); b(x + 46, ch - 113, 16, 1, '#b8bdd655');
      b(x + 24, ch - 113, 4, 1, '#d6dae8'); b(x + 52, ch - 113, 4, 1, '#d6dae8'); b(x + 25, ch - 112, 2, 1, A[4]); b(x + 53, ch - 112, 2, 1, A[4]);
      b(x + 32, ch - 106, 1, 2, A[4]); b(x + 47, ch - 106, 1, 2, A[4]);
      b(x + 39, ch - 107, 2, 1, on ? N.ambar : A[4]);
    }
    // As janelas, acesas quando há cartas: caixilho em cruz, peitoril, reflexo e o que se vê lá dentro.
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const wx = x + 6 + i * 16, wy = ch - 82 + r * 18, k = r * 4 + i;
      janelaDaRua(b, A, VIDRO, wx, wy, on && total ? ((r + i) % 3 ? 'ambar' : 'ciano') : null, k % 3);
    }
    // O letreiro de pontos sobre a boca de entrega.
    b(x + 22, ch - 48, 36, 4, A[1]);
    for (let k = 0; k < 9; k++) b(x + 24 + k * 4, ch - 47, 2, 2, on ? (k % 3 === 1 ? N.ciano : N.ambar) : NA);
    // A boca de entrega: o portal de néon, a esteira com roletes e as cartas que esperam (a carta da semana leva o selo).
    const borda = on ? N.ciano : NA;
    b(x + 20, ch - 40, 40, 40, A[1]); b(x + 20, ch - 40, 40, 5, A[0]); b(x + 20, ch - 35, 40, 1, '#00000033');
    b(x + 18, ch - 42, 44, 2, borda); b(x + 18, ch - 42, 2, 42, borda); b(x + 60, ch - 42, 2, 42, borda);
    if (on) {
      b(x + 18, ch - 42, 44, 1, '#d8fdff');
      b(x + 17, ch - 42, 1, 42, '#5ff4ff33'); b(x + 62, ch - 42, 1, 42, '#5ff4ff33'); b(x + 18, ch - 43, 44, 1, '#5ff4ff33'); b(x + 20, ch - 40, 40, 1, '#5ff4ff22');
    }
    b(x + 22, ch - 7, 36, 4, A[4]); b(x + 22, ch - 7, 36, 1, A[5]);
    for (let rx = x + 23; rx < x + 57; rx += 4) b(rx, ch - 5, 2, 1, A[2]);
    b(x + 22, ch - 3, 36, 3, A[2]); b(x + 22, ch - 3, 36, 1, A[1]);
    const pilha = Math.min(total, 6);
    for (let i = 0; i < pilha; i++) {
      const ex = x + 23 + (i % 3) * 12, ey = ch - 15 - Math.floor(i / 3) * 8;
      const papel = on ? N.creme : A[4], dobra = on ? '#d9c9a6' : A[3];
      b(ex, ey, 10, 7, papel); b(ex, ey + 6, 10, 1, dobra);
      for (let k = 0; k < 4; k++) { b(ex + 1 + k, ey + 1 + k, 1, 1, dobra); b(ex + 8 - k, ey + 1 + k, 1, 1, dobra); }
      if (cartas && i === pilha - 1) { b(ex + 7, ey, 3, 3, on ? N.magenta : A[3]); b(ex + 8, ey + 1, 1, 1, on ? '#ffd0e4' : A[3]); }
    }
    // A antena, com travessas e a luz vermelha.
    b(x + 70, ch - 120, 1, 24, A[4]); b(x + 71, ch - 120, 1, 24, A[3]);
    b(x + 67, ch - 112, 8, 1, A[4]); b(x + 68, ch - 106, 6, 1, A[4]); b(x + 68, ch - 98, 6, 2, A[4]);
    luzDeTopo(b, x + 69, ch - 123, 4, 3, on ? N.vermelho : NA, on);
  },
  oficina({b, A, N, VIDRO, NA}, x, ch, {ativos = 0, atrasados = 0}, on) {
    // O galpão, com a chaminé.
    b(x, ch - 88, 100, 88, A[3]); b(x + 92, ch - 88, 8, 88, A[2]); b(x + 98, ch - 88, 2, 88, A[1]); b(x, ch - 88, 1, 88, A[4]);
    b(x, ch - 88, 92, 1, A[4]);
    b(x + 2, ch - 98, 5, 10, A[2]); b(x + 1, ch - 100, 7, 2, A[4]); b(x + 6, ch - 98, 1, 10, A[1]);
    // O bloco de cima, com a faixa de janelas azuis.
    b(x + 8, ch - 124, 60, 36, A[3]); b(x + 60, ch - 124, 8, 36, A[2]); b(x + 8, ch - 124, 1, 36, A[4]);
    b(x + 6, ch - 126, 64, 2, A[4]); b(x + 6, ch - 126, 64, 1, A[5]);
    b(x + 9, ch - 104, 51, 1, A[2]); b(x + 9, ch - 103, 51, 1, '#ffffff0d');
    for (let i = 0; i < 3; i++) {
      const wx = x + 15 + i * 16;
      b(wx, ch - 118, 12, 7, A[1]); b(wx + 1, ch - 117, 10, 5, on ? N.ciano : NA);
      if (on) b(wx + 1, ch - 117, 10, 1, '#c4fbff');
      b(wx + 4, ch - 117, 1, 5, A[1]); b(wx + 8, ch - 117, 1, 5, A[1]);
    }
    // A sala de controle no alto, com o alarme dos atrasos.
    b(x + 20, ch - 148, 36, 24, A[2]); b(x + 50, ch - 148, 6, 24, A[1]); b(x + 20, ch - 150, 36, 2, A[4]); b(x + 20, ch - 150, 36, 1, A[5]);
    b(x + 24, ch - 143, 24, 6, A[1]); b(x + 25, ch - 142, 22, 4, on ? '#3a97de' : VIDRO);
    if (on) { b(x + 25, ch - 142, 22, 1, '#86d6ff'); b(x + 30, ch - 140, 3, 2, '#1f4f6a'); }
    else b(x + 43, ch - 141, 1, 1, '#ffffff22');
    if (atrasados) luzDeTopo(b, x + 35, ch - 154, 4, 4, on ? N.vermelho : '#4a2430', on);
    // O guindaste: torre e lança treliçadas, a cabine, o cabo e a carga quando há projeto em curso.
    b(x + 80, ch - 140, 4, 52, A[4]);
    for (let y = ch - 138; y < ch - 90; y += 4) { b(x + 81, y, 2, 2, A[2]); b(x + 81, y + 2, 1, 1, A[5]); }
    b(x + 52, ch - 141, 48, 4, A[4]); b(x + 52, ch - 141, 48, 1, A[5]);
    for (let k = x + 54; k < x + 98; k += 4) b(k, ch - 139, 2, 1, A[2]);
    b(x + 52, ch - 137, 7, 5, A[2]); b(x + 76, ch - 137, 6, 5, A[2]); b(x + 77, ch - 136, 3, 2, on ? N.ambar : VIDRO);
    b(x + 99, ch - 143, 1, 2, on ? N.vermelho : NA);
    b(x + 94, ch - 137, 1, 16, A[5]); b(x + 93, ch - 121, 3, 1, A[4]);
    if (ativos) {
      const cor = on ? N.ambar : A[4];
      b(x + 89, ch - 120, 11, 8, cor); b(x + 89, ch - 120, 11, 1, on ? '#ffe2ae' : A[5]); b(x + 89, ch - 113, 11, 1, on ? '#c99a5a' : A[3]);
      b(x + 94, ch - 120, 1, 8, on ? '#c99a5a' : A[3]);
    }
    // As janelas do galpão, uma por projeto: vermelha se atrasado, acesa se em curso.
    for (let i = 0; i < 5; i++) {
      const wx = x + 6 + i * 18, cor = !on ? null : i < atrasados ? 'vermelho' : i < ativos ? 'ambar' : null;
      b(wx, ch - 80, 16, 24, A[1]);
      b(wx + 1, ch - 79, 14, 22, cor ? N[cor] : VIDRO);
      if (cor) { b(wx + 1, ch - 79, 14, 2, TONS_DA_JANELA[cor].claro); b(wx + 1, ch - 62, 14, 5, TONS_DA_JANELA[cor].escuro); }
      else { b(wx + 11, ch - 77, 1, 1, '#ffffff26'); b(wx + 10, ch - 76, 1, 1, '#ffffff1a'); b(wx + 9, ch - 75, 1, 1, '#ffffff10'); }
      b(wx + 5, ch - 79, 1, 22, A[1]); b(wx + 10, ch - 79, 1, 22, A[1]);
      for (const y of [ch - 73, ch - 67, ch - 61]) b(wx + 1, y, 14, 1, A[1]);
      b(wx - 1, ch - 56, 18, 1, A[4]); b(wx, ch - 55, 16, 1, '#00000033');
    }
    // A faixa de néon e o portão de enrolar, com a luminária e as listras de aviso.
    b(x, ch - 52, 92, 2, on ? N.magenta : NA);
    if (on) { b(x, ch - 52, 92, 1, '#ff9ccb'); b(x, ch - 50, 92, 1, '#ff5fa833'); }
    b(x + 26, ch - 42, 2, 42, A[4]); b(x + 72, ch - 42, 2, 42, A[4]);
    b(x + 28, ch - 40, 44, 40, A[1]);
    for (let y = ch - 38; y < ch - 4; y += 4) { b(x + 29, y, 42, 2, A[2]); b(x + 29, y, 42, 1, A[3]); }
    for (let k = 0; k < 11; k++) b(x + 28 + k * 4, ch - 4, 2, 4, on ? N.ambar : A[2]);
    b(x + 28, ch - 42, 44, 2, on ? N.ambar : NA);
    if (on) b(x + 28, ch - 42, 44, 1, '#ffe2ae');
    b(x + 19, ch - 36, 4, 2, A[4]); b(x + 19, ch - 34, 4, 1, on ? N.ambar : NA);
    if (on) b(x + 18, ch - 33, 6, 2, '#f2c37f22');
  },
  vila({b, A, N, VIDRO, NA}, x, ch, {pastas = 0, notas = 0}, on) {
    const luzes = Math.min(pastas || (notas ? 1 : 0), 4);
    const luz = i => on && i < luzes;
    // A coluna central, com anéis.
    b(x + 38, ch - 80, 8, 60, A[2]); b(x + 38, ch - 80, 1, 60, A[3]); b(x + 45, ch - 80, 1, 60, A[1]);
    for (let y = ch - 76; y < ch - 22; y += 10) b(x + 37, y, 10, 1, A[3]);
    // A base, com a porta e as escotilhas.
    b(x, ch - 20, 84, 20, A[3]); b(x + 78, ch - 20, 6, 20, A[2]); b(x, ch - 22, 84, 2, A[4]); b(x, ch - 22, 84, 1, A[5]);
    b(x + 36, ch - 16, 12, 16, A[1]); b(x + 42, ch - 16, 1, 16, A[0]);
    b(x + 38, ch - 14, 3, 6, on ? '#2b6f9a' : VIDRO); b(x + 44, ch - 14, 3, 6, on ? '#2b6f9a' : VIDRO);
    b(x + 36, ch - 18, 12, 2, on ? N.ciano : NA);
    for (const ex of [x + 10, x + 66]) {
      b(ex + 1, ch - 15, 6, 8, A[1]); b(ex, ch - 14, 8, 6, A[1]);
      b(ex + 1, ch - 14, 6, 6, on ? N.ciano2 : VIDRO); b(ex + 2, ch - 13, 4, 4, on ? '#86d6ff' : VIDRO);
    }
    // As cápsulas: uma janela redonda acesa por área, até quatro.
    const capsula = (px, py, w, h, i) => {
      b(px + 2, py, w - 4, h, A[4]); b(px + 1, py + 1, w - 2, h - 2, A[4]); b(px, py + 2, w, h - 4, A[4]);
      b(px + 3, py + 1, w - 6, 1, A[5]); b(px + 2, py + h - 3, w - 4, 2, A[3]);
      for (const [wx, k] of [[px + 5, i], [px + w - 13, i + 1]]) {
        b(wx + 1, py + 5, 6, 6, A[1]); b(wx, py + 6, 8, 4, A[1]);
        b(wx + 1, py + 6, 6, 4, luz(k) ? N.ambar : VIDRO);
        if (luz(k)) { b(wx + 1, py + 6, 6, 1, '#ffe2ae'); b(wx + 2, py + 9, 4, 1, '#d9a865'); } else b(wx + 5, py + 6, 1, 1, '#ffffff22');
      }
      b(px + 2, py + h, w - 4, 1, on ? N.ciano2 : NA);
      if (on) b(px + 4, py + h + 1, w - 8, 1, '#2b9fc444');
    };
    capsula(x, ch - 52, 36, 18, 0); capsula(x + 48, ch - 64, 36, 18, 2);
    b(x + 36, ch - 44, 2, 2, A[2]); b(x + 46, ch - 56, 2, 2, A[2]);
    // A estufa no alto, de vidro em gomos, com uma árvore.
    b(x + 22, ch - 88, 40, 14, A[4]); b(x + 24, ch - 91, 36, 3, A[4]); b(x + 27, ch - 94, 30, 3, A[4]); b(x + 31, ch - 96, 22, 2, A[4]);
    const vidro = on ? '#1f3a3a' : VIDRO;
    b(x + 24, ch - 88, 36, 12, vidro); b(x + 26, ch - 91, 32, 3, vidro); b(x + 29, ch - 94, 26, 3, vidro); b(x + 33, ch - 95, 18, 1, vidro);
    b(x + 36, ch - 92, 12, 2, on ? N.verde : '#24363a'); b(x + 34, ch - 90, 16, 4, on ? N.verde : '#24363a'); b(x + 36, ch - 86, 12, 2, on ? '#4fa874' : '#24363a');
    if (on) { b(x + 37, ch - 91, 3, 1, '#b4f5c8'); b(x + 35, ch - 89, 2, 1, '#b4f5c8'); }
    b(x + 41, ch - 84, 2, 8, A[2]);
    for (const gx of [x + 31, x + 41, x + 52]) b(gx, ch - 93, 1, 17, '#ffffff10');
    b(x + 22, ch - 76, 40, 2, A[4]);
    b(x + 22, ch - 74, 40, 2, on ? N.ciano : NA);
    if (on) b(x + 22, ch - 74, 40, 1, '#c4fbff');
  },
  biblioteca({b, A, N, VIDRO, NA}, x, ch, {recentes = 0}, on) {
    // Os três andares em degraus, com a lateral na sombra e a borda clara.
    for (const [dx, y, w, h] of [[0, ch - 40, 92, 40], [10, ch - 72, 72, 32], [20, ch - 100, 52, 28]]) {
      b(x + dx, y, w, h, A[3]); b(x + dx + w - 5, y, 5, h, A[2]); b(x + dx, y, 1, h, A[4]);
      b(x + dx, y - 2, w, 2, A[4]); b(x + dx, y - 2, w, 1, A[5]);
    }
    // As lombadas viraram barras de dados: duas prateleiras em cada estante, com o LED aceso no topo de cada barra.
    const cores = [N.ciano, N.magenta, N.ambar, '#c9c5ff'], topos = ['#c4fbff', '#ffb3d6', '#ffe2ae', '#e6e4ff'];
    const estante = (bx, by, w, h) => {
      b(bx - 1, by - 1, w + 2, h + 2, A[1]);
      const alto = Math.floor((h - 1) / 2);
      for (let r = 0; r < 2; r++) {
        const y0 = by + r * (alto + 1);
        for (let j = 0; j < w; j += 2) {
          const n = alto - ((j * 7 + r * 3) % 5), c = (j / 2 + r) % 4;
          b(bx + j, y0 + alto - n, 1, n, on ? cores[c] : NA);
          if (on) b(bx + j, y0 + alto - n, 1, 1, topos[c]);
        }
        if (!r) b(bx, y0 + alto, w, 1, A[2]);
      }
    };
    estante(x + 6, ch - 34, 28, 26); estante(x + 58, ch - 34, 28, 26); estante(x + 16, ch - 66, 60, 22); estante(x + 26, ch - 94, 40, 20);
    // A cúpula com o anel de luz (âmbar quando chegou nota nova) e a agulha.
    for (let dy = 0; dy < 15; dy++) { const w = Math.floor(Math.sqrt(256 - dy * dy)); b(x + 46 - w, ch - 103 - dy, w * 2, 1, A[4]); }
    b(x + 36, ch - 112, 4, 1, '#ffffff22'); b(x + 34, ch - 110, 2, 1, '#ffffff22');
    b(x + 33, ch - 109, 26, 3, on ? (recentes ? N.ambar : N.ciano2) : VIDRO);
    if (on) b(x + 33, ch - 109, 26, 1, recentes ? '#ffe2ae' : '#86d6ff');
    b(x + 45, ch - 124, 2, 7, A[5]);
    // A porta de vidro com o friso.
    b(x + 38, ch - 28, 16, 28, A[1]); b(x + 40, ch - 25, 5, 22, on ? '#1f4f6a' : VIDRO); b(x + 47, ch - 25, 5, 22, on ? '#1f4f6a' : VIDRO);
    b(x + 44, ch - 14, 1, 3, A[4]); b(x + 47, ch - 14, 1, 3, A[4]);
    b(x + 36, ch - 30, 20, 2, on ? N.ciano : NA);
    if (on) b(x + 36, ch - 30, 20, 1, '#d8fdff');
  },
  sotao({b, A, N, VIDRO, NA}, x, ch, {recentes = 0}, on) {
    // A torre e o telhado em ponta, com a geada na beira.
    b(x + 6, ch - 116, 52, 116, A[2]); b(x + 50, ch - 116, 8, 116, A[1]);
    for (let i = 0; i < 23; i++) {
      const w = 52 - 2 * i, y = ch - 117 - i;
      b(x + 6 + i, y, w, 1, A[2]); b(x + 32, y, w / 2, 1, A[1]); b(x + 6 + i, y, 1, 1, A[3]);
      if (on && i % 2 === 0) b(x + 6 + i, y - 1, 1, 1, '#cfeeff55');
    }
    b(x + 30, ch - 140, 4, 1, A[4]);
    b(x + 6, ch - 117, 52, 1, A[3]);
    for (let k = 0; k < 8; k++) b(x + 9 + k * 6, ch - 116, 1, 1 + (k % 3), on ? '#cfeeff88' : A[3]);
    // As linhas de gelo e as janelas, uma acesa em âmbar quando houve nota guardada na semana.
    for (let y = ch - 108; y < ch - 40; y += 12) b(x + 8, y, 42, 1, '#34405e');
    for (let k = 0; k < 4; k++) for (const wx of [x + 16, x + 38]) {
      const wy = ch - 104 + k * 16, cor = !on ? null : recentes && !k ? N.ambar : N.gelo;
      b(wx - 1, wy - 1, 10, 8, A[1]); b(wx, wy, 8, 6, cor ?? VIDRO);
      if (cor) b(wx, wy, 8, 1, cor === N.ambar ? '#ffe2ae' : '#e0f6ff'); else b(wx + 6, wy + 1, 1, 1, '#ffffff22');
      b(wx + 4, wy, 1, 6, A[1]);
    }
    b(x + 6, ch - 116, 2, 116, on ? N.ciano2 : NA);
    if (on) b(x + 7, ch - 116, 1, 116, '#86d6ff');
    // O cofre frio na base: a porta redonda com o volante e os rebites.
    const cx = x + 32, cy = ch - 20;
    discoDaRua(b, cx, cy, 14, () => A[4]); discoDaRua(b, cx, cy, 11, () => A[1]);
    b(cx - 10, cy - 1, 21, 2, A[4]); b(cx - 1, cy - 10, 2, 21, A[4]);
    for (let k = -6; k <= 6; k++) { b(cx + k, cy + k, 1, 1, A[3]); b(cx + k, cy - k, 1, 1, A[3]); }
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; b(Math.round(cx + Math.cos(a) * 12.5), Math.round(cy + Math.sin(a) * 12.5), 1, 1, A[5]); }
    b(cx - 2, cy - 2, 4, 4, on ? N.gelo : A[3]);
    b(x + 6, ch - 4, 52, 4, on ? '#6f86a8' : A[3]); b(x + 6, ch - 4, 52, 1, on ? '#9fb4d4' : A[4]);
  },
  banca({b, A, N, VIDRO, NA}, x, ch, {total = 0, hoje = 0}, on) {
    // O quiosque e a vitrine de cápsulas sobre o balcão.
    b(x + 4, ch - 44, 72, 44, A[3]); b(x + 68, ch - 44, 8, 44, A[2]); b(x + 4, ch - 44, 1, 44, A[4]);
    const capsulas = [N.magenta, N.ambar, N.ciano, '#c9c5ff', N.verde], brilhos = ['#ffb3d6', '#ffe2ae', '#c4fbff', '#e6e4ff', '#c4f5d4'];
    for (let k = 0; k < Math.min(7, Math.max(total, 3)); k++) {
      const cx = x + 6 + k * 10, c = k % capsulas.length;
      b(cx, ch - 32, 6, 8, on ? capsulas[c] : A[2]);
      if (on) { b(cx, ch - 32, 6, 1, brilhos[c]); b(cx + 1, ch - 29, 1, 3, '#ffffff44'); }
      b(cx, ch - 25, 6, 1, A[1]);
    }
    b(x, ch - 24, 80, 6, A[4]); b(x, ch - 24, 80, 2, on ? N.magenta : NA);
    if (on) b(x, ch - 24, 80, 1, '#ff9ccb');
    b(x + 8, ch - 18, 64, 18, A[2]);
    for (let k = 0; k <= 8; k++) b(x + 8 + k * 8, ch - 18, 1, 18, A[1]);
    // O telão das novidades: manchete, texto, a foto e, quando há edição de hoje, o selo vermelho.
    b(x + 10, ch - 48, 4, 4, A[4]); b(x + 66, ch - 48, 4, 4, A[4]);
    b(x, ch - 88, 80, 40, A[1]); b(x + 2, ch - 86, 76, 36, on ? '#14203a' : VIDRO);
    if (on) {
      b(x + 6, ch - 82, 36, 4, N.ambar); b(x + 6, ch - 82, 36, 1, '#ffe2ae');
      [[0, 9, 7, 12], [0, 14, 5, 10], [0, 6, 11, 9], [0, 12, 8, 6]].forEach((palavras, l) => {
        let px = x + 6;
        for (const p of palavras) { if (p) b(px, ch - 74 + l * 4, p, 1, N.ciano2); px += p + 2; }
      });
      b(x + 48, ch - 82, 24, 18, N.magenta); b(x + 48, ch - 82, 24, 1, '#ffb3d6');
      b(x + 64, ch - 80, 4, 4, '#ffd0e4'); b(x + 63, ch - 79, 6, 2, '#ffd0e4');
      for (let k = 0; k < 10; k++) b(x + 49 + k, ch - 70 + Math.abs(k - 5), 1, 6 - Math.abs(k - 5), '#c2407f');
      for (let k = 0; k < 8; k++) { const alto = 4 - Math.floor(Math.abs(k - 3.5)); b(x + 58 + k, ch - 64 - alto, 1, alto, '#a83570'); }
      if (hoje) { b(x + 6, ch - 58, 18, 6, N.vermelho); b(x + 8, ch - 56, 14, 2, '#ffd0d4'); }
      for (let y = ch - 86; y < ch - 50; y += 2) b(x + 2, y, 76, 1, '#00000022');
    } else b(x + 70, ch - 84, 2, 1, '#ffffff22');
    b(x, ch - 88, 80, 2, on ? N.ciano : NA); b(x, ch - 50, 80, 2, on ? N.ciano : NA);
    if (on) { b(x, ch - 88, 80, 1, '#d8fdff'); b(x, ch - 49, 80, 1, '#d8fdff'); }
  },
  torre({b, A, N, VIDRO, NA}, x, ch, {cor = 0}, on) {
    const bandeiras = [N.magenta, N.ciano, N.ambar, '#c9c5ff', N.verde], bandeira = bandeiras[cor % bandeiras.length];
    // A base, com a porta e as janelas.
    b(x + 6, ch - 56, 44, 56, A[3]); b(x + 42, ch - 56, 8, 56, A[2]); b(x + 6, ch - 56, 1, 56, A[4]);
    b(x + 5, ch - 58, 46, 2, A[4]); b(x + 5, ch - 58, 46, 1, A[5]);
    for (const wx of [x + 11, x + 37]) {
      b(wx - 1, ch - 49, 8, 8, A[1]); b(wx, ch - 48, 6, 6, on ? N.ambar : VIDRO);
      if (on) b(wx, ch - 48, 6, 1, '#ffe2ae'); else b(wx + 4, ch - 47, 1, 1, '#ffffff22');
    }
    b(x + 20, ch - 24, 16, 24, A[1]); b(x + 28, ch - 24, 1, 24, A[0]);
    b(x + 18, ch - 26, 20, 2, on ? N.ciano : NA);
    if (on) b(x + 18, ch - 26, 20, 1, '#d8fdff');
    // O fuste, com as janelinhas, os anéis e as duas plataformas de néon.
    b(x + 18, ch - 156, 20, 100, A[2]); b(x + 32, ch - 156, 6, 100, A[1]); b(x + 18, ch - 156, 1, 100, A[3]);
    for (let y = ch - 148; y < ch - 58; y += 12) b(x + 19, y, 13, 1, A[1]);
    for (let k = 0; k < 6; k++) {
      const wy = ch - 152 + k * 16;
      b(x + 24, wy, 4, 6, on ? N.ambar : VIDRO);
      if (on) b(x + 24, wy, 4, 1, '#ffe2ae');
    }
    for (const [px, y, w] of [[x + 10, ch - 100, 36], [x + 12, ch - 132, 32]]) {
      b(px, y - 3, w, 1, A[4]);
      for (let k = px + 1; k < px + w; k += 4) b(k, y - 3, 1, 3, A[4]);
      b(px, y, w, 4, A[4]); b(px, y, w, 1, A[5]);
      b(px, y + 4, w, 2, on ? N.ciano : NA);
      if (on) { b(px, y + 4, w, 1, '#c4fbff'); b(px + 2, y + 6, w - 4, 1, '#5ff4ff33'); }
    }
    // A antena parabólica e o mastro, com a luz na cor do lugar.
    b(x + 38, ch - 152, 8, 1, A[5]); b(x + 36, ch - 151, 12, 2, A[5]); b(x + 38, ch - 149, 8, 1, A[4]); b(x + 41, ch - 148, 2, 4, A[4]);
    b(x + 41, ch - 154, 2, 2, on ? bandeira : NA);
    b(x + 27, ch - 178, 2, 22, A[4]); b(x + 24, ch - 172, 8, 1, A[4]); b(x + 25, ch - 164, 6, 1, A[4]);
    luzDeTopo(b, x + 25, ch - 182, 6, 4, on ? bandeira : NA, on);
  },
  placa({b, A, N, NA}, x, ch, _, on) {
    const borda = on ? N.ciano : NA, seta = on ? N.ciano : A[3];
    b(x + 12, ch - 44, 4, 44, A[4]); b(x + 15, ch - 44, 1, 44, A[3]); b(x + 9, ch - 3, 10, 3, A[3]); b(x + 9, ch - 3, 10, 1, A[4]);
    b(x, ch - 60, 28, 18, A[1]);
    b(x, ch - 60, 28, 1, borda); b(x, ch - 43, 28, 1, borda); b(x, ch - 60, 1, 18, borda); b(x + 27, ch - 60, 1, 18, borda);
    if (on) { b(x - 1, ch - 60, 1, 18, '#5ff4ff33'); b(x + 28, ch - 60, 1, 18, '#5ff4ff33'); b(x, ch - 61, 28, 1, '#5ff4ff33'); b(x, ch - 42, 28, 1, '#5ff4ff33'); }
    // A seta para as notas.
    b(x + 6, ch - 52, 10, 2, seta);
    for (let k = 0; k < 4; k++) b(x + 16 + k, ch - 55 + k, 1, 8 - 2 * k, seta);
  }
};
// Os tons de uma janela acesa: a luz de cima e a de baixo.
const TONS_DA_JANELA = {
  ambar:{claro:'#ffe2ae', escuro:'#d9a865', sombra:'#8a6a4a'},
  ciano:{claro:'#c4fbff', escuro:'#3fb8d8', sombra:'#1f6f8a'},
  vermelho:{claro:'#ff8a95', escuro:'#c23a4a', sombra:'#7a2030'}
};
// Uma janela de 12 × 12 com caixilho em cruz e peitoril. Acesa (`cor`: ambar ou ciano), mostra uma planta ou livros
// conforme `dentro` (0, 1 ou 2); apagada, o reflexo no vidro.
function janelaDaRua(b, A, VIDRO, wx, wy, cor, dentro) {
  b(wx, wy, 12, 12, A[1]); b(wx + 1, wy + 1, 10, 10, cor ? NEON_DA_RUA[cor] : VIDRO);
  if (cor) {
    const tons = TONS_DA_JANELA[cor];
    b(wx + 1, wy + 1, 10, 2, tons.claro); b(wx + 1, wy + 8, 10, 3, tons.escuro);
    if (dentro === 0) { b(wx + 2, wy + 9, 3, 2, tons.sombra); b(wx + 2, wy + 7, 1, 2, tons.sombra); b(wx + 4, wy + 7, 1, 2, tons.sombra); b(wx + 3, wy + 6, 1, 3, tons.sombra); }
    if (dentro === 1) { b(wx + 7, wy + 7, 1, 4, tons.sombra); b(wx + 8, wy + 8, 1, 3, tons.sombra); b(wx + 9, wy + 7, 1, 4, tons.sombra); }
  } else { b(wx + 9, wy + 2, 1, 1, '#ffffff26'); b(wx + 8, wy + 3, 1, 1, '#ffffff1a'); b(wx + 7, wy + 4, 1, 1, '#ffffff10'); }
  b(wx + 6, wy + 1, 1, 10, A[1]); b(wx + 1, wy + 5, 10, 1, A[1]);
  b(wx - 1, wy + 12, 14, 1, A[4]); b(wx, wy + 13, 12, 1, '#00000033');
}
// A luz no alto de uma antena ou mastro: acesa, com o miolo claro e um halo.
function luzDeTopo(b, x, y, w, h, cor, acesa) {
  b(x, y, w, h, cor);
  if (!acesa) return;
  b(x + Math.floor(w / 2) - 1, y + 1, 1, 1, '#ffffffcc');
  b(x - 1, y + 1, 1, h - 2 || 1, cor + '55'); b(x + w, y + 1, 1, h - 2 || 1, cor + '55'); b(x + 1, y - 1, w - 2 || 1, 1, cor + '55');
}

// A plaqueta de cada construção: 26 × 26 pixels da arte, de cantos chanfrados, num poste acima do teto, com o ícone
// do lugar; é onde o lugar pousa na abertura. O quadro fica centrado em `X` + ½ e `Y` + ½ (pixels da arte).
function quadroDaPlaqueta(b, X, Y, borda, fundo) {
  const x = X - 12, y = Y - 12;
  b(x + 2, y, 22, 26, borda); b(x + 1, y + 1, 24, 24, borda); b(x, y + 2, 26, 22, borda);
  b(x + 2, y + 2, 22, 22, fundo);
  return {x, y};
}
function iconeNaPlaqueta(b, arte, {x, y}, cor) {
  const icone = ICONES_DA_RUA[arte];
  iconeDaRua(b, arte, x + 2 + Math.floor((22 - icone[0].length) / 2), y + 2 + Math.floor((22 - icone.length) / 2), cor);
}
function plaquetaDaRua({b, A}, cx, cy, arte, aceso, cor) {
  const X = fina(cx), Y = fina(cy);
  b(X, Y + 14, 1, 6, A[4]); b(X + 1, Y + 14, 1, 6, A[3]);
  const quadro = quadroDaPlaqueta(b, X, Y, cor, aceso ? '#0d1a38' : A[0]);
  if (!aceso) return;
  b(quadro.x + 2, quadro.y + 1, 22, 1, '#ffffff55'); b(quadro.x + 2, quadro.y + 2, 22, 1, '#1a2c52');
  iconeNaPlaqueta(b, arte, quadro, '#e3f9ff');
}
const alturaDaPlaqueta = c => CHAO_DA_RUA - c.alto - 9;

// Um disco de pixels, linha a linha, com a cor de cada linha.
function discoDaRua(b, cx, cy, r, cor) {
  for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); b(cx - w, cy + dy, w * 2 + 1, 1, cor(dy)); }
}
// O sol ou a lua, atrás da cidade (`L`: a largura em pixels da arte).
function pintarAstroDaRua(b, h, L) {
  if (h.astro === 'lua') {
    const x = Math.round(L * 0.84);
    discoDaRua(b, x, 44, 16, () => '#fff3c40c');
    discoDaRua(b, x, 44, 12, dy => dy > 7 ? '#e8d9a8' : dy > 3 ? '#f6e8b8' : '#fff3c4'); discoDaRua(b, x + 6, 40, 10, () => h.ceu[0]);
    for (const [dx, y, w] of [[-9, 41, 2], [-7, 50, 2], [-10, 46, 1], [-4, 53, 1], [-5, 36, 1]]) b(x + dx, y, w, w, '#d8c690');
  } else if (h.astro === 'sol') {
    const x = Math.round(L * 0.16);
    discoDaRua(b, x, 48, 22, () => '#fff7d630'); discoDaRua(b, x, 48, 18, () => '#fff7d660');
    discoDaRua(b, x, 48, 14, dy => dy > 8 ? '#ffe7a0' : dy > 3 ? '#fff0b8' : '#fff7d6');
  } else {
    // O sol do horizonte, em faixas, como num letreiro: sobe na aurora e se põe no entardecer.
    const poente = h.astro === 'sol-poente', x = Math.round(L * (poente ? 0.76 : 0.22)), y = poente ? 216 : 196, r = poente ? 56 : 40;
    const tons = poente ? ['#ffe08a', '#ffd27c', '#ffc46e', '#ffb169', '#ff9f64', '#ff8c60', '#ff7a5c', '#ff6c6a', '#ff5f7a'] :
      ['#fff0c8', '#ffe6bc', '#ffdcb0', '#ffd1a8', '#ffc6a0', '#ffb99b', '#ffad96', '#f9a398', '#f49a9a'];
    discoDaRua(b, x, y, r, dy => {
      const faixa = Math.min(8, Math.floor((dy + r) / (2 * r + 1) * 9));
      return dy > 4 && (dy % 8 === 0 || dy % 8 === 1 || (dy > r / 2 && dy % 8 === 5)) ? h.ceu[4] : tons[faixa];
    });
  }
}

// O fundo: o céu, o sol ou a lua, os arranha-céus ao longe, o núcleo, os prédios do meio, o monotrilho e o deque.
// `largura`, `cx` e `topo` vêm em unidades da rua. `sortear` deve começar da mesma semente na versão apagada e na
// acesa, para as duas casarem.
function pintarFundoDaRua(ctx, aceso, {largura, cx, topo, hora, sortear}) {
  const {b, A, N, NA} = tintaDaRua(ctx, hora), h = HORAS_DA_RUA[hora] ?? HORAS_DA_RUA.noite;
  const L = fina(largura), CH = fina(CHAO_DA_RUA), H = fina(ALTURA_DA_RUA);
  // O céu em seis faixas; a passagem de uma para a outra é um pontilhado em quatro linhas.
  const faixas = [0, 72, 144, 216, 280, 332].map((y, i) => [y, h.ceu[i]]);
  faixas.forEach(([y, cor], i) => {
    b(0, y, L, (faixas[i + 1]?.[0] ?? CH) - y, cor);
    if (!i) return;
    const antes = faixas[i - 1][1];
    for (let px = 0; px < L; px++) {
      if (px % 4 === 1) b(px, y - 2, 1, 1, cor);
      if (px % 2 === 0) { b(px, y - 1, 1, 1, cor); b(px, y, 1, 1, antes); }
      if (px % 4 === 3) b(px, y + 1, 1, 1, antes);
    }
  });
  // Estrelas: pontos, algumas com brilho em cruz, e uma poeira de estrelas fracas.
  const estrelas = Math.round(largura / 7 * h.estrelas);
  for (let i = 0; i < estrelas; i++) {
    const x = sortear(0, L - 1), y = sortear(2, h.estrelas < 1 ? 80 : 220), tom = sortear(0, 3), grande = sortear(0, 7) === 0;
    b(x, y, 1, 1, tom ? '#fff3c4cc' : '#c9c5ffaa');
    if (grande) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) b(x + dx, y + dy, 1, 1, '#fff3c455'); b(x, y, 1, 1, '#ffffff'); }
  }
  for (let i = 0; i < estrelas * 2; i++) b(sortear(0, L - 1), sortear(2, h.estrelas < 1 ? 80 : 250), 1, 1, '#c9c5ff30');
  pintarAstroDaRua(b, h, L);
  // Os arranha-céus ao longe: recuos no topo, antenas com travessa e janelas miúdas, que só acendem com a energia.
  for (let x = -12; x < L;) {
    const w = sortear(20, 48), alto = sortear(88, 236), antena = sortear(0, 3) === 0, recuo = w > 28 && sortear(0, 2) === 0;
    let topoDele = CH - alto;
    b(x, topoDele, w, alto, h.longe); b(x, topoDele, 2, alto, h.longeLado);
    if (recuo) { const r = sortear(4, 7), a = sortear(10, 22); b(x + r, topoDele - a, w - 2 * r, a, h.longe); b(x + r, topoDele - a, 2, a, h.longeLado); topoDele -= a; }
    if (antena) {
      const ax = x + Math.floor(w / 2);
      b(ax, topoDele - 12, 1, 12, h.longeLado); b(ax - 2, topoDele - 5, 5, 1, h.longeLado); b(ax, topoDele - 13, 1, 1, aceso ? N.vermelho : h.longeLado);
      if (aceso) { b(ax - 1, topoDele - 13, 1, 1, '#ff4d5e44'); b(ax + 1, topoDele - 13, 1, 1, '#ff4d5e44'); }
    }
    for (let wy = CH - alto + 5; wy < CH - 8; wy += 5) for (let wx = x + 4; wx < x + w - 3; wx += 3) {
      if (sortear(0, 6) < 2) b(wx, wy, 1, 3, aceso ? h.longeLuz[(wx + wy) % 4] : h.longeApagada);
    }
    x += w + sortear(0, 8);
  }
  // O núcleo: a torre do EON, alargando até o chão, com nervuras, anéis com luzes e o conduto de luz no meio.
  const C = fina(cx), T = fina(topo);
  for (let y = T; y < CH; y++) {
    const meia = 12 + Math.floor((y - T) * 32 / (CH - T)), d = (y - T) % 20;
    b(C - meia, y, meia * 2, 1, A[1]);
    b(C - meia, y, 1, 1, A[3]); b(C - meia + 1, y, 1, 1, A[2]); b(C + meia - 1, y, 1, 1, A[0]);
    b(C - (meia >> 1), y, 1, 1, A[2]); b(C + (meia >> 1) - 1, y, 1, 1, A[0]);
    if (d === 8) { b(C - meia + 1, y, meia * 2 - 2, 1, A[3]); b(C - meia + 4, y - 3, 2, 2, aceso ? N.ambar : NA); b(C + meia - 6, y - 3, 2, 2, aceso ? N.ambar : NA); }
    if (d === 9) b(C - meia + 1, y, meia * 2 - 2, 1, A[2]);
  }
  b(C - 2, T, 4, CH - T, aceso ? N.ciano2 : NA);
  if (aceso) b(C - 1, T, 2, CH - T, '#5ff4ff99');
  b(C - 22, T - 4, 44, 4, A[4]); b(C - 22, T - 4, 44, 1, A[5]); b(C - 14, T - 8, 28, 4, A[5]); b(C - 6, T - 12, 12, 4, aceso ? '#e3f9ff' : A[3]);
  // Os prédios do meio: beiral claro, a lateral na sombra, caixas no teto e janelas com peitoril.
  for (let x = -16; x < L;) {
    const w = sortear(24, 56), alto = sortear(36, 124);
    b(x, CH - alto, w, alto, h.meio); b(x, CH - alto, w, 2, h.meioTopo); b(x + w - 3, CH - alto + 2, 3, alto - 2, h.longe);
    // O detalhe de cada prédio sai de um acaso fixo pela posição (o mesmo na cidade apagada e na acesa), sem mexer no
    // sorteio da composição: o rodapé de cada andar, e no teto ora uma antena, ora as máquinas do ar-condicionado.
    const jeito = acasoDaRua(x * 0.37 + alto * 1.3);
    for (let fy = CH - alto + 14; fy < CH - 6; fy += 9) b(x + 1, fy, w - 4, 1, h.meioTopo + '66');
    if (jeito < 0.28) {
      const ax = x + 4 + Math.floor(jeito * 40);
      b(ax, CH - alto - 10, 1, 10, h.meioTopo); b(ax - 2, CH - alto - 7, 5, 1, h.meioTopo); b(ax - 1, CH - alto - 4, 3, 1, h.meioTopo);
    } else if (jeito < 0.55 && w > 30) {
      for (const mx of [x + w - 16, x + w - 26]) { b(mx, CH - alto - 4, 7, 4, h.meioTopo); b(mx + 1, CH - alto - 3, 2, 2, h.meio); b(mx + 4, CH - alto - 3, 2, 1, h.meio); }
    }
    if (sortear(0, 2) === 0) { const caixa = x + sortear(4, w - 12); b(caixa, CH - alto - 5, 8, 5, h.meio); b(caixa, CH - alto - 5, 8, 1, h.meioTopo); }
    for (let wy = CH - alto + 6; wy < CH - 6; wy += 9) for (let wx = x + 4; wx < x + w - 7; wx += 6) {
      if (!sortear(0, 3)) {
        b(wx, wy, 4, 4, aceso ? h.meioLuz : h.meioApagada); b(wx, wy + 4, 4, 1, h.meioTopo);
        if (aceso) { b(wx, wy, 4, 1, '#ffffff26'); if (acasoDaRua(wx * 1.7 + wy) < 0.3) b(wx + 1, wy + 2, 2, 2, '#00000033'); }
      }
    }
    // Nos prédios altos, a escada de incêndio na lateral: patamares, guarda-corpo e os lances em diagonal.
    if (jeito > 0.72 && alto > 60) {
      const ex = x + w - 15;
      for (let py = CH - alto + 16; py < CH - 14; py += 18) {
        b(ex, py, 11, 1, h.meioTopo); b(ex, py - 4, 11, 1, h.meioTopo + '99');
        for (let k = 0; k < 11; k += 5) b(ex + k, py - 4, 1, 4, h.meioTopo + '99');
        for (let k = 0; k < 9 && py + 1 + 2 * k < CH - 6; k++) b(ex + 1 + k, py + 1 + 2 * k, 1, 2, h.meioTopo + 'cc');
      }
    }
    x += w + sortear(4, 20);
  }
  // O monotrilho: a viga com o friso aceso por baixo e pilares com capitel.
  b(0, CH - 72, L, 4, h.trilho); b(0, CH - 72, L, 1, h.meioTopo); b(0, CH - 68, L, 1, aceso ? '#2b9fc4cc' : h.pilar);
  if (aceso) b(0, CH - 67, L, 1, '#2b9fc433');
  for (let px = 24; px < L; px += 88) { b(px, CH - 67, 4, 67, h.pilar); b(px + 3, CH - 67, 1, 67, '#00000033'); b(px - 2, CH - 67, 8, 3, h.trilho); }
  // O trem do monotrilho parado na viga: três vagões de teto arredondado, janelas acesas com a energia e o farol na frente.
  for (let k = 0; k < 3; k++) {
    const tx = Math.round(L * 0.3) + k * 34;
    b(tx + 1, CH - 84, 30, 1, A[5]); b(tx, CH - 83, 32, 11, A[4]); b(tx, CH - 83, 32, 1, A[5]); b(tx, CH - 74, 32, 2, A[2]);
    for (let j = 0; j < 4; j++) {
      const wx = tx + 3 + j * 7;
      b(wx, CH - 81, 5, 4, aceso ? (j % 3 ? N.ambar : N.creme) : h.vidro ?? A[1]);
      if (aceso) b(wx, CH - 81, 5, 1, '#ffffff55');
    }
    b(tx, CH - 76, 32, 1, aceso ? N.ciano : NA);
    if (k < 2) b(tx + 32, CH - 78, 2, 2, A[2]);
  }
  b(Math.round(L * 0.3) + 100, CH - 79, 2, 2, aceso ? N.creme : NA);
  // O deque da rua: a borda, o friso de néon, as tábuas e as marcas na pista.
  b(0, CH, L, H - CH, h.deque); b(0, CH, L, 4, A[4]); b(0, CH, L, 1, A[5]);
  b(0, CH + 4, L, 1, aceso ? N.ciano2 : h.dequeLinha);
  if (aceso) b(0, CH + 5, L, 1, '#2b9fc433');
  for (let x = 8; x < L; x += 16) { b(x, CH + 6, 1, 8, h.dequeLinha); b(x + 1, CH + 6, 1, 8, '#00000022'); }
  b(0, CH + 14, L, 1, h.dequeLinha); b(0, CH + 15, L, 1, '#00000022');
  for (let x = 12; x < L; x += 32) { b(x, CH + 22, 6, 2, aceso ? '#5ff4ff55' : h.dequeLinha); if (aceso) b(x + 1, CH + 22, 4, 1, '#5ff4ffaa'); }
  b(0, CH + 30, L, 1, '#00000033');
}

// As construções e as plaquetas; a das construções com atraso fica vermelha.
function pintarConstrucoesDaRua(ctx, aceso, {posicoes, construcoes, hora, emAlerta = []}) {
  const tinta = tintaDaRua(ctx, hora);
  construcoes.forEach((c, i) => {
    ARTES_DA_RUA[c.arte](tinta, fina(posicoes[i]), fina(CHAO_DA_RUA), c.estado ?? {}, aceso);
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

// O núcleo fica no meio; o farol, no topo dele; o anel dos lugares, em volta do farol (tudo em unidades da rua).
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

// O farol: um cristal em losango, lapidado, apagado até o conduto chegar ao topo; aceso, pulsa e solta faíscas.
function pintarFarolDaRua(b, cena, t, alerta) {
  const T = TEMPOS_DA_ABERTURA, N = NEON_DA_RUA, A = HORAS_DA_RUA[cena.hora].aco, C = fina(cena.cx), FY = fina(cena.fy);
  const carregado = t >= T.flash, cheio = t >= T.carga ? Math.min(1, (t - T.carga) / (T.flash - T.carga)) : 0;
  const pulso = carregado ? (Math.floor(t / 180) % 6 === 0 ? 2 : 1) : 0;
  const nucleo = alerta && Math.floor(t / 400) % 2 ? N.vermelho : N.ciano;
  for (let dy = -12; dy <= 12; dy++) {
    const meia = 8 - Math.floor(Math.abs(dy) * 8 / 13);
    for (let dx = -meia; dx <= meia; dx++) {
      const borda = Math.abs(dx) === meia, centro = Math.abs(dx) + Math.abs(dy) <= 4, aresta = dx === 0 || dy === 0;
      let cor = borda ? A[4] : dx < 0 ? A[3] : A[2];
      if (!carregado && 12 - dy <= cheio * 25) cor = borda ? N.ciano2 : '#3a97de';
      if (carregado) cor = centro ? '#ffffff' : borda ? (dx < 0 ? '#e3f9ff' : N.ciano2) : aresta ? '#c4fbff' : (dx < 0 ? '#86d6ff' : nucleo);
      b(C + dx, FY + dy, 1, 1, cor);
    }
  }
  if (!carregado) return;
  for (let k = 1; k < 24; k += 2) {
    const a = k / 24 * 2 * Math.PI, r = 16 + pulso * 2;
    b(Math.round(C + Math.cos(a) * r), Math.round(FY + Math.sin(a) * r), 1, 1, pulso > 1 ? '#e3f9ff' : '#5ff4ff66');
  }
  for (let k = 0; k < 3; k++) {
    const fase = ((t / 1300) + k / 3) % 1, x = C + Math.round(Math.sin(k * 2.1 + t / 500) * 6), y = Math.round(FY - 18 - fase * 44);
    b(x, y, 1, 1, fase < 0.6 ? '#e3f9ff' : '#5ff4ff88'); b(x, y + 1, 1, 1, '#5ff4ff44');
  }
}
// O ladrilho que voa na abertura: a plaqueta com o ícone, centrada em (x, y), em unidades da rua.
function ladrilhoDaRua(b, x, y, arte, atras, cor) {
  const quadro = quadroDaPlaqueta(b, fina(x), fina(y), cor, atras ? '#0a1430' : '#0d1a38');
  iconeNaPlaqueta(b, arte, quadro, atras ? '#86d6ff' : '#e3f9ff');
}
// Uma linha pontilhada em pixels da arte, com um pulso que corre por ela.
function linhaPontilhadaDaRua(b, x0, y0, x1, y1, avanco, cor, pulso) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const forte = Math.abs(i - (avanco % 1) * n) < 6;
    if (!forte && i % 3) continue;
    b(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, forte ? pulso : cor);
  }
}

// Um quadro da cidade no instante t (em ms desde o começo da abertura; depois de `cena.fim` ela está acesa e viva).
// `cena`: {largura, posicoes, construcoes, hora, tempo, emAlerta, diaLimpo, show (quando começa o show de fogos), voos, fim, camadas:{fundoApagado, fundoAceso,
// construcoesApagadas, construcoesAcesas}} e o núcleo (nucleoDaRua), em unidades da rua; as camadas e o quadro são
// pintados em pixels da arte. `destaque`: o lugar para onde o farol aponta; `alerta`: se ele aponta um atraso (o farol
// e o feixe ficam vermelhos); `avanco`: o pulso que corre pelo feixe.
function pintarQuadroDaRua(ctx, cena, t, {destaque = null, alerta = false, avanco = 0} = {}) {
  const T = TEMPOS_DA_ABERTURA, N = NEON_DA_RUA, h = HORAS_DA_RUA[cena.hora], A = h.aco;
  const {largura, cx, fy, topo, voos, fim, camadas, construcoes, posicoes} = cena;
  const {b} = pincelDaRua(ctx), aberta = t >= fim, metade = largura / 2 + 4;
  const L = fina(largura), H = fina(ALTURA_DA_RUA), CH = fina(CHAO_DA_RUA), C = fina(cx), FY = fina(fy);
  ctx.save();
  ctx.fillStyle = h.ceu[0]; ctx.fillRect(0, 0, L, H);
  // O tranco do clarão.
  if (t >= T.flash && t < T.flash + 180) ctx.translate(Math.floor(t / 30) % 2 ? 2 : -2, Math.floor(t / 45) % 2 ? 2 : 0);
  ctx.drawImage(camadas.fundoApagado, 0, 0);
  // A energia corre pelo deque, do núcleo para as pontas.
  if (t >= T.energia) {
    const r = fina(suaveNaRua((t - T.energia) / T.energiaDura) * metade);
    ctx.drawImage(camadas.fundoAceso, C - r, CH, r * 2, H - CH, C - r, CH, r * 2, H - CH);
    if (t < T.energia + T.energiaDura) for (const x of [C - r, C + r]) { b(x - 6, CH + 4, 13, 1, N.ciano); b(x - 2, CH + 2, 5, 5, '#e3f9ff'); b(x - 1, CH + 3, 3, 3, '#ffffff'); }
  }
  // Depois do clarão, a cidade acende em onda a partir do núcleo.
  if (t >= T.flash) {
    const r = fina(suaveNaRua((t - T.flash) / T.cidadeDura) * metade);
    ctx.drawImage(camadas.fundoAceso, C - r, 0, r * 2, CH, C - r, 0, r * 2, CH);
  }
  // O núcleo carrega: a luz sobe pelo conduto.
  if (t >= T.carga && t < T.flash + 200) {
    const u = Math.min(1, (t - T.carga) / (T.flash - T.carga)), y = fina(CHAO_DA_RUA - u * (CHAO_DA_RUA - topo + 6));
    b(C - 4, y, 2, CH - y, '#5ff4ff88'); b(C + 2, y, 2, CH - y, '#5ff4ff88'); b(C - 2, y, 4, CH - y, '#e3f9ff');
    b(C - 3, y - 2, 6, 3, '#ffffff');
  }
  // O trem do monotrilho, a cada 9 segundos, e os carros voadores, quando a cidade já tem energia.
  if (aberta && ((t - fim) % 9000) < 2600) {
    const x = fina(-46 + ((t - fim) % 9000) / 2600 * (largura + 92)), y = CH - 82;
    b(x, y, 82, 9, A[5]); b(x, y, 82, 1, '#8a89a6'); b(x, y + 6, 82, 1, N.ciano2); b(x, y + 9, 82, 1, A[3]);
    b(x + 82, y + 1, 3, 9, A[4]); b(x + 85, y + 3, 2, 6, A[4]); b(x + 87, y + 5, 1, 3, A[4]);
    for (let k = 0; k < 6; k++) {
      const wx = x + 5 + k * 12;
      b(wx, y + 2, 7, 3, N.ambar); b(wx, y + 2, 7, 1, '#ffe2ae');
      if (k % 2) b(wx + 2, y + 3, 2, 2, '#8a6a4a');
      b(wx + 9, y + 1, 1, 6, A[4]);
    }
    b(x + 87, y + 4, 1, 2, N.creme); b(x + 88, y + 4, 4, 2, '#fff4d444');
  }
  if (t >= T.flash + 300) {
    [{y:28, v:0.028, n:3}, {y:44, v:-0.04, n:4}, {y:62, v:0.022, n:3}, {y:118, v:-0.03, n:3}].forEach((f, j) => {
      for (let k = 0; k < f.n; k++) {
        if (t < T.flash + 300 + (j * f.n + k) * 260) continue;
        const volta = largura + 40, base = (k * volta / f.n + j * 57 + (t - T.flash) * f.v) % volta;
        const x = fina((base + volta) % volta - 20), y = fina(f.y), frente = f.v > 0;
        b(x, y, 8, 2, A[5]); b(x + 2, y - 2, 4, 2, A[4]); b(x + (frente ? 4 : 2), y - 2, 2, 1, '#9fdcff88');
        b(x + 1, y + 2, 6, 1, '#5ff4ff33');
        b(frente ? x + 8 : x - 1, y, 1, 1, N.creme); b(frente ? x + 9 : x - 3, y, 2, 1, '#fff4d444');
        b(frente ? x - 1 : x + 8, y + 1, 1, 1, N.vermelho);
      }
    });
  }
  pintarCeuDoTempo(b, cena, t);
  // As construções: cada uma acende quando o seu lugar pousa, piscando como néon.
  ctx.drawImage(camadas.construcoesApagadas, 0, 0);
  for (const v of voos) {
    const d = t - v.pousa;
    if (d < 0 || (d < 200 && Math.floor(d / 50) % 2)) continue;
    const c = construcoes[v.i], x0 = fina(posicoes[v.i] - 7), alto = fina(CHAO_DA_RUA - c.alto - 17), w = fina(c.largura + 14), hh = CH - alto + 2;
    ctx.drawImage(camadas.construcoesAcesas, x0, alto, w, hh, x0, alto, w, hh);
  }
  // A coluna de luz do clarão, do farol até o alto do céu.
  if (t >= T.flash && t < T.flash + T.coluna) {
    const u = (t - T.flash) / T.coluna, meia = Math.max(0, Math.round(10 * (1 - u)));
    b(C - meia - 4, 0, meia * 2 + 8, FY, '#5ff4ff44');
    b(C - meia, 0, meia * 2, FY, u < 0.5 ? '#ffffff' : '#e3f9ff');
  }
  // O anel e os lugares: atrás do farol, o farol, na frente. O anel some em pedaços quando o último lugar parte.
  const ultima = Math.max(...voos.map(v => v.sai)), some = (t - ultima) / 300;
  const anel = frente => {
    if (t < T.icones || some >= 1) return;
    for (let a = 0; a < 280; a++) {
      if (a % 4 || (some > 0 && (a * 37 % 100) / 100 < some)) continue;
      const ang = a / 280 * 2 * Math.PI + (t - T.icones) * GIRO_DA_ABERTURA;
      if ((Math.sin(ang) > 0) !== frente) continue;
      b(fina(cx + cena.rx * Math.cos(ang)), fina(fy + cena.ry * Math.sin(ang)), 2, 1, frente ? N.ciano : '#2b6f9a');
    }
  };
  const lugares = voos.map(v => [v, lugarNaAbertura(cena, v, t)]).filter(l => l[1]);
  anel(false);
  for (const [v, onde] of lugares) if (onde.atras) ladrilhoDaRua(b, onde.x, onde.y, v.arte, true, '#2b6f9a');
  pintarFarolDaRua(b, cena, t, alerta);
  anel(true);
  for (const [v, onde] of lugares) if (onde.voando) for (let k = 1; k <= 6; k++) {
    const antes = lugarNaAbertura(cena, v, t - k * 20);
    if (antes?.voando) b(fina(antes.x), fina(antes.y), k < 3 ? 2 : 1, k < 3 ? 2 : 1, k < 4 ? '#86d6ff' : '#3a97de');
  }
  for (const [v, onde] of lugares) if (!onde.atras) ladrilhoDaRua(b, onde.x, onde.y, v.arte, false, cena.emAlerta?.includes(v.id) ? N.vermelho : N.ciano);
  // O feixe do farol até a construção em destaque.
  const i = aberta && destaque ? construcoes.findIndex(c => c.id === destaque) : -1;
  if (i >= 0) {
    const cxDela = fina(posicoes[i] + Math.floor(construcoes[i].largura / 2)), y = fina(CHAO_DA_RUA - construcoes[i].alto - 16);
    linhaPontilhadaDaRua(b, C, FY + 14, cxDela, y, avanco, alerta ? '#ff4d5e99' : '#5ff4ff99', alerta ? '#ffd0d4' : '#ffffff');
    if (alerta && Math.floor(t / 400) % 2) b(cxDela - 14, y, 30, 1, N.vermelho);
  }
  // As faíscas de cada pouso e o anel de choque do clarão.
  for (const v of voos) {
    const d = t - v.pousa;
    if (d < 0 || d >= 360) continue;
    const raio = 6 + d / 360 * 12;
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI / 5 + 0.3, dx = Math.cos(a), dy = Math.sin(a) * 0.8;
      b(fina(v.sx + dx * raio), fina(v.sy + dy * raio), 1, 1, k % 2 ? N.creme : N.ambar);
      b(fina(v.sx + dx * (raio - 1)), fina(v.sy + dy * (raio - 1)), 1, 1, '#f2c37f88');
    }
  }
  if (t >= T.flash && t < T.flash + 700) {
    const r = (t - T.flash) / 5;
    for (let k = 0; k < 128; k++) if ((k + Math.floor(t / 40)) % 3) {
      const a = k / 128 * 2 * Math.PI, y = fina(fy + Math.sin(a) * r * 0.45);
      if (y >= 0) b(fina(cx + Math.cos(a) * r), y, 1, 1, r > 90 ? '#2b6f9a' : '#86d6ff');
    }
  }
  pintarFogosDaRua(b, cena, t);
  pintarTempoNaFrente(b, cena, t);
  ctx.restore();
  // Os véus: a cidade sai do escuro, fica meio apagada até o clarão, e o clarão ofusca.
  const veu = t < T.escuro ? 1 - Math.floor(t / T.escuro * 3) / 3 : t < T.flash ? 0.35 : 0;
  if (veu) b(0, 0, L, H, 'rgba(8,6,18,' + veu.toFixed(2) + ')');
  if (t >= T.flash && t < T.flash + 70) b(0, 0, L, H, 'rgba(240,252,255,.85)');
  else if (t >= T.flash + 70 && t < T.flash + 170) b(0, 0, L, H, 'rgba(95,244,255,.25)');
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
// Uma nuvem em pixels da arte: três calombos redondos sobre a base de pontas arredondadas, a sombra embaixo e a
// borda de cima pegando luz. Ocupa a mesma caixa de antes (w × 16).
function nuvemDaRua(b, x, y, w, [cor, sombra]) {
  // Cada calombo é uma meia elipse: `r` de altura e `largo` de meia largura.
  const calombo = (cx, topo, r, largo) => {
    for (let dy = 0; dy <= r; dy++) {
      const meia = Math.round(largo * Math.sqrt(1 - ((r - dy) / r) ** 2));
      b(cx - meia, topo + dy, meia * 2, 1, cor);
      if (dy === 1) b(cx - meia + 1, topo + dy, Math.max(1, meia - 1), 1, '#ffffff22');
    }
  };
  calombo(x + Math.round(w * 0.55), y, 10, Math.round(w * 0.26));
  calombo(x + Math.round(w * 0.27), y + 4, 6, Math.round(w * 0.2));
  calombo(x + Math.round(w * 0.8), y + 5, 5, Math.round(w * 0.16));
  b(x + 2, y + 9, w - 4, 1, cor); b(x, y + 10, w, 4, cor); b(x + 1, y + 14, w - 2, 1, sombra); b(x + 3, y + 15, w - 6, 1, sombra);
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
  if (peso !== 'clara') b(0, 0, fina(cena.largura), fina(CHAO_DA_RUA), ENCOBERTO_DA_RUA[luz][peso === 'escura' ? 1 : 0]);
  const volta = cena.largura + 80;
  for (let k = 0; k < quantas; k++) {
    const w = 22 + Math.floor(acasoDaRua(k + 1) * 26), y = 4 + Math.floor(acasoDaRua(k + 7) * 30);
    const x = (acasoDaRua(k + 3) * volta + t * (0.002 + acasoDaRua(k + 5) * 0.002)) % volta - 40;
    nuvemDaRua(b, fina(x), fina(y), fina(w), cores);
  }
  const raio = raioDaRua(cena, t);
  if (!raio) return;
  // O risco desce em zigue-zague de uma nuvem até a cidade ao longe.
  let x = fina(cena.largura * (0.1 + acasoDaRua(raio.k + 2) * 0.8)), y = 16;
  for (let passo = 0; y < 192; passo++) {
    const desvio = Math.round((acasoDaRua(raio.k * 31 + passo) - 0.5) * 12), comprimento = 10 + Math.floor(acasoDaRua(raio.k * 17 + passo) * 10);
    for (let i = 0; i < comprimento; i++) {
      const px = x + Math.round(desvio * i / comprimento);
      b(px - 2, y + i, 5, 1, '#9fc4ff44'); b(px, y + i, 1, 1, raio.forte ? '#ffffff' : '#dce8ff');
    }
    // De vez em quando o risco se bifurca num galho fino que se apaga no caminho.
    if (passo && acasoDaRua(raio.k * 7 + passo) < 0.45) {
      const lado = acasoDaRua(raio.k * 11 + passo) < 0.5 ? -1 : 1, galho = 6 + Math.floor(acasoDaRua(raio.k * 5 + passo) * 8);
      for (let i = 0; i < galho; i++) b(x + lado * Math.round(i * 0.8), y + i, 1, 1, i < galho / 2 ? '#dce8ff' : '#9fc4ff88');
    }
    x += desvio; y += comprimento;
  }
}
// Na frente: a chuva (leve, para não tapar a cidade), a neve, a névoa e o clarão do raio.
function pintarTempoNaFrente(b, cena, t) {
  const {largura, tempo, hora} = cena;
  if (CHUVOSOS_DA_RUA.includes(tempo)) {
    const forca = {garoa:0.06, chuva:0.11, trovoada:0.14}[tempo], comprimento = tempo === 'garoa' ? 4 : 6;
    const cor = hora === 'dia' ? '#f4f8ff8c' : '#a9bde870', fundo = CHAO_DA_RUA + 2, queda = fundo + 12, F = fina(fundo);
    for (let k = 0; k < Math.round(largura * forca * 1.5); k++) {
      const v = 0.09 + acasoDaRua(k + 11) * 0.05;
      const y = (acasoDaRua(k + 13) * queda + t * v) % queda - 10;
      const x = fina((acasoDaRua(k + 17) * (largura + 40) - y * 0.2 + largura + 40) % (largura + 40) - 20), Y = fina(y);
      // A gota afina para cima e tem a ponta de baixo mais clara.
      if (Y >= 0 && Y + comprimento <= F) {
        b(x, Y, 1, comprimento / 2, cor); b(x - 1, Y + comprimento / 2, 1, comprimento / 2, cor);
        b(x - 1, Y + comprimento - 1, 1, 1, hora === 'dia' ? '#ffffffcc' : '#d6e2ffaa');
      }
      else if (y < fundo + 3 && tempo !== 'garoa') {
        // O respingo em coroa e, no deque, a marola que se abre para os dois lados.
        b(x - 3, F - 2, 1, 1, cor); b(x + 2, F - 2, 1, 1, cor); b(x - 2, F - 3, 1, 1, cor); b(x + 1, F - 3, 1, 1, cor);
        b(x - 1, F - 4, 1, 1, cor); b(x, F - 4, 1, 1, cor);
        b(x - 5, F + 3, 3, 1, cor); b(x + 3, F + 3, 3, 1, cor);
      }
    }
  } else if (tempo === 'neve') {
    // A neve assentada na beira do deque, em montinhos.
    const beira = fina(CHAO_DA_RUA);
    for (let x = 0; x < fina(largura); x += 3) b(x, beira - 1 - (acasoDaRua(x * 0.13) < 0.3 ? 1 : 0), 3, 1 + (acasoDaRua(x * 0.13) < 0.3 ? 1 : 0), '#ffffffbb');
    for (let k = 0; k < Math.round(largura * 0.14); k++) {
      const v = 0.012 + acasoDaRua(k + 11) * 0.012, queda = CHAO_DA_RUA + 6;
      const y = (acasoDaRua(k + 13) * queda + t * v) % queda;
      const x = acasoDaRua(k + 17) * largura + Math.sin(t / 900 + k) * 2, X = fina(x), Y = fina(y);
      if (Y < 1) continue;
      // Os flocos grandes são estrelinhas de seis braços em miniatura; os médios, um ponto com halo; os pequenos, um ponto.
      if (k % 3 === 0) {
        b(X - 1, Y, 3, 1, '#ffffffdd'); b(X, Y - 1, 1, 3, '#ffffffdd');
        b(X - 1, Y - 1, 1, 1, '#ffffff66'); b(X + 1, Y + 1, 1, 1, '#ffffff66'); b(X + 1, Y - 1, 1, 1, '#ffffff66'); b(X - 1, Y + 1, 1, 1, '#ffffff66');
      } else if (k % 3 === 1) { b(X, Y, 2, 2, '#ffffffbb'); b(X - 1, Y, 1, 2, '#ffffff33'); b(X + 2, Y, 1, 2, '#ffffff33'); }
      else b(X, Y, 1, 1, '#ffffff99');
    }
  } else if (tempo === 'nevoa') {
    const cor = hora === 'dia' ? '#f2f0f61f' : '#cfc9e01a';
    for (const [y, v] of [[130, 0.004], [156, -0.003], [178, 0.005]]) {
      const desvio = (t * v) % 32, Y = fina(y);
      for (let x = -32 + desvio; x < largura; x += 32) { const X = fina(x); b(X + 2, Y - 1, 40, 1, cor); b(X, Y, 44, 6, cor); b(X + 2, Y + 6, 40, 1, cor); }
    }
  }
  if (raioDaRua(cena, t)?.forte) b(0, 0, fina(largura), fina(ALTURA_DA_RUA), 'rgba(226,236,255,.22)');
}

// ---- Os fogos do farol ----
// Cada foguete sai do farol, sobe até um ponto do céu deixando rastro e estoura num anel de faíscas que cai e se
// apaga, com um segundo anel de outra cor por dentro. O show tem 12 foguetes: oito em sequência e o final, quatro
// quase juntos. À noite, com o dia limpo, sobem de 1 a 3 a cada 14 segundos. As posições são em unidades da rua.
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
  const ponto = (x, y, cor) => { const Y = fina(y); if (Y >= 0) b(fina(x), Y, 1, 1, cor); };
  for (const f of foguetesDaRua(cena, t)) {
    const d = t - f.sai;
    if (d < F.subida) {
      // A subida: a cabeça clara e um rastro que esmaece; o farol pisca na saída.
      if (d < 80) b(fina(x0) - 4, fina(y0) - 2, 9, 5, '#ffffff');
      const onde = dd => { const u = 1 - (1 - Math.max(0, dd) / F.subida) ** 2; return [x0 + (f.x1 - x0) * u, y0 + (f.y1 - y0) * u]; };
      for (let i = 8; i >= 1; i--) { const [x, y] = onde(d - i * 15); ponto(x, y, f.cor + ['', 'ee', 'cc', 'aa', '88', '66', '44', '33', '22'][i]); }
      const [x, y] = onde(d);
      ponto(x, y, '#ffffff');
      continue;
    }
    // O estouro: as faíscas abrem rápido, caem com o peso e cintilam antes de apagar.
    const e = (d - F.subida) / F.estouro;
    if (e < 0.08) {
      // O clarão do estouro: uma cruz branca com um halo da cor.
      const X = fina(f.x1), Y = fina(f.y1);
      b(X - 6, Y - 6, 13, 13, f.cor + '44'); b(X - 4, Y, 9, 1, '#ffffff'); b(X, Y - 4, 1, 9, '#ffffff'); b(X - 1, Y - 1, 3, 3, '#ffffff');
    }
    const abre = 1 - (1 - e) ** 3, alcance = (12 + f.n * 0.8) * abre, queda = e * e * 14;
    const alfa = Math.max(24, Math.round((1 - e * e) * 255)).toString(16).padStart(2, '0');
    for (let p = 0; p < f.n; p++) {
      if (e > 0.6 && (p + Math.floor(t / 90)) % 3 === 0) continue;
      const a = p / f.n * 2 * Math.PI + f.k, cx = Math.cos(a), cy = Math.sin(a) * 0.9;
      const cor = (e < 0.12 ? '#ffffff' : f.cor) + alfa;
      ponto(f.x1 + cx * alcance, f.y1 + cy * alcance + queda, cor);
      // No começo cada faísca é um risco, que encolhe até virar ponto.
      if (e < 0.45) for (const [atras, tom] of [[0.75, cor], [1.5, cor], [2.25, f.cor + '99'], [3, f.cor + '66']]) {
        ponto(f.x1 + cx * (alcance - atras), f.y1 + cy * (alcance - atras) + queda, tom);
      }
      if (p % 2 === 0 && e < 0.7) ponto(f.x1 + cx * alcance * 0.55, f.y1 + cy * alcance * 0.55 + queda * 0.8, f.dentro + alfa);
      // Na queda, uma em cada três faíscas solta uma garoa de purpurina que cintila e escorre para baixo.
      if (p % 3 === 0 && e > 0.3 && e < 0.85) for (let g = 1; g <= 3; g++) {
        if ((p + g + Math.floor(t / 70)) % 2) ponto(f.x1 + cx * alcance, f.y1 + cy * alcance + queda + g * 1.5, f.cor + ['', 'aa', '66', '33'][g]);
      }
    }
  }
}
