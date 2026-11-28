// O modo Escrever na folha: o corpo inteiro da nota num campo de texto, com o realce do Markdown atrás dele,
// salvando sozinho um instante depois que a digitação para. Enquanto a nota está aberta para escrever, o
// campo não é redesenhado (o desfazer do navegador, o cursor e a rolagem continuam); só o estado e a ficha
// acompanham o índice. O estado mora em folha.escrita.
const PAUSA_PARA_SALVAR = 900;
let realcePendente = null;

function escritaDaFolha() {
  const escrita = folha.escrita;
  return escrita && folha.aberta && escrita.caminho === folha.caminho ? escrita : null;
}

function campoDaEscrita() {
  return document.querySelector('#conteudo-da-folha .texto-da-escrita');
}

// Os dois modos da folha, no alto do texto: Ler (o Markdown formatado) e Escrever.
function modosDaFolha(escrevendo) {
  if (!podeMoverNoKanban()) return '';
  return '<div class="modos-da-folha" role="group" aria-label="Modo da folha">'+
    '<button type="button" data-ler aria-pressed="'+!escrevendo+'">Ler</button>'+
    '<button type="button" data-escrever aria-pressed="'+escrevendo+'" title="Escrever (E ou dois cliques no texto)">Escrever</button></div>';
}

function htmlDaEscrita(nota) {
  const dia = indice.diarias.dataDe(nota.caminho);
  const titulo = dia ? 'Diária de '+porExtenso(dia, {weekday:'long', day:'numeric', month:'long'}) : nota.titulo;
  const ferramenta = (id, rotulo, conteudo, tecla = '') => '<button type="button" data-ferramenta="'+id+'" aria-label="'+rotulo+'" title="'+
    rotulo+(tecla ? ' ('+tecla+')' : '')+'">'+conteudo+'</button>';
  return '<div class="texto-da-nota escrevendo"><header class="cabeca-da-nota"><small>'+escapar(nota.tipo)+(nota.exemplo ? ' · Exemplo' : '')+
    '</small><h2 id="titulo-nota">'+escapar(titulo)+'</h2><p class="caminho">'+escapar(nota.caminho)+'</p></header>'+
    '<div class="escrita" data-escrita="'+escapar(nota.caminho)+'">'+
    '<div class="ferramentas-da-escrita" role="toolbar" aria-label="Ferramentas da escrita">'+modosDaFolha(true)+
    '<span class="ferramentas">'+ferramenta('vincular', 'Ligar uma nota', '[[ Vincular')+ferramenta('tarefa', 'Linha de tarefa', '☐ Tarefa')+
    ferramenta('anexar', 'Anexar arquivo', 'Anexar')+ferramenta('negrito', 'Negrito', '<b>B</b>', 'Ctrl+B')+ferramenta('italico', 'Itálico', '<i>I</i>', 'Ctrl+I')+'</span>'+
    '<span class="estado-da-escrita" role="status"></span></div>'+
    '<div class="aviso-da-escrita" role="alert" hidden></div>'+
    '<div class="campo-da-escrita"><pre class="realce-da-escrita" aria-hidden="true"></pre>'+
    '<textarea class="texto-da-escrita" spellcheck="true" autocomplete="off" placeholder="Escreva aqui. [[ liga uma nota, - [ ] cria uma tarefa." '+
    'aria-label="Texto da nota, em Markdown" aria-autocomplete="list" aria-controls="portal-da-escrita"></textarea>'+
    '<div class="portal-da-pena portal-da-escrita" id="portal-da-escrita" role="listbox" aria-label="Notas para ligar" hidden></div></div></div></div>'+
    fichaDaNota(nota);
}

// Chamada por desenharFolha(): com o editor já montado para esta nota, troca só a ficha e o estado.
function desenharConteudoDaFolha(conteudo, nota) {
  const escrita = escritaDaFolha();
  const viva = escrita && conteudo.querySelector('.escrita')?.dataset.escrita === nota.caminho;
  if (viva) {
    const lado = conteudo.querySelector('.lado-da-nota');
    if (lado) lado.outerHTML = fichaDaNota(nota);
    mostrarEstadoDaEscrita(escrita);
    return;
  }
  conteudo.innerHTML = escrita ? htmlDaEscrita(nota) : conteudoDaNota(nota);
  if (!escrita) return;
  const campo = conteudo.querySelector('.texto-da-escrita');
  campo.value = escrita.rascunho;
  pintarRealce(campo);
  mostrarEstadoDaEscrita(escrita);
  if (escrita.focar !== undefined) {
    const posicao = escrita.focar;
    escrita.focar = undefined;
    campo.focus({preventScroll:true});
    campo.setSelectionRange(posicao, posicao);
    requestAnimationFrame(() => { if (campo.isConnected) mostrarCursor(campo, true); });
  }
}

