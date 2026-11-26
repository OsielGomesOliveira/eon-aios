// A folha: o painel lateral que mostra a nota ao lado da lista, no lugar de um modal.
// Espiar divide a tela com a lista; a mesa toma a tela inteira e leva a lista num trilho à esquerda.
// Um [[link]] da nota empilha outra folha; as anteriores viram lombadas à esquerda, e a pilha é a própria
// trilha da leitura (as notas no fim de trilhaDaLeitura). Ela fica fora de #principal: o redesenho da lista
// não a fecha, e ela se atualiza no fim de desenhar().
const folha = {aberta:false, modo:'espiar', caminho:null, chave:null, lista:[], posicao:-1, titulo:'', nivel:null, altura:0};
const folhaCobreATela = matchMedia('(max-width: 899px)');
const resolvedoresDoIndice = new WeakMap();
const lombadasQueCabem = {mesa:6, espiar:3, estreita:1};
let folhaRestaurada = false;

function folhaAberta() {
  return folha.aberta;
}

// As folhas da pilha: as notas no fim da trilha, depois da página ou da busca de onde a leitura partiu.
function notasDaPilha() {
  let inicio = trilhaDaLeitura.length;
  while (inicio > 0 && trilhaDaLeitura[inicio - 1].nota) inicio--;
  return trilhaDaLeitura.slice(inicio);
}

// Cada item guarda só dados: a lista se redesenha a cada mudança, e os botões antigos somem.
function itemDoBotao(botao) {
  const chave = botao.closest('.linha-tarefa')?.querySelector('[data-marcar]')?.dataset.marcar ??
    botao.closest('[data-cartao-kanban]')?.dataset.cartaoKanban ?? null;
  const titulo = botao.querySelector('strong') ?? botao;
  // Um selo dentro da linha de baixo ("em andamento") entra separado por um ponto.
  const detalhe = [...(botao.querySelector('small')?.childNodes ?? [])].map(parte =>
    parte.nodeType === Node.TEXT_NODE ? parte.textContent : ' · '+parte.textContent).join('').trim();
  return {caminho:botao.dataset.nota ?? botao.dataset.caminho, chave:chave && itemDaChave(chave) ? chave : null, titulo:titulo.textContent.trim(), detalhe};
}

function listaDoBotao(botao) {
  const recipiente = botao.closest('.kanban,.lista-colecao,#resultados,#achados-gerais,section') ?? botao.parentElement;
  // As tarefas (bilhete e carta) e as notas da mesma lista; os links de dentro de um bilhete não contam.
  const botoes = [...recipiente.querySelectorAll('[data-nota],[data-bilhete],.conteudo-cartao-kanban [data-carta]')]
    .filter(b => !b.closest('.trilha') && !b.closest('.corpo-md') && !b.closest('.bilhete'));
  const rotulo = recipiente.closest('section,dialog')?.querySelector('h1,h2,h3');
  return {lista:botoes.map(itemDoBotao), posicao:botoes.indexOf(botao), titulo:rotulo?.firstChild?.textContent.trim() || nomes[pagina] || ''};
}

function resolvedorDaFolha() {
  if (!resolvedoresDoIndice.has(indice)) resolvedoresDoIndice.set(indice, resolvedorDasNotas(indice.notas));
  return resolvedoresDoIndice.get(indice);
}

function iconeDoTipo(nota) {
  if (nota && indice?.notasDeProjeto?.has(nota.caminho)) return 'projetos';
  const tipo = Dominio.paraComparar(nota?.tipo ?? '').normalize('NFD').replace(/\p{M}/gu, '');
  return {projeto:'projetos', area:'areas', diaria:'diaria', artigo:'resources', sistema:'resources'}[tipo] ?? 'notas';
}

