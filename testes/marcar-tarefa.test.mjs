import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio', 'capas-das-pastas', 'kanban', 'marcar-tarefa', 'projetos', 'mover', 'recorrentes', 'vault']) {
  runInContext(readFileSync(new URL('../src/'+nome+'.js', import.meta.url), 'utf8'), ctx);
}
const hoje = '2026-11-19';
const indice = runInContext('exemploDoDia', ctx)(hoje, runInContext('organizacaoDoVault()', ctx));

test('a tarefa em andamento perde a tag no texto e conserva a chave depois de marcada', () => {
  const emAndamento = indice.tarefas.find(item => item.tarefa.texto.startsWith('#em-andamento'));
  assert.equal(runInContext('textoDaTarefa', ctx)(emAndamento.tarefa), 'Conferir os materiais');
  assert.equal(runInContext('tarefaEmAndamento', ctx)(emAndamento.tarefa), true);
  assert.equal(runInContext('chaveDaTarefa', ctx)(emAndamento), JSON.stringify([emAndamento.nota.caminho, emAndamento.tarefa.linha]));
});

test('o dia só fica limpo quando havia tarefa para hoje e todas foram feitas', () => {
  const diaLimpo = runInContext('diaLimpo', ctx);
  const tarefa = (data, feita) => ({data, tarefa:{feita}});
  assert.equal(diaLimpo(indice.tarefas, hoje), false);
  assert.equal(diaLimpo([], hoje), false);
  assert.equal(diaLimpo([tarefa('2026-11-18', false)], hoje), false);
  assert.equal(diaLimpo([tarefa(hoje, true), tarefa(hoje, false)], hoje), false);
  assert.equal(diaLimpo([tarefa(hoje, true), tarefa('2026-11-18', false)], hoje), true);
});
