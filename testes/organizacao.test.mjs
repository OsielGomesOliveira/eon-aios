import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
const ctx = createContext({TextEncoder,TextDecoder});
for (const nome of ['dominio','capas-das-pastas','projetos','mover','recorrentes', 'vault']) {
  runInContext(readFileSync(new URL('../src/'+nome+'.js',import.meta.url),'utf8'), ctx);
}
const { lerPasta, caminhoDaPreferencia } = ctx;
const candidato = (caminho, texto) => ({caminho, obter:() => ({text:() => texto, size:texto.length, lastModified:1})});
const nota = (caminho, corpo, campos='') => candidato(caminho,'---\nexemplo: true\n'+campos+'\n---\n'+corpo);

test('as listas e as contagens seguem a configuração e a data local', async () => {
  const indice = await lerPasta([
    candidato('.eon/config.md','---\naios_projetos: Trabalho\naios_novidades: Notícias\naios_resources: Referências\naios_temas: [Design, design, Cultura]\n---'),
    nota('NOTÍCIAS/Interior/A.md','','publicado: 2025-06-12'),
    nota('Notícias/B.md','','data: 2025-06-13'), nota('Notícias antigas/C.md',''),
    nota('Referências/Sub/Guia.md',''), nota('Trabalho/A/A.md','','tipo: projeto'), nota('Outro/B/B.md','','tipo: projeto'),
    nota('Abertas.md','- [ ] Antiga 📅 2024-01-05\n- [ ] Sem data\n- [x] Feita 📅 2025-06-12\n- [ ] Hoje 📅 2025-06-15'),
    nota('Diárias/2025.06.14.md','- [ ] Da diária','tipo: diaria'),
    nota('Encerrada.md','- [ ] Arquivada 📅 2025-06-12','status: arquivado')
  ],'2025-06-15');
  assert.deepEqual(Array.from(indice.colecoes.novidades, n=>n.nome),['B','A']);
  assert.deepEqual(Array.from(indice.colecoes.resources, n=>n.nome),['Guia']);
  assert.deepEqual(Array.from(indice.projetos, p=>p.titulo),['A']);
  assert.deepEqual(Array.from(indice.organizacao.temas),['Design','Cultura']);
  assert.equal(indice.organizacao.anexos,'');
  assert.equal(indice.abertas,4);
  assert.deepEqual(Array.from(indice.atrasadas, t=>t.data),['2024-01-05','2025-06-14']);
});

test('os caminhos de coleções só apontam para pastas visíveis dentro do vault', () => {
  for (const valor of ['/fora','C:\\fora','a/../b','.eon','pasta//dupla','pasta/.privada','']) {
    assert.equal(caminhoDaPreferencia(valor),null);
  }
  assert.equal(caminhoDaPreferencia('  Biblioteca/Em uso  '),'Biblioteca/Em uso');
});

test('a agenda distribui todos os atrasos uma vez, inclusive na virada do ano e na segunda-feira', async () => {
  const arquivos = [
    nota('Tarefas.md', [
      '- [ ] Antiga 📅 2024-09-04', '- [ ] Segunda passada 📅 2024-12-23', '- [ ] Domingo 📅 2024-12-29',
      '- [ ] Nesta semana 📅 2024-12-30', '- [ ] Hoje 📅 2025-01-02', '- [ ] Futura 📅 2025-01-08',
      '- [x] Concluída 📅 2024-12-29', '- [ ] Sem data'
    ].join('\n')),
    nota('Diárias/2025.01.01.md','- [ ] Da diária','tipo: diaria')
  ];
  const quinta = '2025-01-02';
  const indice = await lerPasta(arquivos,quinta);
  const datas = itens => Array.from(itens,t=>t.data);
  const grupos = ctx.atrasosPorPeriodo(indice.atrasadas,quinta);
  assert.deepEqual(datas(grupos.ontem),['2025-01-01']);
  assert.deepEqual(datas(grupos.semanaPassada),['2024-12-23','2024-12-29']);
  assert.deepEqual(datas(grupos.outras),['2024-09-04','2024-12-30']);
  assert.equal(new Set(Object.values(grupos).flat()).size,indice.atrasadas.length);

  const segunda = '2024-12-30';
  const naSegunda = await lerPasta(arquivos,segunda);
  const anteriores = ctx.atrasosPorPeriodo(naSegunda.atrasadas,segunda);
  assert.deepEqual(datas(anteriores.ontem),['2024-12-29']);
  assert.deepEqual(datas(anteriores.semanaPassada),['2024-12-23']);
  assert.deepEqual(datas(anteriores.outras),['2024-09-04']);
});

