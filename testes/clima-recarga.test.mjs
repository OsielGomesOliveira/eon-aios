import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import {test} from 'node:test';

const fontes=['dominio','clima','clima-do-calendario.navegador','clima.navegador'].map(nome=>
  readFileSync(new URL('../src/'+nome+'.js',import.meta.url),'utf8'));
const dia='2026-11-19';
const boletim={daily:{time:[dia],weather_code:[61],temperature_2m_min:[8],temperature_2m_max:[17]},
  current:{time:dia+'T09:15',temperature_2m:11,weather_code:61,is_day:1}};

function abrir(armazenamento,{permissao, falharRede=false}={}) {
  const pedidos=[], localizacoes=[];
  const ctx=createContext({URL,URLSearchParams,TextEncoder,TextDecoder,AbortController,setTimeout,clearTimeout,
    dataLocal:()=>dia, hoje:dia, document:{addEventListener(){}},
    localStorage:{getItem:k=>armazenamento.get(k)??null,setItem:(k,v)=>armazenamento.set(k,v),removeItem:k=>armazenamento.delete(k)},
    navigator:{geolocation:{getCurrentPosition(ok){
      localizacoes.push(1); ok({coords:{latitude:43.66234,longitude:-79.39412}});
    }},permissions:permissao && {query:async()=>({state:permissao})}},
    fetch:async url=>{pedidos.push(url);return {ok:!falharRede,json:async()=>boletim};}
  });
  const rodar=js=>runInContext(js,ctx);
  fontes.forEach(rodar);
  rodar('mostrarClimaLocal=()=>{}; restaurarClimaLocal(); permissaoDoClima=observarPermissaoDoClima()');
  return {rodar,pedidos,localizacoes};
}

test('recarregar restaura a semana antes da rede e reaproveita o ponto aproximado quando a permissão é temporária',async()=>{
  const armazenamento=new Map();
  const inicial=abrir(armazenamento);
  await inicial.rodar('consultarClimaLocal()');
  const registro=JSON.parse(armazenamento.get('eon-aios.clima-local.previsao'));
  assert.equal(registro.latitude,43.7); assert.equal(registro.longitude,-79.4);
  assert.ok(!JSON.stringify(registro).includes('43.66234'));

  for(const permissao of [undefined,'prompt']){
    const pagina=abrir(armazenamento,{permissao,falharRede:true});
    assert.equal(pagina.rodar('dadosDoClima.atual.temperatura'),11);
    assert.equal(pagina.rodar('dadosDoClima.dias.get(hoje).max'),17);
    pagina.rodar('acompanharClimaLocal()');
    assert.equal(pagina.pedidos.length,0);
    await pagina.rodar('consultarClimaLocal(true)');
    assert.equal(pagina.localizacoes.length,0); assert.equal(pagina.pedidos.length,1);
    assert.equal(pagina.pedidos[0].searchParams.get('latitude'),'43.7');
    assert.equal(pagina.rodar('ultimaConsulta'),registro.consultadoEm);
    assert.equal(pagina.rodar('dadosDoClima.atual.temperatura'),11);
  }
});

test('uma ativação da versão anterior retoma a consulta e desativar ou bloquear remove o ponto e a previsão',async()=>{
  const armazenamento=new Map([['eon-aios.clima-local.ativo','sim']]);
  const antiga=abrir(armazenamento,{permissao:'granted'});
  await antiga.rodar('consultarClimaLocal(true)');
  assert.equal(antiga.localizacoes.length,1); assert.equal(armazenamento.size,2);
  const copia=new Map(armazenamento);
  const bloqueada=abrir(copia,{permissao:'denied'});
  await bloqueada.rodar('permissaoDoClima');
  assert.equal(copia.size,0); assert.equal(bloqueada.pedidos.length,0);
  antiga.rodar('desligarClimaLocal()');
  const desligada=abrir(armazenamento);
  desligada.rodar('acompanharClimaLocal()');
  assert.equal(armazenamento.size,0); assert.equal(desligada.pedidos.length,0);
  assert.equal(desligada.rodar('dadosDoClima'),null);
});
