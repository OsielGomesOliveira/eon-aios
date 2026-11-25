import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio', 'projetos', 'mover']) runInContext(readFileSync(new URL('../src/' + nome + '.js', import.meta.url), 'utf8'), ctx);
const D = ctx.Dominio;
const L = id => runInContext('lugarPeloId', ctx)(id);
const fonteDe = arquivos => D.criarFonteEmMemoria(arquivos);
const organizacao = {pastas:{entrada:'0. Inbox', projetos:'', areas:'2. Areas', resources:'3. Resources', archive:'4. Archives'}};

test('cada caminho cai no lugar da pasta, e a de Projetos segue a regra dos projetos', () => {
  const raizes = ctx.raizesDosLugares(organizacao, ['1.projects/Casa', '0. Inbox']);
  assert.equal(raizes.projetos, '1.projects');
  assert.equal(ctx.lugarDoCaminho('1.projects/Casa/Casa.md', raizes).id, 'projetos');
  assert.equal(ctx.lugarDoCaminho('4. archives/Velho.md', raizes).id, 'archive');
  assert.equal(ctx.lugarDoCaminho('Diárias/2026.11.20.md', raizes), null);
  assert.equal(ctx.raizesDosLugares(organizacao, ['0. Inbox']).projetos, null);
});

test('a tag do lugar troca, as outras ficam e a mudança só acontece quando precisa', () => {
  assert.deepEqual([...ctx.tagsNoLugar(['casa', 'Projeto', '#projects'], L('archive')).tags], ['casa', 'arquivo', 'archives']);
  assert.equal(ctx.tagsNoLugar(['casa', 'projeto', 'project'], L('projetos')).mudou, false);
  assert.deepEqual([...ctx.tagsNoLugar(['casa', 'projeto', 'projects'], L('projetos')).tags], ['casa', 'projeto', 'project']);
  assert.deepEqual([...ctx.tagsNoLugar(['areas', 'resources'], L('resources')).tags], ['recurso', 'resource']);
  assert.deepEqual([...ctx.tagsNoLugar(['área', 'areas', 'leitura'], null).tags], ['leitura']);
  assert.deepEqual([...ctx.tagsDaNota({propriedades:{Tags:'um, dois três'}})], ['um', 'dois', 'três']);
});

test('o nome do trecho sai da primeira linha, sem as marcas do Markdown', () => {
  assert.equal(ctx.nomeDoTrecho('\n- [ ] Reformar a **cozinha** com [[Ideias|ideias]]: azulejo\nmais'), 'Reformar a cozinha com ideias azulejo');
  assert.equal(ctx.nomeDoTrecho('## '), 'Nota nova');
  assert.ok(ctx.nomeDoTrecho('palavra '.repeat(20)).length <= 60);
});

test('os links pelo caminho e pelo nome trocam, fora dos blocos de código', () => {
  const caminhos = ctx.mapaDosCaminhos([{de:'1.projects/Casa/Plano.md', para:'4. Archives/Casa/Plano.md'}, {de:'1.projects/Casa/foto.png', para:'4. Archives/Casa/foto.png'}]);
  const nomes = new Map([['plano', 'Plano 2']]);
  const texto = 'Ver [[1.projects/Casa/Plano#Topo|o plano]] e ![[1.projects/Casa/foto.png]]\n[md](1.projects/Casa/Plano.md) [[Plano]] [[Outro/Plano]]\n```\n[[1.projects/Casa/Plano]]\n```';
  const {texto:novo, trocas} = ctx.trocarLinks(texto, {caminhos, nomes});
  assert.equal(trocas, 4);
  assert.equal(novo, 'Ver [[4. Archives/Casa/Plano#Topo|o plano]] e ![[4. Archives/Casa/foto.png]]\n[md](4.%20Archives/Casa/Plano.md) [[Plano 2]] [[Outro/Plano]]\n```\n[[1.projects/Casa/Plano]]\n```');
});

