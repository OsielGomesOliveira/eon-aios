const preferenciasDoQuadro = new Map();
const cartoesDoQuadro = new Map();
let arrastoDoKanban = null;
let movendoNoKanban = false;

function preferenciaDoQuadro(chave) {
  if (!preferenciasDoQuadro.has(chave)) {
    let valor = null;
    try { valor = localStorage.getItem('eon-aios.'+chave); } catch {}
    preferenciasDoQuadro.set(chave, valor);
  }
  return preferenciasDoQuadro.get(chave);
}

function guardarPreferenciaDoQuadro(chave, valor) {
  preferenciasDoQuadro.set(chave, valor);
  try { localStorage.setItem('eon-aios.'+chave, valor); } catch {}
}

function vistaDoQuadro(ambiente) {
  return preferenciaDoQuadro('vista.'+ambiente) === 'kanban' ? 'kanban' : 'original';
}

function concluidaVisivel(ambiente) {
  return preferenciaDoQuadro('coluna-concluida.'+ambiente) !== 'oculta';
}

function seletorDeVista(ambiente, filtros, soConcluidos = false) {
  const vista = vistaDoQuadro(ambiente);
  const original = ambiente === 'projetos' ? 'Cartões' : 'Lista';
  const botao = (id,nome) => '<button type="button" data-vista-quadro="'+id+'" data-ambiente-quadro="'+ambiente+
    '" aria-pressed="'+(vista===id)+'">'+nome+'</button>';
  const visivel = concluidaVisivel(ambiente);
  const rotulo = (visivel ? 'Ocultar ' : 'Exibir ')+(ambiente === 'projetos' ? 'concluídos' : 'concluídas');
  const alternar = vista === 'kanban' && !soConcluidos
    ? '<button type="button" class="neutro alternar-concluida" data-alternar-concluida="'+ambiente+'" aria-controls="coluna-concluida" aria-expanded="'+visivel+'">'+icone('colunas')+rotulo+'</button>'
    : '';
  return '<div class="barra-do-quadro">'+filtros+'<div class="opcoes-do-quadro"><div class="abas vistas-quadro" role="group" aria-label="Visualização">'+
    botao('original',original)+botao('kanban','Kanban')+'</div>'+alternar+'</div></div>';
}

function podeMoverNoKanban() {
  return exemplo || Boolean(acessoAoVault?.pasta);
}

function cartaoDoKanban(item, etapa, etapas) {
  const {nota,tarefa,projeto,data} = item;
  const id = JSON.stringify([nota.caminho,tarefa?.linha ?? null]);
  cartoesDoQuadro.set(id, item);
  const editavel = podeMoverNoKanban();
  const titulo = projeto ? projeto.titulo : tarefa.texto.replace(tagDeAndamento,'');
  const abrir = projeto ? 'data-projeto' : 'data-nota';
  const detalhe = projeto ? projeto.saude.rotulo+(projeto.saude.aviso ? ' · '+projeto.saude.aviso : '')+' · '+projeto.tarefas.feitas+'/'+projeto.tarefas.total+' tarefas' :
    nota.titulo+(data?' · '+Dominio.diaCurto(data,hoje):'');
  const opcoes = Object.entries(etapas).map(([id,nome]) => '<option value="'+id+'"'+(etapa===id?' selected':'')+
    '>'+nome+'</option>').join('');
  // A carta da tarefa vira: o verso tem a etapa, o quando e a folha. O cartão de projeto abre o projeto.
  if (!projeto) {
    const virada = cartaVirada === id;
    return '<article class="cartao-kanban'+(virada ? ' virada' : '')+'" data-cartao-kanban="'+escapar(id)+'" draggable="'+editavel+'">'+
      (virada ? versoDaCarta(item, id) : '<div class="conteudo-cartao-kanban'+(cartaQueVirou === id ? ' virou' : '')+'"><button class="abrir-cartao" data-carta="'+
        escapar(id)+'" data-caminho="'+escapar(nota.caminho)+'" aria-expanded="false">'+escapar(titulo)+'</button>'+
        '<small>'+escapar(detalhe)+(nota.exemplo?' · Exemplo':'')+'</small>'+
        (editavel ? '<span class="alca-kanban" data-alca-kanban aria-hidden="true" title="Arrastar cartão">⠿</span>' : '')+'</div>')+'</article>';
  }
  return '<article class="cartao-kanban" data-cartao-kanban="'+escapar(id)+'" draggable="'+editavel+'">'+
    (projeto ? quadroDaCapa(caminhoDaCapaDoProjeto(projeto),'capa-no-quadro') : '')+
    '<div class="conteudo-cartao-kanban"><button class="abrir-cartao" '+abrir+'="'+escapar(nota.caminho)+'">'+escapar(titulo)+'</button>'+
    '<small>'+escapar(detalhe)+(nota.exemplo?' · Exemplo':'')+'</small>'+(editavel ?
      '<div class="mover-cartao"><span class="alca-kanban" data-alca-kanban aria-hidden="true" title="Arrastar cartão">⠿</span>'+
      '<select class="seletor-eon" data-mover-kanban aria-label="'+escapar('Mover '+titulo+' para')+'">'+opcoes+'</select></div>' : '')+
    '</div></article>';
}

