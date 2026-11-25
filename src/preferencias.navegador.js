// O que o Obsidian faz com os anexos quando a pasta do EON fica em branco: lido ao abrir as Configurações.
let anexosDoObsidian = 'a raiz do vault';

// Cada contexto das Configurações é um cartão: o ícone, o título, o que ele faz e os campos dele.
function cartaoDeAjuste(id, simbolo, titulo, descricao, corpo, largo = true) {
  return '<section class="cartao-de-ajuste'+(largo ? ' largo' : '')+'" aria-labelledby="ajuste-'+id+'"><div class="cabeca-do-ajuste">'+
    '<span class="icone-do-ajuste" aria-hidden="true">'+icone(simbolo)+'</span><div><h3 id="ajuste-'+id+'">'+titulo+'</h3>'+
    (descricao ? '<p>'+descricao+'</p>' : '')+'</div></div><div class="corpo-do-ajuste">'+corpo+'</div></section>';
}

// Os lugares próprios: uma linha por lugar, com nome, pasta, tags, ícone, a escolha de ir para o menu e a tecla.
function linhaDoLugarNoForm(lugar = {nome:'', pasta:'', teclaDoDock:'', icone:'notas', tags:[], menu:true}) {
  const icones = Object.entries(ICONES_DOS_LUGARES).map(([id, nome]) =>
    '<option value="'+id+'"'+(id === lugar.icone ? ' selected' : '')+'>'+nome+'</option>').join('');
  return '<fieldset class="lugar-proprio"><legend class="so-leitor-trilha">'+escapar(lugar.nome || 'Lugar novo')+'</legend>'+
    '<label><span>Nome</span><input name="lugar-nome" autocomplete="off" placeholder="Raw" value="'+escapar(lugar.nome)+'"></label>'+
    '<label><span>Pasta</span><input name="lugar-pasta" list="pastas-conhecidas" autocomplete="off" placeholder="raw" value="'+escapar(lugar.pasta)+'"></label>'+
    '<label><span>Tags ao mover</span><input name="lugar-tags" autocomplete="off" placeholder="#raw" value="'+escapar(lugar.tags.map(tag => '#'+tag).join(' '))+'"></label>'+
    '<label><span>Ícone</span><span class="escolha-do-icone"><span class="icone-do-lugar">'+icone(lugar.icone)+'</span>'+
    '<select class="seletor-eon" name="lugar-icone">'+icones+'</select></span></label>'+
    '<label class="no-menu"><input type="checkbox" name="lugar-menu"'+(lugar.menu ? ' checked' : '')+'><span>No menu</span></label>'+
    '<label><span>Tecla no dock</span><input name="lugar-tecla" maxlength="1" autocomplete="off" placeholder="—" value="'+escapar(lugar.teclaDoDock ?? '')+'"'+
    (lugar.menu ? '' : ' disabled')+'></label>'+
    '<button type="button" class="remover-lugar" data-remover-lugar aria-label="Remover o lugar '+escapar(lugar.nome)+'" title="Remover o lugar">×</button></fieldset>';
}

function camposDosLugares() {
  return '<div id="lista-de-lugares">'+(indice.organizacao.lugares ?? []).map(linhaDoLugarNoForm).join('')+'</div>'+
    '<button type="button" class="neutro" data-novo-lugar>+ Novo lugar</button>';
}

// O vault aberto e o botão de trocar de pasta. O navegador guarda a pasta escolhida e a reabre na próxima vez;
// o caminho completo fica só com ele (a página nem chega a conhecê-lo) e nunca vai para o código nem para o vault.
function cartaoDoVault() {
  const modo = !acessoAoVault ? '' : acessoAoVault.escrita ? 'Leitura e escrita' : acessoAoVault.pasta ? 'Somente leitura' : 'Cópia para leitura';
  const detalhe = [modo, quantidade(indice.notas.length, 'nota', 'notas')].filter(Boolean).join(' · ');
  return cartaoDeAjuste('vault', 'vault', 'Vault', 'A pasta do Obsidian que o EON lê. O navegador lembra a pasta escolhida e a reabre da próxima vez. '+
    'Para trocar, escolha outra pasta; as preferências de cada vault ficam dentro dele, em .eon/config.md.',
    '<div class="vault-atual"><span><strong>'+escapar(exemplo ? 'Vault de exemplo' : nomeDoVault)+'</strong><small>'+escapar(detalhe)+'</small></span>'+
    '<button type="button" class="neutro" data-trocar-vault>'+(exemplo ? 'Abrir o meu vault' : 'Escolher outra pasta')+'</button></div>');
}

