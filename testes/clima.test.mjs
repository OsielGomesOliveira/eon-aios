import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
const ctx=createContext({URL,URLSearchParams,TextEncoder,TextDecoder});
for(const nome of ['dominio','clima']) runInContext(readFileSync(new URL('../src/'+nome+'.js',import.meta.url),'utf8'),ctx);

test('a previsão cobre segunda a domingo, com localização aproximada e o fuso do relógio',()=>{
  for(const [dia,passados,futuros] of [['2027-01-03','6','1'],['2027-01-04','0','7'],['2026-11-19','3','4']]){
    const url=ctx.enderecoDaPrevisao(43.6623,-79.3941,dia,'America/Toronto');
    assert.equal(url.origin+url.pathname,'https://api.open-meteo.com/v1/forecast');
    assert.equal(url.searchParams.get('latitude'),'43.7');
    assert.equal(url.searchParams.get('longitude'),'-79.4');
    assert.equal(url.searchParams.get('timezone'),'America/Toronto');
    assert.equal(url.searchParams.get('past_days'),passados);
    assert.equal(url.searchParams.get('forecast_days'),futuros);
  }
  assert.throws(()=>ctx.enderecoDaPrevisao(null,0,'2026-11-19','UTC'));
});
test('lê dias pelo ISO, distingue noite e não transforma dados ausentes em sol ou zero grau',()=>{
  const dados=ctx.lerPrevisaoLocal({current:{time:'2026-11-19T20:15',weather_code:0,is_day:0,temperature_2m:0},
    daily:{time:['2026-11-18','2026-11-19','2026-11-20','2026-11-21'],weather_code:[48,85,null,888],temperature_2m_max:[null,1.5]}});
  assert.equal(dados.atual.noite,true); assert.equal(dados.atual.temperatura,0);
  assert.equal(dados.dias.get('2026-11-18').desenho,'nevoa'); assert.equal(dados.dias.get('2026-11-18').max,null);
  assert.equal(dados.dias.get('2026-11-19').desenho,'neve'); assert.equal(dados.dias.get('2026-11-19').max,2);
  assert.equal(dados.dias.size,2);
  assert.throws(()=>ctx.lerPrevisaoLocal({daily:{time:[],weather_code:[]}}));
});

test('o calendário consulta apenas o dia selecionado, inclusive ao mudar de ano',()=>{
  const hoje='2027-01-04';
  const base=ctx.enderecoDaPrevisao(43.6623,-79.3941,hoje,'America/Toronto');
  for (const [dia,periodo] of [
    ['1939-12-31',null],['1940-01-01','historico'],['2026-12-27','historico'],
    ['2026-12-28','previsao'],['2027-01-19','previsao'],['2027-01-20',null]
  ]) {
    assert.equal(ctx.periodoMeteorologico(dia,hoje),periodo);
    if (!periodo) continue;
    const url=ctx.enderecoDoClimaDoDia(base,dia,periodo);
    assert.equal(url.host, periodo==='historico'?'archive-api.open-meteo.com':'api.open-meteo.com');
    assert.equal(url.searchParams.get('start_date'),dia);
    assert.equal(url.searchParams.get('end_date'),dia);
    assert.equal(url.searchParams.get('current'),null);
    for(const chave of ['latitude','longitude','timezone','daily'])assert.equal(url.searchParams.get(chave),base.searchParams.get(chave));
  }
});