test('o plano de uma pasta leva tudo, acha um nome livre e não deixa a pasta entrar nela mesma', () => {
  const ocupados = new Set(['4. Archives/Casa']);
  const plano = ctx.planoDeMover({alvo:{tipo:'pasta', caminho:'1.projects/Casa'}, destino:'4. Archives',
    arquivos:['1.projects/Casa/Casa.md', '1.projects/Casa/Quarto/foto.png', '1.projects/Outra/x.md'], subpastas:['1.projects/Casa/Quarto', '1.projects/Casa/Quarto/Vazia'],
    ocupado:caminho => ocupados.has(caminho)});
  assert.equal(plano.pastaNova, '4. Archives/Casa 2');
  assert.deepEqual(plano.movimentos.map(m => m.para), ['4. Archives/Casa 2/Casa.md', '4. Archives/Casa 2/Quarto/foto.png']);
  assert.deepEqual([...plano.pastasRemover], ['1.projects/Casa/Quarto/Vazia', '1.projects/Casa/Quarto', '1.projects/Casa']);
  assert.ok([...plano.pastasCriar].includes('4. Archives/Casa 2/Quarto/Vazia'));
  assert.match(ctx.planoDeMover({alvo:{tipo:'pasta', caminho:'1.projects/Casa'}, destino:'1.projects/Casa/Quarto', ocupado:() => false}).erro, /dentro dela mesma/);
  assert.match(ctx.planoDeMover({alvo:{tipo:'nota', caminho:'0. Inbox/Ideia.md'}, destino:'0. Inbox', ocupado:() => false}).erro, /já está/);
  const daEntrada = ctx.planoDeMover({alvo:{tipo:'nota', caminho:'0. Inbox/Ideia.md'}, destino:'1.projects/Ideia', ocupado:() => false, protegidas:['0. Inbox']});
  assert.deepEqual([...daEntrada.pastasRemover], []);
  assert.match(ctx.planoDeMover({alvo:{tipo:'nota', caminho:'0. Inbox/Ideia.md'}, destino:'1.projects', nome:'A/B', ocupado:() => false}).erro, /caracteres/);
});

test('a mudança move, troca a tag e os links, apaga a pasta vazia e o desfazer devolve tudo', async () => {
  const fonte = fonteDe({
    '1.projects/Casa/Casa.md':'---\ntags: [casa, projeto, projects]\nstatus: ativo\n---\n- [ ] Pintar\n',
    '1.projects/Casa/foto.png':'png',
    '2. Areas/Lar.md':'Ver [[1.projects/Casa/Casa]] e [[Casa]].\n'
  });
  const plano = ctx.planoDeMover({alvo:{tipo:'pasta', caminho:'1.projects/Casa'}, destino:'4. Archives',
    arquivos:['1.projects/Casa/Casa.md', '1.projects/Casa/foto.png'], ocupado:() => false});
  const registro = await ctx.gravarMudanca(fonte, plano, {lugar:L('archive'), revisar:['2. Areas/Lar.md']});
  assert.equal(registro.tags, 1);
  assert.equal(registro.links, 1);
  assert.equal(await fonte.consultar('1.projects/Casa/Casa.md'), null);
  assert.equal((await fonte.ler('4. Archives/Casa/Casa.md')).texto, '---\ntags: [casa, arquivo, archives]\nstatus: ativo\n---\n- [ ] Pintar\n');
  assert.equal((await fonte.ler('2. Areas/Lar.md')).texto, 'Ver [[4. Archives/Casa/Casa]] e [[Casa]].\n');
  assert.deepEqual([...registro.pastasRemovidas], ['1.projects/Casa']);
  const pendentes = await ctx.desfazerMudanca(fonte, registro);
  assert.deepEqual([...pendentes], []);
  assert.equal((await fonte.ler('1.projects/Casa/Casa.md')).texto, '---\ntags: [casa, projeto, projects]\nstatus: ativo\n---\n- [ ] Pintar\n');
  assert.equal((await fonte.ler('2. Areas/Lar.md')).texto, 'Ver [[1.projects/Casa/Casa]] e [[Casa]].\n');
  assert.equal(await fonte.consultar('4. Archives/Casa/Casa.md'), null);
  assert.ok(await fonte.consultar('1.projects/Casa/foto.png'));
});

