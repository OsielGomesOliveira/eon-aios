const atalhosDosAmbientes = {
  h: {nome:'Hoje: a diária e as tarefas', executar() { filtroDeTarefas = 'agenda'; navegar('tarefas'); }},
  t: {nome:'Todas as tarefas (na página Hoje)', executar() { filtroDeTarefas = 'todas'; navegar('tarefas'); }},
  d: {nome:'Abrir a diária de hoje para escrever (cria se faltar)', async executar() {
    const nota = await abrirDiariaDeHoje();
    if (nota && folha.aberta && folha.caminho === nota.caminho) abrirEscrita({fim:true});
  }},
  p: {nome:'Projetos', executar() { navegar('projetos'); }},
  n: {nome:'Capturar uma tarefa ou criar uma nota (na pasta à vista; na página Projetos, a nota vira projeto)', executar() { abrirCaptura(); }},
  r: {nome:'Triar a Entrada: uma nota por vez', executar() { comecarTriagem(); }}
};

function dicaDaTecla(tecla) {
  return ' aria-keyshortcuts="' + tecla.toUpperCase() + '" title="' + atalhosDosAmbientes[tecla].nome + ' (' + tecla.toUpperCase() + ')"';
}
function teclaVisivel(tecla) {
  return '<kbd aria-hidden="true">' + tecla.toUpperCase() + '</kbd>';
}

const teclaDaBuscaGeral = 'k';
const teclaDaAjuda = '?';
const teclaDeFechar = 'Escape';
const teclasDosResultados = ['ArrowUp', 'ArrowDown'];
const teclaDeAbrir = 'Enter';
const movimentosDaGrade = [
  {nome:'Voltar ou avançar um dia', teclas:['ArrowLeft','ArrowRight'], mover:(dia, passo) => Dominio.somarDias(dia, passo)},
  {nome:'Voltar ou avançar uma semana', teclas:['ArrowUp','ArrowDown'], mover:(dia, passo) => Dominio.somarDias(dia, 7 * passo)},
  {nome:'Voltar ou avançar um mês', teclas:['PageUp','PageDown'], mover:(dia, passo) => Dominio.outroMes(dia, passo)}
];

