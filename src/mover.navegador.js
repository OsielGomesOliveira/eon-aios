// A caixa "Mover para": leva a nota aberta, a pasta da página ou um trecho do modo Escrever para outro lugar.
// As teclas 0 a 4 escolhem o lugar do PARA; digitar acha qualquer pasta; ↑↓ escolhem, → entra, ← volta, Enter
// move e Shift+Enter cria uma pasta nova. Também dá para arrastar a nota ou o cartão da pasta até o dock.
// Depois da mudança, o recado oferece Desfazer (ou Ctrl+Z enquanto ele está na tela).
let mudanca = null;
let ultimaMudanca = null;
let arrastoDoMover = null;
let movendo = false;
const TEMPO_PARA_DESFAZER = 9000;

function trocarTagsLigado() {
  try { return localStorage.getItem('eon-aios.mover.tags') !== 'nao'; } catch { return true; }
}
function guardarTrocarTags(ligado) {
  try { localStorage.setItem('eon-aios.mover.tags', ligado ? 'sim' : 'nao'); } catch {}
}

const pastaVisivel = caminho => caminho && !caminho.split('/').some(parte => parte.startsWith('.'));
function pastasDoVault() {
  return todasAsPastas(indice.notas, [...(indice.pastas ?? []), ...(acessoAoVault?.pastas ?? [])]).filter(pastaVisivel)
    .sort((a, b) => a.localeCompare(b, 'pt-BR', {numeric:true}));
}

// "Projetos › Reforma da Casa": o lugar pelo nome e o resto pelas pastas.
function caminhoBonito(pasta) {
  if (!pasta) return 'raiz do vault';
  const lugar = indice.lugarDe(pasta);
  if (!lugar) return pasta.split('/').join(' › ');
  const resto = pasta.slice(indice.lugares[lugar.id].length + 1);
  return [lugar.nome, ...(resto ? resto.split('/') : [])].join(' › ');
}

function botaoDeMoverNota() {
  if (!podeMoverNoKanban()) return '';
  return '<button type="button" class="mover-nota" data-mover-nota title="Mover a nota (M)">'+icone('mover')+'<span>Mover</span><kbd aria-hidden="true">M</kbd></button>';
}

function caixaDoMover() {
  let dialogo = document.getElementById('mover');
  if (dialogo) return dialogo;
  dialogo = document.createElement('dialog');
  dialogo.id = 'mover';
  dialogo.setAttribute('aria-labelledby', 'titulo-mover');
  const tecla = texto => '<kbd>'+texto+'</kbd>';
  dialogo.innerHTML = '<header><div><h2 id="titulo-mover"></h2><p id="origem-mover"></p></div>'+
    '<button type="button" class="fechar-dialogo" aria-label="Fechar" data-fechar>×</button></header>'+
    '<div class="corpo-mover"><div id="lugares-mover" class="lugares-mover" role="group" aria-label="Lugares"></div>'+
    '<label id="campo-nome-trecho" class="nome-do-trecho" hidden><span>Nome da nota nova</span><input id="nome-trecho" autocomplete="off"></label>'+
    '<label class="caixa-busca"><span class="lupa" aria-hidden="true">'+icone('lupa')+'</span>'+
    '<input id="consulta-mover" type="search" autocomplete="off" aria-label="Achar uma pasta" aria-controls="destinos-mover"></label>'+
    '<nav id="caminho-mover" class="caminho-mover" aria-label="Pasta escolhida"></nav>'+
    '<div id="destinos-mover" class="destinos-mover" role="listbox" aria-label="Destinos"></div>'+
    '<label class="trocar-tags"><input type="checkbox" id="tags-mover"><span>Trocar a tag do lugar</span><small id="tags-mover-detalhe"></small></label>'+
    '<p id="estado-mover" role="status"></p></div>'+
    '<footer class="teclas-mover"><span>'+tecla('0')+'–<kbd id="ultima-tecla-mover">4</kbd> lugar</span><span>'+tecla('↑')+tecla('↓')+' escolher</span>'+
    '<span>'+tecla('→')+tecla('←')+' entrar e voltar</span><span>'+tecla('Enter')+' mover</span><span>'+tecla('Shift')+'+'+tecla('Enter')+' nova pasta</span>'+
    '<span>'+tecla('Esc')+' cancelar</span></footer>';
  document.body.append(dialogo);
  const consulta = dialogo.querySelector('#consulta-mover');
  consulta.addEventListener('input', () => { if (!mudanca) return; mudanca.consulta = consulta.value; mudanca.sel = 0; desenharMover(); });
  dialogo.querySelector('#nome-trecho').addEventListener('input', evento => {
    if (mudanca?.alvo.tipo !== 'trecho') return;
    mudanca.alvo.nome = evento.target.value.trim();
    desenharMover();
  });
  dialogo.querySelector('#tags-mover').addEventListener('change', evento => { guardarTrocarTags(evento.target.checked); desenharMover(); });
  dialogo.addEventListener('keydown', teclaNoMover);
  dialogo.addEventListener('click', cliqueNoMover);
  dialogo.addEventListener('close', () => { if (!movendo) mudanca = null; });
  return dialogo;
}