function camposDaOrganizacao(selecionada) {
  const {pastas, temas, anexos} = indice.organizacao;
  const opcoes = temasDistintos([...BuscaDoVault.indexar(indice.notas, indice.lugarDe).opcoes.pasta, ...(acessoAoVault?.pastas ?? [])]);
  const campos = Object.entries(pastasDoMenu).map(([id,{nome}]) =>
    '<label class="campo-pasta"><span>'+icone(id)+nome+'</span><input name="'+id+'" list="pastas-conhecidas" autocomplete="off" '+
    (id === 'projetos' ? 'placeholder="Projects ou Projetos"' : 'required')+' value="'+escapar(pastas[id])+'"></label>').join('');
  const capas = camposDasCapas(opcoes, selecionada);
  return '<legend class="so-leitor-trilha">Preferências do vault</legend>'+
    '<datalist id="pastas-conhecidas">'+opcoes.map(p => '<option value="'+escapar(p)+'"></option>').join('')+'</datalist>'+
    '<div class="cartoes-de-ajuste">'+cartaoDoVault()+
    cartaoDeAjuste('pastas', 'vault', 'Pastas do menu', 'Escolha uma pasta do vault ou digite o caminho; a lista inclui as subpastas. '+
      'Em Projetos, cada pasta dentro dela é um projeto e cada subpasta é um subprojeto; em branco, vale a pasta Projects ou Projetos.',
      '<div class="campos-pastas">'+campos+'</div>')+
    cartaoDeAjuste('lugares', 'mais', 'Lugares próprios', 'Some pastas aos cinco lugares do PARA. No menu, o lugar ganha botão no dock, página e tecla; '+
      'fora dele, aparece só na busca (filtro Lugar) e na caixa Mover, nas teclas 5 a 9. Ao mover uma nota para o lugar, ela ganha as tags dele. '+
      'Um lugar não pode ficar dentro de outro.', camposDosLugares())+
    cartaoDeAjuste('anexos', 'arquivo', 'Anexos', 'Imagens coladas e arquivos anexados ou arrastados para uma nota vão para esta pasta. '+
      'Em branco, o EON segue o Obsidian, que hoje usa '+escapar(anexosDoObsidian)+'.',
      '<input name="anexos" aria-labelledby="ajuste-anexos" list="pastas-conhecidas" autocomplete="off" placeholder="Em branco: segue o Obsidian" value="'+escapar(anexos)+'">', false)+
    cartaoDeAjuste('novidades', 'novidades', 'Temas de Novidades', 'Um tema por linha. Use os temas para filtrar as edições salvas.',
      '<textarea name="temas" aria-labelledby="ajuste-novidades" rows="3" placeholder="Fotografia&#10;Tecnologia">'+escapar(temas.join('\n'))+'</textarea>', false)+
    (capas ? cartaoDeAjuste('capas', 'tema', 'Capas das pastas', 'A cena da capa de cada pasta. Em Automático, a cena sai do nome da pasta.', capas) : '')+
    '</div>';
}

const dialogoPreferencias = document.getElementById('preferencias');
let gravacaoDasPreferencias = null;

function aplicarOrganizacao(organizacao) {
  indice = montarIndice(indice.notas, indice.configuracaoDaDiaria, hoje, organizacao, indice.pastas);
  // A página de um lugar próprio que saiu do menu (ou foi removido) volta ao Início.
  if (pagina.startsWith('lugar:') && !ehPaginaDePasta(pagina)) { pagina = 'inicio'; pastaAberta = ''; }
  if (pastaAberta && !estaNaColecao(pastaAberta, raizDaPagina(pagina))) pastaAberta = '';
  if (projetoAtual) projetoAtual = indice.projetos.find(p => p.caminho === projetoAtual.caminho) ?? null;
  if (temaAberto && !organizacao.temas.includes(temaAberto)) temaAberto = '';
  desenhar();
}

function preencherPreferencias(form, aviso = '') {
  const pasta = form.dataset.pasta;
  const selecionada = form.querySelector('#pasta-da-capa')?.value || pastaAberta ||
    (projetoAtual ? caminhoDaCapaDoProjeto(projetoAtual) : '');
  const campos = pasta ? editorDoTema() : camposDaOrganizacao(selecionada);
  const editavel = Boolean(acessoAoVault?.pasta);
  const acao = editavel ? (pasta ? 'Salvar tema' : 'Salvar no vault') : 'Aplicar nesta sessão';
  const detalhe = editavel ? 'Preferências em .eon/config.md' : 'Válido até fechar o painel ou trocar de vault.';
  // A barra de salvar fica presa ao pé enquanto os cartões do vault passam; Nesta máquina vem depois e salva na hora.
  form.innerHTML = '<fieldset>'+campos+'<div class="rodape-ajustes"><button class="principal" type="submit">'+acao+
    '</button><small>'+detalhe+'</small><p role="status" id="estado-ajustes"></p></div></fieldset>'+(pasta ? '' : camposDestaMaquina());
  escolhasNoFormulario.delete(form);
  if (form.querySelector('#tema-da-capa')) atualizarPreviaDaPasta(form);
  form.querySelector('[role=status]').textContent = aviso;
}

