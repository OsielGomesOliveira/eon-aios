import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('o link de entrada do chat abre o painel completo sem redirecionamento', () => {
  const entrada = readFileSync(new URL('../src/pagina.html', import.meta.url), 'utf8');
  const portatil = readFileSync(new URL('../EON AIOS.html', import.meta.url), 'utf8');
  assert.equal(entrada, portatil);
  assert.match(entrada, /<style>/);
  assert.match(entrada, /<script>/);
  assert.doesNotMatch(entrada, /http-equiv="refresh"|<!-- estilo -->|<!-- programa -->/i);
});

test('os dois cursores acompanham o HTML que abre direto do disco', () => {
  const html = readFileSync(new URL('../EON AIOS.html', import.meta.url), 'utf8');
  for (const nome of ['seta', 'mao']) {
    const desenho = readFileSync(new URL('../src/cursores/'+nome+'.svg', import.meta.url));
    assert.ok(html.includes('data:image/svg+xml;base64,'+desenho.toString('base64')), nome);
  }
});

test('o modal Sobre leva o filme, a imagem em repouso e a assinatura dentro do HTML portátil', () => {
  const pagina = readFileSync(new URL('../EON AIOS.html', import.meta.url), 'utf8');
  const sobre = pagina.match(/<dialog id="sobre-eon"[^>]*>[\s\S]*?<\/dialog>/)?.[0];
  assert.ok(sobre);
  for (const [arquivo, atributo, tipo] of [
    ['capas/sobre-eon.webm', 'src', 'video/webm'],
    ['capas/sobre-eon.webp', 'poster', 'image/webp'],
    ['src/assinatura-osiel.svg', 'src', 'image/svg+xml']
  ]) {
    const bytes = readFileSync(new URL('../' + arquivo, import.meta.url));
    assert.ok(sobre.includes(atributo + '="data:' + tipo + ';base64,' + bytes.toString('base64') + '"'), arquivo);
  }
  assert.match(pagina, /media-src data:;/);
  assert.match(sobre, /alt="Osiel Oliveira"/);
});