// Abre a caixa para mover `alvo` ({tipo:'nota'|'pasta'|'trecho', caminho, nome}); `lugar` já escolhe um lugar.
function abrirMover(alvo, {lugar = null} = {}) {
  if (!indice || movendo) return;
  if (!podeMoverNoKanban()) { mostrarRecado('Pasta aberta somente para leitura. Para mover, abra o vault com permissão de escrita.', true); return; }
  if (alvo.tipo === 'pasta' && Object.values(indice.lugares).some(raiz => raiz && dentroOuIgual(raiz, alvo.caminho))) {
    mostrarRecado('As pastas dos lugares (Entrada, Projetos, Areas, Resources e Archive) não se movem por aqui.', true);
    return;
  }
  const dialogo = caixaDoMover();
  mudanca = {alvo, lugar:null, pasta:null, consulta:'', sel:0, linhas:[]};
  const titulo = alvo.tipo === 'trecho' ? 'Levar o trecho para uma nota nova' : alvo.tipo === 'pasta' ? 'Mover a pasta “'+alvo.nome+'”' : 'Mover “'+alvo.nome+'”';
  dialogo.querySelector('#titulo-mover').textContent = titulo;
  dialogo.querySelector('#origem-mover').textContent = alvo.tipo === 'trecho' ? 'da nota “'+(indice.porCaminho.get(alvo.caminho)?.titulo ?? ultimaParte(alvo.caminho))+'”' :
    'de '+caminhoBonito(pastaDoCaminho(alvo.caminho));
  const campoNome = dialogo.querySelector('#campo-nome-trecho');
  campoNome.hidden = alvo.tipo !== 'trecho';
  if (alvo.tipo === 'trecho') campoNome.querySelector('input').value = alvo.nome;
  const consulta = dialogo.querySelector('#consulta-mover');
  consulta.value = '';
  consulta.placeholder = 'Digite para achar uma pasta';
  dialogo.querySelector('#tags-mover').checked = trocarTagsLigado();
  dialogo.querySelector('#estado-mover').textContent = '';
  dialogo.querySelector('#ultima-tecla-mover').textContent = indice.listaDeLugares.map(l => l.tecla).filter(Boolean).at(-1) ?? '4';
  if (lugar) escolherLugar(lugar, false);
  desenharMover();
  if (!dialogo.open) dialogo.showModal();
  (alvo.tipo === 'trecho' ? campoNome.querySelector('input') : consulta).focus();
  if (alvo.tipo === 'trecho') campoNome.querySelector('input').select();
}

function escolherLugar(id, redesenhar = true) {
  const raiz = indice.lugares[id];
  if (!raiz) { avisarNoMover('Não há uma pasta de '+lugarPeloId(id, indice.listaDeLugares)?.nome+' neste vault.'); return; }
  Object.assign(mudanca, {lugar:id, pasta:raiz, consulta:'', sel:0});
  const consulta = document.getElementById('consulta-mover');
  consulta.value = '';
  if (redesenhar) { desenharMover(); consulta.focus(); }
}

function entrarNaPasta(caminho) {
  Object.assign(mudanca, {lugar:indice.lugarDe(caminho)?.id ?? null, pasta:caminho, consulta:'', sel:0});
  document.getElementById('consulta-mover').value = '';
  desenharMover();
}

function voltarNoMover() {
  const {pasta, lugar} = mudanca;
  if (!pasta) return;
  const raiz = lugar ? indice.lugares[lugar] : null;
  if (raiz && mesmoCaminho(pasta, raiz)) Object.assign(mudanca, {lugar:null, pasta:null});
  else mudanca.pasta = pastaDoCaminho(pasta) || null;
  mudanca.sel = 0;
  desenharMover();
}

// A pasta onde a nota (ou a pasta) está agora: mover para ela não muda nada.
function pastaDeOrigem(alvo) {
  return alvo.tipo === 'trecho' ? null : pastaDoCaminho(alvo.caminho);
}

