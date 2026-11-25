import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({});
runInContext(readFileSync(new URL('../src/ceu.js', import.meta.url), 'utf8'), ctx);
const rodar = expressao => runInContext(expressao, ctx);

test('a hora do dia escolhe a luz da capa', () => {
  const momento = rodar('momentoDoDia');
  assert.deepEqual([0, 4.9, 5, 6.9, 7, 12, 17.4, 17.5, 19.4, 19.5, 23].map(momento),
    ['noite','noite','aurora','aurora','dia','dia','dia','entardecer','entardecer','noite','noite']);
});

test('o tempo da previsão e a saúde do projeto viram um clima conhecido', () => {
  const tempo = rodar('tempoDaCena'), clima = rodar('climaDoProjeto');
  assert.equal(tempo('poucas'), 'limpo');
  assert.equal(tempo('gelada'), 'garoa');
  assert.equal(tempo('ativar'), null);
  assert.equal(clima('atrasado'), 'trovoada');
  assert.equal(clima('pausado', 'pausado'), 'neve');
  assert.equal(clima('pausado', 'ideia'), 'parcial');
  assert.equal(clima('concluido'), 'estrelas');
  assert.equal(clima('desconhecido'), 'parcial');
});