function quadroKanban(ambiente, itens, soConcluidos = false) {
  const projetos = ambiente === 'projetos';
  const etapaDe = item => projetos ? etapaDoProjeto(item.projeto) : etapaDaTarefa(item.tarefa);
  const etapas = projetos ? etapasDosProjetos : etapasDasTarefas;
  const etapaFinal = projetos ? 'concluído' : 'feita';
  const ocultarFinal = !soConcluidos && !concluidaVisivel(ambiente);
  const grupos = new Map(Object.keys(etapas).map(etapa => [etapa, []]));
  for (const item of itens) {
    const etapa = etapaDe(item);
    if (ocultarFinal && etapa === etapaFinal) continue;
    grupos.get(etapa).push(cartaoDoKanban(item, etapa, etapas));
  }
  const colunas = [...grupos].map(([etapa,cartoes]) => '<section class="coluna-kanban" data-coluna-kanban="'+etapa+
    '"'+(etapa === etapaFinal ? ' id="coluna-concluida"'+(ocultarFinal ? ' hidden' : '') : '')+' aria-label="'+etapas[etapa]+'"><header><span class="marca-etapa" aria-hidden="true"></span><h3>'+etapas[etapa]+
    '</h3><span class="conta-kanban">'+cartoes.length+'</span></header>'+cartoes.join('')+
    (!cartoes.length ? '<p class="sem-cartoes">Nenhum cartão</p>' : '')+'</section>').join('');
  const acesso = !podeMoverNoKanban() ? 'Pasta aberta somente para leitura. Para mover cartões, abra o vault com permissão de escrita.' :
    acessoAoVault?.pasta && !acessoAoVault.escrita ? '<button type="button" data-permitir-kanban class="neutro">Permitir edição no vault</button>' : '';
  return '<div id="estado-kanban" role="status">'+acesso+'</div><div class="kanban" aria-label="Quadro Kanban">'+colunas+'</div>';
}

function avisarNoQuadro(mensagem) {
  const aviso = document.querySelector('#estado-kanban') ?? document.querySelector('#aviso');
  aviso.textContent = mensagem;
}

async function permitirMoverCartoes(acesso) {
  if (!acesso) return true;
  if (!acesso.pasta) return false;
  acesso.escrita = await acesso.pasta.requestPermission({mode:'readwrite'}) === 'granted';
  atualizarOrigem();
  return acesso.escrita;
}

// Grava uma nota pela função dada (que recebe a fonte do vault na tela) e põe a versão relida no índice
// (a do disco, num conflito). Uma gravação por nota de cada vez, mesmo entre janelas.
// Devolve null quando outro vault entrou na tela durante a gravação.
async function gravarNoVault(nota, gravar, pedidoDePermissao) {
  const acesso = acessoAoVault;
  const fonte = acesso ? acesso.fonte : fonteDoExemplo;
  const outraTela = () => acesso !== acessoAoVault || (exemplo && fonte !== fonteDoExemplo);
  if (!await permitirMoverCartoes(acesso)) throw new Error(pedidoDePermissao);
  if (outraTela()) return null;
  const executar = () => gravar(fonte);
  const resultado = acesso && navigator.locks ?
    await navigator.locks.request('eon-aios/nota/'+nomeDoVault+'/'+nota.caminho,executar) : await executar();
  if (resultado.tipo==='recusada') throw new Error(resultado.motivo);
  const conflito = resultado.tipo==='conflito';
  const nova = conflito ? (resultado.noDisco ? await Dominio.notaDaAberta(fonte,resultado.noDisco) : null) : resultado.nota;
  if (outraTela()) return null;
  if (nova !== undefined) {
    const notas = indice.notas.filter(n => n.caminho !== nota.caminho);
    if (nova) notas.push(nova);
    indice = montarIndice(notas,indice.configuracaoDaDiaria,hoje,indice.organizacao,indice.pastas);
    if (projetoAtual) projetoAtual = indice.projetos.find(p => p.caminho===projetoAtual.caminho) ?? null;
  }
  return {conflito, noVault:Boolean(acesso), semMudancas:resultado.tipo==='sem-mudancas'};
}

