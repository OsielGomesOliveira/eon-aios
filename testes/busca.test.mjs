import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

// Exercita a interpretação e a busca sobre as mesmas notas que chegam à tela, sem navegador.
const contexto = createContext({ TextEncoder, TextDecoder });
for (const arquivo of ['dominio', 'capas-das-pastas', 'projetos', 'mover', 'recorrentes', 'vault', 'busca']) {
  const fonte = readFileSync(new URL('../src/' + arquivo + '.js', import.meta.url), 'utf8');
  runInContext(fonte, contexto);
}
const { interpretar, buscar, listar } = runInContext(`({
  interpretar: (nome, texto) => interpretarArquivo(nome, texto, Dominio.lerConfiguracao('')),
  buscar: BuscaDoVault.buscar,
  listar: notas => BuscaDoVault.indexar(notas).opcoes
})`, contexto);
const notas = [
  interpretar('Projetos/Bairro Sul/Oficina.md', '---\ntipo: projeto\ntags: [artes/impressão]\naliases: [Ateliê]\nexemplo: true\nsenha: canarioTeste198\n---\n- [ ] Conferir as tintas\nToken: canarioTeste456'),
  interpretar('Arquivo/Bairro Sul.md', '---\nexemplo: true\n---\nReferência ao ateliê.')
];
const caminhos = (consulta, campo) => Array.from(buscar(notas, consulta, campo), n => n.caminho);

test('combina filtros, caminhos com espaços e texto sem acentos', () => {
  assert.deepEqual(caminhos('pasta:"Bairro Sul" #artes tipo:projeto tintas'), [notas[0].caminho]);
  assert.deepEqual(caminhos('nota:atelie'), [notas[0].caminho]);
  assert.deepEqual(caminhos('atelie'), notas.map(n => n.caminho));
  assert.deepEqual(caminhos('Bairro Sul', 'pasta'), [notas[0].caminho]);
  assert.deepEqual(Array.from(listar(notas).tag), ['artes/impressão']);
});

test('o texto e as propriedades pesquisáveis já vêm com as credenciais mascaradas', () => {
  assert.deepEqual(caminhos('canarioTeste'), []);
  assert.deepEqual(caminhos('texto:"conferir as tintas"'), [notas[0].caminho]);
});

test('o lugar do PARA vem da pasta e se acha em português ou inglês', () => {
  const lugarDe = runInContext(`(() => {
    const raizes = raizesDosLugares(organizacaoDoVault(), ['Projetos/Bairro Sul', 'Arquivo']);
    return caminho => lugarDoCaminho(caminho, raizes);
  })()`, contexto);
  const achadas = (consulta, campo = 'tudo') => Array.from(buscar(notas, consulta, campo, lugarDe), n => n.caminho);
  assert.deepEqual(achadas('projects'), [notas[0].caminho]);
  assert.deepEqual(achadas('lugar:projeto'), [notas[0].caminho]);
  assert.deepEqual(achadas('projeto', 'lugar'), [notas[0].caminho]);
  assert.deepEqual(Array.from(runInContext('BuscaDoVault.indexar', contexto)(notas, lugarDe).opcoes.lugar), ['Projetos']);
});
