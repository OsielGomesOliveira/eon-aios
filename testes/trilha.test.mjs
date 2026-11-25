import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { test } from 'node:test';

const codigo = readFileSync(new URL('../src/trilha.navegador.js',import.meta.url),'utf8');

test('a raiz configurada conta como uma seção e cada ancestral leva à pasta certa',()=>{
  const destinos=[];
  const tela=createContext({
    document:{addEventListener(){}}, pagina:'resources', nomes:{inicio:'Início',resources:'Resources'},
    pastaAberta:'Meu vault/REFERÊNCIAS/Som & Luz/Cinema/Roteiros', indice:{organizacao:{pastas:{resources:'Meu vault/Referências'}}},
    ehPaginaDePasta:id => id === 'resources', raizDaPagina:() => 'Meu vault/Referências', nomeDaPagina:() => 'Resources',
    navegar:id=>destinos.push(id), abrirPastaDaColecao:pasta=>destinos.push(pasta),
    $:()=>({focus:()=>destinos.push('página aberta')})
  });
  const niveis=runInContext(codigo+'\nniveisDaPagina()',tela);
  assert.deepEqual(Array.from(niveis,n=>n.nome),['Início','Resources','Som & Luz','Cinema','Roteiros']);
  for (const nivel of niveis) nivel.ir();
  assert.deepEqual(destinos,['inicio','resources','Meu vault/REFERÊNCIAS/Som & Luz','Meu vault/REFERÊNCIAS/Som & Luz/Cinema','página aberta']);
});

test('a seção Projetos e o projeto são destinos diferentes mesmo quando a leitura está aberta',()=>{
  const destinos=[];
  const oficina={titulo:'Oficina',caminho:'P/Oficina/Oficina.md',pasta:'P/Oficina',pai:null};
  const tela=createContext({
    document:{addEventListener(){}}, pagina:'projetos', nomes:{inicio:'Início',projetos:'Projetos'}, projetoAtual:oficina,
    indice:{projetos:[oficina]}, abrirProjeto:caminho=>destinos.push(caminho),
    ehPaginaDePasta:() => false, raizDaPagina:() => '', nomeDaPagina:() => 'Projetos',
    pastaAberta:'', navegar:id=>destinos.push(id), $:()=>({focus:()=>destinos.push('projeto aberto')})
  });
  const niveis=runInContext(codigo+'\nniveisDaPagina()',tela);
  assert.deepEqual(Array.from(niveis,n=>n.nome),['Início','Projetos','Oficina']);
  niveis[2].ir(); niveis[1].ir();
  assert.deepEqual(destinos,['projeto aberto','projetos']);
});

test('no subprojeto, cada projeto de cima leva à página dele',()=>{
  const destinos=[];
  const reforma={titulo:'Reforma',caminho:'P/Reforma/Reforma.md',pasta:'P/Reforma',pai:null};
  const cozinha={titulo:'Cozinha',caminho:'P/Reforma/Cozinha/Cozinha.md',pasta:'P/Reforma/Cozinha',pai:reforma.caminho};
  const tela=createContext({
    document:{addEventListener(){}}, pagina:'projetos', nomes:{inicio:'Início',projetos:'Projetos'}, projetoAtual:cozinha,
    indice:{projetos:[reforma,cozinha]}, abrirProjeto:caminho=>destinos.push(caminho),
    ehPaginaDePasta:() => false, raizDaPagina:() => '', nomeDaPagina:() => 'Projetos',
    pastaAberta:'', navegar:id=>destinos.push(id), $:()=>({focus:()=>destinos.push('subprojeto aberto')})
  });
  const niveis=runInContext(codigo+'\nniveisDaPagina()',tela);
  assert.deepEqual(Array.from(niveis,n=>n.nome),['Início','Projetos','Reforma','Cozinha']);
  niveis[3].ir(); niveis[2].ir();
  assert.deepEqual(destinos,['subprojeto aberto','P/Reforma/Reforma.md']);
});