function linhasDoMover() {
  const {alvo, pasta, consulta} = mudanca;
  const pastas = pastasDoVault();
  const proibida = caminho => alvo.tipo === 'pasta' && dentroOuIgual(caminho, alvo.caminho);
  const origem = pastaDeOrigem(alvo);
  const jaEsta = caminho => origem !== null && mesmoCaminho(caminho, origem);
  const notasEm = new Map();
  for (const nota of indice.notas) {
    for (let p = pastaDoCaminho(nota.caminho); p; p = pastaDoCaminho(p)) notasEm.set(Dominio.paraComparar(p), (notasEm.get(Dominio.paraComparar(p)) ?? 0) + 1);
  }
  const detalheDa = caminho => quantidade(notasEm.get(Dominio.paraComparar(caminho)) ?? 0, 'nota', 'notas');
  const raizDeProjetos = indice.lugares.projetos;
  const novaLinha = (pai, nome) => {
    const projeto = alvo.tipo !== 'pasta' && raizDeProjetos && mesmoCaminho(pai, raizDeProjetos);
    return {tipo:'nova', pai, nome, projeto, rotulo:(projeto ? 'Novo projeto “' : 'Nova pasta “')+nome+'”',
      detalhe:projeto ? (alvo.tipo === 'trecho' ? 'cria a pasta com a nota nova dentro' : 'cria a pasta; a nota vira a principal') : 'em '+caminhoBonito(pai)};
  };
  const texto = consulta.trim();
  if (texto) {
    const procurado = semAcento(texto);
    const achadas = pastas.filter(p => (!pasta || Dominio.dentroDaPasta(p, pasta)) && !proibida(p) && semAcento(p).includes(procurado))
      .map(p => ({p, ordem:semAcento(ultimaParte(p)).startsWith(procurado) ? 0 : semAcento(ultimaParte(p)).includes(procurado) ? 1 : 2}))
      .sort((a, b) => a.ordem - b.ordem || a.p.length - b.p.length).slice(0, 30);
    const linhas = achadas.map(({p}) => ({tipo:'pasta', caminho:p, rotulo:ultimaParte(p), detalhe:caminhoBonito(pastaDoCaminho(p)) + ' · ' + detalheDa(p), parado:jaEsta(p)}));
    // A pasta achada vem primeiro (Enter vai para ela); criar a pasta nova fica no fim, ou no Shift+Enter.
    return pasta && !problemaNoNome(texto) ? [...linhas, novaLinha(pasta, texto)] : linhas;
  }
  if (!pasta) {
    return indice.listaDeLugares.map(lugar => ({tipo:'lugar', id:lugar.id, caminho:indice.lugares[lugar.id], rotulo:lugar.nome,
      detalhe:indice.lugares[lugar.id] ?? 'sem pasta neste vault', parado:!indice.lugares[lugar.id], tecla:lugar.tecla}));
  }
  const linhas = [];
  if (alvo.tipo !== 'pasta' && raizDeProjetos && mesmoCaminho(pasta, raizDeProjetos)) linhas.push(novaLinha(pasta, alvo.nome));
  linhas.push({tipo:'aqui', caminho:pasta, rotulo:jaEsta(pasta) ? 'Já está aqui' : 'Mover para cá', detalhe:caminhoBonito(pasta), parado:jaEsta(pasta)});
  const nivel = pasta.split('/').length + 1;
  for (const p of pastas) {
    if (p.split('/').length !== nivel || !Dominio.dentroDaPasta(p, pasta) || proibida(p)) continue;
    linhas.push({tipo:'pasta', caminho:p, rotulo:ultimaParte(p), detalhe:detalheDa(p), parado:jaEsta(p)});
  }
  return linhas;
}

function desenharMover() {
  if (!mudanca) return;
  const dialogo = caixaDoMover();
  const {alvo, lugar, pasta} = mudanca;
  dialogo.querySelector('#lugares-mover').innerHTML = indice.listaDeLugares.map(l => '<button type="button" data-lugar-mover="'+escapar(l.id)+'" aria-pressed="'+(lugar === l.id)+'"'+
    (indice.lugares[l.id] ? '' : ' disabled title="Sem pasta neste vault"')+'><kbd>'+(l.tecla || '·')+'</kbd>'+icone(l.icone ?? l.id)+'<span>'+escapar(l.nome)+'</span></button>').join('');
  const partes = [];
  if (pasta) {
    const raiz = lugar ? indice.lugares[lugar] : '';
    partes.push('<button type="button" data-ir-pasta="">Lugares</button>');
    let acumulado = raiz;
    partes.push('<button type="button" data-ir-pasta="'+escapar(raiz)+'">'+escapar(lugar ? lugarPeloId(lugar, indice.listaDeLugares)?.nome ?? raiz : raiz)+'</button>');
    for (const parte of (raiz ? pasta.slice(raiz.length + 1) : pasta).split('/').filter(Boolean)) {
      acumulado = acumulado ? acumulado + '/' + parte : parte;
      partes.push('<button type="button" data-ir-pasta="'+escapar(acumulado)+'">'+escapar(parte)+'</button>');
    }
  }
  dialogo.querySelector('#caminho-mover').innerHTML = partes.join('<span aria-hidden="true">›</span>');
  const linhas = mudanca.linhas = linhasDoMover();
  if (mudanca.sel >= linhas.length || linhas[mudanca.sel]?.parado) mudanca.sel = Math.max(0, linhas.findIndex(l => !l.parado));
  dialogo.querySelector('#destinos-mover').innerHTML = linhas.map((linha, i) => {
    const icon = linha.tipo === 'nova' ? icone('mais') : linha.tipo === 'aqui' ? icone('mover') : linha.tipo === 'lugar' ? icone(linha.id) : icone('projetos');
    const seta = linha.tipo === 'pasta' || linha.tipo === 'lugar' ? '<span class="entrar" aria-hidden="true">'+(linha.tecla ? '<kbd>'+linha.tecla+'</kbd>' : '→')+'</span>' : '';
    return '<button type="button" role="option" class="destino-mover" id="destino-mover-'+i+'" data-destino="'+i+'" aria-selected="'+(i === mudanca.sel)+'"'+
      (linha.parado ? ' aria-disabled="true"' : '')+'>'+icon+'<span><strong>'+escapar(linha.rotulo)+'</strong><small>'+escapar(linha.detalhe)+'</small></span>'+seta+'</button>';
  }).join('') || '<p class="vazio">Nenhuma pasta com esse nome'+(pasta ? ' aqui. Shift+Enter cria uma nova.' : '. Escolha um lugar pelo número para criar uma nova.')+'</p>';
  dialogo.querySelector('#consulta-mover').setAttribute('aria-activedescendant', linhas.length ? 'destino-mover-'+mudanca.sel : '');
  dialogo.querySelector('#destino-mover-'+mudanca.sel)?.scrollIntoView({block:'nearest'});
  // A tag do lugar: a de origem sai, a do destino entra.
  const destino = linhas[mudanca.sel]?.tipo === 'pasta' ? linhas[mudanca.sel].caminho : pasta;
  const novo = destino ? indice.lugarDe(destino) : null;
  const velho = alvo.tipo === 'trecho' ? null : indice.lugarDe(alvo.caminho);
  const tags = document.getElementById('tags-mover');
  const muda = destino !== null && (alvo.tipo === 'trecho' ? Boolean(novo) : novo?.id !== velho?.id);
  dialogo.querySelector('#tags-mover-detalhe').textContent = !muda ? '' :
    [velho ? velho.tags.map(t => '#'+t).join(' ') : '', novo ? novo.tags.map(t => '#'+t).join(' ') : 'sem tag de lugar'].filter(Boolean).join(' → ');
  tags.closest('label').classList.toggle('sem-efeito', !muda);
}