async function abrirPreferencias(pasta = '') {
  if (dialogoPreferencias.open) return;
  fecharConsultaDoCalendario();
  const acesso = acessoAoVault;
  const form = document.createElement('form');
  form.id = 'ajustes';
  form.className = 'ajustes';
  form.dataset.pasta = pasta;
  form.innerHTML = '<p role="status">Carregando preferências…</p>';
  $('#titulo-preferencias').textContent = pasta ? 'Tema da capa' : 'Configurações';
  $('#contexto-preferencias').textContent = pasta || (exemplo ? 'Vault de exemplo' : nomeDoVault);
  $('#corpo-preferencias').replaceChildren(form);
  dialogoPreferencias.toggleAttribute('data-so-tema', Boolean(pasta));
  dialogoPreferencias.showModal();
  dialogoPreferencias.scrollTop = 0;
  try {
    if (gravacaoDasPreferencias) await gravacaoDasPreferencias;
    const mudou = await acesso?.preferencias?.conferir();
    const app = pasta ? null : await acesso?.fonte?.ler('.obsidian/app.json').catch(() => null);
    anexosDoObsidian = descricaoDaPastaDoObsidian(app?.texto);
    if (!form.isConnected || !dialogoPreferencias.open || acesso !== acessoAoVault) return;
    if (mudou) aplicarOrganizacao(organizacaoDoVault(acesso.preferencias.estado.chaves));
    preencherPreferencias(form, acesso?.preferencias?.estado.aviso);
    if (pasta) form.querySelector('#tema-da-capa').focus();
  } catch {
    form.querySelector('[role=status]').textContent = 'Não foi possível ler as preferências. Feche e tente novamente.';
  }
}

dialogoPreferencias.addEventListener('close', () => {
  if (dialogoPreferencias.open) return;
  const pasta = $('#ajustes')?.dataset.pasta;
  $('#corpo-preferencias').replaceChildren();
  if (document.activeElement === document.body && !document.querySelector('dialog[open]')) {
    const origem = pasta ? $('#principal [data-ajustar-capa="'+CSS.escape(pasta)+'"]') : $('#abrir-ajustes');
    (origem || $('#principal')).focus({preventScroll:true});
  }
});

function valoresDoFormulario(form) {
  const escolhas = escolhasNoFormulario.get(form) ?? indice.organizacao.capas;
  const valores = {aios_temas_das_capas:linhasDosTemas(escolhas)};
  if (form.dataset.pasta) return valores;
  for (const id of Object.keys(pastasDoMenu)) {
    const campo = form.elements[id];
    const caminho = caminhoDaPreferencia(campo.value);
    if (!caminho && (id !== 'projetos' || campo.value.trim())) {
      campo.setCustomValidity('Use um caminho relativo ao vault, como Trabalho/Leituras.');
      campo.reportValidity();
      return;
    }
    valores['aios_'+id] = caminho ?? '';
  }
  const anexos = form.elements.anexos;
  valores.aios_anexos = caminhoDaPreferencia(anexos.value) ?? '';
  if (!valores.aios_anexos && anexos.value.trim()) {
    anexos.setCustomValidity('Use um caminho relativo ao vault, como 3. Resources/Anexos.');
    anexos.reportValidity();
    return;
  }
  valores.aios_temas = temasDistintos(form.elements.temas.value.split(/\r?\n/));
  // Os lugares próprios, conferidos contra as pastas dos cinco (como estão no formulário) e entre si.
  const ocupados = [], teclas = [], linhas = [];
  for (const [id, nome] of [['entrada','Entrada'],['projetos','Projetos'],['areas','Areas'],['resources','Resources'],['archive','Archive']]) {
    const pasta = id === 'projetos' ? valores.aios_projetos || pastasDeProjetos({pastas:{projetos:''}}, pastasDoVault())[0] : valores['aios_'+id];
    if (pasta) ocupados.push({nome, pasta});
  }
  for (const linha of form.querySelectorAll('.lugar-proprio')) {
    const campo = nome => linha.querySelector('[name="lugar-'+nome+'"]');
    const lugar = {nome:campo('nome').value.trim(), pasta:campo('pasta').value, tecla:campo('tecla').value.trim(), icone:campo('icone').value,
      tags:tagsDoTexto(campo('tags').value), menu:campo('menu').checked};
    if (!lugar.nome && !lugar.pasta.trim()) continue;
    const problema = problemaDoLugar(lugar, {ocupados, teclas});
    if (problema) {
      const alvo = campo(problema.campo);
      alvo.setCustomValidity(problema.motivo);
      alvo.reportValidity();
      return;
    }
    ocupados.push({nome:lugar.nome, pasta:caminhoDoLugar(lugar.pasta)});
    if (lugar.menu && lugar.tecla) teclas.push(lugar.tecla.toLowerCase());
    linhas.push(linhaDoLugar(lugar));
  }
  valores.aios_lugares = linhas;
  return valores;
}