// O texto da nota em HTML, com os links, os anexos e as caixas de tarefa que se marcam ali mesmo.
function corpoDaNota(nota) {
  const tarefas = new Map(indice.tarefas.filter(item => item.nota.caminho === nota.caminho).map(item => [item.tarefa.linha, item]));
  const resolver = resolvedorDaFolha();
  return markdownEmHtml(nota.texto, {
    titulo: nota.titulo,
    wikilink: alvo => resolver(alvo, nota.caminho),
    anexo: (alvo, detalhe) => anexoNoTexto(nota, alvo, detalhe),
    caixa: linha => {
      const item = tarefas.get(linha);
      return item ? {html:caixaDaTarefa(item, feitaNaTela(item)), feita:feitaNaTela(item)} : null;
    }
  });
}

function conteudoDaNota(nota) {
  const emFoco = folha.chave ? itemDaChave(folha.chave) : null;
  const tarefa = emFoco?.nota.caminho === nota.caminho ? emFoco : null;
  const corpo = corpoDaNota(nota);
  const foco = tarefa ? '<div class="tarefa-em-foco linha-tarefa"'+(feitaNaTela(tarefa) ? ' data-feita' : '')+'>'+caixaDaTarefa(tarefa, feitaNaTela(tarefa))+
    '<p><small>Tarefa</small><strong><span class="riscavel">'+escapar(textoDaTarefa(tarefa.tarefa))+'</span></strong><small>'+
    escapar(origemDaTarefa(tarefa.nota, tarefa.data))+(tarefaEmAndamento(tarefa.tarefa) && !feitaNaTela(tarefa) ? ' · em andamento' : '')+'</small></p></div>' : '';
  const ligadas = notasLigadas(nota);
  const dia = indice.diarias.dataDe(nota.caminho);
  const titulo = dia ? 'Diária de '+porExtenso(dia, {weekday:'long', day:'numeric', month:'long'}) : nota.titulo;
  // Na mesa, o texto e a ficha ficam lado a lado; em Espiar, a ficha entra entre o destaque e o corpo.
  return '<div class="texto-da-nota"><header class="cabeca-da-nota"><small>'+escapar(nota.tipo)+(nota.exemplo ? ' · Exemplo' : '')+'</small><h2 id="titulo-nota">'+
    escapar(titulo)+'</h2><p class="caminho">'+escapar(nota.caminho)+'</p><div class="acoes-da-nota">'+modosDaFolha(false)+botaoDeMoverNota()+botoesDeRenomearEExcluir()+'</div></header>'+foco+
    '<div class="corpo-md">'+(corpo || '<p class="vazio">Nota sem texto.</p>')+'</div>'+
    (ligadas.length ? '<section class="ligadas"><h3>Notas relacionadas</h3>'+ligadas.map(tituloDeNota).join('')+'</section>' : '')+'</div>'+fichaDaNota(nota);
}

function trilhoDaFolha() {
  const itens = folha.lista.map((item, i) => {
    const tarefa = item.chave ? itemDaChave(item.chave) : null;
    const feita = tarefa && feitaNaTela(tarefa);
    return '<li'+(i === folha.posicao ? ' aria-current="true"' : '')+(feita ? ' data-feita' : '')+'>'+(tarefa ? caixaDaTarefa(tarefa, feita) : '')+
      '<button type="button" data-item-da-folha="'+i+'" data-nota="'+escapar(item.caminho)+'"><strong>'+escapar(item.titulo)+'</strong>'+
      (item.detalhe ? '<small>'+escapar(item.detalhe)+'</small>' : '')+'</button></li>';
  }).join('');
  return '<h2>'+escapar(folha.titulo || 'Lista')+' <small>'+folha.lista.length+'</small></h2><ol>'+itens+'</ol>';
}

