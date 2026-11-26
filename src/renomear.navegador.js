// Renomear e excluir. Valem para o que o M (Mover) também alcança: a nota aberta na folha, o projeto aberto e a
// subpasta aberta de um lugar. F2 renomeia e Delete exclui; os mesmos botões ficam ao lado do Mover.
// Renomear troca os links que apontavam para o nome antigo; no projeto, a nota principal muda de nome junto com
// a pasta. Excluir leva para a lixeira do vault (.trash, a mesma do Obsidian), que o EON não lê. Os dois se
// desfazem como o Mover: Ctrl+Z ou o botão do recado, enquanto ele está na tela.
const LIXEIRA_DO_VAULT = '.trash';
let pedidoDeMudanca = null;

function botoesDeRenomearEExcluir(alvoDaNota = true) {
  if (!podeMoverNoKanban()) return '';
  const dono = alvoDaNota ? 'a nota' : 'a pasta';
  return '<button type="button" class="mover-nota" data-renomear-alvo title="Renomear '+dono+' (F2)">'+icone('renomear')+'<span>Renomear</span><kbd aria-hidden="true">F2</kbd></button>'+
    '<button type="button" class="mover-nota excluir-alvo" data-excluir-alvo title="Excluir '+dono+' (Delete)">'+icone('lixeira')+'<span>Excluir</span><kbd aria-hidden="true">Del</kbd></button>';
}

// O alvo da tela (ou a pasta da capa), com o que cada tipo precisa: o projeto leva junto a nota principal.
function alvoParaRenomearOuExcluir(pastaDaCapa = null) {
  const alvo = pastaDaCapa ? {tipo:'pasta', caminho:pastaDaCapa, nome:ultimaParte(pastaDaCapa)} : alvoDaTela();
  if (!alvo) return null;
  const projeto = alvo.tipo === 'pasta' ? indice.projetos.find(p => mesmoCaminho(p.pasta, alvo.caminho)) : null;
  return {...alvo, projeto:projeto ?? null, principal:projeto && !projeto.semNota ? projeto.caminho : null};
}

function caixaDeMudanca() {
  let dialogo = document.getElementById('renomear-ou-excluir');
  if (dialogo) return dialogo;
  dialogo = document.createElement('dialog');
  dialogo.id = 'renomear-ou-excluir';
  dialogo.setAttribute('aria-labelledby', 'titulo-mudanca');
  dialogo.innerHTML = '<header><h2 id="titulo-mudanca"></h2><button type="button" class="fechar-dialogo" aria-label="Fechar" data-fechar>×</button></header>'+
    '<form method="dialog" class="corpo-mudanca"><p id="texto-mudanca"></p>'+
    '<label id="campo-novo-nome" class="nome-do-trecho"><span>Nome novo</span><input id="novo-nome" autocomplete="off"></label>'+
    '<p id="estado-mudanca" role="status"></p>'+
    '<div class="acoes-da-mudanca"><button type="button" class="neutro" data-fechar>Cancelar <kbd>Esc</kbd></button>'+
    '<button type="submit" id="confirmar-mudanca"></button></div></form>';
  document.body.append(dialogo);
  dialogo.addEventListener('click', evento => { if (evento.target.closest('[data-fechar]')) dialogo.close(); });
  dialogo.querySelector('form').addEventListener('submit', evento => { evento.preventDefault(); confirmarMudanca(); });
  dialogo.addEventListener('close', () => { if (!pedidoDeMudanca?.gravando) pedidoDeMudanca = null; });
  return dialogo;
}

function abrirRenomear(alvo = alvoParaRenomearOuExcluir()) {
  if (!alvo || !podeMoverNoKanban()) return;
  const dialogo = caixaDeMudanca();
  pedidoDeMudanca = {acao:'renomear', alvo};
  const nomeAtual = alvo.tipo === 'pasta' ? ultimaParte(alvo.caminho) : semExtensaoMd(ultimaParte(alvo.caminho));
  dialogo.querySelector('#titulo-mudanca').textContent = alvo.projeto ? 'Renomear o projeto' : alvo.tipo === 'pasta' ? 'Renomear a pasta' : 'Renomear a nota';
  dialogo.querySelector('#texto-mudanca').textContent = alvo.projeto ? 'A pasta e a nota principal ganham o nome novo. Os links para elas são atualizados.' :
    alvo.tipo === 'pasta' ? 'Os links para as notas de dentro são atualizados.' : 'Os links para esta nota são atualizados.';
  dialogo.querySelector('#campo-novo-nome').hidden = false;
  dialogo.querySelector('#estado-mudanca').textContent = '';
  const confirmar = dialogo.querySelector('#confirmar-mudanca');
  confirmar.className = 'neutro';
  confirmar.innerHTML = 'Renomear <kbd>Enter</kbd>';
  const campo = dialogo.querySelector('#novo-nome');
  campo.value = nomeAtual;
  dialogo.showModal();
  campo.focus();
  campo.select();
}