function avisarNoMover(texto) {
  const estado = document.getElementById('estado-mover');
  if (estado) estado.textContent = texto;
}

function teclaNoMover(evento) {
  if (!mudanca || evento.isComposing || movendo) return;
  const alvo = evento.target;
  const naConsulta = alvo.id === 'consulta-mover', noNome = alvo.id === 'nome-trecho';
  if (!naConsulta && !noNome) return;
  const {linhas} = mudanca;
  const pelaTecla = naConsulta && !mudanca.consulta && !evento.ctrlKey && !evento.metaKey && !evento.altKey &&
    /^[0-9]$/.test(evento.key) && indice.listaDeLugares.find(l => l.tecla === evento.key);
  if (pelaTecla) {
    evento.preventDefault();
    escolherLugar(pelaTecla.id);
    return;
  }
  if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
    evento.preventDefault();
    const passo = evento.key === 'ArrowDown' ? 1 : -1;
    for (let i = mudanca.sel + passo; i >= 0 && i < linhas.length; i += passo) {
      if (!linhas[i].parado) { mudanca.sel = i; break; }
    }
    desenharMover();
    return;
  }
  const noFim = alvo.selectionStart === alvo.value.length && alvo.selectionEnd === alvo.value.length;
  if (naConsulta && evento.key === 'ArrowRight' && (!mudanca.consulta || noFim)) {
    const linha = linhas[mudanca.sel];
    if (linha?.tipo === 'pasta') { evento.preventDefault(); entrarNaPasta(linha.caminho); }
    else if (linha?.tipo === 'lugar' && !linha.parado) { evento.preventDefault(); escolherLugar(linha.id); }
    return;
  }
  if (naConsulta && evento.key === 'ArrowLeft' && !mudanca.consulta) {
    evento.preventDefault();
    voltarNoMover();
    return;
  }
  if (evento.key === 'Enter') {
    evento.preventDefault();
    if (evento.shiftKey) {
      if (!mudanca.pasta) { avisarNoMover('Escolha um lugar pelo número para criar a pasta nova.'); return; }
      const nome = mudanca.consulta.trim() || mudanca.alvo.nome;
      acionarLinha({tipo:'nova', pai:mudanca.pasta, nome, projeto:mudanca.alvo.tipo !== 'pasta' && mesmoCaminho(mudanca.pasta, indice.lugares.projetos ?? '')});
      return;
    }
    const linha = linhas[mudanca.sel];
    if (linha && !linha.parado) acionarLinha(linha);
  }
}

function cliqueNoMover(evento) {
  const botao = evento.target.closest('button');
  if (!botao || !mudanca || movendo) return;
  if (botao.dataset.lugarMover) { escolherLugar(botao.dataset.lugarMover); return; }
  if (botao.dataset.irPasta !== undefined) {
    if (!botao.dataset.irPasta) Object.assign(mudanca, {lugar:null, pasta:null, sel:0});
    else entrarNaPasta(botao.dataset.irPasta);
    desenharMover();
    document.getElementById('consulta-mover').focus();
    return;
  }
  if (botao.dataset.destino === undefined) return;
  const linha = mudanca.linhas[Number(botao.dataset.destino)];
  if (!linha || linha.parado) return;
  // O clique numa pasta entra nela; mover é a linha "Mover para cá" (ou Enter no teclado).
  if (linha.tipo === 'pasta') entrarNaPasta(linha.caminho);
  else if (linha.tipo === 'lugar') escolherLugar(linha.id);
  else acionarLinha(linha);
  document.getElementById('consulta-mover')?.focus();
}

function acionarLinha(linha) {
  if (linha.tipo === 'lugar') { escolherLugar(linha.id); return; }
  if (linha.tipo === 'nova') {
    const problema = problemaNoNome(linha.nome.trim());
    if (problema) { avisarNoMover(problema); return; }
    if (pastasDoVault().some(p => mesmoCaminho(p, juntarCaminho(linha.pai, linha.nome.trim())))) {
      avisarNoMover('Já existe a pasta “'+linha.nome.trim()+'” aqui. Escolha-a na lista para mover para dentro dela.');
      return;
    }
    executarMover(linha.pai, {novaPasta:linha.nome.trim(), principal:linha.projeto});
    return;
  }
  executarMover(linha.caminho);
}

