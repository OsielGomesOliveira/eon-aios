// O Bilhete (nas listas) e a Carta (no kanban): clicar numa tarefa desdobra, embaixo dela, o que se faz
// com ela — quando, etapa, as linhas vizinhas na nota, editar o texto e abrir a folha. A folha fica para a
// nota inteira. O estado mora aqui porque a lista se redesenha a cada mudança do índice.
let bilheteAberto = null;
let bilheteEditando = null;
let cartaVirada = null;
let cartaQueVirou = null;

const ETAPAS_DO_BILHETE = [['aberta', 'A fazer'], ['andamento', 'Em andamento'], ['feita', 'Feita']];

function chipsDeQuando(item) {
  const explicita = /📅/u.test(item.tarefa.original);
  const escolhas = quandoDoBilhete(hoje).map(({id, rotulo, data}) => {
    const ativo = data === null ? !item.data : item.data === data && (explicita || data !== null);
    return '<button type="button" class="chip-do-bilhete" data-quando="'+(data ?? 'sem')+'" data-de="'+escapar(chaveDaTarefa(item))+
      '" aria-pressed="'+ativo+'">'+rotulo+'</button>';
  }).join('');
  const outra = '<label class="outra-data"><span>Outra</span><input type="date" data-outra-data data-de="'+escapar(chaveDaTarefa(item))+
    '" value="'+escapar(item.data ?? '')+'" aria-label="Escolher outra data"></label>';
  const daDiaria = item.data && !explicita ? '<small class="nota-do-bilhete">a data vem da diária</small>' : '';
  return escolhas+outra+daDiaria;
}

function chipsDeEtapa(item, atributo) {
  const atual = etapaDaTarefa(item.tarefa);
  return ETAPAS_DO_BILHETE.map(([id, rotulo]) => '<button type="button" class="chip-do-bilhete" '+atributo+'="'+id+'" data-de="'+
    escapar(chaveDaTarefa(item))+'" aria-pressed="'+(atual === id)+'">'+rotulo+'</button>').join('');
}

