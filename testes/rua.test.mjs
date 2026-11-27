import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

// A cidade do Início: o que cada construção mostra e diz, onde ela fica, se a pintura cabe na grade a qualquer hora
// e como a abertura do dia leva cada lugar até a sua construção.
const ctx = createContext({});
runInContext(readFileSync(new URL('../src/rua.js', import.meta.url), 'utf8'), ctx);
const { construcoesDaRua, medidasDaRua, pintarRua, escalaDoPinguimNaRua, ALTURA_DA_RUA, CHAO_DA_RUA, FINO_DA_RUA, CONSTRUCOES_DA_RUA, HORAS_DA_RUA,
  nucleoDaRua, voosDaAbertura, lugarNaAbertura, pintarQuadroDaRua, TEMPOS_DA_ABERTURA, alertasDaRua, raioDaRua, foguetesDaRua, FOGOS_DA_RUA } = runInContext(
  '({construcoesDaRua, medidasDaRua, pintarRua, escalaDoPinguimNaRua, ALTURA_DA_RUA, CHAO_DA_RUA, FINO_DA_RUA, CONSTRUCOES_DA_RUA, HORAS_DA_RUA, nucleoDaRua, voosDaAbertura, lugarNaAbertura, pintarQuadroDaRua, TEMPOS_DA_ABERTURA, alertasDaRua, raioDaRua, foguetesDaRua, FOGOS_DA_RUA})', ctx);
const copia = valor => JSON.parse(JSON.stringify(valor));
const dados = {
  entrada:{total:3, cartas:1}, projetos:{total:4, ativos:2, atrasados:1}, areas:{pastas:0, notas:5},
  resources:{notas:12, recentes:2}, archive:{notas:1, recentes:0}, novidades:{total:6, hoje:0},
  proprios:[{id:'lugar:Wiki', nome:'Wiki', notas:1}], notas:{total:40},
  teclas:{entrada:'0', projetos:'1', areas:'2', resources:'3', archive:'4', 'lugar:Wiki':'5'}
};

test('cada lugar vira uma construção, com o estado do vault no rótulo e a tecla do lugar', () => {
  const rua = copia(construcoesDaRua(dados));
  assert.deepEqual(rua.map(c => c.arte), ['correio', 'oficina', 'vila', 'biblioteca', 'sotao', 'banca', 'torre', 'placa']);
  assert.deepEqual(rua.map(c => c.tecla), ['0', '1', '2', '3', '4', '', '5', '']);
  assert.deepEqual(rua.map(c => c.rotulo), ['3 cartas · carta da semana', '2 ativos · 1 atrasado', '5 notas', '12 notas · 2 novas',
    '1 nota', '6 edições', '1 nota', '40 notas']);
  const vazia = copia(construcoesDaRua({...dados, entrada:{total:0, cartas:0}, projetos:{total:0, ativos:0, atrasados:0},
    areas:{pastas:2, notas:9}, novidades:{total:6, hoje:1}, proprios:[]}));
  assert.deepEqual(vazia.map(c => c.rotulo).slice(0, 3), ['Caixa vazia', 'Sem projetos', '2 áreas']);
  assert.equal(vazia[5].rotulo, '1 edição nova');
});

test('as tarefas atrasadas entram no rótulo do lugar e o farol aponta cada atraso, na ordem da rua', () => {
  const rua = copia(construcoesDaRua({...dados, atrasadas:{areas:2, projetos:1, notas:1}}));
  assert.deepEqual(rua.map(c => c.tarefasAtrasadas), [0, 1, 2, 0, 0, 0, 0, 1]);
  assert.equal(rua[2].rotulo, '5 notas · 2 tarefas atrasadas');
  assert.deepEqual(copia(alertasDaRua(rua)), [
    {id:'projetos', motivo:'Projetos: 1 projeto atrasado e 1 tarefa atrasada'},
    {id:'areas', motivo:'Areas: 2 tarefas atrasadas'},
    {id:'notas', motivo:'Notas: 1 tarefa atrasada'}
  ]);
  assert.deepEqual(copia(alertasDaRua(construcoesDaRua({...dados, projetos:{total:1, ativos:1, atrasados:0}}))), []);
});