function pintarRealce(campo) {
  const realce = campo.previousElementSibling;
  // A linha a mais dá altura ao fim do texto (e lugar para clicar depois dele).
  realce.innerHTML = realceDoMarkdown(campo.value)+'\n ';
}

function agendarRealce(campo) {
  if (realcePendente) return;
  realcePendente = requestAnimationFrame(() => { realcePendente = null; if (campo.isConnected) pintarRealce(campo); });
}

// Onde o cursor está, medido no realce (que tem as mesmas letras nos mesmos lugares).
function pontoDoCursor(campo) {
  const realce = campo.previousElementSibling, caixa = campo.parentElement.getBoundingClientRect();
  let resta = campo.selectionEnd, no = null;
  const andar = document.createTreeWalker(realce, NodeFilter.SHOW_TEXT);
  while ((no = andar.nextNode())) { if (resta <= no.length) break; resta -= no.length; }
  if (!no) return {x:0, y:caixa.height, topo:caixa.top + caixa.height, base:caixa.top + caixa.height};
  const faixa = document.createRange();
  faixa.setStart(no, resta);
  faixa.collapse(true);
  const retangulo = faixa.getClientRects()[0] ?? faixa.getBoundingClientRect();
  return {x:retangulo.left - caixa.left, y:retangulo.bottom - caixa.top, topo:retangulo.top, base:retangulo.bottom};
}

// O campo não rola por dentro: quem rola é a folha, e o cursor precisa continuar à vista.
function mostrarCursor(campo, centralizar = false) {
  const corpo = campo.closest('.corpo-da-folha');
  if (!corpo) return;
  const {topo, base} = pontoDoCursor(campo), area = corpo.getBoundingClientRect();
  if (centralizar && (topo < area.top || base > area.bottom)) corpo.scrollTop += topo - area.top - area.height / 3;
  else if (base > area.bottom - 48) corpo.scrollTop += base - area.bottom + 96;
  else if (topo < area.top + 8) corpo.scrollTop -= area.top + 48 - topo;
}

function mostrarEstadoDaEscrita(escrita) {
  if (escrita !== escritaDaFolha()) return;
  const estado = document.querySelector('#conteudo-da-folha .estado-da-escrita');
  const aviso = document.querySelector('#conteudo-da-folha .aviso-da-escrita');
  if (!estado) return;
  const hora = escrita.salvoEm ? ' às '+escrita.salvoEm.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}) : '';
  const [texto, tipo] = escrita.conflito ? ['não salvo · mudou fora do EON', 'alerta'] : escrita.senha ? ['não salvo · linha com senha', 'alerta'] :
    escrita.erro ? ['não salvo · '+escrita.erro, 'alerta'] : escrita.salvando ? ['salvando…', 'gravando'] :
    escrita.rascunho !== escrita.base ? ['editando', 'editando'] : ['salvo'+hora+(escrita.noVault === false ? ' · só nesta sessão' : ''), 'salvo'];
  estado.textContent = texto;
  estado.dataset.estado = tipo;
  if (!aviso) return;
  if (escrita.conflito) {
    aviso.hidden = false;
    aviso.innerHTML = '<p><strong>Esta nota mudou fora do EON</strong> (no Obsidian ou em outra janela) e o seu texto não foi salvo.</p>'+
      '<div><button type="button" class="salvar" data-manter-escrita>Manter o meu texto</button>'+
      '<button type="button" data-usar-o-vault>Usar a versão do vault</button><button type="button" data-copiar-escrita>Copiar o meu texto</button></div>';
  } else if (escrita.senha) {
    aviso.hidden = false;
    aviso.innerHTML = '<p>As linhas com senha (<code>••••••</code>) não podem mudar aqui: desfaça a mudança nelas com Ctrl+Z ou edite no Obsidian. '+
      'O resto do texto será salvo quando elas voltarem como estavam.</p>';
  } else { aviso.hidden = true; aviso.innerHTML = ''; }
}