function vizinhasNoBilhete(item) {
  const resolver = resolvedorDaFolha();
  const linhas = vizinhasDaTarefa(item.nota.texto, item.tarefa.linha).map(({texto, atual}) => {
    const tarefa = texto.match(/^\s*(?:[-*+]|\d+[.)])\s+\[(.)\]\s+(.*)$/);
    const conteudo = tarefa ? (/[xX]/.test(tarefa[1]) ? '■ ' : '□ ')+linhaEmHtml(tarefa[2], {wikilink:alvo => resolver(alvo, item.nota.caminho)}) :
      linhaEmHtml(texto.replace(/^\s*(?:#{1,6}|[-*+]|\d+[.)]|>)\s+/, ''), {wikilink:alvo => resolver(alvo, item.nota.caminho)});
    return '<p'+(atual ? ' class="atual"' : '')+'>'+conteudo+'</p>';
  }).join('');
  return '<div class="vizinhas-do-bilhete"><small>em '+escapar(item.nota.titulo)+'</small>'+linhas+'</div>';
}

function editorDoBilhete(item) {
  const partes = partesDaTarefa(item.tarefa.original);
  return '<form class="editor-do-bilhete" data-de="'+escapar(chaveDaTarefa(item))+'"><input name="resto" value="'+
    escapar(bilheteEditando.rascunho ?? partes?.resto ?? '')+'" aria-label="Texto da tarefa" autocomplete="off">'+
    '<button type="submit" class="principal">Salvar</button><button type="button" data-cancelar-bilhete>Cancelar</button></form>';
}

function bilheteDaTarefa(item) {
  const chave = chaveDaTarefa(item);
  const editando = bilheteEditando?.chave === chave;
  return '<div class="bilhete" data-bilhete-de="'+escapar(chave)+'" role="group" aria-label="'+escapar('Tarefa: '+textoDaTarefa(item.tarefa))+'">'+
    '<div class="faixa-do-bilhete"><span class="rotulo-do-bilhete">Quando</span><div class="chips-do-bilhete">'+chipsDeQuando(item)+'</div></div>'+
    '<div class="faixa-do-bilhete"><span class="rotulo-do-bilhete">Etapa</span><div class="chips-do-bilhete">'+chipsDeEtapa(item, 'data-etapa')+'</div></div>'+
    (editando ? editorDoBilhete(item) : vizinhasNoBilhete(item))+
    '<div class="acoes-do-bilhete">'+(editando ? '' : '<button type="button" data-editar-tarefa="'+escapar(chave)+'">Editar o texto</button>')+
    '<button type="button" class="principal" data-folha-da-tarefa="'+escapar(chave)+'">Abrir a folha ↗</button></div></div>';
}

// O verso da carta do kanban: as mesmas escolhas do bilhete, com a etapa movendo o cartão de coluna.
function versoDaCarta(item, id) {
  return '<div class="verso-da-carta'+(cartaQueVirou === id ? ' virou' : '')+'"><button type="button" class="abrir-cartao" data-carta="'+escapar(id)+
    '" data-caminho="'+escapar(item.nota.caminho)+'" aria-expanded="true">'+escapar(textoDaTarefa(item.tarefa))+'</button>'+
    '<span class="rotulo-do-bilhete">Etapa</span><div class="chips-do-bilhete">'+chipsDeEtapa(item, 'data-etapa-carta')+'</div>'+
    '<span class="rotulo-do-bilhete">Quando</span><div class="chips-do-bilhete">'+chipsDeQuando(item)+'</div>'+
    '<div class="acoes-do-bilhete"><button type="button" data-carta="'+escapar(id)+'">Virar</button>'+
    '<button type="button" class="principal" data-folha-da-tarefa="'+escapar(id)+'">Folha ↗</button></div></div>';
}

function botaoDaLinha(chave) {
  return document.querySelector('[data-bilhete="'+CSS.escape(chave)+'"]') ?? document.querySelector('[data-carta="'+CSS.escape(chave)+'"]');
}

function alternarBilhete(chave, abrir = bilheteAberto !== chave) {
  for (const aberto of document.querySelectorAll('.bilhete')) aberto.remove();
  for (const botao of document.querySelectorAll('[data-bilhete][aria-expanded=true]')) botao.setAttribute('aria-expanded', 'false');
  bilheteEditando = null;
  bilheteAberto = abrir ? chave : null;
  const item = abrir && itemDaChave(chave);
  if (!item) return;
  const botao = document.querySelector('[data-bilhete="'+CSS.escape(chave)+'"]');
  botao?.setAttribute('aria-expanded', 'true');
  botao?.closest('.linha-tarefa')?.insertAdjacentHTML('afterend', bilheteDaTarefa(item));
}

function focarDepois(seletor) {
  requestAnimationFrame(() => document.querySelector(seletor)?.focus({preventScroll:true}));
}

async function gravarQuando(chave, data) {
  const item = itemDaChave(chave);
  if (!item) return;
  if (!podeMoverNoKanban()) { mostrarRecado('Pasta aberta somente para leitura. Para mudar a data, abra o vault com permissão de escrita.', true); return; }
  const explicita = /📅/u.test(item.tarefa.original);
  if (!data && !explicita) { mostrarRecado(item.data ? 'Esta tarefa está numa diária: a data dela é a da própria diária.' : 'A tarefa já está sem data.'); return; }
  if (explicita && item.data === data) return;
  const acesso = acessoAoVault;
  try {
    const gravada = await gravarNoVault(item.nota, fonte => Dominio.naVezDoArquivo(fonte, item.nota.caminho, async arquivo => {
      const aberta = await arquivo.abrir();
      if (!aberta || !Dominio.mesmaVersao(aberta.versao, item.nota.versao)) return {tipo:'conflito', noDisco:aberta};
      if (aberta.bloqueio) return {tipo:'recusada', motivo:aberta.bloqueio};
      const texto = textoComData(aberta.texto, item.tarefa, data);
      return texto === null ? {tipo:'conflito', noDisco:aberta} : arquivo.salvar(aberta, texto);
    }), 'Autorize a edição da pasta para mudar a data.');
    if (!gravada) return;
    const onde = gravada.noVault ? ' · salvo no vault' : ' · só nesta sessão (exemplo)';
    if (gravada.conflito) mostrarRecado('A nota mudou fora do EON. A lista já mostra a versão do vault; escolha a data de novo.', true);
    else mostrarRecado((data ? 'Para '+porExtenso(data, {weekday:'long', day:'numeric', month:'short'}) : 'Sem data')+onde);
  } catch (erro) {
    if (acesso === acessoAoVault) mostrarRecado(erro instanceof DOMException ? 'Falha ao gravar a nota. Confira a permissão do vault.' : erro.message, true);
  } finally {
    desenhar();
    focarDepois('[data-quando="'+(data ?? 'sem')+'"][data-de="'+CSS.escape(chave)+'"]');
  }
}

async function gravarEtapaDoBilhete(chave, destino) {
  const item = itemDaChave(chave);
  if (!item || etapaDaTarefa(item.tarefa) === destino) return;
  // Concluir e reabrir (de Feita para A fazer) passam pela caixa da linha, com as faíscas e a fila dela.
  const caixa = document.querySelector('.linha-tarefa [data-marcar="'+CSS.escape(chave)+'"]');
  if (caixa && (destino === 'feita' || (destino === 'aberta' && item.tarefa.feita))) { marcarTarefa(caixa); return; }
  if (!podeMoverNoKanban()) { mostrarRecado('Pasta aberta somente para leitura. Para mudar a etapa, abra o vault com permissão de escrita.', true); return; }
  try {
    const gravada = await gravarEtapaNoVault(itemDaChave(chave) ?? item, destino, 'Autorize a edição da pasta para mudar a etapa.');
    if (gravada) mostrarRecado(gravada.conflito ? 'A nota mudou fora do EON. Confira a tarefa.' : 'Etapa: '+ETAPAS_DO_BILHETE.find(([id]) => id === destino)[1], gravada.conflito);
  } catch (erro) {
    mostrarRecado(erro.message, true);
  } finally {
    desenhar();
    focarDepois('[data-etapa="'+destino+'"][data-de="'+CSS.escape(chave)+'"]');
  }
}

async function salvarTextoDoBilhete(chave, resto) {
  const item = itemDaChave(chave);
  if (!item) return;
  const partes = partesDaTarefa(item.tarefa.original);
  if (!partes) return;
  if (!resto.trim()) { mostrarRecado('A tarefa precisa de um texto. Para apagá-la, abra a folha e use o modo Escrever.', true); return; }
  const novo = partes.prefixo+resto.trim();
  if (novo === item.tarefa.original) { bilheteEditando = null; desenhar(); return; }
  try {
    const gravada = await gravarNoVault(item.nota, fonte => Dominio.naVezDoArquivo(fonte, item.nota.caminho, async arquivo => {
      const aberta = await arquivo.abrir();
      if (!aberta) return {tipo:'conflito', noDisco:null};
      if (aberta.bloqueio) return {tipo:'recusada', motivo:aberta.bloqueio};
      const texto = trocarBloco(aberta.texto, {inicio:item.tarefa.linha, original:item.tarefa.original}, novo);
      return texto === null ? {tipo:'conflito', noDisco:aberta} : arquivo.salvar(aberta, texto);
    }), 'Autorize a edição da pasta para mudar a tarefa.');
    if (!gravada) return;
    bilheteEditando = null;
    mostrarRecado(gravada.conflito ? 'A linha mudou fora do EON e não foi gravada. Confira a tarefa.' :
      'Tarefa salva'+(gravada.noVault ? ' · salvo no vault' : ' · só nesta sessão (exemplo)'), gravada.conflito);
  } catch (erro) {
    mostrarRecado(erro.message, true);
  } finally {
    desenhar();
    focarDepois('[data-bilhete="'+CSS.escape(chave)+'"]');
  }
}

document.addEventListener('click', evento => {
  const botao = evento.target.closest?.('button');
  if (!botao) return;
  const d = botao.dataset;
  if (d.bilhete !== undefined) {
    if (folhaAberta()) fecharFolha();
    alternarBilhete(d.bilhete);
  } else if (d.carta !== undefined) {
    cartaVirada = cartaVirada === d.carta ? null : d.carta;
    cartaQueVirou = d.carta;
    desenhar();
    cartaQueVirou = null;
    focarDepois('[data-carta="'+CSS.escape(d.carta)+'"]');
  } else if (d.quando !== undefined) gravarQuando(d.de, d.quando === 'sem' ? null : d.quando);
  else if (d.etapa !== undefined) gravarEtapaDoBilhete(d.de, d.etapa);
  else if (d.etapaCarta !== undefined) moverCartaoDoKanban(d.de, d.etapaCarta);
  else if (d.editarTarefa !== undefined) {
    const item = itemDaChave(d.editarTarefa);
    if (item && trechoTrancado(item.tarefa.original)) { mostrarRecado('Esta tarefa tem uma senha protegida. Edite-a no Obsidian.', true); return; }
    if (!podeMoverNoKanban()) { mostrarRecado('Pasta aberta somente para leitura. Para editar, abra o vault com permissão de escrita.', true); return; }
    bilheteEditando = {chave:d.editarTarefa, rascunho:null};
    desenhar();
    focarDepois('.editor-do-bilhete [name="resto"]');
  } else if (d.cancelarBilhete !== undefined) {
    const chave = bilheteEditando?.chave;
    bilheteEditando = null;
    desenhar();
    if (chave) focarDepois('[data-editar-tarefa="'+CSS.escape(chave)+'"]');
  } else if (d.folhaDaTarefa !== undefined) {
    const item = itemDaChave(d.folhaDaTarefa);
    if (item) lerNota(item.nota.caminho, undefined, {botao:botaoDaLinha(d.folhaDaTarefa) ?? undefined});
  }
});

document.addEventListener('change', evento => {
  const campo = evento.target.closest?.('[data-outra-data]');
  if (campo && Dominio.dataValida(campo.value)) gravarQuando(campo.dataset.de, campo.value);
});

document.addEventListener('submit', evento => {
  const form = evento.target.closest?.('.editor-do-bilhete');
  if (!form) return;
  evento.preventDefault();
  salvarTextoDoBilhete(form.dataset.de, form.elements.resto.value);
});

document.addEventListener('input', evento => {
  if (evento.target.matches?.('.editor-do-bilhete [name="resto"]') && bilheteEditando) bilheteEditando.rascunho = evento.target.value;
});

// ↑/↓ andam pelas tarefas da lista (o bilhete aberto acompanha); Esc dobra o bilhete.
document.addEventListener('keydown', evento => {
  if (evento.defaultPrevented || folhaAberta() || evento.altKey || evento.ctrlKey || evento.metaKey) return;
  const alvo = evento.target;
  if (evento.key === 'Escape' && bilheteAberto && alvo.closest?.('.bilhete,.linha-tarefa') && !alvo.closest('input,textarea')) {
    evento.preventDefault();
    const chave = bilheteAberto;
    alternarBilhete(chave, false);
    document.querySelector('[data-bilhete="'+CSS.escape(chave)+'"]')?.focus();
    return;
  }
  if (!['ArrowDown', 'ArrowUp'].includes(evento.key) || !alvo.matches?.('.abrir-tarefa')) return;
  const lista = alvo.closest('section,.lista-atrasos,#principal') ?? document;
  const botoes = [...lista.querySelectorAll('.abrir-tarefa')];
  const proximo = botoes[botoes.indexOf(alvo) + (evento.key === 'ArrowDown' ? 1 : -1)];
  if (!proximo) return;
  evento.preventDefault();
  if (bilheteAberto) alternarBilhete(proximo.dataset.bilhete, true);
  proximo.focus();
});
