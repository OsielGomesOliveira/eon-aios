const dialogoBusca = $('#busca-geral');
const consultaGeral = $('#consulta-geral');
const achadosGerais = $('#achados-gerais');
const nomesDosCampos = { tudo:'Tudo', nota:'Nota', tag:'Tag', pasta:'Pasta', lugar:'Lugar', texto:'Conteúdo' };
const dicasDosCampos = {
  tudo:'Palavra, #tag, pasta:"nome" ou > para ações', nota:'Título, nome de arquivo ou apelido',
  tag:'Nome da tag', pasta:'Nome ou caminho da pasta', lugar:'Entrada, Projetos, Areas, Resources ou Archive', texto:'Trecho do conteúdo'
};
let campoGeral = 'tudo';
let limiteGeral = 40;

function limparBuscaGeral() {
  consultaGeral.value = '';
  campoGeral = 'tudo';
  limiteGeral = 40;
  achadosGerais.replaceChildren();
  $('#sugestoes-da-busca').replaceChildren();
}

function mostrarOpcoesDeBusca() {
  consultaGeral.placeholder = dicasDosCampos[campoGeral];
  $('#campos-da-busca').innerHTML = Object.entries(nomesDosCampos).map(([id, nome]) =>
    '<button data-campo="'+id+'" aria-pressed="'+(campoGeral===id)+'">'+nome+'</button>').join('');
}

// O Ctrl+K também faz: as ações do app aparecem antes das notas quando o que se digita bate com elas.
// A tecla de cada ação aparece ao lado, para a próxima vez ser sem a busca.
function acoesDoEon() {
  const ir = (id, nome, termos = []) => ({id, nome:'Abrir '+nome, termos, executar:() => navegar(id)});
  const alvo = alvoDaTela();
  return [
    {id:'tarefas', nome:'Abrir Hoje', termos:['dia', 'agenda', 'tarefas'], tecla:'H', executar:() => atalhosDosAmbientes.h.executar()},
    {id:'diaria', nome:'Escrever na diária de hoje', termos:['diario', 'nota do dia'], tecla:'D', executar:() => atalhosDosAmbientes.d.executar()},
    {id:'mais', nome:'Nova tarefa ou nova nota', termos:['capturar', 'criar', 'adicionar', 'anotar'], tecla:'N', executar:() => abrirCaptura()},
    {id:'entrada', nome:'Triar a Entrada', termos:['inbox', 'caixa', 'processar', 'organizar', 'esvaziar'], tecla:'R', executar:() => comecarTriagem()},
    {id:'tarefas', nome:'Ver todas as tarefas', termos:['lista', 'pendentes', 'checklist'], tecla:'T', executar:() => atalhosDosAmbientes.t.executar()},
    ...(alvo ? [{id:'mover', nome:'Mover '+(alvo.tipo === 'pasta' ? 'a pasta ' : '')+'“'+alvo.nome+'”', termos:['levar', 'arquivar', 'pasta'], tecla:'M', executar:() => abrirMover(alvo)}] : []),
    {id:'projetos', nome:'Abrir Projetos', termos:['projects'], tecla:'P', executar:() => navegar('projetos')},
    ir('inicio', 'o Início', ['home', 'semana', 'carrossel']),
    ir('entrada', 'a Caixa de entrada', ['inbox']),
    ir('areas', 'Areas', ['areas']), ir('resources', 'Resources', ['recursos']), ir('archive', 'Archive', ['arquivo', 'archives']),
    ...indice.listaDeLugares.filter(l => l.proprio && l.menu).map(l => ({...ir(l.id, l.nome), icone:l.icone, tecla:l.teclaDoDock?.toUpperCase()})),
    ir('notas', 'Notas', ['todas as notas', 'lista']),
    ir('novidades', 'Novidades', ['noticias', 'edicoes']),
    {id:'configuracoes', nome:'Abrir as Configurações', termos:['ajustes', 'preferencias', 'pastas', 'lugares', 'anexos', 'capas', 'pinguim', 'som'], executar:() => abrirPreferencias()},
    {id:'vault', nome:exemplo ? 'Abrir o meu vault' : 'Trocar de vault', termos:['carteira', 'pasta', 'obsidian'], executar:() => $('#abrir-vault').click()},
    {id:'ajuda', nome:'Ver os atalhos de teclado', termos:['ajuda', 'teclas'], tecla:'?', executar:() => abrirAjudaDosAtalhos()}
  ];
}
let acoesAchadas = [];
function linhasDasAcoes(consulta) {
  acoesAchadas = campoGeral === 'tudo' && indice ? BuscaDoVault.acoes(acoesDoEon(), consulta) : [];
  const soAcoes = consulta.startsWith('>');
  const mostrar = soAcoes ? acoesAchadas : acoesAchadas.slice(0, 4);
  if (!mostrar.length) return '';
  return '<div class="acoes-da-busca" role="group" aria-label="Ações">'+mostrar.map((acao, i) =>
    '<button type="button" class="acao-da-busca" data-acao="'+i+'">'+icone(acao.icone ?? acao.id)+'<strong>'+escapar(acao.nome)+'</strong>'+
    (acao.tecla ? '<kbd>'+escapar(acao.tecla)+'</kbd>' : '')+'</button>').join('')+'</div>';
}