function agendarGravacao(escrita, espera = PAUSA_PARA_SALVAR) {
  clearTimeout(escrita.timer);
  escrita.timer = setTimeout(() => gravarEscrita(escrita), espera);
}

// Grava o rascunho no disco. Só o corpo muda; o frontmatter vem do disco. O que foi digitado durante a
// gravação vai na próxima.
async function gravarEscrita(escrita = folha.escrita) {
  if (!escrita) return;
  clearTimeout(escrita.timer);
  escrita.timer = null;
  if (escrita.salvando) { escrita.denovo = true; return escrita.salvando; }
  if (escrita.conflito || escrita.rascunho === escrita.base) { mostrarEstadoDaEscrita(escrita); return; }
  const enviado = escrita.rascunho, acesso = acessoAoVault;
  const nota = indice.porCaminho.get(escrita.caminho) ?? {caminho:escrita.caminho};
  let comSenha = false;
  escrita.erro = null;
  escrita.salvando = (async () => {
    try {
      const gravada = await gravarNoVault(nota, fonte => Dominio.naVezDoArquivo(fonte, escrita.caminho, async arquivo => {
        const aberta = await arquivo.abrir();
        if (!aberta) return {tipo:'conflito', noDisco:null};
        if (aberta.bloqueio) return {tipo:'recusada', motivo:aberta.bloqueio};
        const pronto = corpoParaGravar(aberta.texto, escrita.base, enviado);
        if (pronto.conflito) return {tipo:'conflito', noDisco:aberta};
        if (pronto.senha) { comSenha = true; return {tipo:'sem-mudancas'}; }
        return arquivo.salvar(aberta, pronto.texto);
      }), 'Autorize a edição da pasta para salvar a nota.');
      if (!gravada) return;
      escrita.senha = comSenha;
      if (gravada.conflito) escrita.conflito = true;
      else if (!comSenha) Object.assign(escrita, {base:enviado, salvoEm:new Date(), noVault:gravada.noVault});
    } catch (erro) {
      escrita.erro = acesso !== acessoAoVault ? 'outro vault na tela' : erro instanceof DOMException ? 'sem permissão na pasta' : erro.message || 'falha ao gravar';
    }
  })();
  mostrarEstadoDaEscrita(escrita);
  await escrita.salvando;
  escrita.salvando = null;
  // A lista e a folha acompanham o índice novo; o editor fica como está.
  desenhar();
  const seguir = escrita.denovo || escrita.rascunho !== escrita.base;
  escrita.denovo = false;
  if (seguir && !escrita.conflito && !escrita.senha && !escrita.erro) agendarGravacao(escrita, 300);
  mostrarEstadoDaEscrita(escrita);
}

// Grava o que falta antes de sair; false quando algo impede (conflito, senha, erro).
async function terminarGravacoes(escrita) {
  for (let voltas = 0; voltas < 5; voltas++) {
    if (escrita.salvando) { await escrita.salvando; continue; }
    if (escrita.conflito || escrita.senha || escrita.erro) return false;
    if (escrita.rascunho === escrita.base) return true;
    await gravarEscrita(escrita);
  }
  return escrita.rascunho === escrita.base;
}

async function abrirEscrita({linha = null, coluna = 0, fim = false} = {}) {
  const nota = notaDaFolha();
  if (!nota) return;
  if (folha.escrita?.caminho === nota.caminho) { campoDaEscrita()?.focus(); return; }
  if (!podeMoverNoKanban()) { mostrarRecado('Pasta aberta somente para leitura. Para escrever, abra o vault com permissão de escrita.', true); return; }
  // A permissão é pedida agora, no clique; as gravações automáticas não teriam como pedir.
  const acesso = acessoAoVault;
  try {
    if (acesso && !await permitirMoverCartoes(acesso)) { mostrarRecado('Autorize a edição da pasta para escrever na nota.', true); return; }
  } catch { mostrarRecado('Autorize a edição da pasta: clique em Escrever de novo.', true); return; }
  if (acesso !== acessoAoVault || notaDaFolha() !== nota) return;
  const texto = nota.texto;
  const focar = fim ? texto.length : linha !== null ? Math.min(texto.length, inicioDaLinha(texto, linha) + coluna) : 0;
  folha.escrita = {caminho:nota.caminho, base:texto, rascunho:texto, focar, salvando:null, timer:null};
  desenharFolha();
}

