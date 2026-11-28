import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio','cenas-tematicas','cenarios-ilustrados','capas-das-pastas','projetos','mover','recorrentes', 'vault']) {
  runInContext(readFileSync(new URL('../src/'+nome+'.js', import.meta.url), 'utf8'), ctx);
}

function desenho(caminho, escolhas) {
  const cena = ctx.composicaoDaCapa(caminho, escolhas);
  return createHash('sha256').update(pixelsDaCena(cena)).update(cena.cores.join(',')).digest('hex');
}

// Os pintores escrevem na grade de 288 × 96 com o contexto escalado para a tela fina (FINO_DAS_CAPAS vezes): cada
// retângulo tem de cair em pixels inteiros da tela fina.
const FINO = runInContext('FINO_DAS_CAPAS', ctx), LARGURA = 288 * FINO, ALTURA = 96 * FINO;
function pixelsDaCena(cena) {
  const pixels = new Uint8Array(LARGURA * ALTURA);
  const tela = {fillRect(...medidas) {
    const cor = cena.cores.indexOf(this.fillStyle), [x, y, largura, altura] = medidas.map(v => v * FINO);
    assert.ok(cor >= 0 && [x,y,largura,altura].every(Number.isInteger));
    for (let linha = Math.max(0, y); linha < Math.min(ALTURA, y + altura); linha++) {
      const inicio = Math.max(0,x), fim = Math.min(LARGURA,x + largura);
      if (fim > inicio) pixels.fill(cor, linha * LARGURA + inicio, linha * LARGURA + fim);
    }
  }};
  ctx.pintarPaisagem(tela, cena);
  ctx.pintarMovimentoDaCapa(tela, cena);
  return pixels;
}

test('a arte se mantém ao reabrir e varia com o caminho mesmo dentro de cada tema', () => {
  for (const tema of ['bosque','litoral','serra','cidade','rock','horror','game','space','tecnologia']) {
    const a = 'Coleção/Um/Gravura', b = 'Coleção/Dois/Gravura';
    const escolhas = ctx.temasDasPastas([tema+'|'+a, tema+'|'+b]);
    const original = desenho(a, escolhas);
    assert.equal(desenho(a.normalize('NFD').toUpperCase(), escolhas), original);
    assert.notEqual(desenho(b, escolhas), original);
    assert.equal(desenho(a, ctx.temasDasPastas(ctx.linhasDosTemas(escolhas))), original);
  }
});

test('o tema acompanha o vault e voltar a automático recupera a composição original', () => {
  const pasta = 'Leituras/Arte: Tinta | Papel';
  const ler = linhas => ctx.organizacaoDoVault({aios_temas_das_capas:linhas}).capas;
  const auto = ctx.composicaoDaCapa(pasta, ler()).tema;
  const tema = auto === 'serra' ? 'bosque' : 'serra';
  const mapa = ler(['toString|x', 'bosque|../fora', null, tema+'|'+pasta]);
  assert.equal(mapa.size, 1);
  assert.equal(ctx.composicaoDaCapa(pasta, mapa).tema, tema);
  assert.deepEqual(Array.from(ctx.linhasDosTemas(mapa)), [tema+'|'+pasta]);
  mapa.delete(ctx.Dominio.paraComparar(pasta));
  assert.equal(ctx.composicaoDaCapa(pasta, ler(ctx.linhasDosTemas(mapa))).tema, auto);
  assert.equal(ctx.caminhoDaCapaDoProjeto({caminho:pasta+'/Projeto.md'}),pasta);
});

test('o automático usa o nome mais próximo e preserva as paisagens anteriores em pastas genéricas', () => {
  const amostras = [['Rock and Roll/Ensaios','rock'],['CINEMA_TERROR','horror'],['Jogos/Plataforma','game'],
    ['Ciência/Astronomia','space'],['TECNOLOGIA/Robótica','tecnologia'],['Software/Game','game']];
  for(const [caminho,tema] of amostras) {
    assert.equal(ctx.composicaoDaCapa(caminho,new Map()).tema,tema);
    const manual = ctx.temasDasPastas(['litoral|'+caminho]);
    assert.equal(ctx.composicaoDaCapa(caminho,manual).tema,'litoral');
  }
  const neutra = 'Recursos/Workspace';
  const sortear = ctx.sorteioDaCapa(ctx.sementeDaCapa(neutra));
  assert.equal(ctx.composicaoDaCapa(neutra,new Map()).tema,['bosque','litoral','serra','cidade'][sortear(0,3)]);
});

const catalogo = runInContext('cenariosPorTema',ctx);

test('irmãs de cada tema percorrem todo o repertório antes de repetir, inclusive as pastas vazias', () => {
  for (const [tema, cenarios] of Object.entries(catalogo)) {
    const pastas = Array.from({length:cenarios.length*2}, (_,i) => 'Coleção/Grupo/Pasta '+(i+1));
    const escolhas = ctx.temasDasPastas(pastas.map(p=>tema+'|'+p));
    const distribuicao = ctx.distribuirCenarios(pastas, escolhas);
    const invertida = ctx.distribuirCenarios([...pastas].reverse().map(p=>p.normalize('NFD').toUpperCase()), escolhas);
    const outras = ctx.distribuirCenarios([...pastas,'Coleção/Outra/Pasta 1',pastas[0]+'/Material'], escolhas);
    const atribuidas = pastas.map(p => {
      const chave = ctx.Dominio.paraComparar(p);
      const cenario = distribuicao.get(chave);
      assert.equal(invertida.get(chave), cenario);
      assert.equal(outras.get(chave), cenario);
      assert.equal(ctx.composicaoDaCapa(p, escolhas, distribuicao).cenario, cenario);
      return cenario;
    });
    const esperados = [...cenarios].sort();
    assert.deepEqual(atribuidas.slice(0,cenarios.length).sort(), esperados);
    assert.deepEqual(atribuidas.slice(cenarios.length).sort(), esperados);
  }
});

test('as 32 cenas têm desenhos distintos mesmo com a semente fixa e as cores comparadas pela posição na paleta', () => {
  const formas = new Set();
  const caminho = 'Coleção/Gravura', chave = ctx.Dominio.paraComparar(caminho);
  for(const [tema, cenarios] of Object.entries(catalogo)) {
    const escolhas = ctx.temasDasPastas([tema+'|'+caminho]);
    for(const cenario of cenarios) {
      const cena = ctx.composicaoDaCapa(caminho, escolhas, new Map([[chave,cenario]]));
      const pixels = pixelsDaCena(cena);
      assert.ok(new Set(pixels).size >= 5, cenario);
      formas.add(createHash('sha256').update(pixels).digest('hex'));
    }
  }
  assert.equal(formas.size,32);
});