function atualizarBuscaGeral() {
  const consulta = consultaGeral.value.trim();
  const indiceBusca = BuscaDoVault.indexar(indice.notas, indice.lugarDe);
  const opcoes = indiceBusca.opcoes[campoGeral];
  const sugerir = !consulta && opcoes;
  const sugestoes = $('#sugestoes-da-busca');
  sugestoes.innerHTML = sugerir ? opcoes.slice(0, 12).map(valor =>
    '<button data-sugestao="'+escapar(valor)+'">'+(campoGeral==='tag'?'#':'')+escapar(valor)+'</button>').join('') : '';

  if (sugerir) {
    $('#contagem-geral').textContent = opcoes.length ? 'Escolha uma opção ou digite para buscar.' : 'Nenhum valor neste campo.';
    achadosGerais.replaceChildren();
    return;
  }
  const acoes = linhasDasAcoes(consulta);
  const soAcoes = campoGeral === 'tudo' && consulta.startsWith('>');
  const encontradas = soAcoes ? [] : BuscaDoVault.buscar(indice.notas, consulta, campoGeral, indice.lugarDe);
  const quantasAcoes = soAcoes ? acoesAchadas.length : Math.min(acoesAchadas.length, 4);
  $('#contagem-geral').textContent = [quantasAcoes ? quantidade(quantasAcoes,'ação','ações') : '',
    soAcoes ? '' : quantidade(encontradas.length,'nota encontrada','notas encontradas')].filter(Boolean).join(' · ') || 'Nenhuma ação com esse nome.';
  achadosGerais.innerHTML = acoes + encontradas.slice(0,limiteGeral).map(n => {
    const marcas = n.tags.slice(0,3).map(tag => '<span>#'+escapar(tag)+'</span>').join('');
    const lugar = indice.lugarDe(n.caminho);
    return botaoNota(n, '<strong>'+escapar(n.titulo)+'</strong><small>'+escapar(n.caminho)+'</small>'+
      '<span class="marcas-nota">'+(lugar ? '<span>'+escapar(lugar.nome)+'</span>' : '')+marcas+'</span>');
  }).join('') + (encontradas.length > limiteGeral ? '<button class="neutro" data-mais-geral>Mostrar mais notas</button>' : '');
}

function abrirBuscaGeral(origem) {
  if (!dialogoBusca.open) {
    const caminho = origem ?? (folhaAberta() ? trilhaDaLeitura : origemDaLeitura());
    const indiceBusca = caminho.findIndex(nivel=>nivel.busca);
    const pais = indiceBusca < 0 ? caminho : caminho.slice(0,indiceBusca);
    fecharConsultaDoCalendario();
    pintarTrilha($('#trilha-busca'),[...pais,{nome:'Busca geral',busca:true,ir:()=>abrirBuscaGeral(pais)}]);
    mostrarOpcoesDeBusca();
    atualizarBuscaGeral();
    dialogoBusca.showModal();
  }
  consultaGeral.focus();
  consultaGeral.select();
}

consultaGeral.addEventListener('input', () => {
  limiteGeral = 40;
  atualizarBuscaGeral();
  achadosGerais.scrollTop = 0;
});
dialogoBusca.addEventListener('click', e => {
  const botao = e.target.closest('button');
  if (!botao) return;
  if (botao.dataset.acao !== undefined) {
    const acao = acoesAchadas[Number(botao.dataset.acao)];
    dialogoBusca.close();
    acao?.executar();
    return;
  }
  if (botao.dataset.campo) {
    campoGeral = botao.dataset.campo;
    mostrarOpcoesDeBusca();
  } else if (botao.dataset.sugestao) {
    const valor = botao.dataset.sugestao;
    consultaGeral.value = /\s/.test(valor) ? '"' + valor + '"' : valor;
  } else if ('maisGeral' in botao.dataset) {
    const quantas = achadosGerais.querySelectorAll('[data-nota]').length;
    limiteGeral += 40;
    atualizarBuscaGeral();
    achadosGerais.querySelectorAll('[data-nota]')[quantas]?.focus();
    return;
  } else return;
  limiteGeral = 40;
  atualizarBuscaGeral();
  consultaGeral.focus();
});
dialogoBusca.addEventListener('keydown', e => {
  if(e.isComposing) return;
  if(e.key === teclaDeFechar) {
    e.preventDefault();
    e.stopPropagation();
    dialogoBusca.close();
    return;
  }
  const botoes = [...achadosGerais.querySelectorAll('[data-nota],[data-acao]')];
  if(e.target === consultaGeral && e.key === teclaDeAbrir && botoes.length) {
    e.preventDefault();
    botoes[0].click();
  } else if (teclasDosResultados.includes(e.key)) {
    const i = botoes.indexOf(e.target);
    if (i < 0 && e.target !== consultaGeral) return;
    e.preventDefault();
    if (e.key === 'ArrowUp' && i <= 0) consultaGeral.focus();
    else botoes[Math.min(botoes.length-1, i + (e.key === 'ArrowDown' ? 1 : -1))]?.focus();
  }
});
$('.atalho-busca kbd').textContent = combinacaoDaBusca().join(' ');