async function voltarParaLeitura() {
  const escrita = folha.escrita;
  if (!escrita) return;
  if (!await terminarGravacoes(escrita)) { mostrarEstadoDaEscrita(escrita); campoDaEscrita()?.focus(); return; }
  if (folha.escrita !== escrita) return;
  folha.escrita = null;
  desenharFolha();
  $('#folha [data-escrever]')?.focus({preventScroll:true});
}

// Ao trocar de nota ou fechar a folha, o que falta é gravado; se não der, o texto fica a um clique.
function guardarEscritaAntesDeSair() {
  const escrita = folha.escrita;
  if (!escrita) return;
  folha.escrita = null;
  if (escrita.rascunho === escrita.base && !escrita.salvando) return;
  terminarGravacoes(escrita).then(ok => {
    if (ok) return;
    const nome = escrita.caminho.slice(escrita.caminho.lastIndexOf('/') + 1).replace(/\.md$/i, '');
    mostrarRecado('“'+nome+'” não foi salva por inteiro.', true, {rotulo:'Copiar o texto', executar:() => copiarTexto(escrita.rascunho)});
  });
}

function copiarTexto(texto) {
  navigator.clipboard?.writeText(texto).then(() => mostrarRecado('Texto copiado.'),
    () => mostrarRecado('O navegador não deixou copiar. Selecione o texto e copie com Ctrl+C.', true));
}

// Escrever pelo próprio campo (execCommand) mantém o Ctrl+Z do navegador; setRangeText fica de reserva.
function escreverNoCampo(campo, texto, inicio = campo.selectionStart, fim = campo.selectionEnd) {
  campo.focus({preventScroll:true});
  campo.setSelectionRange(inicio, fim);
  if (!document.execCommand('insertText', false, texto)) {
    campo.setRangeText(texto, inicio, fim, 'end');
    campo.dispatchEvent(new Event('input', {bubbles:true}));
  }
}

function inserirNaEscrita(texto) {
  const campo = campoDaEscrita();
  if (!campo) return false;
  const antes = campo.value.slice(0, campo.selectionStart);
  const separador = antes && !antes.endsWith('\n') && texto.startsWith('!') ? '\n' : '';
  escreverNoCampo(campo, separador+texto);
  return true;
}

function linhaDoCursor(campo) {
  const inicio = campo.value.lastIndexOf('\n', campo.selectionStart - 1) + 1;
  const quebra = campo.value.indexOf('\n', campo.selectionStart);
  return {inicio, fim:quebra < 0 ? campo.value.length : quebra};
}

function usarFerramenta(id) {
  const campo = campoDaEscrita();
  if (!campo) return;
  if (id === 'anexar') { escolhaDeAnexo.click(); return; }
  if (id === 'vincular') { escreverNoCampo(campo, '[['); atualizarPortalDaEscrita(campo); return; }
  if (id === 'tarefa') {
    const {inicio, fim} = linhaDoCursor(campo);
    const linha = campo.value.slice(inicio, fim), nova = alternarTarefa(linha);
    const cursor = campo.selectionStart - inicio;
    escreverNoCampo(campo, nova, inicio, fim);
    const posicao = inicio + Math.max(0, Math.min(nova.length, cursor + nova.length - linha.length));
    campo.setSelectionRange(posicao, posicao);
    return;
  }
  const marca = id === 'negrito' ? '**' : '*';
  const {texto, inicio, fim} = alternarMarca(campo.value, campo.selectionStart, campo.selectionEnd, marca);
  // Troca só o trecho que mudou, para o desfazer funcionar como uma edição.
  let a = 0;
  while (a < texto.length && a < campo.value.length && texto[a] === campo.value[a]) a++;
  let z = 0;
  while (z < texto.length - a && z < campo.value.length - a && texto[texto.length - 1 - z] === campo.value[campo.value.length - 1 - z]) z++;
  escreverNoCampo(campo, texto.slice(a, texto.length - z), a, campo.value.length - z);
  campo.setSelectionRange(inicio, fim);
}

