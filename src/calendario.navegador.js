const formatoCompleto = new Intl.DateTimeFormat('pt-BR', {dateStyle:'full'});
const nomesCurtosDosDias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const contarAtividades = n => quantidade(n, 'atividade', 'atividades');

// O selo do dia limpo (todas as tarefas do dia feitas) é carimbado só quando o dia fica limpo com o
// AIOS aberto; os que já estavam limpos na primeira leitura aparecem quietos.
const selosVistos = new Set();
let selosConhecidos = false;
function carimbarSelo(data) {
  if (selosVistos.has(data)) return false;
  selosVistos.add(data);
  return selosConhecidos;
}
function conhecerSelos() { selosConhecidos = Boolean(indice); }

function marcacaoDoDia(data, naSemana = false) {
  const itens = indice.atividades.get(data) ?? [];
  const concluidas = itens.length > 0 && itens.every(item => item.tarefa?.feita);
  const descricao = formatoCompleto.format(new Date(data + 'T12:00:00')) + ' · ' +
    (itens.length ? contarAtividades(itens.length) + (concluidas ? ' · Tudo concluído' : '') : 'Sem atividades');
  const marca = concluidas ? '<small class="selo-do-dia'+(naSemana && carimbarSelo(data) ? ' carimbo' : '')+'" aria-hidden="true">'+icone('selo')+'</small>' :
    itens.length ? '<small class="marca-atividade" aria-hidden="true">'+itens.length+'</small>' : '';
  return {descricao, marca};
}

function botoesDoMes(dia) {
  const prefixo = dia.slice(0, 8);
  const primeiraColuna = 1 + (Dominio.diaDaSemana(prefixo + '01') + 6) % 7;
  const ultimo = new Date(Date.UTC(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)), 0)).getUTCDate();
  return Array.from({length:ultimo}, (_, i) => {
    const data = prefixo + String(i + 1).padStart(2, '0');
    const {descricao, marca} = marcacaoDoDia(data);
    return '<button data-dia="'+data+'" aria-label="'+descricao+'" title="'+descricao+'" aria-pressed="'+(data === dia)+'" tabindex="'+(data === dia ? 0 : -1)+'"'+
      (data === hoje ? ' aria-current="date"' : '')+(i === 0 ? ' style="grid-column-start:'+primeiraColuna+'"' : '')+'><span>'+(i+1)+'</span>'+marca+'</button>';
  }).join('');
}

function rotuloDaAtividade({tipo, nota, tarefa, minutos, vence, vez, prevista}) {
  if (tarefa) return tarefa.feita ? 'Tarefa concluída' : 'Tarefa aberta';
  if (tipo === 'recorrente') return 'Recorrente · '+vez.recorrente.rotulo+(prevista ? ' · prevista' : vez.notaDaVez ? ' · em andamento' : '');
  if (tipo === 'compromisso') {
    const hora = minutos == null ? '' : ' · ' + [Math.floor(minutos / 60), minutos % 60].map(n => String(n).padStart(2,'0')).join(':');
    return (nota.tipo === 'reuniao' ? 'Reunião' : 'Agendado') + hora + (vence ? ' · Prazo' : '');
  }
  return 'Prazo';
}

function linhaDaAtividade(atividade, posicao) {
  const {tipo, nota, tarefa} = atividade;
  const texto = '<i class="sinal-atividade '+tipo+(tarefa?.feita ? ' concluida' : '')+'" aria-hidden="true"></i><span><strong>'+
    escapar(tarefa?.texto ?? nota.titulo)+'</strong><small>'+escapar(rotuloDaAtividade(atividade))+(tarefa ? ' · '+escapar(nota.titulo) : '')+'</small></span>';
  if (posicao === null) return botaoNota(nota,texto+'<span class="seta" aria-hidden="true">↗</span>','item-agenda');
  return '<button class="item-agenda" data-atividade="'+posicao+'" aria-expanded="false" aria-controls="detalhe-atividade">'+texto+
    (nota.exemplo && !exemplo ? '<small>Exemplo</small>' : '')+'<span class="seta" aria-hidden="true">›</span></button>';
}

