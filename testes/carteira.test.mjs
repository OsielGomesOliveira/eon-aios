import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInContext, runInNewContext } from 'node:vm';

const codigo = readFileSync(new URL('../src/carteira.navegador.js', import.meta.url), 'utf8');

test('uma nova pasta substitui a lembrada mesmo quando o banco falha na troca', async () => {
  const nomes = new Map();
  const tela = {localStorage:{
    getItem:chave => nomes.get(chave), setItem:(chave, valor) => nomes.set(chave, valor), removeItem:chave => nomes.delete(chave)
  }};
  runInNewContext(codigo, tela);
  const registros = new Map();
  const loja = {put:(valor, chave) => registros.set(chave, valor), get:chave => registros.get(chave)};
  const transacao = async (_, abrir) => abrir(loja);
  tela.memoriaDaCarteira = transacao;
  const pasta = {name:'Primeira'};
  await tela.lembrarCarteira('Primeira', pasta, {}, new Set());
  assert.equal((await tela.lerCarteiraLembrada()).pasta, pasta);
  assert.deepEqual(Object.keys(await tela.lerCarteiraLembrada()).sort(), ['nome','pasta']);
  tela.memoriaDaCarteira = async () => { throw new Error('Armazenamento indisponível'); };
  assert.match(await tela.lembrarCarteira('Segunda', {}, {}, new Set()), /não conseguiu guardar/);
  tela.memoriaDaCarteira = transacao;
  const pendente = await tela.lerCarteiraLembrada();
  assert.equal(pendente.nome,'Segunda');
  assert.equal(pendente.pasta,undefined);
  await tela.lembrarCarteira('Terceira', {name:'Terceira'}, {}, new Set());
  assert.equal((await tela.lerCarteiraLembrada()).pasta.name, 'Terceira');
});

test('a recarga só consulta a permissão de leitura até o dono reconectar', async () => {
  const acoes = [];
  const pasta = {
    queryPermission:async ({mode}) => { acoes.push('consultar '+mode); return 'prompt'; },
    requestPermission:async ({mode}) => { acoes.push('pedir '+mode); return 'granted'; }
  };
  const tela = {pasta, $:() => ({})};
  runInNewContext(codigo+"\ncarteiraPendente = {nome:'Oficina', pasta};", tela);
  tela.mostrarRetomada = () => acoes.push('oferecer reconexão');
  tela.carregarVault = async (nome, obter, handle, lembrar) => {
    assert.equal(handle, pasta);
    assert.equal(lembrar, false);
    acoes.push('ler '+nome);
  };
  await tela.retomarPasta(false);
  assert.deepEqual(acoes, ['consultar read', 'oferecer reconexão']);
  await tela.retomarPasta(true);
  assert.deepEqual(acoes.slice(2), ['pedir read', 'ler Oficina']);
});

test('um banco que não responde não prende a abertura: desiste no prazo e libera o botão', async () => {
  const elementos = new Map();
  const elemento = id => elementos.get(id) ?? elementos.set(id, {id, disabled:false, hidden:true, textContent:''}).get(id);
  const tela = {setTimeout, clearTimeout, localStorage:{getItem:() => null, setItem() {}, removeItem() {}},
    indexedDB:{open:() => ({})}, $:seletor => elemento(seletor.slice(1))};
  runInNewContext(codigo, tela);
  runInContext('prazoDaCarteira = 30', tela);
  await assert.rejects(tela.lerCarteiraLembrada(), /não respondeu/);
  await tela.iniciarCarteira();
  assert.equal(elemento('abrir-vault').disabled, false);
  assert.equal(elemento('retomada-vault').hidden, false);
  assert.match(elemento('motivo-retomada').textContent, /Selecione a pasta/);
});