async function salvarPreferencias(form, valores) {
  const acesso = acessoAoVault;
  const status = form.querySelector('[role=status]');
  const grupo = form.querySelector('fieldset');
  grupo.disabled = true;
  try {
    if (acesso?.pasta) {
      acesso.escrita = await acesso.pasta.requestPermission({mode:'readwrite'}) === 'granted';
      if (!acesso.escrita) { status.textContent = 'Autorize a escrita na pasta e tente salvar novamente.'; return; }
      const resultado = await acesso.preferencias.gravarVarias(valores);
      if (acesso !== acessoAoVault) return;
      if (resultado.tipo === 'conflito') {
        aplicarOrganizacao(organizacaoDoVault(acesso.preferencias.estado.chaves));
        if (form.isConnected) preencherPreferencias(form, resultado.mensagem);
        return;
      }
      if (resultado.tipo !== 'gravada') { status.textContent = resultado.motivo; return; }
    }
    if (form.dataset.pasta) {
      indice = {...indice, organizacao:{...indice.organizacao, capas:temasDasPastas(valores.aios_temas_das_capas)}};
      mostrarCapasDasPastas($('#principal'));
      if (form.isConnected && dialogoPreferencias.open) dialogoPreferencias.close();
    } else {
      aplicarOrganizacao(organizacaoDoVault(valores));
      status.textContent = acesso?.pasta ? 'Configurações salvas no vault.' : 'Configurações aplicadas nesta sessão.';
    }
  } catch {
    status.textContent = 'Não foi possível salvar. Confira o acesso à pasta e tente novamente.';
  } finally {
    grupo.disabled = false;
    atualizarOrigem();
  }
}

dialogoPreferencias.addEventListener('click', evento => {
  if (evento.target.closest('[data-trocar-vault]')) {
    // O clique ainda vale como gesto do usuário, e o seletor de pastas do navegador pode abrir.
    dialogoPreferencias.close();
    $('#abrir-vault').click();
    return;
  }
  if (evento.target.closest('[data-novo-lugar]')) {
    const lista = $('#lista-de-lugares');
    lista.insertAdjacentHTML('beforeend', linhaDoLugarNoForm());
    lista.lastElementChild.querySelector('[name="lugar-pasta"]').focus();
    return;
  }
  const remover = evento.target.closest('[data-remover-lugar]');
  if (remover) {
    const linha = remover.closest('.lugar-proprio');
    (linha.nextElementSibling ?? linha.previousElementSibling)?.querySelector('input')?.focus() ?? $('[data-novo-lugar]')?.focus();
    linha.remove();
  }
});
// A pasta escolhida sugere o nome e a tag; sem o menu, a tecla do dock não vale.
dialogoPreferencias.addEventListener('change', evento => {
  const linha = evento.target.closest('.lugar-proprio');
  if (!linha) return;
  const campo = nome => linha.querySelector('[name="lugar-'+nome+'"]');
  if (evento.target.name === 'lugar-menu') campo('tecla').disabled = !evento.target.checked;
  if (evento.target.name === 'lugar-icone') linha.querySelector('.icone-do-lugar').innerHTML = icone(evento.target.value);
  if (evento.target.name === 'lugar-pasta') {
    const pasta = caminhoDoLugar(evento.target.value);
    const sugerido = pasta ? ultimaParte(pasta) : '';
    if (pasta && !campo('nome').value.trim()) campo('nome').value = sugerido.charAt(0).toUpperCase() + sugerido.slice(1);
    if (pasta && !campo('tags').value.trim()) campo('tags').value = '#'+tagDoNome(campo('nome').value || ultimaParte(pasta));
  }
});
dialogoPreferencias.addEventListener('input', evento => {
  if (evento.target.matches('input')) evento.target.setCustomValidity('');
});
dialogoPreferencias.addEventListener('submit', async evento => {
  evento.preventDefault();
  if (gravacaoDasPreferencias) return;
  const form = evento.target;
  const valores = valoresDoFormulario(form);
  if (!valores) return;
  gravacaoDasPreferencias = salvarPreferencias(form, valores);
  try { await gravacaoDasPreferencias; }
  finally { gravacaoDasPreferencias = null; }
});
