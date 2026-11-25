import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio', 'ficha', 'inventario']) runInContext(readFileSync(new URL('../src/'+nome+'.js', import.meta.url), 'utf8'), ctx);
const D = ctx.Dominio;
const rodar = expressao => runInContext(expressao, ctx);
const local = valor => JSON.parse(JSON.stringify(valor));
const nota = D.interpretarNota('1. Projects/Oficina/Oficina.md', {texto:'---\ntipo: projeto\nstatus: ativo\nprazo: 2026-11-28\n'+
  'tags: [oficina, plano]\nexemplo: true\nvagas: 3\npublica: false\nsenha: abc123\nobj:\n  a: 1\nfim:\n---\nTexto', versao:{modificadoEm:0, tamanho:0}}, D.lerConfiguracao(''));

test('cada atributo ganha a forma que decide como ele aparece e se edita', () => {
  const formas = Object.fromEntries(local(rodar('atributosDaNota')(nota)).map(({chave, forma}) => [chave, forma]));
  assert.deepEqual(formas, {tipo:'texto', status:'texto', prazo:'data', tags:'lista', vagas:'numero', publica:'booleano',
    senha:'protegido', obj:'outro', fim:'data'});
});

test('o que se digita vira o pedido de mudança da chave, na forma do YAML', () => {
  const alterar = rodar('alteracaoDoAtributo');
  assert.deepEqual(local(alterar('tags', 'lista', '#oficina, gravura ,, ')), {chave:'tags', valor:['oficina', 'gravura']});
  assert.deepEqual(local(alterar('vagas', 'numero', ' 12 ')), {chave:'vagas', valor:{emYaml:'12'}});
  assert.deepEqual(local(alterar('vagas', 'numero', 'muitas')), {chave:'vagas', valor:'muitas'});
  assert.deepEqual(local(alterar('publica', 'booleano', 'sim')), {chave:'publica', valor:{emYaml:'true'}});
  assert.deepEqual(local(alterar('prazo', 'data', '2026-12-01')), {chave:'prazo', valor:'2026-12-01'});
  assert.equal(rodar('rascunhoDoAtributo')({valor:['a', 'b'], forma:'lista'}), 'a, b');
  const novo = rodar('atributoNovo');
  assert.deepEqual(local(novo('aliases', 'Oficina, Ateliê')), {alteracao:{chave:'aliases', valor:['Oficina', 'Ateliê']}, forma:'lista'});
  assert.deepEqual(local(novo('publica', 'TRUE')), {alteracao:{chave:'publica', valor:{emYaml:'true'}}, forma:'booleano'});
  assert.deepEqual(local(novo('vagas', '12')).alteracao, {chave:'vagas', valor:{emYaml:'12'}});
  assert.equal(novo(' ', 'x').erro, 'Dê um nome ao atributo.');
  assert.match(novo('a:b', 'x').erro, /dois-pontos/);
});

test('a mudança pedida grava só a chave dela e preserva o resto do arquivo', async () => {
  const caminho = 'n.md';
  const texto = '---\ntipo: projeto # comentário\nstatus: ativo\nsenha: abc123\n---\nCorpo\n';
  const fonte = D.criarFonteEmMemoria({[caminho]:{texto, modificadoEm:0}});
  const lida = D.interpretarNota(caminho, await fonte.ler(caminho), D.lerConfiguracao(''));
  const pedido = runInContext('alteracaoDoAtributo', ctx)('status', 'texto', 'pausado');
  const resultado = await D.mudarPropriedadesNoDisco(fonte, lida, () => [pedido]);
  assert.equal(resultado.tipo, 'gravada');
  assert.equal((await fonte.ler(caminho)).texto, texto.replace('status: ativo', 'status: pausado'));
});

test('o inventário lista os anexos citados, uma vez cada, fora de código e sem notas nem endereços', () => {
  const texto = 'Foto ![[foto.png]] e [[docs/Plano Final.pdf|o plano]] e [[Outra nota]] e [[nota.md]]\n' +
    '![](img/x%20y.jpg) [site](https://a.b/c.pdf) ![[foto.png]] `[[nao.zip]]`\n```\n![[tambem-nao.png]]\n```\n[[planilha.xlsx#^bloco]]';
  const anexos = local(rodar('anexosDaNota')(texto));
  assert.deepEqual(anexos.map(a => [a.alvo, a.tipo, a.embutido]), [
    ['foto.png', 'imagem', true], ['docs/Plano Final.pdf', 'pdf', false], ['img/x y.jpg', 'imagem', true], ['planilha.xlsx', 'planilha', false]
  ]);
  assert.equal(anexos[1].nome, 'Plano Final.pdf');
});