test('a mudança não começa se o destino já existe, e sem lugar pedido as tags ficam', async () => {
  const fonte = fonteDe({'0. Inbox/Ideia.md':'---\ntags: [inbox]\n---\nTexto', '3. Resources/Ideia.md':'outra'});
  const plano = {movimentos:[{de:'0. Inbox/Ideia.md', para:'3. Resources/Ideia.md'}], pastasCriar:[], pastasRemover:[]};
  await assert.rejects(ctx.gravarMudanca(fonte, plano, {lugar:L('resources')}), /Já existe/);
  assert.ok(await fonte.consultar('0. Inbox/Ideia.md'));
  const livre = {movimentos:[{de:'0. Inbox/Ideia.md', para:'3. Resources/Leitura/Ideia.md'}], pastasCriar:[], pastasRemover:['0. Inbox']};
  const registro = await ctx.gravarMudanca(fonte, livre, {});
  assert.equal(registro.tags, 0);
  assert.equal((await fonte.ler('3. Resources/Leitura/Ideia.md')).texto, '---\ntags: [inbox]\n---\nTexto');
});

test('a nota do trecho leva as tags do lugar no frontmatter', () => {
  assert.equal(ctx.textoDaNotaDoTrecho('\n\nIdeia', L('projetos')), '---\ntags:\n  - projeto\n  - project\n---\nIdeia');
  assert.equal(ctx.textoDaNotaDoTrecho('Ideia', null), 'Ideia');
});

test('os lugares próprios vêm das linhas guardadas, e os que não servem ficam de fora', () => {
  const lugares = ctx.lugaresProprios(['Raw|raw||pacote|#raw wiki|nao', 'How|How|O|pena|how|sim', 'Dentro|raw/x|z|notas||sim',
    'Tecla do app|Outra|t|notas||sim', 'Repetida|Mais|o|notas||sim', 'Sem pasta||x|notas||sim', 42]);
  assert.deepEqual(JSON.parse(JSON.stringify(lugares.map(l => [l.id, l.teclaDoDock, l.menu, l.icone, [...l.tags].join(' ')]))),
    [['lugar:raw', '', false, 'pacote', 'raw wiki'], ['lugar:How', 'o', true, 'pena', 'how']]);
  assert.equal(ctx.linhaDoLugar({nome:' Raw ', pasta:'/raw/', tecla:'q', icone:'pacote', tags:['raw'], menu:false}), 'Raw|raw||pacote|raw|nao');
  assert.match(ctx.problemaDoLugar({nome:'Wiki', pasta:'3. Resources/Wiki', tags:[]}, {ocupados:[{nome:'Resources', pasta:'3. Resources'}]}).motivo, /dentro de outro/);
  assert.equal(ctx.problemaDoLugar({nome:'X', pasta:'x', tecla:'k', tags:[], menu:true}).campo, 'tecla');
  assert.equal(ctx.problemaDoLugar({nome:'X', pasta:'x', tecla:'k', tags:[], menu:false}), null);
  assert.equal(ctx.problemaDoLugar({nome:'X', pasta:'x', tags:['com espaço?']}).campo, 'tags');
});

test('os lugares próprios entram nas raízes, nas teclas 5 a 9 e nas tags que trocam ao mover', () => {
  const org = {...organizacao, lugares:ctx.lugaresProprios(['Raw|raw||pacote|raw|nao', 'Wiki|3. Resources/Wiki||notas|wiki|nao', 'How|How|o|pena|how|sim'])};
  const {raizes, lista, tags} = ctx.lugaresDaOrganizacao(org, ['1.projects/A']);
  assert.deepEqual(Array.from(lista, l => l.id + ':' + l.tecla), ['entrada:0', 'projetos:1', 'areas:2', 'resources:3', 'archive:4', 'lugar:raw:5', 'lugar:How:6']);
  assert.equal(raizes['lugar:raw'], 'raw');
  assert.equal(ctx.lugarDoCaminho('raw/fontes/a.md', raizes, lista).nome, 'Raw');
  assert.equal(ctx.lugarDoCaminho('3. Resources/Wiki/a.md', raizes, lista).id, 'resources');
  const raw = lista.find(l => l.id === 'lugar:raw');
  assert.deepEqual([...ctx.tagsNoLugar(['raw', 'leitura'], L('resources'), tags).tags], ['leitura', 'recurso', 'resource']);
  assert.deepEqual([...ctx.tagsNoLugar(['projeto', 'project', 'leitura'], raw, tags).tags], ['leitura', 'raw']);
});