test('cada subpasta visível tem um cartão e cada nota aparece só no seu nível', () => {
  const raiz = 'REFERÊNCIAS';
  const nomes = ['Referências/Solta.md', 'Referências/Arte/Livro.md', 'referências/ARTE/Fotos/Foto.md', 'Referências extras/X/Fora.md'];
  const notas = nomes.map(caminho => ({caminho}));
  const pastas = ['Referências/Arte', 'Referências/Arte/Fotos', 'Referências/Vazia', 'Referências extras/X'];
  const topo = ctx.conteudoDaPasta(notas,pastas,raiz);
  assert.deepEqual(Array.from(topo.pastas,p => [p.nome,p.total]),[['Arte',2],['Vazia',0]]);
  assert.deepEqual(Array.from(topo.notas,n => n.caminho),[nomes[0]]);
  const dentro = ctx.conteudoDaPasta(notas,pastas,topo.pastas[0].caminho);
  assert.deepEqual(Array.from(dentro.pastas,p => [p.nome,p.total]),[['Fotos',1]]);
  assert.deepEqual(Array.from(dentro.notas,n => n.caminho),[nomes[1]]);
  const soArquivos = ctx.conteudoDaPasta(notas,[],raiz);
  assert.deepEqual(Array.from(soArquivos.pastas,p => [p.nome,p.total]),[['Arte',2]]);
});

test('a pasta dos anexos vem das Configurações e só aceita um caminho do vault', () => {
  const {organizacaoDoVault} = ctx;
  assert.equal(organizacaoDoVault({aios_anexos:'3. Resources/Anexos'}).anexos, '3. Resources/Anexos');
  assert.equal(organizacaoDoVault({aios_anexos:'../fora'}).anexos, '');
  assert.equal(organizacaoDoVault({aios_anexos:'.obsidian'}).anexos, '');
  assert.equal(organizacaoDoVault({}).anexos, '');
});

test('toda pasta com nota dentro da pasta dos projetos é um projeto, e cada subpasta é um subprojeto', async () => {
  const P = '1.projects/Reforma da Casa/';
  const pastas = new Set(['1.projects', '1.projects/Reforma da Casa', P+'Cozinha', P+'Quarto', P+'Sala', P+'Sala/Fotos',
    P+'Cozinha/anexos', '1.projects/Vazia', '0. Inbox']);
  const indice = await lerPasta([
    nota(P+'Reforma da Casa.md', '- [x] Contratar', 'status: ativo\ninicio: 2025-06-01\nprazo: 2025-07-01'),
    nota(P+'Contatos.md', ''),
    nota(P+'Cozinha/Orçamento.md', '- [x] Cotar pia\n- [ ] Cotar azulejo 📅 2025-06-10'),
    nota(P+'Cozinha/Cozinha.md', '', 'tipo: projeto\nstatus: pausado'),
    nota(P+'Quarto/Móveis.md', '- [ ] Guarda-roupa'),
    nota(P+'Sala/Fotos/Antes.md', '- [ ] Fotografar'),
    nota('0. Inbox/Solto.md', '- [ ] Fora', 'tipo: projeto')
  ], '2025-06-15', pastas);
  const projeto = Object.fromEntries(Array.from(indice.projetos, p => [p.titulo, p]));
  // A pasta vazia e a só com anexos (Cozinha/anexos) não são projeto.
  assert.deepEqual(Object.keys(projeto), ['Reforma da Casa', 'Cozinha', 'Quarto', 'Sala', 'Fotos']);
  const reforma = projeto['Reforma da Casa'];
  assert.equal(reforma.pai, null);
  assert.equal(projeto.Cozinha.pai, reforma.caminho);
  assert.equal(projeto.Fotos.pai, projeto.Sala.caminho);
  // A barra soma tudo que está dentro da pasta; a do subprojeto, só a dele.
  assert.deepEqual({...reforma.tarefas}, {feitas:2, total:5});
  assert.deepEqual({...projeto.Cozinha.tarefas}, {feitas:1, total:2});
  assert.deepEqual({...projeto.Sala.tarefas}, {feitas:0, total:1});
  assert.equal(reforma.daPasta[0].nota.caminho, reforma.caminho);
  // O rótulo é o status escrito; com prazo, a tarefa atrasada vira aviso de risco.
  assert.equal(reforma.saude.rotulo, 'ativo');
  assert.equal(reforma.saude.aviso, 'em risco');
  assert.deepEqual({...reforma.saude.tempo}, {passados:14, dias:30, corrido:47});
  assert.equal(projeto.Cozinha.saude.rotulo, 'pausado');
  assert.equal(projeto.Cozinha.saude.aviso, null);
  assert.equal(projeto.Quarto.saude.rotulo, 'sem status');
  assert.equal(projeto.Quarto.semNota, true);
  assert.equal(projeto.Quarto.caminho, P+'Quarto/Quarto.md');
  assert.ok(!indice.notas.some(n => n.caminho === P+'Quarto/Quarto.md'));
  assert.ok(indice.notasDeProjeto.has(reforma.caminho));
  assert.ok(!indice.notasDeProjeto.has(P+'Quarto/Quarto.md'));
});