function abrirExcluir(alvo = alvoParaRenomearOuExcluir()) {
  if (!alvo || !podeMoverNoKanban()) return;
  const dialogo = caixaDeMudanca();
  pedidoDeMudanca = {acao:'excluir', alvo};
  const nome = alvo.projeto?.titulo ?? alvo.nome;
  const notas = alvo.tipo === 'pasta' ? indice.notas.filter(n => Dominio.dentroDaPasta(n.caminho, alvo.caminho)).length : 0;
  dialogo.querySelector('#titulo-mudanca').textContent = alvo.projeto ? 'Excluir o projeto' : alvo.tipo === 'pasta' ? 'Excluir a pasta' : 'Excluir a nota';
  dialogo.querySelector('#texto-mudanca').textContent = '“'+nome+'”'+(alvo.tipo === 'pasta' ? ', com '+quantidade(notas, 'nota', 'notas')+' dentro,' : '')+
    ' vai para a lixeira do vault (.trash), a mesma do Obsidian. Dá para desfazer logo depois, ou recuperar pela lixeira.';
  dialogo.querySelector('#campo-novo-nome').hidden = true;
  dialogo.querySelector('#estado-mudanca').textContent = '';
  const confirmar = dialogo.querySelector('#confirmar-mudanca');
  confirmar.className = 'neutro perigo';
  confirmar.innerHTML = 'Excluir <kbd>Enter</kbd>';
  dialogo.showModal();
  confirmar.focus();
}

async function pastaExisteNoDisco(caminho) {
  const acesso = acessoAoVault;
  if (!acesso?.pasta) return false;
  try {
    let pasta = acesso.pasta;
    for (const parte of caminho.split('/')) pasta = await pasta.getDirectoryHandle(parte);
    return true;
  } catch { return false; }
}

// Leva a nota ou a pasta para a lixeira, com um nome livre lá dentro. Devolve o registro para desfazer.
async function excluirNoVault(fonte, acesso, alvo) {
  const conteudo = alvo.tipo === 'pasta' ? await conteudoNoDisco(alvo.caminho) : {arquivos:[], subpastas:[]};
  if (alvo.tipo === 'pasta' && !conteudo.arquivos.length && !conteudo.subpastas.length) {
    if (!await fonte.removerPastaVazia(alvo.caminho)) throw new Error('Não foi possível apagar a pasta vazia.');
    return {registro:null};
  }
  const base = alvo.tipo === 'pasta' ? ultimaParte(alvo.caminho) : semExtensaoMd(ultimaParte(alvo.caminho));
  const extensao = alvo.tipo === 'pasta' ? '' : extensaoDoNome(ultimaParte(alvo.caminho));
  let nome = base;
  for (let n = 2; alvo.tipo === 'pasta' ? await pastaExisteNoDisco(juntarCaminho(LIXEIRA_DO_VAULT, nome)) : await fonte.consultar(juntarCaminho(LIXEIRA_DO_VAULT, nome + extensao)); n++) nome = base + ' ' + n;
  const protegidas = [...Object.values(indice.lugares), indice.configuracaoDaDiaria?.pasta].filter(Boolean);
  const plano = planoDeMover({alvo, destino:LIXEIRA_DO_VAULT, arquivos:conteudo.arquivos, subpastas:conteudo.subpastas, ocupado:() => false, nome, protegidas});
  if (plano.erro) throw new Error(plano.erro);
  const registro = await naVezDaMudanca(acesso, () => gravarMudanca(fonte, plano, {criarPasta:criarPastaNoDisco}));
  return {registro};
}