test('a escala é inteira e as construções se espalham pela largura sem se tocar', () => {
  const larguras = copia(construcoesDaRua(dados)).map(c => c.largura);
  for (const tela of [375, 760, 1180, 1600]) {
    const {escala, largura, posicoes} = copia(medidasDaRua(tela, larguras));
    assert.ok(Number.isInteger(escala) && escala >= 1);
    assert.ok(largura * escala <= Math.max(tela, largura), 'a arte cabe na tela em ' + tela);
    posicoes.forEach((x, i) => {
      assert.ok(x >= 2, 'começa depois da borda');
      if (i) assert.ok(x >= posicoes[i - 1] + larguras[i - 1] + 2, 'não encosta na vizinha');
    });
    assert.ok(posicoes.at(-1) + larguras.at(-1) <= largura - 2, 'termina antes da borda');
  }
  assert.equal(medidasDaRua(1180, larguras).escala, 3);
});

// Um contexto de mentira que anota cada retângulo fora da grade (a pintura é em pixels da arte, FINO_DA_RUA por unidade
// da rua) e cada retângulo com medida quebrada, que borraria o pixel.
const ALTURA_DA_ARTE = ALTURA_DA_RUA * FINO_DA_RUA;
function grade(largura, fora) {
  const L = largura * FINO_DA_RUA;
  return {set fillStyle(_) {}, save() {}, restore() {}, translate() {}, drawImage() {},
    fillRect(x, y, w, h) {
      if (x < -16 || y < 0 || x + w > L + 60 || y + h > ALTURA_DA_ARTE || ![x, y, w, h].every(Number.isInteger)) fora.push([x, y, w, h]);
    }};
}
const sorteador = () => { let semente = 1; return (min, max) => min + (semente = (semente * 16807) % 2147483647) % (max - min + 1); };

test('a cidade cabe na grade a qualquer hora, apagada e acesa', () => {
  const rua = construcoesDaRua(dados);
  const {largura, posicoes} = medidasDaRua(760, rua.map(c => c.largura));
  assert.deepEqual(Object.keys(HORAS_DA_RUA).sort(), ['aurora', 'dia', 'entardecer', 'noite']);
  for (const hora of Object.keys(HORAS_DA_RUA)) for (const aceso of [false, true]) {
    const fora = [];
    pintarRua(grade(largura, fora), {largura, posicoes, construcoes:rua, hora, aceso, emAlerta:['projetos'], sortear:sorteador()});
    assert.deepEqual(fora, [], hora + (aceso ? ' acesa' : ' apagada'));
  }
  // A plaqueta de cada construção (13 pixels, centrada 9 acima do teto) fica abaixo do farol e dentro do céu.
  for (const [nome, {alto}] of Object.entries(CONSTRUCOES_DA_RUA)) assert.ok(CHAO_DA_RUA - alto - 15 > nucleoDaRua(760).fy + 10, nome + ' cabe no céu');
});

test('na abertura os lugares saem do farol e pousam do meio para as pontas, um de cada vez', () => {
  const rua = construcoesDaRua(dados);
  const {largura, posicoes} = medidasDaRua(1180, rua.map(c => c.largura));
  const nucleo = nucleoDaRua(largura);
  const {voos, fim} = copia(voosDaAbertura(rua, posicoes, nucleo.cx));
  const distancia = v => Math.abs(v.sx - nucleo.cx);
  voos.forEach((v, i) => { if (i) { assert.ok(distancia(v) >= distancia(voos[i - 1])); assert.ok(v.sai > voos[i - 1].sai); } });
  assert.equal(voos.length, rua.length);
  assert.ok(fim > Math.max(...voos.map(v => v.pousa)) && fim < 7000, 'a abertura dura menos de 7 segundos');
  const cena = {...nucleo, voos};
  const v = voos[0], nasce = TEMPOS_DA_ABERTURA.icones + v.i * TEMPOS_DA_ABERTURA.cadaIcone;
  assert.equal(lugarNaAbertura(cena, v, nasce - 1), null, 'antes de nascer não aparece');
  const saindo = lugarNaAbertura(cena, v, nasce);
  assert.deepEqual([Math.round(saindo.x), Math.round(saindo.y)], [nucleo.cx, nucleo.fy], 'nasce no farol');
  const chegando = lugarNaAbertura(cena, v, v.pousa - 1);
  assert.ok(chegando.voando && Math.abs(chegando.x - v.sx) < 1 && Math.abs(chegando.y - v.sy) < 1, 'pousa na plaqueta');
  assert.equal(lugarNaAbertura(cena, v, v.pousa), null, 'depois de pousar some no ladrilho da plaqueta');
});