// O portal de [[: as notas que combinam com o que foi digitado, e a opção de criar uma nova.
function atualizarPortalDaEscrita(campo) {
  const escrita = escritaDaFolha();
  if (!escrita) return;
  const consulta = campo.selectionStart === campo.selectionEnd ? consultaDoPortal(campo.value.slice(0, campo.selectionStart)) : null;
  if (consulta === null) escrita.portal = null;
  else {
    const nota = indice.porCaminho.get(escrita.caminho);
    const ligadas = nota ? notasLigadas(nota).map(n => n.caminho) : [];
    const achadas = notasDoPortal(indice.notas, consulta, ligadas, 7).filter(n => n.caminho !== escrita.caminho).map(n => n.caminho);
    const exata = indice.notas.some(n => Dominio.paraComparar(n.titulo) === Dominio.paraComparar(consulta.trim()));
    escrita.portal = {consulta, sel:0, achadas, criar:consulta.trim() && !exata ? consulta.trim() : null};
  }
  desenharPortalDaEscrita(campo);
}

function desenharPortalDaEscrita(campo) {
  const caixa = campo.parentElement.querySelector('.portal-da-escrita');
  const portal = escritaDaFolha()?.portal;
  campo.removeAttribute('aria-activedescendant');
  if (!portal || (!portal.achadas.length && !portal.criar)) { caixa.hidden = true; caixa.innerHTML = ''; return; }
  const opcoes = portal.achadas.map(caminho => {
    const nota = indice.porCaminho.get(caminho);
    return {icone:icone(iconeDoTipo(nota)), titulo:nota.titulo, detalhe:caminho.slice(0, Math.max(0, caminho.lastIndexOf('/')))};
  });
  if (portal.criar) opcoes.push({icone:icone('mais'), titulo:'Criar nota “'+portal.criar+'”', detalhe:'na Caixa de entrada', criar:true});
  caixa.innerHTML = opcoes.map((opcao, i) => '<div role="option" id="opcao-da-escrita-'+i+'" class="opcao-do-portal'+(opcao.criar ? ' criar' : '')+
    '" data-portal-da-escrita="'+i+'" aria-selected="'+(i === portal.sel)+'">'+opcao.icone+'<span>'+escapar(opcao.titulo)+'</span><small>'+
    escapar(opcao.detalhe)+'</small></div>').join('');
  campo.setAttribute('aria-activedescendant', 'opcao-da-escrita-'+portal.sel);
  const {x, y} = pontoDoCursor(campo);
  caixa.hidden = false;
  caixa.style.left = Math.max(0, Math.min(x - 12, campo.parentElement.clientWidth - caixa.offsetWidth))+'px';
  caixa.style.top = (y + 4)+'px';
}

async function escolherNoPortal(campo, posicao) {
  const escrita = escritaDaFolha(), portal = escrita?.portal;
  if (!portal) return;
  const inicio = campo.selectionStart - portal.consulta.length - 2, fim = campo.selectionStart;
  escrita.portal = null;
  desenharPortalDaEscrita(campo);
  let caminho = portal.achadas[posicao];
  if (!caminho && portal.criar) {
    try { caminho = await criarNotaNova(portal.criar, indice.organizacao.pastas.entrada); }
    catch (erro) { mostrarRecado(erro.message || 'Não foi possível criar a nota.', true); }
    if (!caminho) return;
    mostrarRecado('Nota criada na Caixa de entrada: '+nomeDeNotaNova(portal.criar));
  }
  if (!caminho || !campo.isConnected) return;
  escreverNoCampo(campo, linkDaNota(caminho, indice.notas), inicio, fim);
}

