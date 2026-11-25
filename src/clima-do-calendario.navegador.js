let localDoCalendario = null;
let pedidoDoDia = null;
const climaPorData = new Map();

function cancelarConsultaDoDia() {
  pedidoDoDia?.controle.abort();
  pedidoDoDia = null;
}

function prepararLocalDoCalendario(base) {
  if (localDoCalendario === base) return;
  cancelarConsultaDoDia();
  localDoCalendario = base;
  climaPorData.clear();
  dadosDoClima = null;
  ultimaConsulta = 0;
}

function tempoNaAgenda(dia, tempo) {
  const temperatura = valor => valor === null ? '—' : valor+' °C';
  const fonte = dia < hoje ? 'Histórico estimado' : 'Previsão';
  return '<span class="condicao-do-dia">'+iconeDoTempo(tempo.desenho)+'<strong>'+tempo.descricao+'</strong></span>'+
    '<dl class="extremos-do-dia"><div><dt>Mínima</dt><dd>'+temperatura(tempo.min)+'</dd></div>'+
    '<div><dt>Máxima</dt><dd>'+temperatura(tempo.max)+'</dd></div></dl>'+
    '<a class="fonte-clima" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" title="'+fonte+' da Open-Meteo" aria-label="'+fonte+' da Open-Meteo">Open-Meteo ↗</a>';
}

async function buscarClimaDoDia(dia, periodo) {
  const controle = new AbortController();
  const pedido = {dia,controle};
  pedidoDoDia = pedido;
  try {
    const url = enderecoDoClimaDoDia(localDoCalendario,dia,periodo);
    const dados = lerPrevisaoLocal(await lerClimaPelaRede(url,controle));
    if (pedidoDoDia !== pedido) return;
    const tempo = dados.dias.get(dia);
    if (!tempo) throw new Error('Sem dados para essa data.');
    climaPorData.set(dia,{tempo,ate:Date.now()+horaEmMs});
  } catch {
    if (pedidoDoDia !== pedido) return;
    climaPorData.set(dia,{erro:true,ate:Date.now()+60000});
  } finally {
    if (pedidoDoDia === pedido) {
      pedidoDoDia = null;
      mostrarClimaDoCalendario();
    }
  }
}

function mostrarClimaDoCalendario() {
  const painel = $('#consulta-calendario:popover-open [data-clima-do-dia]');
  if (!painel) return;
  const dia = painel.dataset.climaDoDia;
  if (pedidoDoDia && pedidoDoDia.dia !== dia) cancelarConsultaDoDia();
  const periodo = periodoMeteorologico(dia,hoje);
  const guardado = climaPorData.get(dia);
  const recente = guardado && guardado.ate > Date.now() ? guardado : null;
  const tempo = dadosDoClima?.dias.get(dia) ?? recente?.tempo;
  const acao = texto => '<button type="button" class="link-clima" data-consultar-tempo title="Consultar a Open-Meteo com sua localização aproximada">'+texto+'</button>';
  let conteudo;
  if (tempo) {
    conteudo = tempoNaAgenda(dia,tempo);
    if (dadosDoClima?.dias.has(dia) && (navigator.onLine===false || Date.now()-ultimaConsulta>=horaEmMs)) {
      conteudo += '<small>Consulta de '+horaDaConsultaClima(ultimaConsulta)+'</small>';
    }
  }
  else if (!periodo) conteudo = '<p>'+(dia > hoje ? 'Ainda não há previsão para esta data.' : 'O histórico começa em 1940.')+'</p>';
  else if (consultaDoClima) conteudo = '<p>Consultando o clima…</p>';
  else if (!localDoCalendario) conteudo = (avisoClima ? '<p>'+escapar(avisoClima)+'</p>' : '<span>Clima local</span>')+acao('Usar minha localização');
  else if (navigator.onLine===false) conteudo = '<p>Sem conexão e sem previsão salva para este dia.</p>';
  else if (recente?.erro) conteudo = '<p>Não foi possível obter o clima deste dia.</p>'+acao('Tentar novamente');
  else {
    conteudo = '<p>Consultando o clima…</p>';
    if (!pedidoDoDia) buscarClimaDoDia(dia,periodo);
  }
  painel.innerHTML = conteudo;
}

document.addEventListener('click', evento => {
  const botao = evento.target.closest('[data-consultar-tempo]');
  if (!botao) return;
  const dia = botao.closest('[data-clima-do-dia]').dataset.climaDoDia;
  if (!localDoCalendario) consultarClimaLocal();
  else { climaPorData.delete(dia); mostrarClimaDoCalendario(); }
});