// As folhas anteriores, da mais antiga à mais recente. As que não cabem ficam atrás da primeira, contadas.
function lombadasDaFolha() {
  const anteriores = notasDaPilha().slice(0, -1);
  const cabem = lombadasQueCabem[folha.modo === 'mesa' ? 'mesa' : folhaCobreATela.matches ? 'estreita' : 'espiar'];
  const escondidas = Math.max(0, anteriores.length - cabem);
  return anteriores.slice(escondidas).map((nivel, i) => {
    const nota = indice.porCaminho.get(nivel.nota);
    const dia = indice.diarias.dataDe(nivel.nota);
    const nome = dia ? 'Diária · '+curto(dia) : nivel.nome;
    const mais = i === 0 && escondidas ? ' data-mais="+'+escondidas+'"' : '';
    return '<button type="button" class="lombada" data-lombada="'+(escondidas + i)+'"'+mais+' aria-label="Voltar para '+escapar(nome)+
      '" title="'+escapar(nome)+'">'+icone(iconeDoTipo(nota))+'<span class="titulo-da-lombada">'+escapar(nome)+'</span></button>';
  }).join('');
}

function reiniciarClasse(elemento, classe) {
  elemento.classList.remove(classe);
  void elemento.offsetWidth;
  elemento.classList.add(classe);
}

// transicao: 'troca' (outro item da lista), 'empilha' (um link) ou 'desempilha' (uma lombada, o Voltar).
function desenharFolha({transicao = null, rolar = false, rolagem = null} = {}) {
  const el = $('#folha'), corpo = el.querySelector('.corpo-da-folha'), conteudo = $('#conteudo-da-folha');
  const nota = indice.porCaminho.get(folha.caminho);
  const rolagemAtual = corpo.scrollTop;
  // Um campo da ficha com o foco continua com ele depois do redesenho.
  const campoComFoco = document.activeElement?.closest?.('#conteudo-da-folha .editor-do-atributo') ? document.activeElement.name : null;
  const mesa = folha.modo === 'mesa';
  el.dataset.modo = folha.modo;
  document.body.dataset.folha = folha.modo;
  const botaoMesa = $('#mesa-da-folha');
  botaoMesa.innerHTML = icone(mesa ? 'espiar' : 'mesa');
  botaoMesa.setAttribute('aria-pressed', String(mesa));
  botaoMesa.setAttribute('aria-label', mesa ? 'Voltar a espiar' : 'Abrir na mesa');
  botaoMesa.title = (mesa ? 'Voltar a espiar' : 'Abrir na mesa')+' (F ou Z)';
  const trilho = $('#trilho-da-folha');
  trilho.hidden = !(mesa && folha.lista.length);
  trilho.innerHTML = trilho.hidden ? '' : trilhoDaFolha();
  const lombadas = $('#lombadas');
  lombadas.innerHTML = lombadasDaFolha();
  desenharConteudoDaFolha(conteudo, nota);
  if (campoComFoco) conteudo.querySelector('.editor-do-atributo [name="'+campoComFoco+'"]')?.focus({preventScroll:true});
  if (transicao === 'troca') reiniciarClasse(conteudo, 'troca');
  if (transicao === 'empilha' || transicao === 'desempilha') {
    corpo.classList.remove('empilha', 'desempilha');
    reiniciarClasse(corpo, transicao);
    if (transicao === 'empilha') lombadas.lastElementChild?.classList.add('nova');
  }
  trilho.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
  if (rolagem !== null) { corpo.scrollTop = rolagem; return; }
  if (!rolar) { corpo.scrollTop = rolagemAtual; return; }
  corpo.scrollTop = 0;
  const linha = folha.chave && itemDaChave(folha.chave)?.nota.caminho === folha.caminho ?
    conteudo.querySelector('.corpo-md [data-linha="'+JSON.parse(folha.chave)[1]+'"]') : null;
  if (linha) {
    const distancia = linha.getBoundingClientRect().top - corpo.getBoundingClientRect().top;
    if (distancia > corpo.clientHeight * .6) corpo.scrollTop = distancia - corpo.clientHeight / 3;
    linha.classList.add('origem');
  }
}