function detalheDaAtividade(atividade, dia) {
  const {nota,tarefa} = atividade;
  const trecho = nota.texto.trim().replace(/^#{1,6}\s+[^\r\n]*(?:\r?\n|$)/,'').trimStart().split(/\r?\n\s*\r?\n/,1)[0];
  const previa = trecho.length > 320 ? trecho.slice(0,320).trimEnd()+'…' : trecho;
  return '<div class="topo-do-detalhe"><small>'+escapar(rotuloDaAtividade(atividade))+(nota.exemplo?' · Exemplo':'')+
    '</small><button type="button" data-fechar-atividade aria-label="Fechar detalhes da atividade" title="Fechar detalhes">×</button></div>'+
    '<h3 id="titulo-atividade" tabindex="-1">'+escapar(tarefa?.texto ?? nota.titulo)+'</h3><time datetime="'+dia+'">'+porExtenso(dia,{dateStyle:'long'})+'</time>'+
    '<div class="origem-da-atividade"><small>Nota de origem</small>'+botaoNota(nota,escapar(nota.caminho),'link-origem')+'</div>'+
    (previa ? '<p class="trecho-atividade">'+escapar(previa)+'</p>' : '');
}

function agendaDoDia(dia, noMes = false) {
  const itens = indice.atividades.get(dia) ?? [];
  const diaria = indice.diarias.de(dia)?.nota;
  const semana = porExtenso(dia, {weekday:'long'});
  const data = porExtenso(dia, {day:'numeric', month:'long'});
  return '<section class="agenda-do-dia" aria-label="Agenda do dia"><header><small>'+(dia === hoje ? 'Hoje · ' : '')+semana+'</small>'+
    '<h2>'+data+'</h2><p>'+contarAtividades(itens.length)+'</p>'+
    (noMes ? '<div class="clima-na-agenda" data-clima-do-dia="'+dia+'" role="group" aria-label="Clima do dia" aria-live="polite"></div>' : '')+'</header>'+
    (itens.length ? '<div class="lista-agenda">'+itens.map((item,i)=>linhaDaAtividade(item,noMes ? i : null)).join('')+'</div>' : vazio('Nenhuma atividade agendada.'))+
    (noMes ? '<button class="link-diaria" data-diaria-da-data="'+dia+'">'+(diaria?'Abrir diária ↗':'Criar diária +')+'</button>'
      : diaria ? botaoNota(diaria,'Abrir diária ↗','link-diaria') : '')+'</section>';
}

function semanaDoInicio() {
  const segunda = segundaDaSemana(hoje);
  const domingo = Dominio.somarDias(segunda, 6);
  const mes = new Intl.DateTimeFormat('pt-BR', {month:'short', year:'numeric'});
  const periodo = mes.formatRange(new Date(segunda+'T12:00:00'), new Date(domingo+'T12:00:00'));
  const consultaRapida = 'popovertarget="consulta-calendario" aria-haspopup="dialog" aria-expanded="false"';
  const botoes = nomesCurtosDosDias.map((nome, i) => {
    const data = Dominio.somarDias(segunda, i);
    const {descricao, marca} = marcacaoDoDia(data, true);
    return '<button type="button" data-dia-semana="'+data+'" aria-label="'+descricao+'" title="'+descricao+
      '" '+consultaRapida+(data === hoje ? ' aria-current="date"' : '')+
      '><span class="nome-do-dia">'+nome+'</span><span class="data-da-semana"><b>'+Number(data.slice(-2))+'</b>'+marca+'</span><span class="tempo-dia" hidden aria-hidden="true"></span></button>';
  }).join('');
  const atrasadas = indice.atrasadas;
  const rotulo = quantidade(atrasadas.length, 'tarefa atrasada', 'tarefas atrasadas');
  const consulta = '<button class="consultar-atrasos" type="button" data-atrasos '+consultaRapida+' aria-label="'+rotulo+'">'+
    icone('atrasadas')+'<span>Atrasadas</span><b>'+letreiro(String(atrasadas.length))+'</b></button>';
  Promise.resolve().then(conhecerSelos);
  return '<section class="semana-atual" aria-label="Semana atual"><div class="faixa-semana"><span class="periodo-semana">'+periodo+
    '<a class="fonte-clima" hidden href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo ↗</a></span><div class="dias-da-semana">'+botoes+'</div>'+consulta+'</div></section>';
}

function calendarioMensal(dia) {
  const mes = Number(dia.slice(5, 7));
  const ano = dia.slice(0, 4);
  const opcoes = Dominio.NOMES_DOS_MESES.map((nome, i) => '<option value="'+(i+1)+'"'+(i+1 === mes ? ' selected' : '')+'>'+nome+'</option>').join('');
  return '<nav class="trilha" id="trilha-calendario" aria-label="Caminho do calendário"></nav><div class="mes-aberto">'+
    '<div class="navegar-mes"><div class="escolhas-do-mes"><select class="seletor-eon" id="mes-calendario" aria-label="Mês">'+opcoes+'</select>'+
    '<input id="ano-calendario" aria-label="Ano" type="number" min="1000" max="9999" value="'+ano+'"></div>'+
    '<button data-mes="-1" aria-label="Mês anterior"'+(ano === '1000' && mes === 1 ? ' disabled' : '')+'>‹</button>'+
    '<button data-hoje title="Voltar para hoje">Hoje</button>'+
    '<button data-mes="1" aria-label="Próximo mês"'+(ano === '9999' && mes === 12 ? ' disabled' : '')+'>›</button></div>'+
    '<div class="nomes-dias" aria-hidden="true">'+nomesCurtosDosDias.map(n => '<span>'+n+'</span>').join('')+'</div>'+
    '<div class="dias-do-mes" role="group" aria-label="Dias de '+Dominio.NOMES_DOS_MESES[mes-1]+' de '+ano+'">'+botoesDoMes(dia)+'</div>'+
    '<div class="legenda-agenda"><span class="com-atividade">Com atividade</span><span class="tudo-concluido">Tudo concluído</span></div></div>'+agendaDoDia(dia,true)+
    '<aside id="detalhe-atividade" aria-labelledby="titulo-atividade" hidden></aside>';
}

let diaConsultado;
let origemDaConsulta = null;
const diaSelecionado = '.dias-do-mes [aria-pressed="true"]';

function fecharConsultaDoCalendario() {
  const consulta = $('#consulta-calendario');
  if (consulta.matches(':popover-open')) consulta.hidePopover();
}

function voltarAoDiaDaTrilha(dia, atividade) {
  const consulta = $('#consulta-calendario');
  if (!consulta.matches(':popover-open') || consulta.dataset.vista !== 'mes') {
    fecharConsultaDoCalendario();
    $('#horario-local').click();
  }
  selecionarDia(dia,diaSelecionado,true);
  if (atividade) {
    const posicao = indice.atividades.get(dia)?.findIndex(item=>item.tipo===atividade.tipo &&
      item.nota.caminho===atividade.nota.caminho && item.tarefa?.linha===atividade.tarefa?.linha);
    consulta.querySelector('[data-atividade="'+posicao+'"]')?.click();
  }
}

function niveisDoCalendario() {
  const dia = diaConsultado;
  const niveis = [...niveisDaPagina(),
    {nome:'Calendário',calendario:true,ir:()=>voltarAoDiaDaTrilha(hoje)},
    {nome:porExtenso(dia,{day:'numeric',month:'short',year:'numeric'}),calendario:true,ir:()=>voltarAoDiaDaTrilha(dia)}];
  const botao = $('#consulta-calendario [data-atividade][aria-expanded="true"]');
  const item = botao && indice.atividades.get(dia)?.[Number(botao.dataset.atividade)];
  if (item) niveis.push({nome:item.tarefa?.texto ?? item.nota.titulo,calendario:true,ir:()=>voltarAoDiaDaTrilha(dia,item)});
  return niveis;
}

function atualizarTrilhaDoCalendario() {
  pintarTrilha($('#trilha-calendario'),niveisDoCalendario());
}

function selecionarDia(novoDia, foco, reconstruir = false) {
  if (!Dominio.dataValida(novoDia) || Number(novoDia.slice(0, 4)) < 1000) return;
  const consulta = $('#consulta-calendario');
  const mesmoMes = !reconstruir && diaConsultado?.slice(0,7) === novoDia.slice(0,7);
  if (!mesmoMes) consulta.innerHTML = calendarioMensal(novoDia);
  else if (novoDia !== diaConsultado) {
    // O botão precisa continuar montado entre os dois cliques do navegador.
    const anterior = consulta.querySelector(diaSelecionado);
    anterior.setAttribute('aria-pressed','false');
    anterior.tabIndex = -1;
    const selecionado = consulta.querySelector('[data-dia="'+novoDia+'"]');
    selecionado.setAttribute('aria-pressed','true');
    selecionado.tabIndex = 0;
    consulta.querySelector('.agenda-do-dia').outerHTML = agendaDoDia(novoDia,true);
    const detalhe = consulta.querySelector('#detalhe-atividade');
    detalhe.hidden = true;
    detalhe.replaceChildren();
  }
  diaConsultado = novoDia;
  atualizarTrilhaDoCalendario();
  mostrarClimaDoCalendario();
  if (foco) {
    const alvo = consulta.querySelector(foco);
    (alvo && !alvo.disabled ? alvo : consulta.querySelector(diaSelecionado)).focus({preventScroll:true});
  }
}

function atualizarConsultaNaVirada(antes) {
  const consulta = $('#consulta-calendario');
  if (!consulta.matches(':popover-open') || consulta.dataset.vista !== 'mes') return;
  selecionarDia(diaConsultado === antes ? hoje : diaConsultado,
    consulta.contains(document.activeElement) ? diaSelecionado : null,true);
}

function ligarConsultaDoCalendario() {
  const consulta = $('#consulta-calendario');
  const tamanhoDaConsulta = new ResizeObserver(posicionar);

  function fecharDetalhe() {
    const detalhe = consulta.querySelector('#detalhe-atividade');
    if (!detalhe || detalhe.hidden) return false;
    const origem = consulta.querySelector('[data-atividade][aria-expanded="true"]');
    detalhe.hidden = true;
    detalhe.replaceChildren();
    origem?.setAttribute('aria-expanded','false');
    atualizarTrilhaDoCalendario();
    posicionar();
    origem?.focus();
    return true;
  }

  function mostrarAtividade(botao) {
    if (botao.getAttribute('aria-expanded') === 'true') return fecharDetalhe();
    const atividade = indice.atividades.get(diaConsultado)?.[Number(botao.dataset.atividade)];
    if (!atividade) return;
    consulta.querySelector('[data-atividade][aria-expanded="true"]')?.setAttribute('aria-expanded','false');
    botao.setAttribute('aria-expanded','true');
    const detalhe = consulta.querySelector('#detalhe-atividade');
    detalhe.innerHTML = detalheDaAtividade(atividade,diaConsultado);
    detalhe.hidden = false;
    atualizarTrilhaDoCalendario();
    posicionar();
    detalhe.querySelector('h3').focus();
  }
  function posicionar() {
    if (!origemDaConsulta) return;
    const caixa = origemDaConsulta.getBoundingClientRect();
    const {clientWidth:largura, clientHeight:altura} = document.documentElement;
    if (!origemDaConsulta.isConnected || caixa.bottom <= 0 || caixa.top >= altura) {
      fecharConsultaDoCalendario();
      return;
    }
    const margem = 8;
    const esquerda = caixa.left + (caixa.width - consulta.offsetWidth) / 2;
    consulta.style.left = Math.max(margem, Math.min(esquerda, largura - consulta.offsetWidth - margem)) + 'px';
    const abaixo = altura - caixa.bottom - margem * 2;
    const acima = caixa.top - margem * 2;
    const subir = abaixo < consulta.scrollHeight && acima > abaixo;
    consulta.style.top = subir ? 'auto' : Math.max(margem, caixa.bottom + margem) + 'px';
    consulta.style.bottom = subir ? altura - caixa.top + margem + 'px' : 'auto';
    consulta.style.maxHeight = Math.max(0, subir ? acima : abaixo) + 'px';
  }
  document.addEventListener('click', evento => {
    const botao = evento.target.closest('button[popovertarget="consulta-calendario"]');
    if (!botao) return;
    evento.preventDefault();
    const mesmaOrigem = botao === origemDaConsulta;
    fecharConsultaDoCalendario();
    if (mesmaOrigem) return;
    origemDaConsulta = botao;
    botao.setAttribute('aria-expanded','true');
    botao.focus({preventScroll:true});
    const dia = botao.dataset.diaSemana;
    const atrasos = botao.hasAttribute('data-atrasos');
    consulta.dataset.vista = dia ? 'dia' : atrasos ? 'atrasos' : 'mes';
    if (dia) {
      consulta.setAttribute('aria-label', 'Agenda de '+porExtenso(dia,{dateStyle:'full'}));
      consulta.innerHTML = agendaDoDia(dia);
    } else if (atrasos) {
      consulta.setAttribute('aria-label','Tarefas atrasadas');
      consulta.innerHTML = '<section class="lista-atrasos"><h2>Tarefas atrasadas <small>'+indice.atrasadas.length+
        '</small></h2>'+(linhasDeTarefas(indice.atrasadas) || vazio('Nenhuma tarefa atrasada.'))+'</section>';
    } else {
      consulta.setAttribute('aria-label','Calendário de atividades');
      selecionarDia(hoje,null,true);
    }
    consulta.showPopover({source:botao});
    if (consulta.dataset.vista === 'mes') mostrarClimaDoCalendario();
    consulta.scrollTop = 0;
    posicionar();
    tamanhoDaConsulta.observe(consulta);
    (consulta.querySelector(diaSelecionado) ?? consulta).focus({preventScroll:true});
    window.addEventListener('resize', posicionar);
    window.addEventListener('scroll', posicionar, {passive:true});
  });
  consulta.addEventListener('beforetoggle', evento => {
    if (evento.newState !== 'closed') return;
    cancelarConsultaDoDia();
    tamanhoDaConsulta.disconnect();
    origemDaConsulta?.setAttribute('aria-expanded','false');
    origemDaConsulta = null;
    window.removeEventListener('resize', posicionar);
    window.removeEventListener('scroll', posicionar);
  });
  consulta.addEventListener('click', evento => {
    const b = evento.target.closest('button');
    if (!b) return;
    if ('atividade' in b.dataset) { mostrarAtividade(b); return; }
    if ('fecharAtividade' in b.dataset) { fecharDetalhe(); return; }
    if (b.dataset.diariaDaData) { abrirDiariaDaData(b.dataset.diariaDaData); return; }
    if (b.dataset.dia) selecionarDia(b.dataset.dia, diaSelecionado);
    if (b.dataset.mes) selecionarDia(Dominio.outroMes(diaConsultado, Number(b.dataset.mes)), '[data-mes="'+b.dataset.mes+'"]');
    if ('hoje' in b.dataset) selecionarDia(hoje, '[data-hoje]');
  });
  consulta.addEventListener('dblclick', evento => {
    const dia = evento.target.closest('.dias-do-mes [data-dia]')?.dataset.dia;
    if (dia) { evento.preventDefault(); abrirDiariaDaData(dia); }
  });
  consulta.addEventListener('change', evento => {
    const campo = evento.target;
    if (!campo.matches('#mes-calendario, #ano-calendario')) return;
    const ano = $('#ano-calendario');
    if (!ano.value || !ano.validity.valid) { ano.value = diaConsultado.slice(0,4); return; }
    const diferenca = 12 * (ano.valueAsNumber - Number(diaConsultado.slice(0,4))) + Number($('#mes-calendario').value) - Number(diaConsultado.slice(5,7));
    selecionarDia(Dominio.outroMes(diaConsultado, diferenca), '#' + campo.id);
  });
  consulta.addEventListener('keydown', evento => {
    if (evento.key === teclaDeFechar && fecharDetalhe()) { evento.preventDefault(); return; }
    if (!evento.target.closest('.dias-do-mes [data-dia]') || evento.altKey || evento.ctrlKey || evento.metaKey) return;
    if (evento.key === teclaDeAbrir) {
      evento.preventDefault();
      if (!evento.repeat) abrirDiariaDaData(evento.target.closest('[data-dia]').dataset.dia);
      return;
    }
    const movimento = movimentosDaGrade.find(m => m.teclas.includes(evento.key));
    if (!movimento) return;
    evento.preventDefault();
    selecionarDia(movimento.mover(diaConsultado, evento.key === movimento.teclas[0] ? -1 : 1), diaSelecionado);
  });
}