// O conteúdo da pasta no disco (todos os arquivos, não só as notas, e as subpastas, mesmo vazias).
async function conteudoNoDisco(caminho) {
  const acesso = acessoAoVault;
  if (!acesso?.pasta) {
    const listados = await fonteDoExemplo.listar({pularPasta:p => !(dentroOuIgual(caminho, p) || Dominio.dentroDaPasta(p, caminho))});
    const arquivos = listados.map(a => a.caminho).filter(c => Dominio.dentroDaPasta(c, caminho));
    const subpastas = todasAsPastas([], [...(indice.pastas ?? []), ...arquivos.map(pastaDoCaminho)]).filter(p => Dominio.dentroDaPasta(p, caminho));
    return {arquivos, subpastas};
  }
  let pasta = acesso.pasta;
  for (const parte of caminho.split('/')) pasta = await pasta.getDirectoryHandle(parte);
  const arquivos = [], subpastas = [];
  async function percorrer(atual, prefixo) {
    for await (const [nome, item] of atual.entries()) {
      const dentro = prefixo + '/' + nome;
      if (item.kind === 'file') arquivos.push(dentro);
      else { subpastas.push(dentro); await percorrer(item, dentro); }
    }
  }
  await percorrer(pasta, caminho);
  return {arquivos, subpastas};
}

async function criarPastaNoDisco(caminho) {
  const acesso = acessoAoVault;
  if (!acesso?.pasta || !caminho) return;
  let pasta = acesso.pasta;
  for (const parte of caminho.split('/')) pasta = await pasta.getDirectoryHandle(parte, {create:true});
}

// Uma mudança por vez no vault, mesmo entre janelas.
function naVezDaMudanca(acesso, executar) {
  return acesso && navigator.locks ? navigator.locks.request('eon-aios/mover/'+nomeDoVault, executar) : executar();
}

async function executarMover(destino, {novaPasta = null, principal = false} = {}) {
  if (movendo || !mudanca) return;
  const {alvo} = mudanca;
  const acesso = acessoAoVault;
  const dialogo = caixaDoMover();
  movendo = true;
  dialogo.inert = true;
  avisarNoMover(alvo.tipo === 'trecho' ? 'Criando a nota…' : 'Movendo…');
  try {
    if (acesso && !await permitirMoverCartoes(acesso)) throw new Error('Autorize a edição da pasta para mover.');
    if (acesso !== acessoAoVault) return;
    const fonte = acesso ? acesso.fonte : fonteDoExemplo;
    const pasta = novaPasta ? juntarCaminho(destino, novaPasta) : destino;
    const feito = alvo.tipo === 'trecho' ? await levarTrecho(fonte, acesso, alvo, pasta, principal) :
      await moverNoVault(fonte, acesso, alvo, pasta, principal && novaPasta ? novaPasta : null, novaPasta ? pasta : null);
    if (!feito) return;
    movendo = false;
    dialogo.inert = false;
    mudanca = null;
    dialogo.close();
    await feito.depois?.();
  } catch (erro) {
    if (acesso === acessoAoVault) avisarNoMover(erro instanceof DOMException ? 'Falha ao acessar a pasta. Confira a permissão do vault e tente novamente.' : erro.message);
  } finally {
    movendo = false;
    dialogo.inert = false;
  }
}

// Tira do índice o que saiu, relê o que entrou ou mudou e acerta a lista das pastas.
async function aplicarMudancaNoIndice(fonte, {sairam = [], entraram = [], pastasSairam = [], pastasEntraram = []}) {
  const fora = new Set([...sairam, ...entraram].map(c => Dominio.paraComparar(c)));
  const notas = indice.notas.filter(n => !fora.has(Dominio.paraComparar(n.caminho)));
  for (const caminho of new Set(entraram)) {
    if (!/\.md$/i.test(caminho)) continue;
    const aberta = await lerAberta(fonte, caminho);
    if (aberta) notas.push(await Dominio.notaDaAberta(fonte, aberta));
  }
  const ficam = (indice.pastas ?? []).filter(p => !pastasSairam.some(s => dentroOuIgual(p, s)));
  const pastas = todasAsPastas([], [...ficam, ...pastasEntraram, ...entraram.map(pastaDoCaminho)].filter(Boolean));
  if (acessoAoVault?.pastas) acessoAoVault.pastas = new Set([...[...acessoAoVault.pastas].filter(p => !pastasSairam.some(s => dentroOuIgual(p, s))), ...pastas]);
  indice = montarIndice(notas, indice.configuracaoDaDiaria, hoje, indice.organizacao, pastas);
}