// Cria uma nota na pasta (a Caixa de entrada, se nada for dito), vazia ou com o texto dado, e devolve o caminho dela.
async function criarNotaNova(titulo, pasta, conteudo = '') {
  if (!podeMoverNoKanban()) { mostrarRecado('Pasta aberta somente para leitura. Para criar notas, abra o vault com permissão de escrita.', true); return null; }
  const tentados = new Set();
  const conhecidos = new Set([...indice.porCaminho.keys()].map(c => Dominio.paraComparar(c)));
  const ocupado = caminho => tentados.has(caminho) || conhecidos.has(Dominio.paraComparar(caminho));
  for (let tentativa = 0; tentativa < 8; tentativa++) {
    const caminho = caminhoDaNotaNova(pasta, titulo, ocupado);
    let existia = false;
    const gravada = await gravarNoVault({caminho}, fonte => Dominio.naVezDoArquivo(fonte, caminho, async arquivo => {
      const aberta = await arquivo.criar(conteudo);
      if (!aberta) { existia = true; return {tipo:'sem-mudancas'}; }
      return {tipo:'gravada', nota:await Dominio.notaDaAberta(fonte, aberta)};
    }), 'Autorize a edição da pasta para criar a nota.');
    if (!gravada) return null;
    if (!existia) { desenhar(); return caminho; }
    tentados.add(caminho);
  }
  throw new Error('Não foi possível escolher um nome livre para a nota.');
}

const campoEhDaEscrita = alvo => alvo?.matches?.('#conteudo-da-folha .texto-da-escrita');

document.addEventListener('input', evento => {
  if (!campoEhDaEscrita(evento.target)) return;
  const escrita = escritaDaFolha();
  if (!escrita) return;
  const campo = evento.target;
  escrita.rascunho = campo.value;
  if (escrita.senha) escrita.senha = false;
  agendarRealce(campo);
  agendarGravacao(escrita);
  mostrarEstadoDaEscrita(escrita);
  atualizarPortalDaEscrita(campo);
  requestAnimationFrame(() => { if (campo.isConnected) mostrarCursor(campo); });
});

document.addEventListener('keydown', evento => {
  const campo = evento.target;
  if (!campoEhDaEscrita(campo) || evento.isComposing) return;
  const escrita = escritaDaFolha();
  if (!escrita) return;
  const portal = escrita.portal;
  const total = portal ? portal.achadas.length + (portal.criar ? 1 : 0) : 0;
  const comando = evento.ctrlKey || evento.metaKey;
  if (total && ['ArrowDown', 'ArrowUp', 'Enter', 'Tab'].includes(evento.key) && !comando) {
    evento.preventDefault();
    if (evento.key === 'ArrowDown') portal.sel = (portal.sel + 1) % total;
    else if (evento.key === 'ArrowUp') portal.sel = (portal.sel + total - 1) % total;
    else { escolherNoPortal(campo, portal.sel); return; }
    desenharPortalDaEscrita(campo);
    return;
  }
  if (evento.key === 'Escape') {
    evento.preventDefault();
    evento.stopPropagation();
    if (portal) { escrita.portal = null; desenharPortalDaEscrita(campo); return; }
    voltarParaLeitura();
    return;
  }
  if (comando && !evento.altKey && ['s', 'b', 'i'].includes(evento.key.toLowerCase())) {
    evento.preventDefault();
    const tecla = evento.key.toLowerCase();
    if (tecla === 's') gravarEscrita(escrita);
    else usarFerramenta(tecla === 'b' ? 'negrito' : 'italico');
    return;
  }
  if (evento.key === 'Tab' && !comando && campo.selectionStart === campo.selectionEnd) {
    const {inicio, fim} = linhaDoCursor(campo);
    const linha = campo.value.slice(inicio, fim);
    if (!/^\s*(?:[-*+]|\d{1,9}[.)])\s/.test(linha)) return;
    evento.preventDefault();
    const posicao = campo.selectionStart;
    if (!evento.shiftKey) { escreverNoCampo(campo, '\t', inicio, inicio); campo.setSelectionRange(posicao + 1, posicao + 1); return; }
    const recuo = linha.match(/^(\t| {1,4})/)?.[0];
    if (!recuo) return;
    escreverNoCampo(campo, '', inicio, inicio + recuo.length);
    campo.setSelectionRange(Math.max(inicio, posicao - recuo.length), Math.max(inicio, posicao - recuo.length));
    return;
  }
  if (evento.key === 'Enter' && !evento.shiftKey && !comando && campo.selectionStart === campo.selectionEnd) {
    const posicao = campo.selectionStart;
    const {inicio, fim} = linhaDoCursor(campo);
    if (campo.value.slice(posicao, fim).trim()) return;
    const continuacao = continuarLista(campo.value.slice(inicio, posicao));
    if (continuacao === null) return;
    evento.preventDefault();
    if (continuacao === '') escreverNoCampo(campo, '', inicio, posicao);
    else escreverNoCampo(campo, '\n'+continuacao, posicao, posicao);
  }
}, true);