function gravarEtapaNoVault(item, destino, pedidoDePermissao) {
  return gravarNoVault(item.nota, fonte => moverCartaoNoVault(fonte,item,destino), pedidoDePermissao);
}

async function moverCartaoDoKanban(id, destino) {
  const item = cartoesDoQuadro.get(id);
  if (!item || movendoNoKanban || !podeMoverNoKanban()) return;
  const etapa = item.projeto ? etapaDoProjeto(item.projeto) : etapaDaTarefa(item.tarefa);
  const etapas = item.projeto ? etapasDosProjetos : etapasDasTarefas;
  if (!Object.hasOwn(etapas, destino) || destino === etapa) return;
  const acesso = acessoAoVault;
  const ambiente = pagina;
  movendoNoKanban = true;
  const quadro = document.querySelector('.kanban');
  quadro.inert = true;
  try {
    const gravada = await gravarEtapaNoVault(item, destino, 'Autorize a edição da pasta para mover o cartão.');
    if (!gravada) return;
    const mensagem = gravada.conflito ? 'A nota mudou fora do quadro. A versão do vault já está na tela. Confira o cartão antes de movê-lo.' :
      'Cartão movido para '+etapas[destino]+(gravada.noVault?' e salvo no vault.':' no exemplo desta sessão.');
    desenhar();
    if (pagina===ambiente) {
      avisarNoQuadro(mensagem);
      const cartao = document.querySelector('[data-cartao-kanban="'+CSS.escape(id)+'"]');
      (cartao?.querySelector('[data-mover-kanban]') ?? document.querySelector('[data-alternar-concluida]') ?? document.querySelector('[data-vista-quadro="kanban"]'))?.focus({preventScroll:true});
    }
  } catch (erro) {
    if (acesso===acessoAoVault) {
      const mensagem = erro instanceof DOMException ? 'Falha ao acessar a nota. Confira a permissão do vault e tente novamente.' : erro.message;
      avisarNoQuadro(mensagem);
    }
  } finally {
    movendoNoKanban=false;
    quadro.inert=false;
  }
}

document.addEventListener('click', async evento => {
  const botao = evento.target.closest('[data-vista-quadro],[data-permitir-kanban],[data-alternar-concluida]');
  if (!botao) return;
  if (botao.hasAttribute('data-alternar-concluida')) {
    const ambiente = botao.dataset.alternarConcluida;
    guardarPreferenciaDoQuadro('coluna-concluida.'+ambiente, concluidaVisivel(ambiente) ? 'oculta' : 'visivel');
    desenhar();
    document.querySelector('[data-alternar-concluida]').focus({preventScroll:true});
    return;
  }
  if (botao.hasAttribute('data-permitir-kanban')) {
    const acesso = acessoAoVault;
    try {
      const permitida = await permitirMoverCartoes(acesso);
      if (acesso === acessoAoVault && botao.isConnected) {
        if (permitida) desenhar();
        avisarNoQuadro(permitida ? 'Edição permitida neste vault.' : 'A edição precisa de permissão para gravar na pasta.');
      }
    } catch { if (botao.isConnected) avisarNoQuadro('Não foi possível obter permissão de escrita nesta pasta.'); }
    return;
  }
  const {vistaQuadro:vista,ambienteQuadro:ambiente} = botao.dataset;
  guardarPreferenciaDoQuadro('vista.'+ambiente, vista);
  desenhar();
  document.querySelector('[data-vista-quadro="'+vista+'"]').focus({preventScroll:true});
});
document.addEventListener('change', evento => {
  if (!evento.target.matches('[data-mover-kanban]')) return;
  const cartao = evento.target.closest('[data-cartao-kanban]');
  const destino = evento.target.value;
  evento.target.value = cartao.closest('[data-coluna-kanban]').dataset.colunaKanban;
  moverCartaoDoKanban(cartao.dataset.cartaoKanban,destino);
});