// `criada` é a pasta nova que a mudança abre (o desfazer a tira, se ficar vazia).
// `principalDaPasta`: ao renomear a pasta de um projeto, a nota principal (de mesmo nome) muda de nome junto.
async function moverNoVault(fonte, acesso, alvo, destino, nomeDaPrincipal, criada = null, {principalDaPasta = null, renomear = false} = {}) {
  const conteudo = alvo.tipo === 'pasta' ? await conteudoNoDisco(alvo.caminho) : {arquivos:[], subpastas:[]};
  const conhecidos = new Set([...indice.notas.map(n => n.caminho), ...pastasDoVault(), ...conteudo.arquivos].map(c => Dominio.paraComparar(c)));
  const protegidas = [...Object.values(indice.lugares), indice.configuracaoDaDiaria?.pasta].filter(Boolean);
  const plano = planoDeMover({alvo, destino, arquivos:conteudo.arquivos, subpastas:conteudo.subpastas,
    ocupado:caminho => conhecidos.has(Dominio.paraComparar(caminho)), nome:nomeDaPrincipal, protegidas});
  if (plano.erro) throw new Error(plano.erro);
  if (!plano.movimentos.length) throw new Error('A pasta está vazia: não há o que mover.');
  if (criada) plano.pastasCriar.unshift(criada);
  const principal = principalDaPasta && plano.renomeada ? plano.movimentos.find(m => mesmoCaminho(m.de, principalDaPasta)) : null;
  if (principal) principal.para = juntarCaminho(plano.pastaNova, plano.renomeada.para + extensaoDoNome(ultimaParte(principal.de)));
  const velho = indice.lugarDe(alvo.caminho), novo = indice.lugarDe(destino);
  const trocar = trocarTagsLigado() && novo?.id !== velho?.id;
  // As notas que citam algum arquivo que muda pelo caminho; com o nome trocado, também as que citam pelo nome.
  const antigo = (alvo.tipo === 'pasta' ? alvo.caminho + '/' : alvo.caminho.replace(/\.md$/i, '')).toLowerCase();
  const variantes = [antigo, encodeURI(antigo).toLowerCase()];
  const revisar = indice.notas.filter(n => {
    const texto = (n.texto + JSON.stringify(n.propriedades)).toLowerCase();
    return variantes.some(v => texto.includes(v));
  }).map(n => n.caminho);
  const nomes = new Map();
  if (plano.renomeada && (alvo.tipo === 'nota' || principal)) {
    nomes.set(Dominio.paraComparar(principal ? semExtensaoMd(ultimaParte(principal.de)) : plano.renomeada.de), plano.renomeada.para);
    revisar.push(...indice.conexoes.backlinksDe(principal ? principal.de : alvo.caminho).map(c => c.origem));
  }
  const registro = await naVezDaMudanca(acesso, () => gravarMudanca(fonte, plano, {lugar:trocar ? novo : undefined, tagsDosLugares:indice.tagsDosLugares, revisar, nomes, criarPasta:criarPastaNoDisco}));
  if (acesso !== acessoAoVault) return null;
  const novoDe = new Map(registro.movimentos.map(({de, para}) => [Dominio.paraComparar(de), para]));
  const folhaNaNota = folha.aberta && novoDe.get(Dominio.paraComparar(folha.caminho));
  await aplicarMudancaNoIndice(fonte, {sairam:registro.movimentos.map(m => m.de), entraram:[...registro.movimentos.map(m => m.para), ...registro.textos.map(t => t.caminho)],
    pastasSairam:[...(alvo.tipo === 'pasta' ? [alvo.caminho] : []), ...registro.pastasRemovidas], pastasEntraram:registro.pastasCriadas});
  ultimaMudanca = {registro, fonte, acesso, quando:Date.now()};
  const onde = caminhoBonito(plano.pastaNova ? pastaDoCaminho(plano.pastaNova) : destino) + (plano.pastaNova && plano.renomeada ? ' como “'+plano.renomeada.para+'”' : '');
  const nome = alvo.tipo === 'pasta' ? 'A pasta “'+alvo.nome+'”' : '“'+(plano.renomeada?.para ?? alvo.nome)+'”';
  const extras = [registro.tags ? (registro.tags === 1 ? 'tag trocada' : 'tags trocadas em '+registro.tags+' notas') : '',
    registro.links ? quantidade(registro.links, 'link atualizado', 'links atualizados') : '',
    registro.falhas.length ? quantidade(registro.falhas.length, 'nota ficou', 'notas ficaram')+' sem a tag nova (o YAML não deixou)' : ''].filter(Boolean);
  return {depois:async () => {
    if (folhaNaNota) await fecharFolhaEsperandoOHistorico();
    seguirAMudanca(alvo, plano, folhaNaNota);
    const feito = renomear ? (alvo.tipo === 'pasta' ? (principal ? 'O projeto “' : 'A pasta “')+alvo.nome+'”' : '“'+alvo.nome+'”')+' agora se chama “'+plano.renomeada.para+'”' : nome+' foi para '+onde;
    mostrarRecado(feito+(extras.length ? ' · '+extras.join(' · ') : '')+'.', false, {rotulo:'Desfazer', executar:desfazerUltimaMudanca});
  }};
}

// A folha fecha antes de reabrir no caminho novo. O fechar volta o histórico, e o popstate que vem depois
// fecharia a folha reaberta; por isso a reabertura espera por ele.
async function fecharFolhaEsperandoOHistorico() {
  const vaiVoltar = history.state?.eonFolha && history.state.entrada > 0;
  const voltou = vaiVoltar ? new Promise(pronto => { addEventListener('popstate', () => pronto(), {once:true}); setTimeout(pronto, 600); }) : null;
  fecharFolha();
  if (voltou) await voltou;
}

// A tela acompanha a mudança: a folha reabre a nota no lugar novo; a página da pasta que mudou vai junto.
function seguirAMudanca(alvo, plano, folhaNaNota) {
  const pastaNova = plano.pastaNova;
  const mapear = caminho => pastaNova + caminho.slice(alvo.caminho.length);
  let destino = null;
  if (alvo.tipo === 'pasta' && pagina === 'projetos' && projetoAtual && dentroOuIgual(projetoAtual.pasta, alvo.caminho)) destino = mapear(projetoAtual.pasta);
  if (alvo.tipo === 'pasta' && ehPaginaDePasta(pagina) && pastaAberta && dentroOuIgual(pastaAberta, alvo.caminho)) destino = mapear(pastaAberta);
  if (projetoAtual) projetoAtual = indice.projetos.find(p => p.caminho === projetoAtual.caminho) ?? null;
  if (destino) {
    const lugar = indice.lugarDe(destino);
    const projeto = indice.projetos.find(p => mesmoCaminho(p.pasta, destino));
    if (projeto) { navegar('projetos'); abrirProjeto(projeto.caminho); }
    else if (lugar && ehPaginaDePasta(lugar.id)) { navegar(lugar.id); abrirPastaDaColecao(destino); }
    else navegar(pagina);
  } else desenhar();
  if (folhaNaNota) lerNota(folhaNaNota);
}

