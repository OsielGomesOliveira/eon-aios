import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio', 'captura']) runInContext(readFileSync(new URL('../src/'+nome+'.js', import.meta.url), 'utf8'), ctx);
const rodar = expressao => runInContext(expressao, ctx);

test('a linha nova: texto limpo, sem caixa repetida, com 📅 só fora do dia da diária', () => {
  const nova = rodar('linhaDaTarefaNova');
  assert.equal(nova('  Ligar   para a gráfica ', '2026-11-20', '2026-11-20'), '- [ ] Ligar para a gráfica');
  assert.equal(nova('- [ ] Revisar', '2026-11-21', '2026-11-20'), '- [ ] Revisar 📅 2026-11-21');
  assert.equal(nova('   ', '2026-11-20', '2026-11-20'), null);
});

test('a tarefa entra depois da última de primeiro nível e das filhas dela', () => {
  const acrescentar = rodar('acrescentarTarefa');
  const texto = '---\ndata: 2026-11-20\n---\n# Dia\n\n- [ ] Uma\n- [x] Outra\n  - [ ] Filha\n\nTexto final\n';
  assert.equal(acrescentar(texto, '- [ ] Nova', {linha:3, original:'- [x] Outra'}),
    '---\ndata: 2026-11-20\n---\n# Dia\n\n- [ ] Uma\n- [x] Outra\n  - [ ] Filha\n- [ ] Nova\n\nTexto final\n');
  assert.equal(acrescentar(texto, '- [ ] Nova', {linha:3, original:'- [x] Mudou'}), null);
});

test('sem tarefas, a nova vai para o fim da nota com uma linha em branco antes', () => {
  const acrescentar = rodar('acrescentarTarefa');
  assert.equal(acrescentar('# Dia\n\nTexto\n\n\n', '- [ ] Nova', null), '# Dia\n\nTexto\n\n- [ ] Nova\n');
  assert.equal(acrescentar('', '- [ ] Nova', null), '- [ ] Nova\n');
});