test('o aviso de atrasado e de ritmo só aparece com prazo', () => {
  const {saudeDoProjeto} = ctx;
  const ativo = {original:'ativo', normalizado:'ativo'};
  const base = {status:ativo, inicio:null, prazo:null, feitas:0, total:4, atrasadas:2, hoje:'2025-06-15'};
  assert.equal(saudeDoProjeto(base).aviso, null);
  assert.equal(saudeDoProjeto(base).estado, 'sem-prazo');
  assert.equal(saudeDoProjeto({...base, prazo:'2025-06-10'}).aviso, 'atrasado');
  assert.equal(saudeDoProjeto({...base, prazo:'2025-06-10'}).motivo, 'prazo vencido há 5 dias');
  const ritmo = {...base, atrasadas:0, inicio:'2025-06-01', prazo:'2025-06-21', feitas:1};
  assert.equal(saudeDoProjeto(ritmo).aviso, 'em risco');
  assert.equal(saudeDoProjeto({...ritmo, feitas:3}).aviso, null);
  assert.equal(saudeDoProjeto({...ritmo, feitas:3}).estado, 'no-ritmo');
  assert.equal(saudeDoProjeto({...base, prazo:'2025-06-10', status:{original:'concluído', normalizado:'concluído'}}).aviso, null);
  assert.equal(saudeDoProjeto({...base, status:{original:'Em obra', normalizado:null}}).rotulo, 'Em obra');
});

test('com a pasta dos projetos escolhida, só as subpastas dela viram projeto', async () => {
  const indice = await lerPasta([
    candidato('.eon/config.md', '---\naios_projetos: Trabalho/Ativos\n---'),
    nota('Trabalho/Ativos/Site/Notas.md', ''), nota('1. Projects/Fora/Fora.md', ''), nota('Pessoal/Solto.md', '', 'tipo: projeto')
  ], '2025-06-15', new Set(['Trabalho', 'Trabalho/Ativos', 'Trabalho/Ativos/Site', '1. Projects', '1. Projects/Fora', 'Pessoal']));
  assert.deepEqual(Array.from(indice.projetos, p => p.titulo), ['Site']);
  const vazio = await lerPasta([nota('Pessoal/Solto.md', '', 'tipo: projeto')], '2025-06-15', new Set(['Pessoal']));
  assert.equal(vazio.projetos.length, 0);
});

test('o lugar próprio vem de Ajustes, ganha a coleção dele e é achado pelo caminho', async () => {
  const indice = await lerPasta([
    candidato('.eon/config.md', '---\naios_lugares:\n  - "Raw|raw||pacote|raw|nao"\n  - "How|How|o|pena|how|sim"\n---'),
    nota('raw/fontes/Artigo.md', ''), nota('How/Guia.md', ''), nota('0. Inbox/Solta.md', '')
  ], '2025-06-15', new Set(['raw', 'raw/fontes', 'How', '0. Inbox']));
  assert.deepEqual(Array.from(indice.organizacao.lugares, l => l.nome), ['Raw', 'How']);
  assert.deepEqual(Array.from(indice.colecoes['lugar:raw'], n => n.nome), ['Artigo']);
  assert.equal(indice.lugarDe('raw/fontes/Artigo.md').nome, 'Raw');
  assert.equal(indice.lugarDe('How/Guia.md').tecla, '6');
  assert.ok(indice.tagsDosLugares.has('how'));
});

test('os projetos em aberto vêm do mais urgente ao pausado, sem os concluídos', () => {
  const { projetosEmAberto } = ctx;
  const projeto = (titulo, estado) => ({titulo, saude:{estado}});
  const lista = [projeto('A', 'concluido'), projeto('B', 'pausado'), projeto('C', 'aberto'), projeto('D', 'no-ritmo'),
    projeto('E', 'atrasado'), projeto('F', 'sem-prazo'), projeto('G', 'em-risco'), projeto('H', 'aberto'), projeto('I', 'atrasado')];
  assert.deepEqual([...projetosEmAberto(lista).map(p => p.titulo)], ['E', 'I', 'G', 'D', 'F', 'C', 'H', 'B']);
});

test('na lista de notas as concluídas vão para o fim, e as outras mantêm a ordem', () => {
  const { concluidasPorUltimo } = ctx;
  const nota = (titulo, status) => ({titulo, status:status ? {normalizado:status, original:status} : null});
  const lista = [nota('A', 'concluído'), nota('B', 'concluído'), nota('C', 'ativo'), nota('D'), nota('E', 'concluído'), nota('F', 'ideia')];
  assert.deepEqual([...concluidasPorUltimo(lista).map(n => n.titulo)], ['C', 'D', 'F', 'A', 'B', 'E']);
});
