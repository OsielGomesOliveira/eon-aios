// A vez de uma tarefa recorrente nas listas: a caixa conclui a vez (avança a próxima e escreve o histórico na nota
// recorrente), Começar cria a nota da vez com o checklist do molde, e o título abre a nota recorrente. Nada é
// gravado sem o gesto do dono.
let gravandoVez = false;

function linhaDaVez(item) {
  const {nota, notaDaVez} = item;
  const caminho = escapar(nota.caminho);
  const titulo = escapar(nota.titulo);
  const livre = podeMoverNoKanban();
  const marcador = nota.exemplo && !exemplo ? ' · Exemplo' : '';
  const bloqueio = livre ? '' : ' aria-disabled="true" title="Abra o vault com permissão de escrita para concluir a vez"';
  const acao = notaDaVez ?
    '<button type="button" class="neutro acao-da-vez" data-nota="'+escapar(notaDaVez.caminho)+'" title="Abrir a nota desta vez">Abrir a vez</button>' :
    '<button type="button" class="neutro acao-da-vez" data-comecar-vez="'+caminho+'"'+(livre ? '' : ' aria-disabled="true"')+
      ' title="Criar a nota desta vez com o checklist">Começar</button>';
  return '<div class="linha-tarefa linha-da-vez"'+(item.atrasada ? ' data-atrasada' : '')+'>'+
    '<button type="button" class="caixa-tarefa" role="checkbox" data-concluir-vez="'+caminho+'" aria-checked="false" aria-label="Concluir a vez: '+titulo+'"'+bloqueio+'>'+caixaEmPixels+'</button>'+
    '<button type="button" class="abrir-tarefa" data-nota="'+caminho+'"><span class="texto-da-tarefa"><strong><span class="riscavel">'+titulo+'</span></strong><small>'+
    escapar(situacaoDaVez(item, hoje)+marcador)+'<span class="selo-andamento selo-recorrente">recorrente</span></small></span></button>'+acao+'</div>';
}

// As recorrentes que o EON não consegue ler (sem o intervalo ou sem a próxima): ficam à vista para o dono corrigir.
function painelDasRecorrentesComProblema() {
  const comProblema = indice.recorrentes.filter(r => r.problema);
  if (!comProblema.length) return '';
  return '<section class="painel"><h2>Recorrentes para conferir <small>'+comProblema.length+'</small></h2>'+
    comProblema.map(r => botaoNota(r.nota, '<strong>'+escapar(r.nota.titulo)+'</strong><small>'+escapar(r.problema)+'</small>')).join('')+'</section>';
}

const vezDoCaminho = caminho => indice.vezes.find(item => item.nota.caminho === caminho);
const ondeFicou = gravada => gravada.noVault ? ' · salvo no vault' : ' · só nesta sessão (exemplo)';

async function comecarVez(botao) {
  const item = vezDoCaminho(botao.dataset.comecarVez);
  if (!item || gravandoVez) return;
  if (item.notaDaVez) { lerNota(item.notaDaVez.caminho, origemDaLeitura()); return; }
  gravandoVez = true;
  try {
    const caminho = await criarNotaNova(item.nota.titulo+' '+item.data, pastaDoCaminho(item.nota.caminho), textoDaNotaDaVez(item.recorrente));
    if (!caminho) return;
    lerNota(caminho, origemDaLeitura());
    mostrarRecado('Vez começada: '+item.nota.titulo+(acessoAoVault ? ' · salvo no vault' : ' · só nesta sessão (exemplo)'));
  } catch (erro) {
    mostrarRecado(erro instanceof DOMException ? 'Falha ao criar a nota da vez. Confira a permissão do vault.' : erro.message, true);
  } finally {
    gravandoVez = false;
  }
}