function comecarArrasto(cartao) {
  if (movendoNoKanban || cartao?.getAttribute('draggable')!=='true') return false;
  arrastoDoKanban = {cartao, id:cartao.dataset.cartaoKanban, origem:cartao.closest('.coluna-kanban'), destino:null};
  cartao.classList.add('arrastando');
  return true;
}
function destacarDestino(alvo) {
  const gesto = arrastoDoKanban;
  if (!gesto) return null;
  let coluna = alvo?.closest('.coluna-kanban');
  if (coluna===gesto.origem) coluna=null;
  if (gesto.destino!==coluna) {
    gesto.destino?.classList.remove('recebe-cartao');
    coluna?.classList.add('recebe-cartao');
    gesto.destino=coluna;
  }
  return coluna;
}
function terminarArrasto(soltar = false) {
  const gesto = arrastoDoKanban;
  if (!gesto) return;
  arrastoDoKanban=null;
  cancelAnimationFrame(gesto.quadroDeRolagem ?? 0);
  gesto.cartao.classList.remove('arrastando');
  gesto.destino?.classList.remove('recebe-cartao');
  if (soltar && gesto.cartao.isConnected && gesto.destino) moverCartaoDoKanban(gesto.id,gesto.destino.dataset.colunaKanban);
}
document.addEventListener('dragstart', evento => {
  const cartao=evento.target.closest('[data-cartao-kanban]');
  if (!cartao) return;
  if (!comecarArrasto(cartao)) { evento.preventDefault(); return; }
  evento.dataTransfer.effectAllowed='move';
  evento.dataTransfer.setData('text/plain','Cartão EON');
});
document.addEventListener('dragover', evento => {
  if (arrastoDoKanban && destacarDestino(evento.target)) {
    evento.preventDefault();
    evento.dataTransfer.dropEffect='move';
  }
});
document.addEventListener('drop', evento => {
  if (!arrastoDoKanban) return;
  evento.preventDefault();
  destacarDestino(evento.target);
  terminarArrasto(true);
});
document.addEventListener('dragend', () => terminarArrasto());

// No toque a alça captura o ponteiro. O restante do cartão continua livre para rolar a página.
function acompanharArrastoPorToque() {
  const gesto=arrastoDoKanban;
  if (gesto?.ponteiro===undefined) return;
  const quadro=gesto.cartao.closest('.kanban');
  const {left,right}=quadro.getBoundingClientRect();
  const margem=36;
  const passo=(p,inicio,fim)=> p<inicio+margem ? -8 : p>fim-margem ? 8 : 0;
  quadro.scrollLeft+=passo(gesto.x,left,right);
  window.scrollBy(0,passo(gesto.y,0,window.innerHeight));
  destacarDestino(document.elementFromPoint(gesto.x,gesto.y));
  gesto.quadroDeRolagem=requestAnimationFrame(acompanharArrastoPorToque);
}
document.addEventListener('pointerdown', evento => {
  if (!evento.isPrimary || evento.pointerType==='mouse' || !evento.target.closest('[data-alca-kanban]')) return;
  const cartao=evento.target.closest('[data-cartao-kanban]');
  if (!comecarArrasto(cartao)) return;
  evento.preventDefault();
  evento.target.setPointerCapture(evento.pointerId);
  Object.assign(arrastoDoKanban,{ponteiro:evento.pointerId,x:evento.clientX,y:evento.clientY});
  acompanharArrastoPorToque();
});
document.addEventListener('pointermove', evento => {
  if (evento.pointerId!==arrastoDoKanban?.ponteiro) return;
  arrastoDoKanban.x=evento.clientX; arrastoDoKanban.y=evento.clientY;
});
document.addEventListener('pointerup', evento => {
  if (evento.pointerId!==arrastoDoKanban?.ponteiro) return;
  destacarDestino(document.elementFromPoint(evento.clientX,evento.clientY));
  terminarArrasto(true);
});
document.addEventListener('pointercancel', evento => { if (evento.pointerId===arrastoDoKanban?.ponteiro) terminarArrasto(); });
