const horaEmMs=60*60*1000;
const chaveClima='eon-aios.clima-local.ativo';
const chavePrevisao='eon-aios.clima-local.previsao';
let climaAtivo=false;
let pontoDoClima=null;
let permissaoDoClima;
let dadosDoClima=null;
let consultaDoClima=null;
let proximaConsulta=Infinity;
let diaDaTentativa='';
let avisoClima='';
let ultimaConsulta=0;

function guardarOpcaoClima(ativa) {
  climaAtivo=ativa;
  try {
    if (ativa) localStorage.setItem(chaveClima,'sim');
    else {
      localStorage.removeItem(chaveClima);
      localStorage.removeItem(chavePrevisao);
    }
  } catch {}
}

// O ponto guardado tem a mesma precisão que a consulta pública (uma casa decimal).
function usarPontoDoClima(latitude, longitude) {
  const fuso=Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const url=enderecoDaPrevisao(latitude,longitude,dataLocal(),fuso);
  const lat=Number(url.searchParams.get('latitude')), lon=Number(url.searchParams.get('longitude'));
  if (lat!==pontoDoClima?.latitude || lon!==pontoDoClima?.longitude || fuso!==pontoDoClima?.fuso) {
    pontoDoClima={latitude:lat,longitude:lon,fuso};
    prepararLocalDoCalendario(url.href);
  }
  return url;
}

function guardarPrevisao(boletim=null) {
  try {
    localStorage.setItem(chavePrevisao, JSON.stringify({...pontoDoClima,consultadoEm:ultimaConsulta,boletim}));
  } catch {}
}

function restaurarClimaLocal() {
  try {
    climaAtivo=localStorage.getItem(chaveClima)==='sim';
    if (!climaAtivo) return;
    const memoria=JSON.parse(localStorage.getItem(chavePrevisao));
    if (!memoria) return;
    usarPontoDoClima(memoria.latitude,memoria.longitude);
    const idade=Date.now()-memoria.consultadoEm;
    if (pontoDoClima.fuso!==memoria.fuso || !Number.isFinite(memoria.consultadoEm) ||
        idade<0 || idade>7*24*horaEmMs) return;
    dadosDoClima=lerPrevisaoLocal(memoria.boletim);
    ultimaConsulta=memoria.consultadoEm;
    diaDaTentativa=dataLocal(new Date(ultimaConsulta));
    proximaConsulta=ultimaConsulta+horaEmMs;
  } catch {} // Uma leitura antiga ou incompleta ainda pode ser atualizada normalmente.
}

function desligarClimaLocal() {
  consultaDoClima?.abort();
  consultaDoClima=null;
  guardarOpcaoClima(false);
  pontoDoClima=null;
  prepararLocalDoCalendario(null);
  dadosDoClima=null;
  ultimaConsulta=0;
  proximaConsulta=Infinity;
  avisoClima='';
}

function informarLocalizacaoBloqueada() {
  desligarClimaLocal();
  avisoClima='Localização bloqueada. Permita o acesso nas configurações do navegador e tente novamente.';
  mostrarClimaLocal();
}

async function observarPermissaoDoClima() {
  try {
    const permissao=await navigator.permissions?.query({name:'geolocation'});
    const conferir=()=>{
      if (permissao?.state==='denied' && climaAtivo) informarLocalizacaoBloqueada();
    };
    permissao?.addEventListener?.('change',conferir);
    conferir();
    return permissao;
  } catch {} // A localização ainda funciona em navegadores sem a API de permissões.
}

function horaDaConsultaClima(instante) {
  return new Date(instante).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
}

function descricaoDoDiaClima(dia,tempo) {
  const extremos=[];
  if (tempo.min!==null) extremos.push('mínima de '+tempo.min+' °C');
  if (tempo.max!==null) extremos.push('máxima de '+tempo.max+' °C');
  return (dia<hoje?'Resumo estimado':'Previsão')+' · '+[tempo.descricao,...extremos].join(', ');
}

function mostrarClimaLocal() {
  atualizarCeu();
  const recebido=dadosDoClima?.atual;
  const atual=recebido?.data===hoje && Date.now()-ultimaConsulta<horaEmMs*2 ? recebido : null;
  const diario=dadosDoClima?.dias.get(hoje);
  const tempo=atual ?? diario;
  const botao=$('#clima-local');
  const temp=atual?.temperatura ?? null;
  const detalhe=atual ? atual.descricao+(temp===null?'':' · '+temp+' °C')+' às '+atual.hora :
    diario ? descricaoDoDiaClima(hoje,diario) : '';
  const aviso=climaAtivo && navigator.onLine===false
    ? (dadosDoClima?'Sem conexão. Exibindo a última previsão salva.':'Sem conexão. A consulta será retomada quando a rede voltar.')
    : avisoClima || (consultaDoClima?'Consultando o clima…':'');
  const atualizado=ultimaConsulta ? 'Consulta de '+horaDaConsultaClima(ultimaConsulta) : '';
  botao.setAttribute('aria-label',['Clima local',detalhe,atualizado,aviso].filter(Boolean).join(' · '));
  botao.title=botao.getAttribute('aria-label');
  botao.innerHTML=iconeDoTempo(tempo?.desenho ?? 'ativar',atual?.noite)+
    (temp!==null?'<b>'+temp+'°</b>':!tempo?'<b>Clima</b>':'');
  $('#estado-clima').textContent=[
    detalhe, atualizado?atualizado+'.':'', aviso,
    !climaAtivo && !consultaDoClima ? 'O EON consulta a Open-Meteo e guarda a localização aproximada e a previsão neste navegador.' : ''
  ].filter(Boolean).join(' ');
  const atualizar=$('#atualizar-clima');
  atualizar.disabled=Boolean(consultaDoClima);
  atualizar.textContent=climaAtivo?'Atualizar clima':'Usar minha localização';
  $('#desativar-clima').hidden=!climaAtivo && !consultaDoClima;
  const credito=$('.periodo-semana .fonte-clima');
  if (credito) credito.hidden=!dadosDoClima?.dias.size;
  for (const dia of document.querySelectorAll('[data-dia-semana]')) {
    const data=dia.dataset.diaSemana;
    const previsao=dadosDoClima?.dias.get(data);
    const linha=dia.querySelector('.tempo-dia');
    const mostrar=Boolean(previsao || dadosDoClima);
    linha.hidden=!mostrar;
    if (mostrar) linha.innerHTML=previsao ? iconeDoTempo(previsao.desenho)+
      (previsao.max===null?'':'<span>'+previsao.max+'°</span>') : '—';
    else linha.replaceChildren();
    const descricao=marcacaoDoDia(data).descricao+(mostrar?' · '+(previsao?descricaoDoDiaClima(data,previsao):'Clima indisponível'):'');
    dia.setAttribute('aria-label',descricao);
    dia.title=descricao+(mostrar && atualizado?' · '+atualizado:'');
  }
  posicionarConsultaClima();
  mostrarClimaDoCalendario();
}