function combinacaoDaBusca() {
  return [/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl', teclaDaBuscaGeral.toUpperCase()];
}

function ligarAjudaDosAtalhos() {
  const botao = $('#abrir-atalhos');
  botao.innerHTML = icone('ajuda');
  botao.onclick = abrirAjudaDosAtalhos;
}

function abrirAjudaDosAtalhos() {
  const dialogo = $('#ajuda-atalhos');
  if (dialogo.open) return;
  const rotulos = {Escape:'Esc', ArrowLeft:'←', ArrowRight:'→', ArrowUp:'↑', ArrowDown:'↓', PageUp:'PgUp', PageDown:'PgDn', Delete:'Del'};
  function grupo(nome, itens) {
    const linhas = itens.map(({nome, teclas, juntas}) => {
      const marcas = teclas.map(tecla => '<kbd>'+escapar(rotulos[tecla] ?? tecla)+'</kbd>').join(juntas ? ' + ' : ' / ');
      return '<div><dt>'+escapar(nome)+'</dt><dd>'+marcas+'</dd></div>';
    });
    return '<section><h3>'+nome+'</h3><dl>'+linhas.join('')+'</dl></section>';
  }
  $('#grupos-de-atalhos').innerHTML = grupo('No painel', [
    ...Object.entries(atalhosDosAmbientes).map(([tecla, acao]) => ({nome:acao.nome, teclas:[tecla.toUpperCase()]})),
    ...(indice?.listaDeLugares ?? []).filter(l => l.proprio && l.menu && l.teclaDoDock).map(l => ({nome:'Abrir '+l.nome, teclas:[l.teclaDoDock.toUpperCase()]})),
    {nome:'Abrir a busca geral', teclas:combinacaoDaBusca(), juntas:true},
    {nome:'Mover a pasta do projeto ou da página aberta', teclas:['M']},
    {nome:'Renomear a nota aberta, o projeto ou a pasta da página (os links são atualizados)', teclas:['F2']},
    {nome:'Excluir a nota aberta, o projeto ou a pasta da página (vai para a lixeira do vault)', teclas:['Delete']},
    {nome:'Desfazer a última mudança (enquanto o recado aparece)', teclas:['Ctrl','Z'], juntas:true},
    {nome:'Consultar os atalhos', teclas:[teclaDaAjuda]},
    {nome:'Fechar a janela ou o detalhe atual', teclas:[teclaDeFechar]}
  ]) + grupo('Na cidade do Início', [
    {nome:'Ir ao lugar pelo número (0 Entrada, 1 Projetos, 2 Areas, 3 Resources, 4 Archive; os seus de 5 a 9)', teclas:['0','9']},
    {nome:'Andar até a construção vizinha (o farol aponta para ela)', teclas:['ArrowLeft','ArrowRight']},
    {nome:'Entrar na construção onde o pinguim está', teclas:[teclaDeAbrir]},
    {nome:'Pular a abertura (ou clique na cidade)', teclas:[teclaDeFechar]}
  ]) + grupo('Na folha', [
    {nome:'Abrir o item anterior ou o seguinte da lista', teclas:['ArrowUp','ArrowDown']},
    {nome:'Maximizar a folha (abrir na mesa) ou voltar a espiar', teclas:['F', 'Z']},
    {nome:'Voltar à folha anterior da pilha', teclas:['Alt','ArrowLeft'], juntas:true},
    {nome:'Escrever na nota (ou dois cliques no texto)', teclas:['E']},
    {nome:'Mover a nota para outra pasta', teclas:['M']},
    {nome:'Renomear a nota', teclas:['F2']},
    {nome:'Excluir a nota (vai para a lixeira do vault)', teclas:['Delete']},
    {nome:'Levar o trecho selecionado para uma nota nova (no modo Escrever)', teclas:['Alt','M'], juntas:true},
    {nome:'Voltar a ler, salvando antes (no modo Escrever)', teclas:[teclaDeFechar]},
    {nome:'Salvar agora (o modo Escrever também salva sozinho)', teclas:['Ctrl','S'], juntas:true},
    {nome:'Negrito e itálico', teclas:['Ctrl','B'], juntas:true},
    {nome:'Ligar uma nota', teclas:['[[']},
    {nome:'Fechar a folha', teclas:[teclaDeFechar]}
  ]) + grupo('Na triagem da Entrada', [
    {nome:'Mandar a nota para Projetos, Areas, Resources ou Archive (os seus lugares vêm de 5 a 9)', teclas:['1','4']},
    {nome:'Pular a nota ou voltar à anterior', teclas:['ArrowRight','ArrowLeft']},
    {nome:'Abrir a nota na folha', teclas:[teclaDeAbrir]},
    {nome:'Sair da triagem', teclas:[teclaDeFechar]}
  ]) + grupo('Na busca geral', [
    {nome:'Mostrar só as ações do app', teclas:['>']},
    {nome:'Percorrer os resultados', teclas:teclasDosResultados},
    {nome:'Abrir o resultado em foco ou o primeiro da lista', teclas:[teclaDeAbrir]}
  ]) + grupo('Na caixa Mover', [
    {nome:'Escolher Entrada, Projetos, Areas, Resources ou Archive (os seus lugares vêm de 5 a 9)', teclas:['0','4']},
    {nome:'Escolher a pasta', teclas:teclasDosResultados},
    {nome:'Entrar na pasta e voltar', teclas:['ArrowRight','ArrowLeft']},
    {nome:'Mover para a pasta escolhida', teclas:[teclaDeAbrir]},
    {nome:'Criar uma pasta nova com o nome digitado', teclas:['Shift',teclaDeAbrir], juntas:true}
  ]) + grupo('Na grade do calendário', [
    ...movimentosDaGrade, {nome:'Abrir ou criar a diária do dia selecionado', teclas:[teclaDeAbrir]}
  ]);
  fecharConsultaDoCalendario();
  dialogo.showModal();
}

document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.isComposing || e.repeat) return;
  if ($('#sobre-eon').open) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === teclaDaBuscaGeral) e.preventDefault();
    return;
  }
  const emCampo = e.target.isContentEditable || e.target.closest?.('input:not([type="checkbox"]), textarea, select, [role="textbox"]');
  if (e.key === teclaDaAjuda && !emCampo && !e.metaKey && ((!e.ctrlKey && !e.altKey) || e.getModifierState?.('AltGraph'))) {
    e.preventDefault();
    abrirAjudaDosAtalhos();
    return;
  }
  if (!indice || e.altKey || e.shiftKey) return;
  const tecla = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (tecla === teclaDaBuscaGeral) {
      e.preventDefault();
      if (!$('#preferencias').open && !$('#ajuda-atalhos').open) abrirBuscaGeral();
    }
    return;
  }
  // As letras dos lugares próprios no menu levam à página deles.
  const lugar = !Object.hasOwn(atalhosDosAmbientes, tecla) && indice.listaDeLugares?.find(l => l.proprio && l.menu && l.teclaDoDock === tecla);
  const acao = Object.hasOwn(atalhosDosAmbientes, tecla) ? atalhosDosAmbientes[tecla] : lugar ? {executar:() => navegar(lugar.id)} : null;
  if (!acao || emCampo) return;
  if (document.querySelector('dialog[open]')) return;
  e.preventDefault();
  acao.executar();
});
