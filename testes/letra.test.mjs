import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({});
runInContext(readFileSync(new URL('../src/letra.js', import.meta.url), 'utf8'), ctx);
const rodar = expressao => runInContext(expressao, ctx);
const letra = c => [...rodar('letraEmPixels')(c)];

test('toda letra tem 12 linhas da mesma largura, e o acento cabe nela', () => {
  for (const c of 'AÁÃÇaáãçíÍêõüg0123456789:.,-?') {
    const linhas = letra(c);
    assert.equal(linhas.length, 12, c);
    assert.ok(linhas.every(l => l.length === linhas[0].length), c);
  }
  assert.equal(letra('í')[0].length, 3);
  assert.ok(!letra('í')[3].slice(0, 1).includes('#') && letra('í')[2].includes('#'));
  assert.ok(letra('Á')[0].includes('#') && !letra('A')[0].includes('#'));
  assert.ok(letra('ç')[10].includes('#') && letra('Ç')[11].includes('#'));
});

test('o recorte guarda só as linhas usadas, igual para todas as palavras', () => {
  const recorte = t => JSON.parse(JSON.stringify(rodar('recorteDoLetreiro')(t)));
  assert.deepEqual(recorte('01:38'), {topo:3, fundo:9});
  assert.deepEqual(recorte('Projetos'), {topo:3, fundo:11});
  assert.deepEqual(recorte('Áreas'), {topo:0, fundo:9});
  assert.deepEqual(recorte('Início'), {topo:2, fundo:9});
});

test('o letreiro guarda o texto escapado e desenha uma imagem por palavra', () => {
  const html = rodar('letreiro')('Notas & <ideias>', 'titulo');
  assert.match(html, /^<span class="letreiro titulo"><span class="texto-do-letreiro">Notas &amp; &lt;ideias&gt;<\/span>/);
  assert.equal(html.match(/<svg /g).length, 3);
  // O quadro é o da letra fina (o dobro), e o tamanho na tela segue as medidas de sempre.
  assert.match(html, /viewBox="0 0 52 14" style="--colunas:26;--linhas:7"/);
  assert.match(html, /class="letra-fina"/);
  assert.match(html, /class="letra-grossa" transform="scale\(2\)"/);
  assert.match(html, /aria-hidden="true"/);
});

test('a letra fina tem o dobro de linhas e colunas, o mesmo traço e as curvas arredondadas', () => {
  const fina = c => [...rodar('letraFinaEmPixels')(c)];
  for (const c of 'AÁçg08O') {
    const grossa = letra(c), dobro = fina(c);
    assert.equal(dobro.length, 24, c);
    assert.ok(dobro.every(l => l.length === grossa[0].length * 2), c);
  }
  // O canto do O deixa de ser um degrau de pixel inteiro: a linha de cima do arco já tem o miolo maior.
  const o = fina('O');
  assert.equal(o[6], '  ######  ');
  assert.equal(o[7], ' ######## ');
});