test('a pasta do anexo novo segue o Obsidian, e sem configuração vai para a raiz do vault, como no Obsidian', () => {
  const pasta = rodar('pastaDosAnexos');
  const notaEm = '1. Projects/Oficina/Oficina.md';
  assert.equal(pasta(null, notaEm), '');
  assert.equal(pasta('{"attachmentFolderPath":"/"}', notaEm), '');
  assert.equal(pasta('{"attachmentFolderPath":"./"}', notaEm), '1. Projects/Oficina');
  assert.equal(pasta('{"attachmentFolderPath":"./img/"}', notaEm), '1. Projects/Oficina/img');
  assert.equal(pasta('{"attachmentFolderPath":"Anexos"}', notaEm), 'Anexos');
  assert.equal(pasta('{quebrado', 'A/Raiz.md'), '');
});

test('a pasta escolhida nas Configurações vale antes da do Obsidian', () => {
  const pasta = rodar('pastaDosAnexos');
  assert.equal(pasta('{"attachmentFolderPath":"./"}', '1. Projects/Oficina/Oficina.md', '3. Resources/Anexos'), '3. Resources/Anexos');
  assert.equal(pasta('{"attachmentFolderPath":"./"}', '1. Projects/Oficina/Oficina.md', ''), '1. Projects/Oficina');
  const descricao = rodar('descricaoDaPastaDoObsidian');
  assert.equal(descricao(null), 'a raiz do vault');
  assert.equal(descricao('{"attachmentFolderPath":"./"}'), 'a pasta da própria nota');
  assert.equal(descricao('{"attachmentFolderPath":"./img"}'), 'a subpasta “img” ao lado da nota');
  assert.equal(descricao('{"attachmentFolderPath":"Anexos"}'), '“Anexos”');
});

test('toda colagem ganha a data e a hora no nome, com a extensão do nome ou do tipo', () => {
  const colagem = rodar('nomeDaColagem');
  const quando = new Date(2026, 10, 20, 9, 5, 7);
  assert.equal(colagem('image.png', 'image/png', quando), 'Colado 2026-11-20 09.05.07.png');
  assert.equal(colagem('Image.JPEG', 'image/jpeg', quando), 'Colado 2026-11-20 09.05.07.jpeg');
  assert.equal(colagem('', 'image/jpeg', quando), 'Colado 2026-11-20 09.05.07.jpg');
  assert.equal(colagem('blob', 'application/pdf', quando), 'Colado 2026-11-20 09.05.07.pdf');
  assert.equal(colagem('Contrato.pdf', 'application/pdf', quando), 'Colado 2026-11-20 09.05.07.pdf');
  assert.equal(colagem('Fachada da loja.jpg', 'image/jpeg', quando), 'Colado 2026-11-20 09.05.07.jpg');
  assert.equal(colagem('LEIAME', '', quando), 'Colado 2026-11-20 09.05.07');
  assert.equal(rodar('nomeDeAnexoLivre')('Colado 2026-11-20 09.05.07.png', ['Colado 2026-11-20 09.05.07.png']), 'Colado 2026-11-20 09.05.07 1.png');
});

test('o nome do anexo novo é livre na pasta, e o link usa o caminho só quando o nome se repete no vault', () => {
  const livre = rodar('nomeDeAnexoLivre');
  assert.equal(livre('foto.png', []), 'foto.png');
  assert.equal(livre('Foto.PNG', ['foto.png', 'foto 1.png']), 'Foto 2.PNG');
  assert.equal(livre('a/b:c#d.pdf', []), 'a-b-c-d.pdf');
  const link = rodar('linkDoAnexo');
  assert.equal(link('Anexos/foto.png', ['foto.png']), '![[foto.png]]');
  assert.equal(link('Anexos/foto.png', ['foto.png', 'foto.png']), '![[Anexos/foto.png]]');
  const acrescentar = rodar('acrescentarNoFim');
  assert.equal(acrescentar('# Nota\n\nTexto\n\n\n', '![[a.png]]'), '# Nota\n\nTexto\n\n![[a.png]]\n');
  assert.equal(acrescentar('', '![[a.png]]'), '![[a.png]]\n');
  const arquivo = rodar('arquivoDoAnexo');
  const arquivos = ['Anexos/foto.png', 'B/sub/foto.png', 'docs/Plano.pdf'];
  assert.equal(arquivo({alvo:'foto.png'}, arquivos, 'X/n.md'), 'B/sub/foto.png');
  assert.equal(arquivo({alvo:'foto.png'}, arquivos, 'Anexos/n.md'), 'Anexos/foto.png');
  assert.equal(arquivo({alvo:'sub/foto.png'}, arquivos, 'X/n.md'), 'B/sub/foto.png');
  assert.equal(arquivo({alvo:'nada.pdf'}, arquivos, 'X/n.md'), null);
});
