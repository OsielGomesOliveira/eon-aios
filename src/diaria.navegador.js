let acessoAoVault = null;
let criandoDiaria = false;

// Na seleção por arquivos, o navegador fornece uma cópia para leitura.
// O download usa o modelo original e só começa pelo clique em "Baixar".
async function oferecerDiariaParaBaixar(acesso, data, agora) {
  const obter = async caminho => {
    const item = acesso.arquivos.find(a => Dominio.paraComparar(a.caminho) === Dominio.paraComparar(caminho));
    return item ? (await item.obter()).text() : null;
  };
  const preferencia = preferenciasDaDiaria(await obter('.eon/config.md') ?? '');
  if (!preferencia.podeCriar) throw new Error(preferencia.avisos.join(' '));
  const {nome, pasta, modelo} = preferencia.configuracao;
  const titulo = Dominio.nomeDaDiaria(nome, data);
  const texto = modelo && await obter(modelo);
  if (modelo && texto === null) throw new Error('Modelo da diária ausente no vault: ' + modelo);
  const resultado = Dominio.conteudoDaDiaria(modelo ? {caminho:modelo, texto} : null, data, titulo, agora);
  if (resultado.tipo === 'recusado') throw new Error(resultado.motivo);

  const nomeDoArquivo = titulo + '.md';
  const baixar = document.createElement('button');
  baixar.className = 'neutro';
  baixar.textContent = 'Baixar ' + nomeDoArquivo;
  baixar.onclick = () => {
    const url = URL.createObjectURL(new Blob([resultado.texto], {type:'text/markdown;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeDoArquivo;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  $('#aviso').replaceChildren('Pasta aberta para leitura. Salve o Markdown em ' + [nomeDoVault, pasta].filter(Boolean).join('/') + '. ', baixar);
  baixar.focus();
}

function abrirDiariaDeHoje() {
  atualizarRelogio();
  return abrirDiariaDaData(hoje);
}

// Devolve a nota da diária (achada ou criada); com abrir:false ela não vai para a folha (a captura usa assim).
async function abrirDiariaDaData(data, {abrir = true} = {}) {
  if (criandoDiaria || $('#abrir-vault').disabled || !Dominio.dataValida(data)) return;
  const agora = new Date();
  const acesso = acessoAoVault;
  const origem = origemDaLeitura();
  fecharConsultaDoCalendario();
  criandoDiaria = true;
  $('#abrir-vault').disabled = true;
  const aviso = $('#aviso');
  try {
    let existente = indice.diarias.de(data);
    if (existente && acesso?.pasta) {
      const versao = await Dominio.fonteDaPasta(acesso.pasta).consultar(existente.nota.caminho);
      const anterior = existente.nota.versao;
      if (!versao || versao.modificadoEm !== anterior.modificadoEm || versao.tamanho !== anterior.tamanho) {
        const pastas = new Set();
        indice = await lerPasta(await arquivosDaPasta(acesso.pasta, '', pastas), hoje, pastas);
        acesso.pastas = pastas;
        if (projetoAtual) projetoAtual = indice.projetos.find(p => p.caminho === projetoAtual.caminho) ?? null;
        desenhar();
        existente = indice.diarias.de(data);
      }
    }
    if (existente) {
      aviso.textContent = existente.aviso ?? '';
      if (abrir) lerNota(existente.nota.caminho,origem);
      return existente.nota;
    }
    if (abrir) fecharFolha();
    if (acesso?.ultimaLeitura) {
      aviso.textContent = 'Para criar a diária com o modelo atual, selecione a pasta pelo ícone da carteira.';
      return;
    }
    if (acesso && !acesso.pasta) {
      await oferecerDiariaParaBaixar(acesso, data, agora);
      return;
    }
    if (acesso) acesso.escrita = await acesso.pasta.requestPermission({mode:'readwrite'}) === 'granted';
    if (acesso && !acesso.escrita) {
      atualizarOrigem();
      aviso.textContent = 'Para criar a diária, permita a escrita na pasta e tente novamente.';
      return;
    }
    aviso.textContent = 'Conferindo a diária de '+porExtenso(data,{dateStyle:'long'})+'…';
    const criar = async () => {
      const fonte = acesso ? Dominio.fonteDaPasta(acesso.pasta) : fonteDoExemplo;
      // A criação da diária só grava um arquivo novo, inclusive se outra
      // janela tiver criado o destino enquanto a diária estava sendo preparada.
      if (acesso) fonte.gravar = async (caminho, texto) => {
        const versao = await fonte.criarComBytes(caminho, new TextEncoder().encode(texto));
        if (!versao) throw new Error('A diária apareceu no disco. Abra essa data novamente para lê-la.');
        return versao;
      };
      const cfg = await fonte.ler('.eon/config.md');
      const preferencia = preferenciasDaDiaria(cfg?.texto ?? '');
      const resultado = await Dominio.abrirOuCriarDiaria(fonte, indice.notas, preferencia, data, agora);
      if (resultado.tipo === 'recusada') throw new Error(resultado.motivo);
      const nota = resultado.nota;
      const notas = indice.notas.filter(n => n.caminho !== nota.caminho);
      indice = montarIndice([...notas, nota], preferencia.configuracao, hoje, indice.organizacao, indice.pastas);
      if (projetoAtual) projetoAtual = indice.projetos.find(p => p.caminho === projetoAtual.caminho) ?? null;
      desenhar();
      aviso.textContent = resultado.tipo !== 'criada' ? (resultado.aviso ?? '') :
        acesso ? 'Diária criada em ' + nota.caminho + '.' : 'Diária de exemplo criada apenas nesta sessão.';
      if (abrir) lerNota(nota.caminho,origem);
      return nota;
    };
    if (acesso && navigator.locks) return await navigator.locks.request('eon-diaria/' + nomeDoVault + '/' + data, criar);
    return await criar();
  } catch (erro) {
    if (erro.name === 'NotAllowedError' && acesso) acesso.escrita = false;
    aviso.textContent = erro instanceof DOMException
      ? 'Não foi possível acessar a pasta. Confira a permissão do vault e tente novamente.'
      : erro.message || 'Não foi possível preparar a diária.';
  } finally {
    atualizarOrigem();
    criandoDiaria = false;
    $('#abrir-vault').disabled = false;
  }
}
