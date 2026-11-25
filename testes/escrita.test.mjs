import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio', 'escrita']) runInContext(readFileSync(new URL('../src/'+nome+'.js', import.meta.url), 'utf8'), ctx);
const rodar = expressao => runInContext(expressao, ctx);
const local = valor => JSON.parse(JSON.stringify(valor));
const D = ctx.Dominio;
const semMarcas = html => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

test('o realce guarda o texto letra por letra e só acrescenta cor', () => {
  const texto = '# Título **forte**\n\n- [ ] Tarefa [[Nota|apelido]] #tag 📅 2026-11-20\n- [x] Feita *leve* `x<y`\n> citação ~~riscado~~\n```\n# dentro do código\n```\n[site](https://a.b) 1 * 2 * 3';
  const html = rodar('realceDoMarkdown')(texto);
  assert.equal(semMarcas(html), texto);
  assert.match(html, /<span class="titulo">/);
  assert.match(html, /<span class="caixa">\[ \] <\/span>/);
  assert.match(html, /<span class="caixa feita">\[x\] <\/span>/);
  assert.match(html, /<span class="link">Nota\|apelido<\/span>/);
  assert.match(html, /<span class="tag">#tag<\/span>/);
  assert.match(html, /<span class="cerca"># dentro do código<\/span>/);
  assert.doesNotMatch(html, /<span class="italico"> 2 <\/span>/);
});

test('gravar troca o corpo, mantém o frontmatter do disco e devolve as senhas em claro', () => {
  const texto = '---\ntipo: nota\n---\n# Acesso\n\nservidor: x\nsenha: segredo123\n\nfim';
  const nota = D.interpretarNota('a.md', {texto, versao:{modificadoEm:0, tamanho:1}}, D.lerConfiguracao(''));
  assert.match(nota.texto, /senha: ••••••/);
  const gravar = rodar('corpoParaGravar');
  assert.deepEqual(local(gravar(texto, nota.texto, 'Antes\n'+nota.texto+' novo')),
    {texto:'---\ntipo: nota\n---\nAntes\n# Acesso\n\nservidor: x\nsenha: segredo123\n\nfim novo'});
  assert.deepEqual(local(gravar(texto, nota.texto, nota.texto.replace('senha:', 'Senha:'))), {senha:true});
  assert.deepEqual(local(gravar(texto, nota.texto, nota.texto.replace('senha: ••••••\n', ''))), {senha:true});
  assert.deepEqual(local(gravar(texto.replace('fim', 'mudou no Obsidian'), nota.texto, nota.texto)), {conflito:true});
  const outroFrontmatter = texto.replace('tipo: nota', 'tipo: nota\nstatus: ativo');
  assert.equal(local(gravar(outroFrontmatter, nota.texto, nota.texto+'!')).texto, outroFrontmatter+'!');
});

test('a nota nova ganha um nome aceito e um caminho livre', () => {
  assert.equal(rodar('nomeDeNotaNova')('  Ideia: cartaz/2026? #1 '), 'Ideia cartaz 2026 1');
  assert.equal(rodar('nomeDeNotaNova')('...'), 'Sem título');
  const ocupados = new Set(['0. Inbox/Ideia.md', '0. Inbox/Ideia 2.md']);
  assert.equal(rodar('caminhoDaNotaNova')('0. Inbox', 'Ideia', c => ocupados.has(c)), '0. Inbox/Ideia 3.md');
  assert.equal(rodar('caminhoDaNotaNova')('', 'Solta', () => false), 'Solta.md');
});

test('negrito, tarefa e o começo de uma linha', () => {
  assert.deepEqual(local(rodar('alternarMarca')('um dois', 3, 7, '**')), {texto:'um **dois**', inicio:5, fim:9});
  assert.deepEqual(local(rodar('alternarMarca')('um **dois**', 5, 9, '**')), {texto:'um dois', inicio:3, fim:7});
  const tarefa = rodar('alternarTarefa');
  assert.equal(tarefa('Comprar papel'), '- [ ] Comprar papel');
  assert.equal(tarefa('  - item'), '  - [ ] item');
  assert.equal(tarefa('- [x] feita'), 'feita');
  const inicio = rodar('inicioDaLinha');
  assert.equal(inicio('a\nbb\nccc', 0), 0);
  assert.equal(inicio('a\nbb\nccc', 2), 5);
  assert.equal(inicio('a\nbb', 9), 4);
});
