// O navegador às vezes não responde ao abrir o banco ou ao conferir a permissão da pasta (já aconteceu depois de
// reiniciar o computador). Sem prazo, a abertura ficava em "Verificando a última carteira…" com o botão desativado.
let prazoDaCarteira = 5000;
function comPrazo(promessa, motivo, ms = prazoDaCarteira) {
  let espera;
  const limite = new Promise((_, rejeitar) => { espera = setTimeout(() => rejeitar(new Error(motivo)), ms); });
  return Promise.race([promessa, limite]).finally(() => clearTimeout(espera));
}

// O painel portátil tem sua própria conexão. A pasta é guardada por structured clone.
function memoriaDaCarteira(modo, operar) {
  return comPrazo(new Promise((resolver, rejeitar) => {
    const pedido = indexedDB.open('eon-aios-carteira', 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore('carteira');
    pedido.onerror = () => rejeitar(pedido.error);
    let bloqueado = false;
    pedido.onblocked = () => { bloqueado = true; rejeitar(new Error('Banco da carteira ocupado')); };
    pedido.onsuccess = () => {
      const banco = pedido.result;
      try {
        if (bloqueado) return;
        const transacao = banco.transaction('carteira', modo);
        const consulta = operar(transacao.objectStore('carteira'));
        transacao.oncomplete = () => resolver(consulta.result);
        transacao.onabort = () => rejeitar(transacao.error);
      } catch (erro) { rejeitar(erro); }
      finally { banco.close(); }
    };
  }), 'O banco da carteira não respondeu');
}

const chaveDaPastaSemRegistro = 'eon-aios.carteira-para-reconectar';

async function lerCarteiraLembrada() {
  // Se a última troca não coube no banco, não volte à carteira anterior.
  let nome;
  try { nome = localStorage.getItem(chaveDaPastaSemRegistro); } catch {}
  if (nome) return {nome};
  return memoriaDaCarteira('readonly', loja => loja.get('ultima'));
}

async function lembrarCarteira(nome, pasta, leitura, pastas) {
  const {notas, configuracaoDaDiaria, organizacao} = leitura;
  // O seletor por arquivos não entrega uma pasta persistível. Guarda só o índice
  // interpretado (com as credenciais mascaradas), nunca os File nem o Markdown bruto.
  const registro = pasta ? {nome, pasta} : {nome, leitura:{notas, configuracaoDaDiaria, organizacao, pastas}};
  try {
    await memoriaDaCarteira('readwrite', loja => loja.put(registro, 'ultima'));
    try { localStorage.removeItem(chaveDaPastaSemRegistro); } catch {}
    return '';
  } catch {
    try { localStorage.setItem(chaveDaPastaSemRegistro, nome); } catch {}
    return 'Carteira aberta. O navegador não conseguiu guardar o acesso para a próxima abertura.';
  }
}

let carteiraPendente = null;

function ocuparAbertura(ocupada) {
  $('#abrir-vault').disabled = ocupada;
  $('#acoes-retomada').disabled = ocupada;
}

function mostrarRetomada(mensagem) {
  $('#aviso').textContent = '';
  $('#retomada-vault').hidden = false;
  $('#titulo-retomada').textContent = carteiraPendente?.nome || 'Abrir carteira';
  $('#motivo-retomada').textContent = mensagem;
  $('#reconectar-vault').hidden = !carteiraPendente?.pasta;
  $('#escolher-na-retomada').textContent = carteiraPendente?.pasta ? 'Escolher outra pasta' : 'Selecionar pasta';
}

function abrirIndiceDaCarteira(nome, leitura, acesso, aviso) {
  for (const dlg of document.querySelectorAll('dialog[open]')) dlg.close();
  limparBuscaGeral();
  indice = leitura;
  acessoAoVault = acesso;
  nomeDoVault = nome;
  exemplo = false;
  termo = ''; limiteDeNotas = 60; filtroDeTarefas = 'agenda'; filtroDeProjetos = 'abertos';
  carteiraPendente = null;
  $('#retomada-vault').hidden = true;
  $('#aviso').textContent = aviso;
  navegar('inicio');
}

async function carregarVault(nome, obterArquivos, pasta = null, lembrar = true) {
  ocuparAbertura(true);
  $('#aviso').textContent = 'Lendo as notas da pasta…';
  try {
    const pastas = new Set();
    const arquivos = await obterArquivos(pastas);
    const leitura = await lerPasta(arquivos, hoje, pastas);
    const fonte = pasta ? Dominio.fonteDaPasta(pasta) : null;
    const preferencias = fonte ? Dominio.criarPreferencias(fonte) : null;
    let escrita = false;
    if (!lembrar && pasta) {
      try { escrita = await comPrazo(pasta.queryPermission({mode:'readwrite'}), 'A permissão da pasta não respondeu') === 'granted'; } catch {}
    }
    const aviso = lembrar ? await lembrarCarteira(nome, pasta, leitura, pastas) : '';
    abrirIndiceDaCarteira(nome, leitura, {pasta, fonte, pastas, arquivos:pasta ? null : arquivos, escrita, preferencias}, aviso);
  } catch {
    const mensagem = 'Não foi possível ler a pasta. Confira se ela está disponível ou selecione outra carteira.';
    if (indice) $('#aviso').textContent = mensagem;
    else mostrarRetomada(mensagem);
  } finally { ocuparAbertura(false); }
}

async function retomarPasta(pedirPermissao) {
  const {nome, pasta} = carteiraPendente;
  ocuparAbertura(true);
  try {
    const modo = {mode:'read'};
    // Pedir a permissão espera a resposta da pessoa; só a consulta silenciosa tem prazo.
    const permissao = pedirPermissao ? await pasta.requestPermission(modo) : await comPrazo(pasta.queryPermission(modo), 'A permissão da pasta não respondeu');
    if (permissao !== 'granted') {
      mostrarRetomada(permissao === 'denied' ? 'O acesso à pasta está bloqueado. Autorize a leitura no navegador ou escolha outra pasta.' :
        'Reconecte a carteira para permitir que o painel leia suas notas.');
      return;
    }
    await carregarVault(nome, pastas => arquivosDaPasta(pasta, '', pastas), pasta, false);
  } catch {
    mostrarRetomada('O navegador não conseguiu acessar a pasta lembrada. Tente reconectar ou escolha outra pasta.');
  } finally { ocuparAbertura(false); }
}

async function iniciarCarteira() {
  ocuparAbertura(true);
  try {
    carteiraPendente = await lerCarteiraLembrada();
    if (!carteiraPendente) {
      indice = exemploDoDia(hoje);
      exemplo = true;
      $('#aviso').textContent = '';
      desenhar('pagina');
    } else if (carteiraPendente.pasta) {
      await retomarPasta(false);
    } else if (carteiraPendente.leitura) {
      const {nome, leitura} = carteiraPendente;
      const atual = montarIndice(leitura.notas, leitura.configuracaoDaDiaria, hoje, leitura.organizacao, leitura.pastas ?? []);
      abrirIndiceDaCarteira(nome, atual, {pastas:leitura.pastas, ultimaLeitura:true, escrita:false},
        'Última leitura de “'+nome+'”. Para atualizar as notas do disco, selecione a pasta pelo ícone da carteira.');
    } else {
      mostrarRetomada('Selecione a pasta para reabrir a carteira neste navegador.');
    }
  } catch {
    mostrarRetomada('Não foi possível recuperar a última carteira neste navegador. Selecione a pasta para continuar.');
  } finally { ocuparAbertura(false); }
}

function ligarCarteira() {
  $('#abrir-vault').insertAdjacentHTML('afterbegin', icone('vault'));
  $('#abrir-vault').onclick = async () => {
    if (!window.showDirectoryPicker) { $('#pasta').click(); return; }
    try {
      const pasta = await window.showDirectoryPicker({mode:'read'});
      await carregarVault(pasta.name, pastas => arquivosDaPasta(pasta, '', pastas), pasta);
    } catch (erro) {
      if (erro.name !== 'AbortError') $('#pasta').click();
    }
  };
  $('#pasta').onchange = async evento => {
    const input = evento.target;
    const arquivos = Array.from(input.files);
    input.value = '';
    if (arquivos.length) await carregarVault(arquivos[0].webkitRelativePath.split('/')[0], pastas => arquivosDoSeletor(arquivos, pastas));
  };
  $('#reconectar-vault').onclick = () => retomarPasta(true);
  $('#escolher-na-retomada').onclick = () => $('#abrir-vault').click();
  iniciarCarteira();
}