async function desfazerUltimaMudanca() {
  const ultima = ultimaMudanca;
  ultimaMudanca = null;
  if (!ultima || ultima.acesso !== acessoAoVault || movendo) return;
  movendo = true;
  try {
    const {registro, fonte, acesso} = ultima;
    const pendentes = await naVezDaMudanca(acesso, () => desfazerMudanca(fonte, registro, criarPastaNoDisco));
    if (acesso !== acessoAoVault) return;
    const voltou = new Map(registro.movimentos.map(({de, para}) => [Dominio.paraComparar(para), de]));
    const folhaNaNota = folha.aberta && voltou.get(Dominio.paraComparar(folha.caminho));
    await aplicarMudancaNoIndice(fonte, {sairam:registro.movimentos.map(m => m.para),
      entraram:[...registro.movimentos.map(m => m.de), ...registro.textos.map(t => voltou.get(Dominio.paraComparar(t.caminho)) ?? t.caminho)],
      pastasSairam:registro.pastasCriadas.filter(p => !registro.movimentos.some(m => Dominio.dentroDaPasta(m.de, p))), pastasEntraram:registro.pastasRemovidas});
    if (folhaNaNota) await fecharFolhaEsperandoOHistorico();
    if (projetoAtual) projetoAtual = indice.projetos.find(p => p.caminho === projetoAtual.caminho) ?? null;
    if (pastaAberta && !pastasDoVault().some(p => mesmoCaminho(p, pastaAberta))) pastaAberta = '';
    desenhar();
    if (folhaNaNota) lerNota(folhaNaNota);
    mostrarRecado(pendentes.length ? 'Mudança desfeita em parte: '+quantidade(pendentes.length, 'arquivo mudou', 'arquivos mudaram')+' depois e ficou como está.' : 'Mudança desfeita.', Boolean(pendentes.length));
  } catch (erro) {
    mostrarRecado(erro instanceof DOMException ? 'Falha ao acessar a pasta para desfazer.' : erro.message, true);
  } finally { movendo = false; }
}

// O trecho selecionado no modo Escrever vira uma nota nova no destino; no lugar dele fica o [[link]].
function moverTrechoDaEscrita() {
  const campo = campoDaEscrita();
  const escrita = escritaDaFolha();
  if (!campo || !escrita) return;
  const inicio = campo.selectionStart, fim = campo.selectionEnd;
  const texto = campo.value.slice(inicio, fim);
  if (!texto.trim()) { mostrarRecado('Selecione o trecho que vai virar uma nota nova.', true); return; }
  const nota = indice.porCaminho.get(escrita.caminho);
  abrirMover({tipo:'trecho', caminho:escrita.caminho, nome:nomeDoTrecho(texto, 'Nota de '+(nota?.titulo ?? 'trecho')), texto, inicio, fim});
}

async function levarTrecho(fonte, acesso, alvo, pasta, principal) {
  const nome = (document.getElementById('nome-trecho').value || '').normalize('NFC').trim();
  const problema = problemaNoNome(nome);
  if (problema) throw new Error(problema);
  // No novo projeto, a pasta leva o nome da nota, e a nota é a principal.
  const destino = principal ? juntarCaminho(pastaDoCaminho(pasta), nome) : pasta;
  const conhecidos = new Set(indice.notas.map(n => Dominio.paraComparar(n.caminho)));
  const livre = nomeLivre(destino, nome, '.md', caminho => conhecidos.has(Dominio.paraComparar(caminho)));
  const caminho = juntarCaminho(destino, livre + '.md');
  const lugar = indice.lugarDe(destino);
  const texto = textoDaNotaDoTrecho(alvo.texto, trocarTagsLigado() ? lugar : null);
  const criada = await naVezDaMudanca(acesso, () => Dominio.naVezDoArquivo(fonte, caminho, arquivo => arquivo.criar(texto)));
  if (!criada) throw new Error('Já existe “'+caminho+'”. Escolha outro nome.');
  if (acesso !== acessoAoVault) return null;
  const homonima = indice.notas.some(n => Dominio.paraComparar(n.nome) === Dominio.paraComparar(livre));
  const link = homonima ? '[['+caminho.replace(/\.md$/i, '')+'|'+livre+']]' : '[['+livre+']]';
  await aplicarMudancaNoIndice(fonte, {entraram:[caminho], pastasEntraram:[destino]});
  return {depois:() => {
    const campo = campoDaEscrita();
    const ficou = campo && folha.escrita?.caminho === alvo.caminho && campo.value.slice(alvo.inicio, alvo.fim) === alvo.texto;
    if (ficou) escreverNoCampo(campo, link, alvo.inicio, alvo.fim);
    desenhar();
    mostrarRecado('O trecho virou “'+livre+'” em '+caminhoBonito(destino)+(ficou ? '.' : '. O texto mudou durante a mudança: cole o link onde quiser.'), !ficou,
      ficou ? {rotulo:'Abrir', executar:() => lerNota(caminho)} : {rotulo:'Copiar o link', executar:() => copiarTexto(link)});
  }};
}