// Na tela larga, Espiar divide a tela; na estreita e na mesa, a folha cobre a lista, que fica inerte.
function aplicarCoberturaDaFolha() {
  const cobre = folha.aberta && (folha.modo === 'mesa' || folhaCobreATela.matches);
  $('#principal').inert = cobre;
  $('#dock').inert = cobre;
  if (!folha.aberta) delete document.body.dataset.folha;
}

// A linha da lista de onde a leitura partiu ganha a seta de pixel, mesmo com outras folhas por cima.
function marcarNaLista(rolar = false) {
  for (const marcado of document.querySelectorAll('[data-na-folha]')) marcado.removeAttribute('data-na-folha');
  const item = folha.aberta ? folha.lista[folha.posicao] : null;
  if (!item) return;
  const principal = $('#principal');
  const alvo = item.chave ? (principal.querySelector('[data-marcar="'+CSS.escape(item.chave)+'"]')?.closest('.linha-tarefa') ??
    principal.querySelector('[data-cartao-kanban="'+CSS.escape(item.chave)+'"]')) :
    principal.querySelector('[data-nota="'+CSS.escape(item.caminho)+'"]');
  const linha = alvo?.closest('.linha-tarefa,[data-cartao-kanban]') ?? alvo;
  if (!linha) return;
  linha.setAttribute('data-na-folha', '');
  if (rolar && folha.modo === 'espiar') linha.scrollIntoView({block:'nearest'});
}

// O histórico guarda a pilha (os caminhos) e quantas entradas a folha já criou: fechar volta todas elas,
// e o Voltar do navegador refaz a pilha da entrada anterior.
function gravarNoHistorico({estava, transicao, historia}) {
  if (historia === 'nenhuma') return;
  const caminhos = notasDaPilha().map(nivel => nivel.nota);
  const endereco = '#nota='+encodeURIComponent(folha.caminho);
  const atual = history.state?.eonFolha ? history.state : null;
  if (!estava) history.pushState({eonFolha:true, caminhos, entrada:1}, '', endereco);
  else if (transicao === 'empilha') history.pushState({eonFolha:true, caminhos, entrada:(atual?.entrada ?? 0) + 1}, '', endereco);
  else history.replaceState({eonFolha:true, caminhos, entrada:atual?.entrada ?? 0}, '', endereco);
}

function abrirNaFolha(caminho, {botao, posicao, volta, dentro = false, historia} = {}) {
  const estava = folha.aberta;
  if (folha.escrita && folha.escrita.caminho !== caminho) guardarEscritaAntesDeSair();
  const el = $('#folha'), corpo = el.querySelector('.corpo-da-folha');
  if (estava && folha.nivel) folha.nivel.rolagem = corpo.scrollTop;
  if (botao?.dataset.itemDaFolha !== undefined) posicao = Number(botao.dataset.itemDaFolha);
  if (volta) folha.chave = volta.chave ?? null;
  else if (posicao !== undefined) {
    folha.posicao = posicao;
    folha.chave = folha.lista[posicao]?.chave ?? null;
  } else if (botao && !botao.closest('#folha')) {
    Object.assign(folha, listaDoBotao(botao));
    folha.chave = folha.lista[folha.posicao]?.chave ?? null;
  } else if (botao || dentro) folha.chave = null;
  else Object.assign(folha, {lista:[], posicao:-1, titulo:'', chave:null});
  if (!estava) folha.modo = 'espiar';
  folha.aberta = true;
  folha.caminho = caminho;
  folha.nivel = trilhaDaLeitura.at(-1);
  folha.nivel.chave = folha.chave;
  const altura = notasDaPilha().length;
  // Outro item da lista é uma troca, mesmo que esvazie a pilha; um link empilha; uma lombada desempilha.
  const daLista = posicao !== undefined || Boolean(botao && !botao.closest('#folha'));
  const transicao = !estava ? null : daLista ? 'troca' : altura > folha.altura ? 'empilha' : altura < folha.altura ? 'desempilha' : 'troca';
  folha.altura = altura;
  el.hidden = false;
  desenharFolha({transicao, rolar:!volta, rolagem:volta?.rolagem ?? null});
  aplicarCoberturaDaFolha();
  marcarNaLista(posicao !== undefined);
  gravarNoHistorico({estava, transicao, historia});
  if (!estava) reiniciarClasse(el, 'desenrola');
  // O botão clicado (um link, uma lombada) saiu com o redesenho; o foco fica na folha.
  if (!estava || document.activeElement === document.body || !document.activeElement?.isConnected) el.focus({preventScroll:true});
}

