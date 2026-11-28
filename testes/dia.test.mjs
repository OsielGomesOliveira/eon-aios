import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

// As regras do dia: o clima de Hoje, a constelação, as lembranças, a carta, a fila da triagem e as ações do Ctrl+K.
const ctx = createContext({ TextEncoder, TextDecoder });
for (const nome of ['dominio', 'capas-das-pastas', 'projetos', 'mover', 'recorrentes', 'vault', 'busca', 'dia']) {
  runInContext(readFileSync(new URL('../src/' + nome + '.js', import.meta.url), 'utf8'), ctx);
}
const { ehCarta, BuscaDoVault } = runInContext('({ehCarta, BuscaDoVault})', ctx);
const copia = valor => JSON.parse(JSON.stringify(valor));
const nota = (caminho, modificado, extra = {}) => ({caminho, versao:{modificadoEm:new Date(modificado + 'T12:00:00').getTime()}, ...extra});

test('o resumo de Hoje diz os atrasos primeiro e depois o que falta de hoje', () => {
  const { resumoDoDia } = ctx;
  assert.equal(resumoDoDia({abertas:1, feitas:2, atrasadas:0}), '2 de 3 feitas');
  assert.equal(resumoDoDia({abertas:0, feitas:2, atrasadas:0}), 'dia limpo');
  assert.equal(resumoDoDia({abertas:0, feitas:0, atrasadas:1}), '1 tarefa atrasada');
  assert.equal(resumoDoDia({abertas:3, feitas:0, atrasadas:0}), '3 tarefas para hoje');
  assert.equal(resumoDoDia({}), 'nada marcado para hoje');
});

test('a constelação acende só os dias que já passaram com tudo feito', () => {
  const feita = {tarefa:{feita:true}}, aberta = {tarefa:{feita:false}};
  const atividades = new Map([['2026-11-16', [feita]], ['2026-11-17', [feita, aberta]], ['2026-11-19', [feita]], ['2026-11-21', [feita]]]);
  const dias = ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22'];
  const estrelas = copia(ctx.estrelasDaSemana(dias, atividades, '2026-11-20'));
  assert.deepEqual(estrelas.map(e => e.limpo), [true, false, false, true, false, false, false]);
  assert.deepEqual(estrelas.map(e => e.futuro), [false, false, false, false, false, true, true]);
});

test('o pinguim traz a diária de um ano atrás e uma nota antiga, a mesma o dia todo', () => {
  const { dataDeUmAnoAtras, notaAntigaDoDia, sementeDoDia } = ctx;
  assert.equal(dataDeUmAnoAtras('2026-11-23'), '2025-11-23');
  assert.equal(dataDeUmAnoAtras('2028-02-29'), '2027-02-28');
  assert.equal(sementeDoDia('2026-11-23'), sementeDoDia('2026-11-23'));
  const notas = [nota('3. Resources/A.md', '2026-01-02'), nota('3. Resources/B.md', '2025-05-10'),
    nota('3. Resources/Nova.md', '2026-11-01'), nota('0. Inbox/C.md', '2024-01-01'), nota('Sem data.md', '2020-01-01', {versao:{modificadoEm:0}})];
  const elegivel = n => n.caminho.startsWith('3. Resources/');
  const escolhida = notaAntigaDoDia(notas, '2026-11-23', elegivel);
  assert.ok(['3. Resources/A.md', '3. Resources/B.md'].includes(escolhida.caminho));
  assert.equal(notaAntigaDoDia(notas, '2026-11-23', elegivel).caminho, escolhida.caminho);
  assert.equal(notaAntigaDoDia(notas, '2026-11-23', n => n.caminho === '3. Resources/Nova.md'), null);
});

test('a carta da semana é a nota tipo carta mais nova desde a segunda; a triagem começa pela mais antiga', () => {
  const { cartaDaSemana, filaDaTriagem } = ctx;
  const notas = [nota('0. Inbox/Carta 1.md', '2026-11-16', {tipo:'carta'}), nota('0. Inbox/Carta 2.md', '2026-11-23', {tipo:'Carta'}),
    nota('0. Inbox/Ideia.md', '2026-11-23', {tipo:'nota'}), nota('0. Inbox/Velha.md', '2026-10-01')];
  assert.equal(cartaDaSemana(notas, '2026-11-23').caminho, '0. Inbox/Carta 2.md');
  assert.equal(cartaDaSemana(notas.slice(0, 1), '2026-11-23'), null);
  assert.equal(ehCarta(notas[2]), false);
  assert.deepEqual(Array.from(filaDaTriagem(notas), n => n.caminho), ['0. Inbox/Velha.md', '0. Inbox/Carta 1.md', '0. Inbox/Carta 2.md', '0. Inbox/Ideia.md']);
});

test('o Ctrl+K acha ações pelo começo das palavras, e ">" mostra todas', () => {
  const acoes = [{nome:'Abrir Hoje', termos:['agenda']}, {nome:'Triar a Entrada', termos:['inbox', 'caixa']}, {nome:'Abrir as Configurações', termos:['ajustes']}];
  const nomes = consulta => Array.from(BuscaDoVault.acoes(acoes, consulta), a => a.nome);
  assert.deepEqual(nomes('tri'), ['Triar a Entrada']);
  assert.deepEqual(nomes('configuracoes'), ['Abrir as Configurações']);
  assert.deepEqual(nomes('inbox'), ['Triar a Entrada']);
  assert.deepEqual(nomes('abrir'), ['Abrir Hoje', 'Abrir as Configurações']);
  assert.deepEqual(nomes('orçamento'), []);
  assert.deepEqual(nomes(''), []);
  assert.deepEqual(nomes('>'), ['Abrir Hoje', 'Triar a Entrada', 'Abrir as Configurações']);
  assert.deepEqual(nomes('> aju'), ['Abrir as Configurações']);
});