// O que um elemento da tela representa para o Mover: a nota da linha ou a pasta do cartão.
function alvoDoElemento(elemento) {
  if (elemento.dataset.nota) {
    const nota = indice.porCaminho.get(elemento.dataset.nota);
    return nota ? {tipo:'nota', caminho:nota.caminho, nome:nota.nome} : null;
  }
  if (elemento.dataset.projeto) {
    const projeto = indice.projetos.find(p => p.caminho === elemento.dataset.projeto);
    return projeto ? {tipo:'pasta', caminho:projeto.pasta, nome:projeto.titulo} : null;
  }
  if (elemento.dataset.abrirPasta) return {tipo:'pasta', caminho:elemento.dataset.abrirPasta, nome:ultimaParte(elemento.dataset.abrirPasta)};
  return null;
}

function alvoDaTela() {
  if (folha.aberta && !folha.escrita) {
    const nota = indice.porCaminho.get(folha.caminho);
    return nota ? {tipo:'nota', caminho:nota.caminho, nome:nota.nome} : null;
  }
  if (folha.aberta) return null;
  if (pagina === 'projetos' && projetoAtual) return {tipo:'pasta', caminho:projetoAtual.pasta, nome:projetoAtual.titulo};
  if (ehPaginaDePasta(pagina) && pastaAberta && !mesmoCaminho(pastaAberta, raizDaPagina(pagina))) {
    return {tipo:'pasta', caminho:pastaAberta, nome:ultimaParte(pastaAberta)};
  }
  return null;
}

document.addEventListener('click', evento => {
  const botao = evento.target.closest('[data-mover-nota],[data-mover-pasta]');
  if (!botao || !indice) return;
  if (botao.hasAttribute('data-mover-nota')) {
    const nota = indice.porCaminho.get(folha.caminho);
    if (nota) abrirMover({tipo:'nota', caminho:nota.caminho, nome:nota.nome});
    return;
  }
  const caminho = botao.dataset.moverPasta;
  abrirMover({tipo:'pasta', caminho, nome:indice.projetos.find(p => mesmoCaminho(p.pasta, caminho))?.titulo ?? ultimaParte(caminho)});
});

document.addEventListener('keydown', evento => {
  if (!indice || evento.defaultPrevented || evento.isComposing || evento.repeat) return;
  const tecla = evento.key.toLowerCase();
  if (evento.altKey && evento.code === 'KeyM' && !evento.ctrlKey && !evento.metaKey && campoEhDaEscrita(evento.target)) {
    evento.preventDefault();
    moverTrechoDaEscrita();
    return;
  }
  const emCampo = evento.target.isContentEditable || evento.target.closest?.('input,textarea,select,[role="textbox"]');
  if (emCampo || document.querySelector('dialog[open]')) return;
  if ((evento.ctrlKey || evento.metaKey) && !evento.altKey && !evento.shiftKey && tecla === 'z') {
    if (!ultimaMudanca || Date.now() - ultimaMudanca.quando > TEMPO_PARA_DESFAZER) return;
    evento.preventDefault();
    desfazerUltimaMudanca();
    return;
  }
  if (tecla !== 'm' || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
  const alvo = alvoDaTela();
  if (!alvo) return;
  evento.preventDefault();
  abrirMover(alvo);
});

// Arrastar a linha da nota ou o cartão da pasta até um lugar do dock abre a caixa já nesse lugar.
const lugarDoDock = alvo => {
  const botao = alvo?.closest?.('#dock [data-pagina]');
  return botao && indice?.listaDeLugares.some(l => l.id === botao.dataset.pagina) ? botao : null;
};
function terminarArrastoDoMover() {
  arrastoDoMover = null;
  delete document.body.dataset.levando;
  for (const botao of document.querySelectorAll('#dock .recebe-mudanca')) botao.classList.remove('recebe-mudanca');
}
document.addEventListener('dragstart', evento => {
  if (!indice || evento.target.closest?.('[data-cartao-kanban]')) return;
  const elemento = evento.target.closest?.('[data-nota],[data-projeto],[data-abrir-pasta]');
  if (!elemento || !podeMoverNoKanban()) return;
  const alvo = alvoDoElemento(elemento);
  if (!alvo) return;
  arrastoDoMover = alvo;
  evento.dataTransfer.effectAllowed = 'move';
  evento.dataTransfer.setData('text/plain', alvo.nome);
  document.body.dataset.levando = '';
});
document.addEventListener('dragover', evento => {
  if (!arrastoDoMover) return;
  const botao = lugarDoDock(evento.target);
  for (const outro of document.querySelectorAll('#dock .recebe-mudanca')) if (outro !== botao) outro.classList.remove('recebe-mudanca');
  if (!botao) return;
  evento.preventDefault();
  evento.dataTransfer.dropEffect = 'move';
  botao.classList.add('recebe-mudanca');
});
document.addEventListener('drop', evento => {
  if (!arrastoDoMover) return;
  const botao = lugarDoDock(evento.target);
  const alvo = arrastoDoMover;
  terminarArrastoDoMover();
  if (!botao) return;
  evento.preventDefault();
  abrirMover(alvo, {lugar:botao.dataset.pagina});
});
document.addEventListener('dragend', terminarArrastoDoMover);