function fecharFolha({historico = true} = {}) {
  if (!folha.aberta) return;
  guardarEscritaAntesDeSair();
  const caminho = folha.caminho;
  Object.assign(folha, {aberta:false, caminho:null, chave:null, lista:[], posicao:-1, titulo:'', nivel:null, altura:0, edicao:null});
  $('#folha').hidden = true;
  aplicarCoberturaDaFolha();
  marcarNaLista();
  trilhaDaLeitura = [];
  if (historico && history.state?.eonFolha) {
    if (history.state.entrada > 0) history.go(-history.state.entrada);
    else history.replaceState(null, '', location.pathname+location.search);
  }
  const origem = origemDoFoco;
  origemDoFoco = null;
  const visivel = origem?.isConnected && !origem.closest('dialog:not([open]),[hidden],[popover]:not(:popover-open)');
  const destino = visivel ? origem : $('#principal').querySelector('[data-nota="'+CSS.escape(caminho)+'"]');
  if (!document.querySelector('dialog[open]')) (destino ?? $('#principal')).focus({preventScroll:true});
}

function alternarMesa() {
  if (!folha.aberta) return;
  folha.modo = folha.modo === 'mesa' ? 'espiar' : 'mesa';
  desenharFolha();
  aplicarCoberturaDaFolha();
  marcarNaLista();
  if (folha.modo === 'mesa') reiniciarClasse($('#folha'), 'abre-a-mesa');
}

function irNaLista(passo) {
  if (!folha.lista.length) return false;
  const posicao = Math.max(0, Math.min(folha.lista.length - 1, folha.posicao + passo));
  const item = folha.lista[posicao];
  if (posicao !== folha.posicao && indice.porCaminho.has(item.caminho)) lerNota(item.caminho, origemDaLeitura(), {posicao});
  return true;
}

// Uma lombada (ou um nível de nota na trilha) volta àquela folha e tira as de cima.
function voltarNaPilha(posicaoNaPilha) {
  const nivel = notasDaPilha()[posicaoNaPilha];
  if (nivel && nivel !== folha.nivel) nivel.ir();
}

// Refaz a pilha a partir de uma lista de caminhos (o Voltar e o Avançar do navegador, a página recarregada).
// O começo que a pilha atual já tem fica como está, com a tarefa em foco e a rolagem de cada folha.
function irParaAPilha(caminhos) {
  const pilha = notasDaPilha();
  const base = trilhaDaLeitura.slice(0, trilhaDaLeitura.length - pilha.length);
  let comum = 0;
  while (comum < pilha.length && comum < caminhos.length && pilha[comum].nota === caminhos[comum]) comum++;
  if (comum === caminhos.length) {
    if (comum < pilha.length && comum > 0) pilha[comum - 1].ir({historia:'nenhuma'});
    return;
  }
  let pais = [...base, ...pilha.slice(0, comum)];
  for (const caminho of caminhos.slice(comum, -1)) pais = [...pais, nivelDaLeitura(caminho, pais)];
  const ultimo = caminhos.at(-1);
  const posicao = caminhos.length === 1 ? folha.lista.findIndex(item => item.caminho === ultimo) : -1;
  lerNota(ultimo, pais, posicao >= 0 ? {historia:'nenhuma', posicao} : {historia:'nenhuma', dentro:true});
}

