// Códigos de interpretação WMO da API de previsão da Open-Meteo.
const condicoesDoClima = new Map();
for (const [codigos, desenho, descricao] of [
  [[0],'limpo','Céu limpo'],[[1],'poucas','Predomínio de céu limpo'],[[2],'parcial','Parcialmente nublado'],
  [[3],'nublado','Nublado'],[[45,48],'nevoa','Nevoeiro'],[[51,53,55],'garoa','Garoa'],
  [[56,57],'gelada','Garoa congelante'],[[61,63,65],'chuva','Chuva'],[[66,67],'gelada','Chuva congelante'],
  [[71,73,75,77],'neve','Neve'],[[80,81,82],'chuva','Pancadas de chuva'],[[85,86],'neve','Pancadas de neve'],
  [[95,97],'trovoada','Trovoadas'],[[96,99],'trovoada','Trovoadas com granizo']
]) for (const codigo of codigos) condicoesDoClima.set(codigo,{desenho,descricao});

function enderecoDaPrevisao(latitude,longitude,hoje,fuso) {
  if (!Number.isFinite(latitude) || Math.abs(latitude)>90 || !Number.isFinite(longitude) || Math.abs(longitude)>180) throw new Error('Localização inválida.');
  const diasAteHoje=(Dominio.diaDaSemana(hoje)+6)%7;
  const url=new URL('https://api.open-meteo.com/v1/forecast');
  url.search=new URLSearchParams({
    latitude:latitude.toFixed(1), longitude:longitude.toFixed(1), timezone:fuso,
    past_days:String(diasAteHoje), forecast_days:String(7-diasAteHoje),
    current:'temperature_2m,weather_code,is_day', daily:'weather_code,temperature_2m_max,temperature_2m_min'
  });
  return url;
}

function lerPrevisaoLocal(resposta) {
  const dias=new Map();
  const diaria=resposta?.daily;
  const arredondar=n=>Number.isFinite(n)?Math.round(n):null;
  if (Array.isArray(diaria?.time)) diaria.time.forEach((data,i)=>{
    const condicao=condicoesDoClima.get(diaria.weather_code?.[i]);
    if (typeof data==='string' && Dominio.dataValida(data) && condicao) {
      dias.set(data,{...condicao,max:arredondar(diaria.temperature_2m_max?.[i]),min:arredondar(diaria.temperature_2m_min?.[i])});
    }
  });
  const corrente=resposta?.current;
  const condicao=condicoesDoClima.get(corrente?.weather_code);
  const atual=condicao && typeof corrente.time==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(corrente.time)
    ? {...condicao, data:corrente.time.slice(0,10), hora:corrente.time.slice(11,16), temperatura:arredondar(corrente.temperature_2m), noite:corrente.is_day===0}
    : null;
  if (!dias.size && !atual) throw new Error('Sem dados meteorológicos.');
  return {dias,atual};
}

function periodoMeteorologico(dia, hoje) {
  if (dia < '1940-01-01' || dia > Dominio.somarDias(hoje,15)) return null;
  return dia < Dominio.somarDias(hoje,-7) ? 'historico' : 'previsao';
}

function enderecoDoClimaDoDia(base, dia, periodo) {
  const url = new URL(periodo === 'historico' ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast');
  const parametros = new URL(base).searchParams;
  for (const chave of ['latitude','longitude','timezone','daily']) url.searchParams.set(chave,parametros.get(chave));
  url.searchParams.set('start_date',dia);
  url.searchParams.set('end_date',dia);
  return url;
}

// Silhuetas em uma grade de 24 px. As camadas móveis fazem parte do próprio desenho.
function iconeDoTempo(tipo,noite=false) {
  const caminho=(cor,d)=>'<path fill="'+cor+'" d="'+d+'"/>';
  const camada=(nome,arte)=>'<g class="'+nome+'">'+arte+'</g>';
  const raios=camada('raios-tempo',caminho('#ffe5a5','M11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3zM4 4h3v3H4zM17 4h3v3h-3zM4 17h3v3H4zM17 17h3v3h-3z'));
  const sol=raios+caminho('#eb943d','M9 5h6v2h3v2h2v6h-2v3h-3v2H9v-2H6v-3H4V9h2V7h3z')+caminho('#ffd675','M9 7h6v2h2v5h-2v2H9v-2H7V9h2z');
  const lua=caminho('#a7b9ea','M9 3h5v2h-3v3H9v5h2v3h4v1h4v-2h2v4h-3v2H9v-2H6v-3H4V9h2V6h3z')+
    camada('raios-tempo',caminho('#ffdf9f','M17 3h2v2h2v2h-2v2h-2V7h-2V5h2z'));
  const nuvem=caminho('#51667e','M2 11h3V8h3V6h6v2h3v3h3v2h2v4h-2v2H4v-2H2z')+
    caminho('#a9bfd2','M3 12h3V9h3V7h4v2h3v3h3v2h2v2h-2v1H5v-1H3z')+
    caminho('#e0edf1','M5 12h2V9h3V8h3v2h-3v2H8v2H5z');
  let arte;
  if(tipo==='ativar') arte=caminho('#b1abb9','M9 2h6v2h3v2h2v7h-2v3h-2v3h-2v3h-3v-3H9v-3H7v-3H5V6h2V4h2z')+caminho('#332c39','M10 6h5v2h1v4h-2v1h-4v-2H9V8h1z');
  else if(tipo==='limpo') arte=noite?lua:sol;
  else if(tipo==='parcial'||tipo==='poucas') {
    const pequeno=tipo==='poucas';
    arte='<g transform="translate(1 0) scale(.75)">'+(noite?lua:sol)+'</g>'+
      '<g transform="translate('+(pequeno?'8 9) scale(.65)':'3 5) scale(.86)')+'">'+camada('nuvem-tempo',nuvem)+'</g>';
  } else {
    arte=camada('nuvem-tempo','<g transform="translate(0 -3)">'+nuvem+'</g>');
    if(tipo==='nevoa') arte+=camada('nevoa-tempo',caminho('#b4c3c9','M2 16h14v2H2zM8 19h14v2H8zM4 22h9v1H4z'));
    if(['chuva','garoa','gelada'].includes(tipo)) arte+=camada('chuva-tempo',caminho(tipo==='gelada'?'#b5efea':'#7cc7f4',tipo==='garoa'?'M6 17h2v2H6zM13 19h2v2h-2zM19 16h2v2h-2z':'M6 16h2v3H6v2H4v-3h2zM13 18h2v3h-2v2h-2v-3h2zM20 16h2v3h-2v2h-2v-3h2z'));
    if(tipo==='neve') arte+=camada('neve-tempo',caminho('#c7f4ff','M5 17h2v1h1v2H7v1H5v-1H4v-2h1zM12 20h2v2h-2zM18 16h2v1h1v2h-1v1h-2v-1h-1v-2h1z'));
    if(tipo==='trovoada') arte+=camada('raios-tempo',caminho('#ffd078','M12 12h5l-4 5h3l-8 7 2-6H7z'));
  }
  return '<svg class="icone-tempo" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true" focusable="false">'+arte+'</svg>';
}
