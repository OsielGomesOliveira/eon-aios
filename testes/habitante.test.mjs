import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({});
runInContext(readFileSync(new URL('../src/habitante.js', import.meta.url), 'utf8'), ctx);
const rodar = expressao => runInContext(expressao, ctx);

test('o atlas do pinguim tem o tamanho das células e uma linha por ação', () => {
  const png = readFileSync(new URL('../pinguim/pinguim.png', import.meta.url));
  const {largura, altura, colunas, linhas} = rodar('ATLAS_DO_PINGUIM');
  assert.equal(png.readUInt32BE(16), largura * colunas);
  assert.equal(png.readUInt32BE(20), altura * linhas);
  const acoes = Object.values(rodar('ACOES_DO_PINGUIM'));
  assert.deepEqual(acoes.map(a => a.linha).sort((a, b) => a - b), [...Array(linhas).keys()]);
  assert.ok(acoes.every(a => a.quadros >= 2 && a.quadros <= colunas));
});

test('cada ação do atlas tem a sua linha no CSS', () => {
  const css = readFileSync(new URL('../src/estilo.css', import.meta.url), 'utf8');
  for (const [pose, {linha}] of Object.entries(rodar('ACOES_DO_PINGUIM'))) {
    if (linha === 0) continue;
    const valor = linha === 9 ? '100%' : 'calc(100%*'+linha+'/9)';
    assert.ok(new RegExp('data-pose='+pose+'\\][^{]*\\.corpo-do-habitante\\{background-position[^}]*'+valor.replace(/[()*%/]/g, '\\$&')).test(css), pose);
  }
});

test('a pose do momento: dorme à noite, guarda-chuva na chuva, sorvete acima de 28 °C', () => {
  const pose = rodar('poseDoMomento');
  assert.equal(pose('noite', 'chuva', 31), 'dormindo');
  assert.equal(pose('dia', 'garoa', 31), 'guarda-chuva');
  assert.equal(pose('dia', 'limpo', 29), 'sorvete');
  assert.equal(pose('dia', 'limpo', 28), 'parado');
  assert.equal(pose('entardecer', undefined, null), 'parado');
});

test('café de manhã e música no resto do dia', () => {
  const variacao = rodar('variacaoDoParado');
  assert.equal(variacao(5), 'cafe');
  assert.equal(variacao(10.9), 'cafe');
  assert.equal(variacao(11), 'musica');
  assert.equal(variacao(16.5), 'musica');
});

test('a ordem das poses: comemoração, escrita, momento e, por último, a variação do parado', () => {
  const pose = estado => rodar('poseDoHabitante')(estado);
  assert.equal(pose({comemoracao:'dia-limpo', escrevendo:true, momento:'noite'}), 'dia-limpo');
  assert.equal(pose({escrevendo:true, momento:'noite', tempo:'chuva'}), 'escrevendo');
  assert.equal(pose({momento:'dia', tempo:'chuva', variacao:'musica'}), 'guarda-chuva');
  assert.equal(pose({momento:'dia', temperatura:30, variacao:'cafe'}), 'sorvete');
  assert.equal(pose({momento:'dia', variacao:'cafe'}), 'cafe');
  assert.equal(pose({momento:'dia'}), 'parado');
  assert.equal(pose(), 'parado');
});
