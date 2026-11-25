import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const ler = nome => readFileSync(new URL('../src/' + nome + '.navegador.js', import.meta.url), 'utf8');

test('os dois relógios acompanham as mudanças de horário de cada cidade separadamente', () => {
  const cidades = ['America/Toronto', 'Europe/Stockholm'].map(zona => {
    const campos = {time:{}, small:{}};
    return {dataset:{zona}, campos, querySelector:campo => campos[campo]};
  });
  const atualizar = runInNewContext(ler('relogios') + '\natualizarHorasDasCidades', {
    document:{querySelectorAll:() => cidades}, letreiro:texto => texto
  });
  function horas(instante) {
    atualizar(new Date(instante));
    return cidades.map(c => [c.campos.time.innerHTML, c.campos.small.textContent]);
  }
  assert.deepEqual(horas('2025-01-15T12:00Z'), [['07:00','UTC-5'], ['13:00','UTC+1']]);
  assert.deepEqual(horas('2025-03-19T02:30Z'), [['22:30','UTC-4'], ['03:30','UTC+1']]);
  assert.match(cidades[0].title, /18 de março/);
  assert.match(cidades[1].title, /19 de março/);
  assert.deepEqual(horas('2025-07-15T12:00Z'), [['08:00','UTC-4'], ['14:00','UTC+2']]);
});

test('as letras usam as ações da tela e preservam digitação, modificadores e diálogos', () => {
  let aoPressionar, dialogo = false;
  const acoes = [];
  const contexto = {
    document:{addEventListener:(_, f) => { aoPressionar = f; }, querySelector:() => dialogo},
    $:seletor => ({open:seletor === '#preferencias' && dialogo}), navegar:id => acoes.push(id),
    abrirDiariaDeHoje:() => acoes.push('diaria'), abrirBuscaGeral:() => acoes.push('busca'),
    filtroDeTarefas:'agenda', indice:{}, folha:{aberta:false}, abrirEscrita:() => acoes.push('escrever')
  };
  runInNewContext(ler('atalhos'), contexto);
  const tecla = (key, extras = {}) => aoPressionar({key, target:{}, preventDefault(){}, ...extras});
  tecla('T'); tecla('p'); tecla('d'); tecla('k', {ctrlKey:true});
  assert.equal(contexto.filtroDeTarefas, 'todas');
  tecla('p', {ctrlKey:true}); tecla('t', {repeat:true}); tecla('D', {shiftKey:true});
  tecla('d', {target:{isContentEditable:true}}); tecla('p', {target:{closest:() => true}});
  tecla('t', {isComposing:true}); dialogo = true; tecla('t'); tecla('k', {ctrlKey:true});
  assert.deepEqual(acoes, ['tarefas','projetos','diaria','busca']);
});
