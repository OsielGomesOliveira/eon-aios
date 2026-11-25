import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({});
runInContext(readFileSync(new URL('../src/recompensa.js', import.meta.url), 'utf8'), ctx);
const blocos = (f, t) => ({...runInContext('blocosDoProgresso', ctx)(f, t)});

test('um bloco por tarefa até dez; acima disso, frações que só enchem quando feitas', () => {
  assert.deepEqual(blocos(1, 3), {cheios:1, vazios:2});
  assert.deepEqual(blocos(0, 0), {cheios:0, vazios:0});
  assert.deepEqual(blocos(19, 20), {cheios:9, vazios:1});
  assert.deepEqual(blocos(20, 20), {cheios:10, vazios:0});
  assert.deepEqual(blocos(1, 40), {cheios:0, vazios:10});
  const barra = runInContext('barraDeBlocos', ctx);
  assert.equal(barra(2, 2), '<span class="barra-de-blocos completa" aria-hidden="true"><i class="cheio"></i><i class="cheio"></i></span>');
  assert.equal(barra(0, 0), '');
});
