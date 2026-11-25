import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio', 'kanban', 'bilhete']) runInContext(readFileSync(new URL('../src/'+nome+'.js', import.meta.url), 'utf8'), ctx);
const rodar = expressao => runInContext(expressao, ctx);
const local = valor => JSON.parse(JSON.stringify(valor));
const D = ctx.Dominio;

test('as opções de quando: hoje, amanhã, a próxima segunda e sem data', () => {
  const quando = dia => local(rodar('quandoDoBilhete')(dia)).map(q => q.data);
  assert.deepEqual(quando('2026-11-20'), ['2026-11-20', '2026-11-21', '2026-11-23', null]);
  assert.deepEqual(quando('2026-11-23'), ['2026-11-23', '2026-11-24', '2026-11-30', null]);
  assert.deepEqual(quando('2026-11-22'), ['2026-11-22', '2026-11-23', '2026-11-23', null]);
});

test('a data muda no 📅 que já existe, entra antes do ^id do bloco e sai sem deixar espaço', () => {
  const comData = rodar('linhaComData');
  assert.equal(comData('- [ ] Revisar 📅 2026-11-19', '2026-11-21'), '- [ ] Revisar 📅 2026-11-21');
  assert.equal(comData('- [ ] Revisar 📅 2026-11-19 #tag', null), '- [ ] Revisar #tag');
  assert.equal(comData('- [ ] Revisar  ', '2026-11-21'), '- [ ] Revisar 📅 2026-11-21');
  assert.equal(comData('- [ ] Revisar ^abc', '2026-11-21'), '- [ ] Revisar 📅 2026-11-21 ^abc');
  assert.equal(comData('- [ ] Sem data', null), '- [ ] Sem data');
});

test('a data é gravada pela linha conferida, sem tocar no resto do arquivo', async () => {
  const caminho = 'n.md';
  const texto = '---\ntipo: projeto\n---\n- [ ] Uma\n- [ ] Outra 📅 2026-11-19\n';
  const fonte = D.criarFonteEmMemoria({[caminho]:{texto, modificadoEm:0}});
  const nota = D.interpretarNota(caminho, await fonte.ler(caminho), D.lerConfiguracao(''));
  const [, outra] = D.tarefasDoVault([nota]);
  const aberto = (await fonte.ler(caminho)).texto;
  assert.equal(rodar('textoComData')(aberto, outra.tarefa, '2026-11-25'), texto.replace('2026-11-19', '2026-11-25'));
  assert.equal(rodar('textoComData')(aberto.replace('Outra', 'Mudou'), outra.tarefa, '2026-11-25'), null);
});

test('o Bilhete edita só o que vem depois da caixa e mostra as vizinhas não vazias', () => {
  assert.deepEqual(local(rodar('partesDaTarefa')('  - [x] Feita 📅 2026-11-19')), {prefixo:'  - [x] ', resto:'Feita 📅 2026-11-19'});
  assert.deepEqual(local(rodar('partesDaTarefa')('> 1. [ ] Citada')), {prefixo:'> 1. [ ] ', resto:'Citada'});
  assert.equal(rodar('partesDaTarefa')('Parágrafo'), null);
  const vizinhas = local(rodar('vizinhasDaTarefa')('# T\n\nA\nB\n- [ ] Tarefa\n\nC\nD\nE', 4));
  assert.deepEqual(vizinhas.map(v => v.texto), ['A', 'B', '- [ ] Tarefa', 'C', 'D']);
  assert.equal(vizinhas[2].atual, true);
});
