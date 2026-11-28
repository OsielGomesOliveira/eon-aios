import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio', 'capas-das-pastas', 'projetos', 'mover', 'recorrentes', 'vault']) {
  runInContext(readFileSync(new URL('../src/'+nome+'.js', import.meta.url), 'utf8'), ctx);
}
const usar = nome => runInContext(nome, ctx);
const lerIntervalo = usar('lerIntervalo');
const hoje = '2027-01-10';

const nota = (caminho, texto) => usar('interpretarArquivo')(caminho, texto, usar('Dominio').lerConfiguracao(''));
const NO_BREAKS = '---\ntipo: recorrente\nrepete: a cada 3 meses\nproxima: 2027-01-15\navisar: 7 dias antes\n---\n# Revisão dos no-breaks da fábrica\n\n'+
  '## O que fazer\n\n- [ ] [[No-break Expedição]]: autonomia e bateria\n- [x] [[No-break Data Center]]\n\n## Como\n\nCom o multímetro.\n\n'+
  '## Histórico\n\n- 2026-10-15 · feita em 2026-10-16\n';
const indiceCom = (...textos) => usar('montarIndice')(textos.map(([caminho, texto]) => nota(caminho, texto)), usar('preferenciasDaDiaria')('').configuracao, hoje);

test('o intervalo se lê em português, pelo nome e em inglês', () => {
  const ler = texto => JSON.parse(JSON.stringify(lerIntervalo(texto)));
  assert.deepEqual(ler('a cada 3 meses'), {quantidade:3, unidade:'mes'});
  assert.deepEqual(ler('A cada 3 Mêses'), {quantidade:3, unidade:'mes'});
  assert.deepEqual(ler('todo mês'), {quantidade:1, unidade:'mes'});
  assert.deepEqual(ler('trimestral'), {quantidade:3, unidade:'mes'});
  assert.deepEqual(ler('toda semana'), {quantidade:1, unidade:'semana'});
  assert.deepEqual(ler('every 2 weeks'), {quantidade:2, unidade:'semana'});
  assert.deepEqual(ler('anual'), {quantidade:1, unidade:'ano'});
  assert.equal(lerIntervalo('quando der'), null);
  assert.equal(lerIntervalo('a cada 0 dias'), null);
  assert.equal(usar('intervaloPorExtenso')({quantidade:3, unidade:'mes'}), 'a cada 3 meses');
  assert.equal(usar('intervaloPorExtenso')({quantidade:1, unidade:'mes'}), 'todo mês');
});

test('o mês conta pelo calendário e o dia que falta vira o último do mês', () => {
  const somarMeses = usar('somarMeses');
  assert.equal(somarMeses('2027-01-15', 3), '2027-04-15');
  assert.equal(somarMeses('2027-01-31', 1), '2027-02-28');
  assert.equal(somarMeses('2028-02-29', 12), '2029-02-28');
  assert.equal(somarMeses('2027-01-15', -3), '2026-10-15');
});

test('a próxima conta da vez, não do dia em que foi feita, e pula as vezes que já passaram', () => {
  const proxima = usar('proximaDepoisDe');
  const tres = {quantidade:3, unidade:'mes'};
  assert.equal(proxima('2027-01-15', tres, '2027-01-20'), '2027-04-15');
  assert.equal(proxima('2027-01-15', tres, '2027-01-10'), '2027-04-15');
  assert.equal(proxima('2027-01-15', tres, '2027-05-02'), '2027-07-15');
  assert.equal(proxima('2027-01-15', tres, '2027-04-15'), '2027-07-15');
});

test('o aviso padrão é de uma semana; aceita dias, semanas e o próprio dia', () => {
  const aviso = valor => JSON.parse(JSON.stringify(usar('lerAviso')(valor)));
  assert.deepEqual(aviso(undefined), {quantidade:7, unidade:'dia'});
  assert.deepEqual(aviso('15 dias antes'), {quantidade:15, unidade:'dia'});
  assert.deepEqual(aviso('2 semanas'), {quantidade:2, unidade:'semana'});
  assert.deepEqual(aviso(10), {quantidade:10, unidade:'dia'});
  assert.deepEqual(aviso('no dia'), {quantidade:0, unidade:'dia'});
});

test('a vez aparece desde o aviso; as caixas do molde não são tarefas do dono', () => {
  const indice = indiceCom(['2. Areas/Infraestrutura/Revisão dos no-breaks da fábrica.md', NO_BREAKS]);
  assert.equal(indice.tarefas.length, 0);
  assert.equal(indice.vezes.length, 1);
  const [vez] = indice.vezes;
  assert.equal(vez.data, '2027-01-15');
  assert.equal(vez.avisoDesde, '2027-01-08');
  assert.equal(usar('vezVisivel')(vez, hoje), true);
  assert.equal(usar('vezVisivel')(vez, '2027-01-07'), false);
  assert.equal(vez.atrasada, false);
  assert.equal(usar('situacaoDaVez')(vez, hoje), 'a cada 3 meses · vence em 15/01 (5 dias)');
  assert.deepEqual(JSON.parse(JSON.stringify(vez.recorrente.historico)), [{vez:'2026-10-15', feitaEm:'2026-10-16'}]);
  assert.equal(indice.atrasadas.length, 0);
  // No calendário: a vez e as seguintes, previstas.
  assert.equal(indice.atividades.get('2027-01-15')[0].tipo, 'recorrente');
  assert.equal(indice.atividades.get('2027-01-15')[0].prevista, false);
  assert.equal(indice.atividades.get('2027-04-15')[0].prevista, true);
});