// Grava `editar(texto)` na nota se ela ainda é a versão `versao`; devolve o resultado de gravarNoVault e a nota salva.
async function gravarNaRecorrente(nota, versao, editar, pedido) {
  let salva = null;
  const gravada = await gravarNoVault(nota, fonte => Dominio.naVezDoArquivo(fonte, nota.caminho, async arquivo => {
    const aberta = await arquivo.abrir();
    if (!aberta || !Dominio.mesmaVersao(aberta.versao, versao)) return {tipo:'conflito', noDisco:aberta};
    if (aberta.bloqueio) return {tipo:'recusada', motivo:aberta.bloqueio};
    const texto = editar(aberta.texto);
    if (texto === null) return {tipo:'recusada', motivo:'O frontmatter de “'+nota.titulo+'” não pôde ser editado. Confira o YAML da nota.'};
    const resultado = await arquivo.salvar(aberta, texto);
    if (resultado.tipo === 'salva') salva = resultado.nota;
    return resultado;
  }), pedido);
  return {gravada, salva};
}

async function concluirVez(botao) {
  const item = vezDoCaminho(botao.dataset.concluirVez);
  if (!item || gravandoVez) return;
  if (!podeMoverNoKanban()) {
    mostrarRecado('Pasta aberta somente para leitura. Para concluir a vez, abra o vault com permissão de escrita.', true);
    return;
  }
  const {nota, recorrente, data:vez, notaDaVez} = item;
  const proxima = proximaDepoisDe(vez, recorrente.intervalo, hoje);
  const pulou = proxima !== somarIntervalo(vez, recorrente.intervalo);
  const inicio = performance.now();
  let antes = null;
  gravandoVez = true;
  mostrarMarca(botao, true);
  try {
    const {gravada, salva} = await gravarNaRecorrente(nota, nota.versao, texto => {
      antes = texto;
      return concluirNoTexto(texto, {chaveDaProxima:propriedadeDaNota(nota, 'proxima').chave, vez, feitaEm:hoje, proxima,
        linkDaVez:notaDaVez ? '[['+nomeDoArquivo(notaDaVez.caminho)+']]' : ''});
    }, 'Autorize a edição da pasta para concluir a vez.');
    if (!gravada) return;
    if (gravada.conflito) { mostrarRecado('A nota “'+nota.titulo+'” mudou fora do EON e já foi relida. Confira e conclua de novo.', true); return; }
    document.dispatchEvent(new CustomEvent('eon:conclusao', {detail:{diaLimpo:false}}));
    const texto = 'Concluída: '+nota.titulo+' · a próxima é em '+dataEmPortugues(proxima)+
      (pulou ? ' (as vezes que já tinham passado ficaram para trás)' : '')+ondeFicou(gravada);
    mostrarRecado(texto, false, salva && antes !== null ? {rotulo:'Desfazer', executar:() => desfazerConclusao(nota.caminho, salva.versao, antes)} : null);
  } catch (erro) {
    mostrarRecado(erro instanceof DOMException ? 'Falha ao gravar a nota recorrente. Confira a permissão do vault.' : erro.message, true);
  } finally {
    gravandoVez = false;
    setTimeout(desenhar, Math.max(0, inicio + DURACAO_DA_MARCA - performance.now()));
  }
}

// Volta a nota recorrente ao texto de antes da conclusão, se ninguém a mudou depois.
async function desfazerConclusao(caminho, versao, antes) {
  const nota = indice.porCaminho.get(caminho);
  if (!nota || gravandoVez) return;
  gravandoVez = true;
  try {
    const {gravada} = await gravarNaRecorrente(nota, versao, () => antes, 'Autorize a edição da pasta para desfazer.');
    if (!gravada) return;
    mostrarRecado(gravada.conflito ? 'A nota “'+nota.titulo+'” mudou depois da conclusão; desfaça à mão.' : 'Desfeito: a vez de '+nota.titulo+' está aberta de novo'+ondeFicou(gravada), gravada.conflito);
  } catch (erro) {
    mostrarRecado(erro instanceof DOMException ? 'Falha ao gravar a nota recorrente. Confira a permissão do vault.' : erro.message, true);
  } finally {
    gravandoVez = false;
    desenhar();
  }
}

document.addEventListener('click', evento => {
  const concluir = evento.target.closest('[data-concluir-vez]');
  if (concluir) { concluirVez(concluir); return; }
  const comecar = evento.target.closest('[data-comecar-vez]');
  if (comecar) comecarVez(comecar);
});