test('cada quadro da abertura e da cidade acesa cabe na grade', () => {
  const rua = construcoesDaRua(dados);
  const {largura, posicoes} = medidasDaRua(760, rua.map(c => c.largura));
  const nucleo = nucleoDaRua(largura);
  const cena = {largura, posicoes, construcoes:rua, hora:'entardecer', precisa:'projetos', camadas:{}, ...nucleo, ...voosDaAbertura(rua, posicoes, nucleo.cx)};
  const fora = [];
  for (let t = 0; t < cena.fim + 10000; t += 37) pintarQuadroDaRua(grade(largura, fora), cena, t, {destaque:'projetos', alerta:true, avanco:t / 900});
  // O trem e os carros entram e saem pelas bordas; na altura, tudo fica dentro do céu e do deque.
  assert.deepEqual(fora.filter(([x, y, w, h]) => y < 0 || y + h > ALTURA_DA_ARTE || ![x, y, w, h].every(Number.isInteger)), []);
});

test('o tempo da previsão cabe na grade, e o raio só cai à noite, na tempestade', () => {
  const rua = construcoesDaRua(dados);
  const {largura, posicoes} = medidasDaRua(760, rua.map(c => c.largura));
  const nucleo = nucleoDaRua(largura);
  const base = {largura, posicoes, construcoes:rua, emAlerta:[], camadas:{}, ...nucleo, ...voosDaAbertura(rua, posicoes, nucleo.cx)};
  for (const tempo of ['limpo', 'parcial', 'nublado', 'nevoa', 'garoa', 'chuva', 'neve', 'trovoada']) for (const hora of ['dia', 'noite']) {
    const fora = [];
    for (let t = base.fim; t < base.fim + 9000; t += 113) pintarQuadroDaRua(grade(largura, fora), {...base, hora, tempo}, t);
    assert.deepEqual(fora.filter(([x, y, w, h]) => y < 0 || y + h > ALTURA_DA_ARTE || ![x, y, w, h].every(Number.isInteger)), [], tempo + ' de ' + hora);
  }
  const raios = (hora, tempo) => Array.from({length:4000}, (_, i) => raioDaRua({hora, tempo}, i * 10)).filter(Boolean).length;
  assert.ok(raios('noite', 'trovoada') > 0, 'à noite a tempestade tem raio');
  assert.equal(raios('dia', 'trovoada'), 0);
  assert.equal(raios('entardecer', 'trovoada'), 0);
  assert.equal(raios('noite', 'chuva'), 0);
});

test('no dia limpo o farol solta o show de fogos, e à noite segue soltando enquanto o dia estiver limpo', () => {
  const rua = construcoesDaRua(dados);
  const {largura, posicoes} = medidasDaRua(760, rua.map(c => c.largura));
  const nucleo = nucleoDaRua(largura);
  const base = {largura, posicoes, construcoes:rua, emAlerta:[], camadas:{}, ...nucleo, ...voosDaAbertura(rua, posicoes, nucleo.cx)};
  const vistos = (cena, de, ate) => { const ks = new Set(); for (let t = de; t < ate; t += 20) for (const f of foguetesDaRua(cena, t)) ks.add(f.k); return ks.size; };
  const show = {...base, hora:'dia', diaLimpo:true, show:base.fim + 500};
  assert.equal(vistos(show, 0, show.show + 12000), FOGOS_DA_RUA.show, 'o show solta todos os foguetes');
  assert.equal(vistos(show, show.show + 12000, show.show + 60000), 0, 'de dia, depois do show, o céu sossega');
  assert.ok(vistos({...base, hora:'noite', diaLimpo:true}, base.fim, base.fim + 60000) >= 4, 'à noite, com o dia limpo, sobem de tempos em tempos');
  assert.equal(vistos({...base, hora:'noite', diaLimpo:false}, base.fim, base.fim + 60000), 0, 'sem o dia limpo, nada');
  const fora = [];
  for (let t = show.show; t < show.show + 9000; t += 23) pintarQuadroDaRua(grade(largura, fora), {...show, hora:'noite'}, t);
  assert.deepEqual(fora.filter(([x, y, w, h]) => y < 0 || y + h > ALTURA_DA_ARTE || ![x, y, w, h].every(Number.isInteger)), []);
  for (const f of foguetesDaRua(show, show.show + 3000)) assert.ok(f.x1 > 0 && f.x1 < largura && f.y1 > 0, 'estoura dentro do céu');
});

test('na rua o pinguim tem o pixel um degrau menor que o da cena, nunca menos de 1 px', () => {
  assert.deepEqual([1, 2, 3, 4].map(escalaDoPinguimNaRua), [1, 1, 2, 3]);
});
