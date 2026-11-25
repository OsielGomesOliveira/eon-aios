import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio', 'pena']) runInContext(readFileSync(new URL('../src/'+nome+'.js', import.meta.url), 'utf8'), ctx);
const rodar = expressao => runInContext(expressao, ctx);
const local = valor => JSON.parse(JSON.stringify(valor));
const texto = '---\ntipo: projeto\n---\n# Oficina\n\nPrimeiro parágrafo\ncom duas linhas.\n\n- [ ] Tarefa\n- [x] Feita\n\nFim.';

test('a Pena troca só as linhas do bloco e preserva o frontmatter e o resto', () => {
  const trocar = rodar('trocarBloco');
  const {corpo} = rodar('Dominio').separar(texto);
  const original = rodar('trechoDoBloco')(corpo, 2, 3);
  assert.equal(original, 'Primeiro parágrafo\ncom duas linhas.');
  assert.equal(trocar(texto, {inicio:2, original}, 'Um parágrafo novo.'),
    '---\ntipo: projeto\n---\n# Oficina\n\nUm parágrafo novo.\n\n- [ ] Tarefa\n- [x] Feita\n\nFim.');
  assert.equal(trocar(texto, {inicio:5, original:'- [ ] Tarefa\n- [x] Feita'}, '- [ ] Tarefa\n- [x] Feita\n- [ ] Outra'),
    texto.replace('- [x] Feita', '- [x] Feita\n- [ ] Outra'));
});

test('se o Obsidian acrescentou linhas antes, o trecho é achado onde aparece uma vez; mudado ou repetido, não grava', () => {
  const trocar = rodar('trocarBloco');
  const deFora = texto.replace('# Oficina\n', '# Oficina\n\nLinha nova do Obsidian.\n');
  assert.equal(trocar(deFora, {inicio:5, original:'- [ ] Tarefa\n- [x] Feita'}, '- [x] Tarefa\n- [x] Feita'),
    deFora.replace('- [ ] Tarefa', '- [x] Tarefa'));
  assert.equal(trocar(texto, {inicio:2, original:'Parágrafo que não existe'}, 'x'), null);
  const repetido = '---\na: 1\n---\nIgual\n\nIgual\n\nOutro';
  assert.equal(trocar(repetido.replace('Outro', 'Mudou\nOutro'), {inicio:4, original:'Igual'}, 'x'), null);
});

test('apagar o bloco inteiro não deixa duas linhas em branco seguidas', () => {
  assert.equal(rodar('trocarBloco')('Antes\n\nMeio\n\nDepois', {inicio:2, original:'Meio'}, ''), 'Antes\n\nDepois');
});

test('Enter continua a lista com o mesmo recuo, marcador e caixa aberta; num item vazio encerra', () => {
  const continuar = rodar('continuarLista');
  assert.equal(continuar('  - [x] Feita'), '  - [ ] ');
  assert.equal(continuar('- item'), '- ');
  assert.equal(continuar('9. nono'), '10. ');
  assert.equal(continuar('3) terceiro'), '4) ');
  assert.equal(continuar('- [ ] '), '');
  assert.equal(continuar('Parágrafo'), null);
});

test('o portal lê a consulta depois de [[ e sugere as notas pelo começo, pelo meio e pelas ligadas', () => {
  const consulta = rodar('consultaDoPortal');
  assert.equal(consulta('Ver [[Pau'), 'Pau');
  assert.equal(consulta('Ver [['), '');
  assert.equal(consulta('Ver [[Pauta]] e'), null);
  assert.equal(consulta('Ver [[Pauta|apel'), null);
  const notas = [{titulo:'Pauta da oficina', caminho:'A/Pauta da oficina.md'}, {titulo:'Guia de tintas', caminho:'B/Guia de tintas.md'},
    {titulo:'Oficina Aurora', caminho:'A/Oficina Aurora.md'}, {titulo:'Biblioteca', caminho:'C/Biblioteca.md'}];
  const sugerir = rodar('notasDoPortal');
  assert.deepEqual(local(sugerir(notas, 'ofi')).map(n => n.titulo), ['Oficina Aurora', 'Pauta da oficina']);
  assert.deepEqual(local(sugerir(notas, '', ['C/Biblioteca.md'], 2)).map(n => n.titulo), ['Biblioteca', 'Guia de tintas']);
  const link = rodar('linkDaNota');
  assert.equal(link('A/Pauta da oficina.md', notas), '[[Pauta da oficina]]');
  assert.equal(link('A/Pauta da oficina.md', [...notas, {titulo:'Pauta da oficina', caminho:'Z/Pauta da oficina.md'}]), '[[A/Pauta da oficina]]');
});