test('a vez atrasada entra nas atrasadas; a recorrente arquivada ou sem dados fica de fora, com o problema', () => {
  const atrasada = NO_BREAKS.replace('proxima: 2027-01-15', 'proxima: 2027-01-02');
  const indice = indiceCom(['Rev.md', atrasada], ['Pausada.md', NO_BREAKS.replace('tipo: recorrente', 'tipo: recorrente\nstatus: arquivado')],
    ['Sem data.md', NO_BREAKS.replace('proxima: 2027-01-15\n', '')]);
  assert.equal(indice.atrasadas.length, 1);
  assert.equal(indice.atrasadas[0].vez, true);
  assert.equal(usar('situacaoDaVez')(indice.atrasadas[0], hoje), 'a cada 3 meses · venceu em 02/01/2027 (8 dias)');
  assert.equal(indice.recorrentes.length, 2);
  assert.match(indice.recorrentes.find(r => r.nota.titulo === 'Sem data').problema, /proxima/);
});

test('a nota da vez nasce com o checklist do molde aberto e é achada pelo link e pela vez', () => {
  const indice = indiceCom(['2. Areas/Revisão dos no-breaks da fábrica.md', NO_BREAKS]);
  const texto = usar('textoDaNotaDaVez')(indice.vezes[0].recorrente);
  assert.equal(texto, '---\nrecorrente: "[[Revisão dos no-breaks da fábrica]]"\nvez: 2027-01-15\n---\n# Revisão dos no-breaks da fábrica · 15/01/2027\n\n'+
    '- [ ] [[No-break Expedição]]: autonomia e bateria\n- [ ] [[No-break Data Center]]\n\n## Anotações\n\n');
  const comVez = indiceCom(['2. Areas/Revisão dos no-breaks da fábrica.md', NO_BREAKS],
    ['2. Areas/Revisão dos no-breaks da fábrica 2027-01-15.md', texto.replace('- [ ] [[No-break Data', '- [x] [[No-break Data')],
    ['2. Areas/Outra vez.md', texto.replace('vez: 2027-01-15', 'vez: 2026-10-15')]);
  const [vez] = comVez.vezes;
  assert.equal(vez.notaDaVez.caminho, '2. Areas/Revisão dos no-breaks da fábrica 2027-01-15.md');
  assert.deepEqual({...vez.andamento}, {feitas:1, total:2});
  assert.match(usar('situacaoDaVez')(vez, hoje), /em andamento · 1\/2$/);
});

test('sem a seção "O que fazer", o checklist são as tarefas do corpo', () => {
  assert.equal(usar('checklistDoMolde')('Texto solto\n- [x] Um\nOutro\n  - [ ] Dois\n'), '- [ ] Um\n  - [ ] Dois');
});

test('concluir troca a próxima e põe a vez no fim do histórico', () => {
  const concluir = usar('concluirNoTexto');
  const resultado = concluir(NO_BREAKS, {chaveDaProxima:'proxima', vez:'2027-01-15', feitaEm:'2027-01-20', proxima:'2027-04-15',
    linkDaVez:'[[Revisão dos no-breaks da fábrica 2027-01-15]]'});
  assert.match(resultado, /\nproxima: 2027-04-15\n/);
  assert.ok(resultado.endsWith('## Histórico\n\n- 2026-10-15 · feita em 2026-10-16\n- 2027-01-15 · feita em 2027-01-20 · [[Revisão dos no-breaks da fábrica 2027-01-15]]\n'));
  // Sem o histórico, ele nasce no fim; com uma seção depois dele, a linha fica dentro dele.
  const semHistorico = NO_BREAKS.replace(/## Histórico[\s\S]*$/, '');
  assert.ok(concluir(semHistorico, {vez:'2027-01-15', feitaEm:'2027-01-15', proxima:'2027-04-15'}).endsWith('Com o multímetro.\n\n## Histórico\n\n- 2027-01-15 · feita em 2027-01-15\n'));
  const comDepois = NO_BREAKS.replace('## Histórico\n\n- 2026-10-15 · feita em 2026-10-16\n', '## Histórico\n\n## Fotos\n\nfoto.png\n');
  assert.match(concluir(comDepois, {vez:'2027-01-15', feitaEm:'2027-01-15', proxima:'2027-04-15'}), /## Histórico\n\n- 2027-01-15 · feita em 2027-01-15\n\n## Fotos/);
});

test('a recorrente nova nasce com o molde para escrever', () => {
  const texto = usar('textoDaRecorrenteNova')('Trocar o filtro do ar', {quantidade:6, unidade:'mes'}, '2027-07-10');
  const lida = usar('lerRecorrente')(nota('Trocar o filtro do ar.md', texto));
  assert.equal(lida.problema, null);
  assert.equal(lida.rotulo, 'a cada 6 meses');
  assert.equal(lida.proxima, '2027-07-10');
});

test('o exemplo do dia traz uma recorrente, marcada como exemplo, a três dias', () => {
  const indice = usar('exemploDoDia')('2026-11-19', usar('organizacaoDoVault()'));
  assert.equal(indice.vezes.length, 1);
  assert.equal(indice.vezes[0].nota.exemplo, true);
  assert.equal(indice.vezes[0].data, '2026-11-22');
});