async function lerClimaPelaRede(url,pedido) {
  const temporizador=setTimeout(()=>pedido.abort(),12000);
  try {
    const resposta=await fetch(url,{signal:pedido.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    if (!resposta.ok) throw new Error('O serviço de meteorologia está indisponível.');
    const {daily,current}=await resposta.json();
    return {daily,current};
  } finally { clearTimeout(temporizador); }
}

async function consultarClimaLocal(automatica=false) {
  if (consultaDoClima) return;
  const pedido=new AbortController();
  consultaDoClima=pedido;
  diaDaTentativa=dataLocal();
  avisoClima='';
  mostrarClimaLocal();
  try {
    let ponto=pontoDoClima;
    const permissao=automatica && ponto ? await permissaoDoClima : null;
    if (consultaDoClima!==pedido) return;
    if (permissao?.state==='denied') { informarLocalizacaoBloqueada(); return; }
    if (!ponto || !automatica || permissao?.state==='granted') {
      try {
        if (!navigator.geolocation) throw new Error('Este navegador não disponibilizou a localização.');
        const posicao=await new Promise((sim,nao)=>navigator.geolocation.getCurrentPosition(sim,nao,
          {enableHighAccuracy:false,maximumAge:5*60*1000,timeout:12000}));
        ponto=posicao.coords;
      } catch (erro) {
        if (!ponto || erro.code===1) throw erro;
      }
    }
    if (consultaDoClima!==pedido) return;
    const anterior=pontoDoClima;
    const url=usarPontoDoClima(ponto.latitude,ponto.longitude);
    guardarOpcaoClima(true);
    if (pontoDoClima!==anterior) guardarPrevisao();
    if (ponto===anterior) avisoClima='Usando a última localização aproximada.';
    const boletim=await lerClimaPelaRede(url,pedido);
    if (consultaDoClima!==pedido) return;
    dadosDoClima=lerPrevisaoLocal(boletim);
    ultimaConsulta=Date.now();
    guardarPrevisao(boletim);
    proximaConsulta=ultimaConsulta+horaEmMs;
  } catch (erro) {
    if (consultaDoClima!==pedido) return;
    proximaConsulta=Date.now()+15*60*1000;
    if (erro.code===1) informarLocalizacaoBloqueada();
    else if (erro.code===2 || erro.code===3) avisoClima='O navegador não conseguiu localizar você. Tente novamente.';
    else avisoClima=navigator.geolocation?'Não foi possível atualizar o clima. Verifique a conexão e tente novamente.':erro.message;
  } finally {
    if (consultaDoClima===pedido) {
      consultaDoClima=null;
      mostrarClimaLocal();
    }
  }
}

function acompanharClimaLocal() {
  if (!climaAtivo || document.hidden || consultaDoClima) return;
  if (navigator.onLine!==false && (Date.now()>=proximaConsulta || diaDaTentativa!==dataLocal())) consultarClimaLocal(true);
  else if (dadosDoClima && Date.now()-ultimaConsulta>=2*horaEmMs) mostrarClimaLocal();
}

function posicionarConsultaClima() {
  const painel=$('#consulta-clima');
  if (!painel.matches(':popover-open')) return;
  const ancora=$('#clima-local').getBoundingClientRect();
  const centro=ancora.left+(ancora.width-painel.offsetWidth)/2;
  painel.style.left=Math.max(8,Math.min(innerWidth-painel.offsetWidth-8,centro))+'px';
  painel.style.top=Math.max(8,Math.min(innerHeight-painel.offsetHeight-8,ancora.bottom+6))+'px';
}

function ligarClimaLocal() {
  $('#atualizar-clima').addEventListener('click',()=>consultarClimaLocal());
  $('#desativar-clima').addEventListener('click',()=>{
    desligarClimaLocal();
    mostrarClimaLocal();
    $('#atualizar-clima').focus();
  });
  $('#consulta-clima').addEventListener('toggle',posicionarConsultaClima);
  window.addEventListener('resize',posicionarConsultaClima);
  window.addEventListener('scroll',posicionarConsultaClima,{passive:true});
  window.addEventListener('offline',mostrarClimaLocal);
  window.addEventListener('online',()=>{
    if (climaAtivo) proximaConsulta=0;
    acompanharClimaLocal();
    mostrarClimaLocal();
  });
  restaurarClimaLocal();
  permissaoDoClima=observarPermissaoDoClima();
  mostrarClimaLocal();
}