function caminhosDoEstado(estado) {
  let doEndereco = null;
  try { doEndereco = decodeURIComponent(location.hash.match(/^#nota=(.+)$/)?.[1] ?? ''); } catch {}
  const caminhos = estado?.eonFolha && Array.isArray(estado.caminhos) ? estado.caminhos : doEndereco ? [doEndereco] : [];
  return caminhos.filter(caminho => typeof caminho === 'string' && indice.porCaminho.has(caminho));
}

// A página recarregada (ou o Avançar até uma folha fechada) reabre a pilha que o endereço guardou.
function reabrirPeloHistorico() {
  const caminhos = caminhosDoEstado(history.state);
  if (!caminhos.length) {
    if (location.hash.startsWith('#nota=')) history.replaceState(null, '', location.pathname+location.search);
    return;
  }
  lerNota(caminhos[0], undefined, {historia:'nenhuma'});
  if (caminhos.length > 1) irParaAPilha(caminhos);
  if (!history.state?.eonFolha) history.replaceState({eonFolha:true, caminhos, entrada:0}, '', location.hash);
}

// Chamada no fim de desenhar(): a folha acompanha o índice novo (a tarefa marcada, o vault relido).
function atualizarFolha() {
  if (!folhaRestaurada) {
    folhaRestaurada = true;
    reabrirPeloHistorico();
  }
  if (!folha.aberta) return;
  if (!indice.porCaminho.has(folha.caminho)) { fecharFolha(); return; }
  desenharFolha();
  marcarNaLista();
}

// O $ de tela.js ainda não existe quando este arquivo carrega.
history.scrollRestoration = 'manual';
document.getElementById('fechar').innerHTML = icone('fechar');
document.getElementById('fechar').onclick = () => fecharFolha();
document.getElementById('mesa-da-folha').onclick = alternarMesa;
document.querySelector('.cabeca-da-folha').addEventListener('dblclick', evento => { if (!evento.target.closest('button')) alternarMesa(); });
document.getElementById('lombadas').addEventListener('click', evento => {
  const lombada = evento.target.closest('[data-lombada]');
  if (lombada) voltarNaPilha(Number(lombada.dataset.lombada));
});
addEventListener('popstate', () => {
  if (!indice) return;
  const estado = history.state;
  if (!estado?.eonFolha) { fecharFolha({historico:false}); return; }
  if (!folha.aberta) { reabrirPeloHistorico(); return; }
  const caminhos = caminhosDoEstado(estado);
  if (caminhos.length) irParaAPilha(caminhos);
});
folhaCobreATela.addEventListener('change', () => {
  aplicarCoberturaDaFolha();
  if (folha.aberta) $('#lombadas').innerHTML = lombadasDaFolha();
});
document.addEventListener('keydown', evento => {
  if (!folha.aberta || evento.defaultPrevented || evento.isComposing || evento.altKey || evento.ctrlKey || evento.metaKey) return;
  if (document.querySelector('dialog[open]') || $('#consulta-calendario').matches(':popover-open')) return;
  if (evento.target.isContentEditable || evento.target.closest?.('input,textarea,select,[role="textbox"]')) return;
  if (evento.key === 'Escape') { evento.preventDefault(); fecharFolha(); return; }
  if (evento.shiftKey) return;
  // F ou Z: abrir na mesa (a folha maximizada) ou voltar a espiar.
  if (['f', 'z'].includes(evento.key.toLowerCase()) && !evento.repeat) { evento.preventDefault(); alternarMesa(); return; }
  const passo = {ArrowDown:1, ArrowUp:-1, j:1, k:-1}[evento.key];
  // Dentro do texto da nota, as setas continuam rolando a folha.
  if (passo && !(evento.key.startsWith('Arrow') && evento.target.closest?.('#conteudo-da-folha')) && irNaLista(passo)) evento.preventDefault();
});
