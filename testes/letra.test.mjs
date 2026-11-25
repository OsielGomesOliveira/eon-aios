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
  assert.match(html, /viewBox="0 0 26 7"/);
  assert.match(html, /aria-hidden="true"/);
});