async function confirmarMudanca() {
  const pedido = pedidoDeMudanca;
  if (!pedido || pedido.gravando || movendo) return;
  const dialogo = caixaDeMudanca();
  const estado = dialogo.querySelector('#estado-mudanca');
  const {alvo, acao} = pedido;
  const acesso = acessoAoVault;
  let novoNome = '';
  if (acao === 'renomear') {
    novoNome = dialogo.querySelector('#novo-nome').value.normalize('NFC').trim();
    const atual = alvo.tipo === 'pasta' ? ultimaParte(alvo.caminho) : semExtensaoMd(ultimaParte(alvo.caminho));
    if (novoNome === atual) { dialogo.close(); return; }
    const problema = problemaNoNome(novoNome);
    if (problema) { estado.textContent = problema; return; }
  }
  pedido.gravando = true;
  movendo = true;
  dialogo.inert = true;
  estado.textContent = acao === 'renomear' ? 'Renomeando…' : 'Levando para a lixeira…';
  try {
    if (acesso && !await permitirMoverCartoes(acesso)) throw new Error('Autorize a edição da pasta.');
    if (acesso !== acessoAoVault) return;
    const fonte = acesso ? acesso.fonte : fonteDoExemplo;
    if (acao === 'renomear') {
      const feito = await moverNoVault(fonte, acesso, alvo, pastaDoCaminho(alvo.caminho), novoNome, null, {principalDaPasta:alvo.principal, renomear:true});
      if (!feito) return;
      movendo = false; dialogo.inert = false; pedidoDeMudanca = null; dialogo.close();
      await feito.depois?.();
      return;
    }
    const {registro} = await excluirNoVault(fonte, acesso, alvo);
    if (acesso !== acessoAoVault) return;
    const sairam = registro ? registro.movimentos.map(m => m.de) : [];
    await aplicarMudancaNoIndice(fonte, {sairam, entraram:[], pastasSairam:[...(alvo.tipo === 'pasta' ? [alvo.caminho] : []), ...(registro?.pastasRemovidas ?? [])], pastasEntraram:[]});
    if (registro) ultimaMudanca = {registro, fonte, acesso, quando:Date.now()};
    movendo = false; dialogo.inert = false; pedidoDeMudanca = null; dialogo.close();
    // A tela sai do que foi excluído: a folha fecha; a página do projeto ou da pasta volta para a de cima.
    if (folha.aberta && sairam.some(c => mesmoCaminho(c, folha.caminho))) await fecharFolhaEsperandoOHistorico();
    if (alvo.tipo === 'pasta') {
      if (projetoAtual && dentroOuIgual(projetoAtual.pasta, alvo.caminho)) projetoAtual = null;
      if (pastaAberta && dentroOuIgual(pastaAberta, alvo.caminho)) pastaAberta = pastaDoCaminho(alvo.caminho);
    }
    if (projetoAtual) projetoAtual = indice.projetos.find(p => p.caminho === projetoAtual.caminho) ?? null;
    desenhar();
    const nome = alvo.projeto ? 'O projeto “'+alvo.projeto.titulo+'”' : alvo.tipo === 'pasta' ? 'A pasta “'+alvo.nome+'”' : '“'+alvo.nome+'”';
    mostrarRecado(nome+(registro ? ' foi para a lixeira do vault.' : ' estava vazia e foi apagada.'), false, registro ? {rotulo:'Desfazer', executar:desfazerUltimaMudanca} : undefined);
  } catch (erro) {
    if (acesso === acessoAoVault) estado.textContent = erro instanceof DOMException ? 'Falha ao acessar a pasta. Confira a permissão do vault e tente novamente.' : erro.message;
  } finally {
    movendo = false;
    dialogo.inert = false;
    if (pedidoDeMudanca === pedido) pedido.gravando = false;
  }
}

document.addEventListener('click', evento => {
  if (!indice) return;
  const botao = evento.target.closest('[data-renomear-alvo],[data-excluir-alvo]');
  if (!botao) return;
  const alvo = alvoParaRenomearOuExcluir(botao.dataset.alvoPasta || null);
  if (botao.hasAttribute('data-renomear-alvo')) abrirRenomear(alvo); else abrirExcluir(alvo);
});

document.addEventListener('keydown', evento => {
  if (!indice || evento.defaultPrevented || evento.isComposing || evento.repeat) return;
  if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
  if (evento.key !== 'F2' && evento.key !== 'Delete') return;
  const emCampo = evento.target.isContentEditable || evento.target.closest?.('input,textarea,select,[role="textbox"]');
  if (emCampo || document.querySelector('dialog[open], :popover-open')) return;
  const alvo = alvoParaRenomearOuExcluir();
  if (!alvo) return;
  evento.preventDefault();
  if (evento.key === 'F2') abrirRenomear(alvo); else abrirExcluir(alvo);
});
