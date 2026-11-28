'use strict';
const $ = seletor => document.querySelector(seletor);
const escapar = valor => String(valor ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const quantidade = (n, uma, varias) => n + ' ' + (n === 1 ? uma : varias);
const porExtenso = (dia, opcoes) => new Date(dia + 'T12:00:00').toLocaleDateString('pt-BR',opcoes);
const curto = dia => porExtenso(dia, {day:'2-digit', month:'short'}).replace(' de ', ' ').replace('.', '');
const nomes = {inicio:'Início', entrada:'Caixa de entrada', tarefas:'Hoje', novidades:'Novidades', projetos:'Projetos',
  areas:'Areas', resources:'Resources', archive:'Archive', notas:'Notas'};
let hoje = dataLocal();
let indice = null;
let exemplo = false;
let nomeDoVault = '';
let pagina = 'inicio';
let projetoAtual = null;
let termo = '';
let limiteDeNotas = 60;
let filtroDeTarefas = 'agenda';
let filtroDeProjetos = 'abertos';
let filtroDoProjeto = 'todas';

const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');
let escolhaDeMovimento = null;
function atualizarMovimentoDasCapas() {
  const animar = escolhaDeMovimento ?? !movimentoReduzido.matches;
  document.body.toggleAttribute('data-capas-animadas', animar);
  for (const botao of document.querySelectorAll('[data-movimento-capa]')) {
    botao.setAttribute('aria-pressed', String(animar));
    botao.title = animar ? 'Desativar animação da capa' : 'Ativar animação da capa';
  }
}
movimentoReduzido.addEventListener('change', atualizarMovimentoDasCapas);
const controleDeMovimento = '<button class="movimento-capa" type="button" data-movimento-capa aria-label="Animação da capa"><span aria-hidden="true"></span></button>';

function botaoNota(nota, texto, classe = 'linha-nota') {
  if (!nota) return '';
  const marcador = nota.exemplo && !exemplo ? ' · Exemplo' : '';
  return '<button class="' + classe + '" data-nota="' + escapar(nota.caminho) + '" draggable="true">' + texto + escapar(marcador) + '</button>';
}
const tituloDeNota = n => botaoNota(n, '<strong>' + escapar(n.titulo) + '</strong><small>' + escapar(n.caminho) + '</small>');
const vazio = msg => '<p class="vazio">' + escapar(msg) + '</p>';
const dataDoPainel = () => porExtenso(hoje, {weekday:'long', day:'numeric', month:'long'});
const ativasDoDia = () => indice.tarefas.filter(t=> t.data === hoje && !t.tarefa.feita);
// O Início: a semana no alto e a rua, onde cada lugar do vault é uma construção (rua.navegador.js).
function inicio() {
  return semanaDoInicio()+ruaDoInicio();
}
function banner(id, titulo, detalhe = '', pasta = '', lugar = '', moverPasta = '', {tempo = '', extra = ''} = {}) {
  const arte = pasta ? quadroDaCapa(pasta, 'capa-da-pasta') : lugar ? quadroDoLugar(lugar) : '';
  const mover = moverPasta && podeMoverNoKanban() ? '<button type="button" class="tema-da-capa" data-mover-pasta="'+escapar(moverPasta)+
    '" aria-label="Mover a pasta (M)" title="Mover a pasta (M)">'+icone('mover')+'</button>'+
    '<button type="button" class="tema-da-capa" data-renomear-alvo data-alvo-pasta="'+escapar(moverPasta)+'" aria-label="Renomear (F2)" title="Renomear (F2)">'+icone('renomear')+'</button>'+
    '<button type="button" class="tema-da-capa" data-excluir-alvo data-alvo-pasta="'+escapar(moverPasta)+'" aria-label="Excluir (Delete)" title="Excluir (Delete)">'+icone('lixeira')+'</button>' : '';
  const tema = pasta ? '<button type="button" class="tema-da-capa" data-ajustar-capa="'+escapar(pasta)+
    '" aria-haspopup="dialog" aria-controls="preferencias" aria-label="Alterar tema da capa" title="Alterar tema da capa">'+icone('tema')+'</button>' : '';
  return '<header class="banner '+(pasta || lugar ? 'banner-da-pasta' : 'capa-'+id)+'">'+arte+ceuDaCapa(tempo)+extra+
    '<div class="controles-da-capa">'+mover+tema+controleDeMovimento+'</div><div class="titulo-da-capa">'+
    (detalhe ? '<small>'+escapar(detalhe)+'</small>' : '')+'<h1'+(pasta ? ' title="'+escapar(titulo)+'"' : '')+'>'+letreiro(titulo)+'</h1></div></header>';
}
// A diária aparece pelo que é, não pelo nome do arquivo; o dia vem logo depois.
function origemDaTarefa(nota, data) {
  const quando = !data ? '' : data===hoje ? 'hoje' : data.slice(0,4)===hoje.slice(0,4) ? curto(data) : Dominio.diaCurto(data,hoje);
  const origem = indice.diarias.dataDe(nota.caminho) ? 'Diária' : nota.titulo;
  return origem+(quando ? ' · '+quando : '');
}
function linhasDeTarefas(lista, origem = origemDaTarefa) {
  return lista.map(item=>{
    if (item.vez) return linhaDaVez(item);
    const {nota,tarefa,data}=item;
    const feita=feitaNaTela(item);
    const andamento=!feita && tarefaEmAndamento(tarefa) ? '<span class="selo-andamento">em andamento</span>' : '';
    // Clicar na tarefa desdobra o bilhete dela embaixo da linha; a folha abre de dentro do bilhete.
    const chave=chaveDaTarefa(item), aberto=bilheteAberto===chave;
    const marcador=nota.exemplo && !exemplo ? ' · Exemplo' : '';
    return '<div class="linha-tarefa"'+(feita?' data-feita':'')+'>'+caixaDaTarefa(item,feita)+
      '<button type="button" class="abrir-tarefa" data-bilhete="'+escapar(chave)+'" data-caminho="'+escapar(nota.caminho)+'" aria-expanded="'+aberto+'">'+
      '<span class="texto-da-tarefa"><strong><span class="riscavel">'+escapar(textoDaTarefa(tarefa))+'</span></strong><small>'+
      escapar(origem(nota,data)+marcador)+andamento+'</small></span><span class="dobra" aria-hidden="true"></span></button></div>'+
      (aberto ? bilheteDaTarefa(item) : '');
  }).join('');
}
function painel(titulo, lista, faltou) {
  return '<section class="painel"><h2>'+escapar(titulo)+' <small>'+lista.length+'</small></h2>'+(linhasDeTarefas(lista)||vazio(faltou))+'</section>';
}
function paineisDeAtrasos() {
  const grupos=atrasosPorPeriodo(indice.atrasadas,hoje);
  return painel('Ontem',grupos.ontem,'Nenhuma tarefa de ontem em aberto.')+
    painel('Semana passada',grupos.semanaPassada,'Nenhuma outra tarefa em aberto da semana passada.')+
    painel('Outras atrasadas',grupos.outras,'Nenhuma outra tarefa atrasada.');
}
function botaoDeFiltro(ativo, id, nome, total) {
  const conta = total === undefined ? '' : ' <small>'+total+'</small>';
  return '<button data-filtro="'+id+'" aria-pressed="'+(ativo===id)+'">'+nome+conta+'</button>';
}
// Hoje junta a diária e as tarefas: a diária à esquerda, as tarefas à direita, com os filtros de sempre.
function tarefas() {
  const todas=indice.tarefas;
  const concluidas=todas.filter(t => t.tarefa.feita);
  const kanban=vistaDoQuadro('tarefas')==='kanban';
  const aba=kanban && filtroDeTarefas==='atrasadas' ? 'agenda' : filtroDeTarefas;
  const abas='<div class="abas" role="group" aria-label="Filtrar tarefas">'+
    botaoDeFiltro(aba,'agenda','Agenda')+
    (kanban ? '' : botaoDeFiltro(aba,'atrasadas','Atrasadas',indice.atrasadas.length))+
    botaoDeFiltro(aba,'todas','Todas as tarefas')+
    botaoDeFiltro(aba,'concluidas','Concluídas',concluidas.length)+'</div>';
  const soConcluidas=aba==='concluidas';
  // O céu do banner é o da previsão (data-tempo do corpo); as tarefas só aparecem no resumo.
  const topo=banner('tarefas','Hoje',dataDoPainel()+' · '+resumoDoDia(contasDoDia()),'','','',{extra:constelacaoDaSemana()})+seletorDeVista('tarefas',abas,soConcluidas);
  const dia='<div class="coluna-do-dia">'+diariaDeHoje()+lembrancasDeHoje()+'</div>';
  // No Kanban as colunas precisam da largura toda; a diária fica em cima.
  const montar=lista => kanban ? topo+'<div class="hoje hoje-com-quadro">'+dia+lista+'</div>' :
    topo+'<div class="hoje">'+dia+'<div class="tarefas-de-hoje">'+lista+'</div></div>';
  if (soConcluidas) return montar(kanban ? quadroKanban('tarefas',concluidas,true) : painel('Tarefas concluídas',concluidas,'Nenhuma tarefa concluída.'));
  if (aba==='todas') return montar(kanban ? quadroKanban('tarefas',todas) : painel('Todas as tarefas',[...indice.vezes,...todas],'Nenhuma tarefa nas notas deste vault.'));
  if (aba==='atrasadas') return montar(indice.atrasadas.length ? '<div class="periodos-da-agenda">'+paineisDeAtrasos()+'</div>' :
    painel('Atrasadas',[],'Nenhuma tarefa atrasada.'));
  const deHoje=todas.filter(t=>t.data===hoje);
  const semanaSeguinte=Dominio.somarDias(hoje,7);
  const proximas=todas.filter(t=>!t.tarefa.feita && t.data>hoje && t.data<=semanaSeguinte).sort((a,b)=>a.data.localeCompare(b.data));
  if (kanban) return montar(quadroKanban('tarefas',[...deHoje,...proximas]));
  // A vez das recorrentes entra na agenda desde o aviso (que pode vir antes da semana); as atrasadas já estão nas atrasadas.
  const vezes=indice.vezes.filter(v=>vezVisivel(v,hoje));
  const proximasComVezes=[...proximas,...vezes.filter(v=>v.data>hoje)].sort((a,b)=>a.data.localeCompare(b.data));
  const alem=proximasComVezes.some(item=>item.data>semanaSeguinte);
  return montar('<div class="periodos-da-agenda">'+painel('Tarefas de hoje',[...vezes.filter(v=>v.data===hoje),...deHoje],'Nenhuma tarefa para hoje.')+paineisDeAtrasos()+
    painel(alem ? 'Próximos dias' : 'Próximos 7 dias',proximasComVezes,'Nenhuma tarefa aberta nos próximos sete dias.')+painelDasRecorrentesComProblema()+'</div>');
}
// Os projetos do primeiro nível; os de dentro aparecem na página do projeto de cima.
const projetosDoTopo = () => indice.projetos.filter(p => !p.pai);
const rotuloDoProjeto = p => p.saude.rotulo+(p.saude.aviso ? ' · '+p.saude.aviso : '')+(p.exemplo ? ' · Exemplo' : '');
function cartaoDoProjeto(p) {
  const clima=climaDoProjeto(p.saude.estado,p.saude.rotulo);
  return '<button class="cartao" draggable="true" data-projeto="'+escapar(p.caminho)+'" title="Clima do projeto: '+NOMES_DO_CLIMA[clima]+'">'+
    '<span class="capa-com-clima">'+quadroDaCapa(caminhoDaCapaDoProjeto(p))+ceuDaCapa(clima)+'</span>'+
    '<span class="corpo-cartao"><small>'+escapar(rotuloDoProjeto(p))+'</small><strong>'+escapar(p.titulo)+'</strong><span>'+
    p.tarefas.feitas+' de '+quantidade(p.tarefas.total,'tarefa concluída','tarefas concluídas')+'</span>'+barraDeBlocos(p.tarefas.feitas,p.tarefas.total)+'</span></button>';
}
// A faixa do projeto: status, início e prazo editáveis no lugar, e as medidas do que foi feito e do tempo corrido.
function faixaDoProjeto(p) {
  const livre=podeMoverNoKanban();
  const trava=livre ? '' : ' disabled title="Pasta aberta somente para leitura"';
  const opcoes=[...new Set([...STATUS_DO_PROJETO,p.status?.original].filter(Boolean))];
  const status='<select class="seletor-eon" data-faixa="status" aria-label="Status do projeto"'+trava+'><option value="">sem status</option>'+
    opcoes.map(o=>'<option'+(o===p.status?.original?' selected':'')+'>'+escapar(o)+'</option>').join('')+'</select>';
  const data=(campo,nome)=>'<label class="campo-da-faixa"><span>'+nome+'</span><input type="date" data-faixa="'+campo+'" value="'+(p[campo]??'')+'"'+trava+'></label>';
  const {feitas,total}=p.tarefas, {feito,tempo}=p.saude;
  const medida=(titulo,barra,valor,classe='')=>'<div class="medida-da-faixa'+classe+'"><span>'+titulo+'</span><div>'+barra+'<b>'+valor+'</b></div></div>';
  const tarefasFeitas=total ? medida('tarefas · '+feitas+' de '+total,barraDeBlocos(feitas,total),feito+'%') :
    '<div class="medida-da-faixa"><span>tarefas</span><div class="dica-da-faixa">nenhuma tarefa nas notas</div></div>';
  const tempoCorrido=tempo ? medida('tempo · '+tempo.passados+' de '+quantidade(tempo.dias,'dia','dias'),barraDeBlocos(tempo.passados,tempo.dias),tempo.corrido+'%',' medida-do-tempo') :
    '<div class="medida-da-faixa"><span>tempo</span><div class="dica-da-faixa">com início e prazo, o tempo corrido aparece aqui</div></div>';
  const aviso=p.saude.aviso ? '<p class="aviso-da-faixa">'+escapar(p.saude.aviso+': '+p.saude.motivo)+'</p>' : '';
  return '<section class="faixa-do-projeto" aria-label="Status e prazo do projeto"><label class="campo-da-faixa"><span>status</span>'+status+'</label>'+
    data('inicio','início')+data('prazo','prazo')+tarefasFeitas+tempoCorrido+'</section>'+aviso+
    '<p id="estado-da-faixa" role="status">'+(p.semNota && livre ? 'A nota '+escapar(ultimaParte(p.caminho))+' nasce nesta pasta na primeira mudança.' : '')+'</p>';
}
// A subpasta de onde vem a tarefa, quando ela não está direto na pasta do projeto: "Cozinha › Orçamento".
function origemNoProjeto(p) {
  return (nota,data) => {
    const resto=pastaDoCaminho(nota.caminho).slice(p.pasta.length+1);
    return (resto ? resto.split('/')[0]+' › ' : '')+origemDaTarefa(nota,data);
  };
}
function paginaDoProjeto(p) {
  const filhos=indice.projetos.filter(f=>f.pai===p.caminho);
  const daPasta=indice.notas.filter(n=>Dominio.paraComparar(pastaDoCaminho(n.caminho))===Dominio.paraComparar(p.pasta))
    .sort((a,b)=>(a.caminho===p.caminho?0:1)-(b.caminho===p.caminho?0:1));
  const concluidas=p.daPasta.filter(t => t.tarefa.feita);
  const soConcluidas=filtroDoProjeto==='concluidas';
  const filtros='<div class="abas" role="group" aria-label="Filtrar tarefas deste projeto">'+
    botaoDeFiltro(filtroDoProjeto,'todas','Todas')+botaoDeFiltro(filtroDoProjeto,'concluidas','Concluídas',concluidas.length)+'</div>';
  const kanban = vistaDoQuadro('tarefas-do-projeto')==='kanban';
  const tarefasVisiveis = soConcluidas ? concluidas : p.daPasta;
  const dentro = filhos.length ? '<section class="dentro-do-projeto"><h2>Dentro deste projeto <small>'+filhos.length+'</small></h2><div class="grade">'+
    filhos.map(cartaoDoProjeto).join('')+'</div></section>' : '';
  return banner('projetos',p.titulo,rotuloDoProjeto(p),caminhoDaCapaDoProjeto(p),'',p.pasta)+faixaDoProjeto(p)+dentro+
    '<div class="'+(kanban?'detalhe-com-quadro':'dupla')+'"><section class="painel"><h2>Tarefas'+(filhos.length?' de tudo aqui dentro':'')+'</h2>'+seletorDeVista('tarefas-do-projeto',filtros,soConcluidas)+
    (kanban ? quadroKanban('tarefas-do-projeto',tarefasVisiveis,soConcluidas) : linhasDeTarefas(tarefasVisiveis,origemNoProjeto(p))||vazio(soConcluidas ? 'Nenhuma tarefa concluída neste projeto.' : 'Nenhuma tarefa nas notas deste projeto.'))+'</section>'+
    '<section class="painel"><h2>Notas desta pasta</h2>'+(daPasta.map(tituloDeNota).join('')||vazio(filhos.length ? 'As notas estão nas subpastas acima.' : 'Esta pasta ainda não tem notas.'))+'</section></div>';
}
function projetos() {
  if (projetoAtual) return paginaDoProjeto(projetoAtual);
  // Ao entrar, só os projetos que pedem atenção, do mais urgente ao pausado; os concluídos ficam no botão deles.
  const doTopo=projetosDoTopo();
  const concluidos=doTopo.filter(p => p.saude.estado==='concluido');
  const abertos=projetosEmAberto(doTopo);
  const soConcluidos=filtroDeProjetos==='concluidos';
  const lista=soConcluidos ? concluidos : abertos;
  const abas='<div class="abas" role="group" aria-label="Filtrar projetos">'+botaoDeFiltro(filtroDeProjetos,'abertos','Em aberto',abertos.length)+
    botaoDeFiltro(filtroDeProjetos,'concluidos','Concluídos',concluidos.length)+'</div>';
  const topo=banner('projetos','Projetos',quantidade(abertos.length,'projeto em aberto','projetos em aberto'))+seletorDeVista('projetos',abas,soConcluidos);
  if (vistaDoQuadro('projetos')==='kanban') {
    // O quadro já esconde a coluna dos concluídos (até ela ser mostrada), então recebe todos.
    return topo+quadroKanban('projetos',(soConcluidos ? concluidos : doTopo).map(projeto=>({projeto,nota:indice.porCaminho.get(projeto.caminho)??{caminho:projeto.caminho,exemplo:false}})),soConcluidos);
  }
  const faltou=soConcluidos ? 'Nenhum projeto concluído.' : doTopo.length ? 'Nenhum projeto em aberto: todos estão concluídos.' :
    'Nenhuma pasta de projeto neste vault. Crie uma pasta Projects (ou escolha outra em Ajustes) e cada pasta dentro dela vira um projeto.';
  return topo+'<div class="grade">'+(lista.map(cartaoDoProjeto).join('')||vazio(faltou))+'</div>';
}
function abrirProjeto(caminho) {
  filtroDoProjeto='todas';
  projetoAtual=indice.projetos.find(p=>p.caminho===caminho) ?? null;
  desenhar('pagina'); window.scrollTo(0,0); $('#principal').focus({preventScroll:true});
}
function notasLigadas(nota) {
  const saidas=indice.conexoes.saidasDe(nota.caminho).filter(c=>c.destino.tipo==='nota').map(c=>c.destino.caminho);
  const entradas=indice.conexoes.backlinksDe(nota.caminho).map(c=>c.origem);
  return [...new Set([...saidas,...entradas])].filter(c=>c!==nota.caminho).map(c=>indice.porCaminho.get(c)).filter(Boolean);
}
// Sem busca, as notas concluídas vão para o fim; com busca, vale a relevância. O status aparece ao lado do título.
const linhaDaNota = n => botaoNota(n, '<strong>' + escapar(n.titulo) + (n.status?.original ? ' <em class="status-da-nota' +
  (notaConcluida(n) ? ' concluida' : '') + '">' + escapar(n.status.original) + '</em>' : '') + '</strong><small>' + escapar(n.caminho) + '</small>');
function resultados() {
  const achadas=BuscaDoVault.buscar(indice.notas, termo, 'tudo', indice.lugarDe);
  const filtradas=termo.trim() ? achadas : concluidasPorUltimo(achadas);
  return '<p class="total">'+quantidade(filtradas.length,'nota encontrada','notas encontradas')+'</p>'+filtradas.slice(0,limiteDeNotas).map(linhaDaNota).join('')+
    (filtradas.length>limiteDeNotas?'<button data-mais class="neutro">Mostrar mais notas</button>':'');
}
function notas() {
  return banner('notas','Notas do vault',exemplo?'Vault de exemplo':nomeDoVault)+
    '<label class="busca">Buscar nas notas<input type="search" id="busca" placeholder="Título, texto ou tag" value="'+escapar(termo)+'"></label><section id="resultados" class="painel">'+resultados()+'</section>';
}
function atualizarOrigem() {
  const total = indice.notas.length;
  const carteira = $('#abrir-vault');
  const modo = acessoAoVault?.escrita ? 'Leitura e escrita' : 'Somente leitura';
  const origem = exemplo ? 'Dados de exemplo' : nomeDoVault + (acessoAoVault?.ultimaLeitura ? ' · Última leitura' : '')+' · '+modo;
  carteira.setAttribute('aria-label', exemplo ? 'Abrir vault' : 'Escolher outra pasta do vault');
  carteira.setAttribute('aria-description', origem+' · '+quantidade(total,'nota','notas'));
  carteira.querySelector('.pill-vault').hidden = false;
  $('#marca-de-exemplo').hidden = !exemplo;
  $('#quantidade-notas-vault').textContent = total.toLocaleString('pt-BR');
}
function dock() {
  const contagens = {
    tarefas:[indice.abertas, 'tarefa aberta','tarefas abertas'],
    projetos:[projetosEmAberto(projetosDoTopo()).length, 'projeto em aberto','projetos em aberto'],
    novidades:[indice.colecoes.novidades.length, 'edição na pasta','edições na pasta'],
    entrada:[indice.colecoes.entrada.length, 'nota para processar','notas para processar']
  };
  // Os lugares (os do PARA e os próprios no menu) recebem a nota ou a pasta arrastada.
  const ehLugar = id => indice.listaDeLugares.some(lugar => lugar.id === id);
  function botao(id) {
    const proprio = lugarProprio(id);
    const tecla = proprio ? proprio.teclaDoDock : {tarefas:'h', projetos:'p'}[id];
    const nome = escapar(proprio?.nome ?? {entrada:'Entrada'}[id] ?? nomes[id]);
    const acao = 'data-pagina="'+escapar(id)+'"';
    const conta = contagens[id];
    const pill = conta?.[0] ? '<span class="pill-dock" aria-hidden="true" title="'+quantidade(...conta)+'">'+letreiro(String(conta[0]))+'</span>' : '';
    const descricao = conta ? ' aria-description="'+quantidade(...conta)+'"' : '';
    const dica = !tecla ? '' : proprio ? ' aria-keyshortcuts="'+tecla.toUpperCase()+'" title="'+nome+' ('+tecla.toUpperCase()+')"' : dicaDaTecla(tecla);
    return '<button '+acao+(ehLugar(id) ? ' class="lugar-do-dock"' : '')+' aria-label="'+nome+'"'+descricao+(id === pagina ? ' aria-current="page"' : '')+
      dica+'><span class="icone-dock">'+icone(proprio?.icone ?? {tarefas:'diaria'}[id] ?? id)+pill+'</span><span class="nome-dock">'+
      nome+(tecla ? teclaVisivel(tecla) : '')+'</span></button>';
  }
  const proprios = indice.listaDeLugares.filter(lugar => lugar.proprio && lugar.menu).map(lugar => lugar.id);
  return ['inicio','entrada','projetos','areas','resources','archive',...proprios,'tarefas','novidades'].map(botao).join('');
}
function desenhar(transicao = '') {
  terminarArrasto();
  cartoesDoQuadro.clear();
  const niveis = niveisDaPagina();
  document.title='EON AIOS · '+niveis.at(-1).nome;
  pintarTrilha($('#trilha'),niveis);
  atualizarOrigem();
  if (origemDaConsulta && $('#principal').contains(origemDaConsulta)) fecharConsultaDoCalendario();
  document.body.dataset.ambiente=pagina;
  for (const botao of document.querySelectorAll('[data-requer-carteira]:disabled')) botao.disabled = false;
  $('#principal').dataset.transicao=transicao;
  const telas = {inicio,tarefas,projetos,notas};
  $('#principal').innerHTML=telas[pagina] ? telas[pagina]() : telaDaColecao(pagina);
  if (pagina==='inicio') montarRua();
  mostrarCapasDasPastas($('#principal'));
  mostrarClimaLocal();
  atualizarMovimentoDasCapas();
  $('#dock').innerHTML=dock();
  assentarHabitante();
  document.body.dataset.pagina=pagina;
  atualizarFolha();
}
function navegar(id) {
  fecharFolha();
  fecharConsultaDoCalendario();
  pagina=id; projetoAtual=null; temaAberto=''; pastaAberta=''; limiteDaColecao=60; triagem=null;
  if (ehPredioDaRua(id)) predioDoPinguim=id;
  desenhar('pagina'); window.scrollTo(0,0); $('#principal').focus({preventScroll:true});
  if (id === 'novidades') relerNovidades();
}
let origemDoFoco=null;
let trilhaDaLeitura=[];
// Cada nota da trilha é uma folha da pilha. Voltar a ela devolve a tarefa em foco e a rolagem.
function nivelDaLeitura(caminho,pais) {
  const nivel={nome:indice.porCaminho.get(caminho).titulo,nota:caminho};
  nivel.ir=(extra={})=>lerNota(caminho,pais,{volta:nivel,...extra});
  return nivel;
}
// A nota abre na folha, ao lado da lista; detalhe diz de onde ela veio (o botão clicado ou a posição na lista).
function lerNota(caminho,origem,detalhe={}) {
  const n=indice.porCaminho.get(caminho);
  if(!n)return;
  const aberta=folhaAberta();
  // Só um link de dentro da nota aprofunda a trilha; outro item da lista recomeça da página.
  const deDentro=aberta && detalhe.botao?.closest('#conteudo-da-folha');
  const anterior=origem ?? (deDentro && !$('#busca-geral').open ? trilhaDaLeitura : origemDaLeitura());
  const ultimaBusca=anterior.findLastIndex(nivel=>nivel.busca);
  const revisitada=anterior.findIndex((nivel,i)=>i>ultimaBusca && nivel.nota===caminho);
  const pais=revisitada<0 ? anterior : anterior.slice(0,revisitada);
  trilhaDaLeitura=[...pais,nivelDaLeitura(caminho,pais)];
  fecharConsultaDoCalendario();
  if($('#busca-geral').open)$('#busca-geral').close();
  if(!aberta)origemDoFoco=document.activeElement;
  pintarTrilha($('#trilha-leitura'),trilhaDaLeitura);
  abrirNaFolha(caminho,detalhe);
}
ligarSobreOEon();
ligarAjudaDosAtalhos();
$('#abrir-ajustes').innerHTML=icone('configuracoes');
for (const lupa of document.querySelectorAll('.lupa')) lupa.innerHTML = icone('lupa');
$('#abrir-sobre .nome-da-marca').innerHTML = letreiro('EON');
$('#abrir-ajustes').onclick=()=>abrirPreferencias();
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if('movimentoCapa' in d){
    escolhaDeMovimento = b.getAttribute('aria-pressed') !== 'true';
    atualizarMovimentoDasCapas();
    return;
  }
  if('diaria' in d)return atalhosDosAmbientes.d.executar();
  if(d.pagina==='tarefas'){
    if (b.closest('#dock')) return atalhosDosAmbientes.h.executar();
    filtroDeTarefas='agenda';
  }
  if(d.ajustarCapa)return abrirPreferencias(d.ajustarCapa);
  if(d.pagina)return navegar(d.pagina);
  if(d.nota)return lerNota(d.nota,undefined,{botao:b});
  if(d.projeto)return abrirProjeto(d.projeto);
  if('buscar' in d)return abrirBuscaGeral();
  if('fechar' in d)return b.closest('dialog').close();
  if(d.filtro){
    if (pagina==='tarefas') {
      const desligarAtrasadas=d.filtro==='atrasadas' && filtroDeTarefas==='atrasadas';
      filtroDeTarefas=desligarAtrasadas ? 'agenda' : d.filtro;
    }
    else if (projetoAtual) filtroDoProjeto=d.filtro;
    else filtroDeProjetos=d.filtro;
    desenhar();
    $('#principal [data-filtro="'+d.filtro+'"]').focus({preventScroll:true});
    return;
  }
  if('mais' in d){limiteDeNotas+=60; $('#resultados').innerHTML=resultados();}
});
document.addEventListener('dblclick', evento => {
  if (evento.target.closest('.diaria-de-hoje .corpo-md') && !evento.target.closest('button,a')) {
    evento.preventDefault();
    return atalhosDosAmbientes.d.executar();
  }
});
document.addEventListener('input',e=>{
  if(e.target.id==='busca'){termo=e.target.value; limiteDeNotas=60; $('#resultados').innerHTML=resultados();}
});
function atualizarRelogio() {
  const agora=new Date(), novoHoje=dataLocal(agora);
  atualizarCeu(agora);
  $('#relogio').innerHTML=letreiro(agora.toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'}));
  atualizarHorasDasCidades(agora);
  if (hoje!==novoHoje) {
    const antes=hoje;
    hoje=novoHoje;
    if (!indice) return;
    indice=exemplo?exemploDoDia(hoje,indice.organizacao):montarIndice(indice.notas,indice.configuracaoDaDiaria,hoje,indice.organizacao,indice.pastas);
    if(projetoAtual)projetoAtual=indice.projetos.find(p=>p.caminho===projetoAtual.caminho)??null;
    desenhar();
    atualizarConsultaNaVirada(antes);
  }
}
let proximoMinuto;
function acompanharRelogio() {
  clearTimeout(proximoMinuto);
  atualizarRelogio();
  acompanharClimaLocal();
  if (pagina === 'novidades') relerNovidades();
  proximoMinuto = setTimeout(acompanharRelogio, 60000 - Date.now() % 60000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) acompanharRelogio(); });
// Um erro no calendário, no clima ou no relógio não pode impedir a carteira de abrir.
for (const ligar of [ligarConsultaDoCalendario, ligarClimaLocal, acompanharRelogio, ligarCarteira]) {
  try { ligar(); } catch (erro) { console.error(erro); }
}
