import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio', 'markdown']) runInContext(readFileSync(new URL('../src/'+nome+'.js', import.meta.url), 'utf8'), ctx);
const html = (texto, opcoes) => runInContext('markdownEmHtml', ctx)(texto, opcoes);

test('o texto da nota é escapado antes de virar marcação', () => {
  const saida = html('<img src=x onerror=alert(1)> **ok** [a](javascript:alert(1)) `<b>`');
  assert.doesNotMatch(saida, /<img|<b>|javascript:/);
  assert.match(saida, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(saida, /<strong>ok<\/strong>/);
  assert.match(saida, /<code>&lt;b&gt;<\/code>/);
});

test('cada bloco guarda a linha de origem, e a tarefa usa a caixa da tela quando existe', () => {
  const texto = '# Oficina\n\nTexto da\nnota\n\n- [x] Feita\n  - [ ] Aberta 📅 2026-11-19\n- comum';
  const caixa = linha => linha === 6 ? {html:'<button data-marcar="6"></button>', feita:false} : null;
  const saida = html(texto, {caixa});
  assert.match(saida, /<h3 class="md-h1" data-linha="0" data-bloco="0:0">Oficina<\/h3>/);
  assert.match(saida, /<p data-linha="2" data-bloco="2:3">Texto da<br>nota<\/p>/);
  assert.match(saida, /<li class="tarefa-md" data-linha="5" data-feita style="--nivel:0"><span class="caixa-estatica"/);
  assert.match(saida, /<li class="tarefa-md" data-linha="6" style="--nivel:1"><button data-marcar="6"><\/button><span class="riscavel">Aberta/);
  assert.match(saida, /<li data-linha="7" style="--nivel:0">comum<\/li>/);
  assert.match(saida, /<ul class="lista-md" data-bloco="5:7">/);
  assert.match(html('| A |\n|---|\n| 1 |\n| 2 |\n\n---'), /<div class="tabela-md" data-linha="0" data-bloco="0:3">[\s\S]*<hr data-linha="5" data-bloco="5:5">/);
});

test('os links levam à nota, a nota por criar fica marcada, e só http e https viram endereço', () => {
  const wikilink = alvo => alvo.startsWith('Pauta') ? '1. Projects/Pauta da oficina.md' : null;
  const saida = html('Ver [[Pauta da oficina#Itens|a pauta]], [[Ideia nova]] e [site](https://example.com) ou [local](file:///etc)', {wikilink});
  assert.match(saida, /<button type="button" class="wikilink" data-nota="1\. Projects\/Pauta da oficina\.md">a pauta<\/button>/);
  assert.match(saida, /<span class="fantasma" title="Nota que ainda não existe">Ideia nova<\/span>/);
  assert.match(saida, /<a href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer">site<\/a>/);
  assert.doesNotMatch(saida, /file:/);
});

test('código, citação, aviso, tabela, tags e realce', () => {
  const texto = '```js\nconst x = "**não**";\n```\n> [!dica] Lembrete\n> Use #gravura\n\n| A | B |\n|---|:-:|\n| 1 | a \\| b |\n\n==marcado== e ~~riscado~~ e #1 não é tag';
  const saida = html(texto);
  assert.match(saida, /<pre class="codigo-md" data-linha="0" data-bloco="0:2"><code>const x = &quot;\*\*não\*\*&quot;;<\/code><\/pre>/);
  assert.match(saida, /<blockquote class="aviso-md" data-aviso="dica" data-linha="3" data-bloco="3:4"><strong>Lembrete<\/strong>Use <span class="tag-md">#gravura<\/span><\/blockquote>/);
  assert.match(saida, /<th>A<\/th><th>B<\/th>/);
  assert.match(saida, /<tr data-linha="8"><td>1<\/td><td>a \| b<\/td><\/tr>/);
  assert.match(saida, /<mark>marcado<\/mark> e <s>riscado<\/s> e #1 não é tag/);
});

test('o resolvedor acha a nota pelo nome, pelo fim do caminho e pelo alias, preferindo a mesma pasta', () => {
  const notas = [
    {caminho:'A/Pauta.md', aliases:[]}, {caminho:'B/Pauta.md', aliases:[]},
    {caminho:'B/Sub/Guia de tintas.md', aliases:['Tintas']}
  ];
  const resolver = runInContext('resolvedorDasNotas', ctx)(notas);
  assert.equal(resolver('Pauta', 'B/Outra.md'), 'B/Pauta.md');
  assert.equal(resolver('pauta', 'C/Outra.md'), 'A/Pauta.md');
  assert.equal(resolver('Sub/Guia de tintas', 'A/x.md'), 'B/Sub/Guia de tintas.md');
  assert.equal(resolver('tintas', 'A/x.md'), 'B/Sub/Guia de tintas.md');
  assert.equal(resolver('#Seção', 'A/x.md'), 'A/x.md');
  assert.equal(resolver('Não existe', 'A/x.md'), null);
});

test('o primeiro título igual ao nome da nota sai, porque a folha já mostra o nome', () => {
  assert.equal(html('\n# Oficina Aurora\n\nTexto', {titulo:'oficina aurora'}), '<p data-linha="3" data-bloco="3:3">Texto</p>');
  assert.match(html('# Outro nome\n\nTexto', {titulo:'Oficina Aurora'}), /<h3 class="md-h1" data-linha="0" data-bloco="0:0">Outro nome<\/h3>/);
});

test('o anexo citado vai para quem desenha a folha, embutido ou não; sem ele, fica marcado no texto', () => {
  const pedidos = [];
  const anexo = (alvo, {embutido, rotulo}) => { pedidos.push([alvo, embutido, rotulo]); return '<b data-anexo="'+alvo+'"></b>'; };
  const saida = html('![[foto.png]] [[docs/Plano.pdf|o plano]] ![alt](img/x%20y.jpg) [[Nota]] ![remota](https://a.b/c.png)', {anexo});
  assert.deepEqual(pedidos, [['foto.png', true, 'foto.png'], ['docs/Plano.pdf', false, 'o plano'], ['img/x y.jpg', true, 'alt']]);
  assert.match(saida, /<b data-anexo="foto.png"><\/b> <b data-anexo="docs\/Plano.pdf"><\/b> <b data-anexo="img\/x y.jpg"><\/b>/);
  assert.match(saida, /<span class="fantasma"[^>]*>Nota<\/span>/);
  assert.match(saida, /<a href="https:\/\/a\.b\/c\.png"[^>]*>remota<\/a>/);
  assert.match(html('![[foto.png]]'), /<span class="anexo-md" title="Anexo">foto.png<\/span>/);
});
