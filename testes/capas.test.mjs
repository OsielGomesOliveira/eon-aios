import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ler = nome => readFileSync(new URL('../' + nome, import.meta.url));
const html = ler('EON AIOS.html').toString('utf8');

for (const nome of ['tarefas', 'projetos', 'notas']) {
  test('o HTML leva a ilustração animada de ' + nome, () => {
    const bytes = ler('capas/' + nome + '-animada.webp');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    let repeticoes, quadros = 0;
    for (let pos = 12; pos + 8 <= bytes.length;) {
      const bloco = bytes.toString('ascii', pos, pos + 4);
      const tamanho = bytes.readUInt32LE(pos + 4);
      const dados = pos + 8;
      if (bloco === 'ANIM') repeticoes = bytes.readUInt16LE(dados + 4);
      if (bloco === 'ANMF' && bytes.readUIntLE(dados + 12, 3) > 0) quadros++;
      pos = dados + tamanho + (tamanho % 2);
    }
    assert.equal(repeticoes, 0, 'o desenho volta ao início');
    assert.ok(quadros > 1, 'a imagem precisa ter quadros com duração');
    assert.ok(html.includes(bytes.toString('base64')), 'a animação abre direto do disco');
  });
}

// A camada de céu (hora, clima e pássaros) passa por cima da arte animada, não no lugar dela.
test('as capas e os cartões de projeto ganham a camada de céu sobre a arte animada', () => {
  assert.match(html, /function ceuDaCapa\(/);
  assert.match(html, /\.ceu-da-capa\{/);
  assert.match(html, /:is\(\.destaque,\.banner\)\{background-image:var\(--arte-animada\)\}/);
});