for (const tipo of ['keyup', 'click']) {
  document.addEventListener(tipo, evento => {
    if (!campoEhDaEscrita(evento.target)) return;
    if (tipo === 'keyup' && !evento.key.startsWith('Arrow') && !['Home', 'End', 'PageUp', 'PageDown'].includes(evento.key)) return;
    const escrita = escritaDaFolha();
    if (escrita?.portal) atualizarPortalDaEscrita(evento.target);
    if (tipo === 'keyup') mostrarCursor(evento.target);
  });
}

// O que é colado vira anexo, com o link no lugar do cursor e a data e a hora no nome do arquivo.
document.addEventListener('paste', evento => {
  if (!campoEhDaEscrita(evento.target)) return;
  const colados = [...(evento.clipboardData?.files ?? [])];
  if (!colados.length) return;
  evento.preventDefault();
  const quando = new Date();
  anexarArquivos(colados.map(arquivo => {
    return new File([arquivo], nomeDaColagem(arquivo.name, arquivo.type, quando), {type:arquivo.type, lastModified:quando.getTime()});
  }));
});

document.addEventListener('mousedown', evento => {
  const opcao = evento.target.closest?.('[data-portal-da-escrita]');
  if (!opcao) return;
  evento.preventDefault();
  escolherNoPortal(opcao.closest('.campo-da-escrita').querySelector('.texto-da-escrita'), Number(opcao.dataset.portalDaEscrita));
});

document.addEventListener('click', evento => {
  const botao = evento.target.closest?.('#conteudo-da-folha button');
  if (!botao) return;
  const d = botao.dataset;
  if (d.escrever !== undefined) abrirEscrita();
  else if (d.ler !== undefined) voltarParaLeitura();
  else if (d.ferramenta) usarFerramenta(d.ferramenta);
  else if (d.copiarEscrita !== undefined && folha.escrita) copiarTexto(folha.escrita.rascunho);
  else if (d.manterEscrita !== undefined && folha.escrita) {
    const escrita = folha.escrita;
    escrita.base = indice.porCaminho.get(escrita.caminho)?.texto ?? escrita.base;
    escrita.conflito = false;
    gravarEscrita(escrita);
  } else if (d.usarOVault !== undefined && folha.escrita) {
    const escrita = folha.escrita, texto = indice.porCaminho.get(escrita.caminho)?.texto ?? escrita.base;
    Object.assign(escrita, {base:texto, rascunho:texto, conflito:false, senha:false});
    const campo = campoDaEscrita();
    if (campo) { campo.value = texto; pintarRealce(campo); }
    mostrarEstadoDaEscrita(escrita);
  }
});

// Dois cliques no texto formatado abrem o modo Escrever naquela linha.
document.addEventListener('dblclick', evento => {
  const alvo = evento.target.closest?.('#conteudo-da-folha .corpo-md [data-linha], #conteudo-da-folha .corpo-md [data-bloco], #conteudo-da-folha .corpo-md');
  if (!alvo || evento.target.closest('button,a,input,textarea,summary')) return;
  evento.preventDefault();
  const linha = alvo.dataset.linha ?? alvo.dataset.bloco?.split(':')[0];
  abrirEscrita(linha !== undefined ? {linha:Number(linha)} : {fim:true});
});

// E abre o modo Escrever na nota da folha.
document.addEventListener('keydown', evento => {
  if (!folha.aberta || folha.escrita || evento.defaultPrevented || evento.isComposing || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
  if (evento.key.toLowerCase() !== 'e' || evento.repeat) return;
  if (document.querySelector('dialog[open]') || evento.target.isContentEditable || evento.target.closest?.('input,textarea,select,[role="textbox"]')) return;
  evento.preventDefault();
  abrirEscrita();
});

addEventListener('beforeunload', evento => {
  const escrita = folha.escrita;
  if (!escrita || (escrita.rascunho === escrita.base && !escrita.salvando)) return;
  gravarEscrita(escrita);
  evento.preventDefault();
  evento.returnValue = '';
});
