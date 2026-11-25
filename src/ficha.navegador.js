// A ficha e o inventário da folha. Ficha: as propriedades da nota, cada uma editável no lugar; a gravação
// muda só a chave pedida, pela gravação segura. Inventário: os anexos que a nota cita, em espaços de pixel;
// soltar um arquivo na folha grava o arquivo na pasta de anexos (a das Configurações ou, sem ela, a do Obsidian)
// e põe o link no fim da nota.
const miniaturasDosAnexos = new Map();
const imagensDosAnexos = new Map();
let arquivosDoVault = null;
let carregandoArquivos = null;

// O estado da edição mora no estado da folha, porque o conteúdo dela se redesenha a cada mudança do índice.
// A lista de arquivos guardada só vale para o vault que está na tela.
function arquivosConhecidos() {
  return arquivosDoVault?.acesso === acessoAoVault && arquivosDoVault.fonte === fonteDoExemplo ? arquivosDoVault.caminhos : null;
}

function edicaoDaFicha(nota) {
  return folha.edicao?.caminho === nota.caminho ? folha.edicao : null;
}

function valorDoAtributo({chave, valor, forma}) {
  if (forma === 'protegido') return icone('cadeado')+'<span>protegido</span>';
  if (forma === 'lista') {
    const tag = Dominio.paraComparar(chave) === 'tags';
    return (valor ?? []).length ? valor.map(item => '<span class="chip-do-atributo">'+(tag ? '#' : '')+escapar(item)+'</span>').join('') : '<span class="sem-valor">—</span>';
  }
  if (forma === 'booleano') return '<span class="interruptor" data-ligado="'+valor+'" aria-hidden="true"></span>'+(valor ? 'sim' : 'não');
  if (forma === 'data' && Dominio.dataValida(valor ?? '')) return escapar(porExtenso(valor, {day:'numeric', month:'short', year:'numeric'}));
  if (forma === 'outro') return '<span class="sem-valor">'+escapar(JSON.stringify(valor).slice(0, 48))+'</span>';
  return valor === null || valor === undefined || valor === '' ? '<span class="sem-valor">—</span>' : escapar(String(valor));
}

function campoDoEditor(nota, atributo, rascunho) {
  const comparavel = Dominio.paraComparar(atributo.chave);
  if (comparavel === 'status' && indice?.notasDeProjeto?.has(nota.caminho)) {
    const opcoes = [...new Set([...STATUS_DO_PROJETO, rascunho].filter(Boolean))];
    return '<select name="valor" aria-label="'+escapar(atributo.chave)+'">'+opcoes.map(opcao =>
      '<option'+(opcao === rascunho ? ' selected' : '')+'>'+escapar(opcao)+'</option>').join('')+'</select>';
  }
  const tipo = atributo.forma === 'data' ? 'date' : 'text';
  const dica = atributo.forma === 'lista' ? ' placeholder="separe por vírgula"' : '';
  return '<input name="valor" type="'+tipo+'" value="'+escapar(rascunho)+'" aria-label="'+escapar(atributo.chave)+'"'+dica+' autocomplete="off">';
}

function linhaDoAtributo(nota, atributo, edicao, livre) {
  const editavel = livre && !['protegido', 'outro'].includes(atributo.forma);
  const salvo = folha.atributoSalvo === atributo.chave ? ' salvo' : '';
  if (edicao?.chave === atributo.chave && editavel) {
    return '<div class="atributo editando"><dt>'+escapar(atributo.chave)+'</dt><dd><form class="editor-do-atributo" data-chave="'+escapar(atributo.chave)+
      '" data-forma="'+atributo.forma+'"'+(folha.gravandoFicha ? ' inert' : '')+'>'+campoDoEditor(nota, atributo, edicao.rascunho)+
      '<div class="acoes-do-editor"><button type="submit" class="salvar">'+(folha.gravandoFicha ? 'Gravando…' : 'Salvar')+'</button>'+
      '<button type="button" data-cancelar-atributo>Cancelar</button><button type="button" class="perigo" data-remover-atributo>'+
      (edicao.confirmarRemocao ? 'Confirmar remoção' : 'Remover')+'</button></div></form></dd></div>';
  }
  const conteudo = valorDoAtributo(atributo);
  const valor = !editavel ? '<span class="valor-do-atributo">'+conteudo+'</span>' :
    atributo.forma === 'booleano' ? '<button type="button" class="valor-do-atributo" data-alternar-atributo="'+escapar(atributo.chave)+
      '" aria-pressed="'+Boolean(atributo.valor)+'" aria-label="'+escapar(atributo.chave)+'">'+conteudo+'</button>' :
    '<button type="button" class="valor-do-atributo" data-editar-atributo="'+escapar(atributo.chave)+'" aria-label="Editar '+
      escapar(atributo.chave)+'" title="Editar">'+conteudo+'</button>';
  return '<div class="atributo'+salvo+'"><dt>'+escapar(atributo.chave)+'</dt><dd>'+valor+'</dd></div>';
}

function iconeDoAnexo(tipo) {
  return {imagem:'imagem', planilha:'planilha', midia:'midia', pacote:'pacote'}[tipo] ?? 'arquivo';
}

function inventarioDaNota(nota, anexos, livre) {
  const arquivos = arquivosConhecidos();
  if (!arquivos && anexos.length) carregarArquivosDoVault();
  const paraMiniatura = [];
  const espacos = anexos.map(anexo => {
    const caminho = arquivos ? arquivoDoAnexo(anexo, arquivos, nota.caminho) : null;
    const miniatura = caminho && miniaturasDosAnexos.get(caminho);
    if (caminho && anexo.tipo === 'imagem' && !miniaturasDosAnexos.has(caminho)) paraMiniatura.push(caminho);
    const estado = caminho ? '' : arquivos ? ' sumido' : ' procurando';
    const descricao = anexo.nome+' · '+(caminho ?? (arquivos ? 'não encontrado no vault' : 'procurando no vault…'));
    return '<button type="button" class="espaco'+estado+'" data-abrir-anexo="'+escapar(caminho ?? '')+'" data-descricao="'+escapar(descricao)+
      '" aria-label="'+escapar('Abrir '+anexo.nome)+'" title="'+escapar(anexo.nome)+'">'+
      (miniatura ? '<img class="miniatura" alt="" src="'+miniatura+'">' : icone(iconeDoAnexo(anexo.tipo)))+
      '<small>'+escapar(anexo.extensao.slice(0, 4).toUpperCase())+'</small></button>';
  }).join('');
  if (paraMiniatura.length) gerarMiniaturas(paraMiniatura);
  const novo = livre ? '<button type="button" class="espaco vazio" data-anexar aria-label="Anexar arquivo" '+
    'data-descricao="Solte um arquivo na folha ou clique para escolher">+</button>' : '';
  const dica = anexos.length ? 'Passe o cursor num item para ver o nome.' :
    livre ? 'Nenhum anexo. Solte um arquivo na folha para anexar.' : 'Nenhum anexo.';
  return '<section class="inventario" aria-labelledby="titulo-do-inventario"><h3 id="titulo-do-inventario">Inventário <small>'+anexos.length+
    '</small></h3><div class="espacos">'+espacos+novo+'</div><p class="descricao-do-item" aria-live="polite">'+dica+'</p></section>';
}

// Na mesa, a ficha é a coluna ao lado do texto e fica aberta; em Espiar, recolhida por padrão, com o resumo.
function fichaDaNota(nota) {
  const livre = podeMoverNoKanban();
  const edicao = edicaoDaFicha(nota);
  const atributos = atributosDaNota(nota);
  const anexos = anexosDaNota(nota.texto);
  const aberta = folha.modo === 'mesa' || folha.fichaAberta || Boolean(edicao);
  const destaque = atributos.filter(({chave, forma}) => ['status', 'prazo', 'data', 'contexto'].includes(Dominio.paraComparar(chave)) && forma !== 'outro')
    .slice(0, 2).map(atributo => atributo.chave+' '+(atributo.forma === 'data' && Dominio.dataValida(atributo.valor ?? '') ? curto(atributo.valor) : atributo.valor ?? '—'));
  const resumo = [...destaque, quantidade(anexos.length, 'anexo', 'anexos')].join(' · ');
  const linhas = atributos.map(atributo => linhaDoAtributo(nota, atributo, edicao, livre)).join('');
  const nova = edicao?.nova ? '<div class="atributo editando novo"><form class="editor-do-atributo" data-novo'+(folha.gravandoFicha ? ' inert' : '')+'>'+
    '<input name="chave" value="'+escapar(edicao.rascunhoChave ?? '')+'" placeholder="nome" aria-label="Nome do atributo" autocomplete="off">'+
    '<input name="valor" value="'+escapar(edicao.rascunho ?? '')+'" placeholder="valor" aria-label="Valor do atributo" autocomplete="off">'+
    '<div class="acoes-do-editor"><button type="submit" class="salvar">'+(folha.gravandoFicha ? 'Gravando…' : 'Adicionar')+'</button>'+
    '<button type="button" data-cancelar-atributo>Cancelar</button></div></form></div>' : '';
  return '<aside class="lado-da-nota"><details class="ficha"'+(aberta ? ' open' : '')+'><summary><span class="titulo-da-ficha">Ficha</span>'+
    '<span class="resumo-da-ficha">'+escapar(resumo)+'</span></summary><dl class="atributos">'+
    (linhas || (nova ? '' : '<p class="vazio">Nenhum atributo.</p>'))+nova+'</dl>'+
    (livre && !edicao?.nova ? '<button type="button" class="novo-atributo" data-novo-atributo>+ Atributo</button>' : '')+
    inventarioDaNota(nota, anexos, livre)+'</details></aside>';
}

function notaDaFolha() {
  return folha.aberta ? indice.porCaminho.get(folha.caminho) : null;
}

async function salvarNaFicha(nota, alteracoes, chave) {
  if (folha.gravandoFicha) return;
  if (!podeMoverNoKanban()) { mostrarRecado('Pasta aberta somente para leitura. Para editar a ficha, abra o vault com permissão de escrita.', true); return; }
  const acesso = acessoAoVault;
  folha.gravandoFicha = true;
  desenharFolha();
  let salva = false;
  try {
    const gravada = await gravarNoVault(nota, fonte => Dominio.mudarPropriedadesNoDisco(fonte, nota, () => alteracoes),
      'Autorize a edição da pasta para mudar a ficha.');
    if (!gravada) return;
    folha.edicao = null;
    const onde = gravada.noVault ? ' · salvo no vault' : ' · só nesta sessão (exemplo)';
    if (gravada.conflito) mostrarRecado('A nota mudou fora do EON. A ficha já mostra a versão do vault; confira antes de editar de novo.', true);
    else {
      salva = !gravada.semMudancas;
      mostrarRecado((gravada.semMudancas ? 'Nada mudou em “' : 'Ficha: “')+chave+'”'+(gravada.semMudancas ? '' : onde));
    }
  } catch (erro) {
    if (acesso === acessoAoVault) mostrarRecado(erro instanceof DOMException ? 'Falha ao acessar a nota. Confira a permissão do vault e tente novamente.' : erro.message, true);
  } finally {
    folha.gravandoFicha = false;
    folha.atributoSalvo = salva ? chave : null;
    desenhar();
    folha.atributoSalvo = null;
    const alvo = $('#conteudo-da-folha [data-editar-atributo="'+CSS.escape(chave)+'"],#conteudo-da-folha [data-alternar-atributo="'+CSS.escape(chave)+'"]') ??
      $('#conteudo-da-folha .editor-do-atributo [name]') ?? $('#conteudo-da-folha [data-novo-atributo]');
    alvo?.focus({preventScroll:true});
  }
}

// Os arquivos do vault que não são notas, para achar cada anexo citado. Lidos uma vez por vault na tela.
async function caminhosDosArquivos(pasta, prefixo = '') {
  const achados = [], subpastas = [];
  for await (const [nome, item] of pasta.entries()) {
    if (nome.startsWith('.')) continue;
    if (item.kind === 'directory') subpastas.push(caminhosDosArquivos(item, prefixo+nome+'/'));
    else if (!/\.md$/i.test(nome)) achados.push(prefixo+nome);
  }
  return achados.concat(...await Promise.all(subpastas));
}

function carregarArquivosDoVault() {
  const acesso = acessoAoVault, fonte = fonteDoExemplo;
  if (carregandoArquivos?.acesso === acesso && carregandoArquivos.fonte === fonte) return carregandoArquivos.promessa;
  const promessa = (async () => {
    if (!acesso) return (await fonte.listar({pularPasta:() => false})).map(({caminho}) => caminho).filter(c => !/\.md$/i.test(c));
    if (acesso.pasta) return caminhosDosArquivos(acesso.pasta);
    return (acesso.arquivos ?? []).map(({caminho}) => caminho).filter(c => !/\.md$/i.test(c));
  })().then(caminhos => {
    if (acesso !== acessoAoVault || fonte !== fonteDoExemplo) return;
    arquivosDoVault = {acesso, fonte, caminhos};
    if (folha.aberta) desenharFolha();
  }).catch(() => {
    if (acesso === acessoAoVault) arquivosDoVault = {acesso, fonte, caminhos:[]};
  });
  carregandoArquivos = {acesso, fonte, promessa};
  return promessa;
}

async function bytesDoAnexo(caminho) {
  const acesso = acessoAoVault;
  if (!acesso) return fonteDoExemplo.lerBytes(caminho);
  if (acesso.fonte) return acesso.fonte.lerBytes(caminho);
  return acesso.arquivos?.find(arquivo => arquivo.caminho === caminho)?.obter() ?? null;
}

// A miniatura é a imagem reduzida a 12 × 12 pixels e ampliada sem suavizar: um mosaico, como o resto do EON.
async function gerarMiniaturas(caminhos) {
  for (const caminho of caminhos) miniaturasDosAnexos.set(caminho, null);
  let alguma = false;
  await Promise.all(caminhos.map(async caminho => {
    try {
      const arquivo = await bytesDoAnexo(caminho);
      if (!arquivo || arquivo.size > 20e6 || typeof createImageBitmap !== 'function') return;
      const imagem = await createImageBitmap(arquivo);
      const lado = Math.min(imagem.width, imagem.height);
      const tela = document.createElement('canvas');
      tela.width = tela.height = 12;
      tela.getContext('2d').drawImage(imagem, (imagem.width - lado) / 2, (imagem.height - lado) / 2, lado, lado, 0, 0, 12, 12);
      imagem.close?.();
      miniaturasDosAnexos.set(caminho, tela.toDataURL('image/png'));
      alguma = true;
    } catch {}
  }));
  if (alguma && folha.aberta) desenharFolha();
}

// A imagem embutida (![[foto.png]]) aparece no corpo da nota como data: URL, a única origem de imagem
// que a página aceita. Até 8 MB; acima disso, ela fica como botão que abre o arquivo.
async function carregarImagemDoAnexo(caminho) {
  imagensDosAnexos.set(caminho, null);
  try {
    const arquivo = await bytesDoAnexo(caminho);
    const tipo = arquivo?.type || tiposDosArquivos[extensaoDe(caminho)];
    if (!arquivo || arquivo.size > 8e6 || !tipo?.startsWith('image/')) return;
    const endereco = await new Promise((pronto, falha) => {
      const leitor = new FileReader();
      leitor.onload = () => pronto(leitor.result);
      leitor.onerror = falha;
      leitor.readAsDataURL(new Blob([arquivo], {type:tipo}));
    });
    imagensDosAnexos.set(caminho, endereco);
    if (folha.aberta) desenharFolha();
  } catch {}
}

function anexoNoTexto(nota, alvo, {embutido, rotulo}) {
  const arquivos = arquivosConhecidos();
  if (!arquivos) carregarArquivosDoVault();
  const caminho = arquivos ? arquivoDoAnexo({alvo}, arquivos, nota.caminho) : null;
  const tipo = tipoDoAnexo(alvo);
  if (embutido && tipo === 'imagem' && caminho) {
    if (!imagensDosAnexos.has(caminho)) carregarImagemDoAnexo(caminho);
    const imagem = imagensDosAnexos.get(caminho);
    if (imagem) return '<button type="button" class="imagem-md" data-abrir-anexo="'+escapar(caminho)+'" aria-label="'+escapar('Abrir '+rotulo)+
      '"><img src="'+imagem+'" alt="'+escapar(rotulo)+'"></button>';
  }
  const estado = caminho ? '' : arquivos ? ' sumido' : ' procurando';
  return '<button type="button" class="anexo-md'+estado+'" data-abrir-anexo="'+escapar(caminho ?? '')+'" title="'+
    escapar(caminho ?? (arquivos ? 'Não encontrado no vault' : 'Procurando no vault…'))+'">'+icone(iconeDoAnexo(tipo))+escapar(rotulo)+'</button>';
}

const tiposDosArquivos = {pdf:'application/pdf', png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', webp:'image/webp',
  svg:'image/svg+xml', txt:'text/plain', csv:'text/csv', mp3:'audio/mpeg', mp4:'video/mp4', webm:'video/webm'};

async function abrirAnexo(caminho) {
  if (!caminho) { mostrarRecado('Esse anexo não foi encontrado no vault.', true); return; }
  try {
    const arquivo = await bytesDoAnexo(caminho);
    if (!arquivo) { mostrarRecado('Esse anexo não foi encontrado no vault.', true); return; }
    const tipo = arquivo.type || tiposDosArquivos[extensaoDe(caminho)] || 'application/octet-stream';
    const endereco = URL.createObjectURL(new Blob([arquivo], {type:tipo}));
    const aba = window.open(endereco, '_blank');
    if (aba) aba.opener = null;
    else {
      // Sem aba nova (janelas bloqueadas), o arquivo vai para os downloads, com o nome dele.
      const link = Object.assign(document.createElement('a'), {href:endereco, download:caminho.slice(caminho.lastIndexOf('/') + 1)});
      document.body.append(link);
      link.click();
      link.remove();
      mostrarRecado('O navegador bloqueou a aba nova; o anexo foi para os downloads.');
    }
    setTimeout(() => URL.revokeObjectURL(endereco), 120000);
  } catch {
    mostrarRecado('Não foi possível ler o anexo. Confira a permissão do vault.', true);
  }
}

// Anexar: o arquivo entra na pasta de anexos com um nome livre, e o link vai para o fim da nota.
// O EON nunca grava por cima de um arquivo; se a nota mudou fora dele, o arquivo fica e o link não entra.
async function anexarArquivos(arquivos) {
  if (!arquivos.length || folha.gravandoFicha) return;
  if (!podeMoverNoKanban()) { mostrarRecado('Pasta aberta somente para leitura. Para anexar, abra o vault com permissão de escrita.', true); return; }
  const acesso = acessoAoVault;
  folha.gravandoFicha = true;
  mostrarRecado(arquivos.length === 1 ? 'Anexando '+arquivos[0].name+'…' : 'Anexando '+arquivos.length+' arquivos…');
  const anexados = [], paraAEscrita = [];
  try {
    await carregarArquivosDoVault();
    for (const arquivo of arquivos) {
      const nota = notaDaFolha();
      if (!nota || acesso !== acessoAoVault) break;
      let criado = null;
      const gravada = await gravarNoVault(nota, async fonte => {
        const escolhida = indice.organizacao.anexos;
        const app = escolhida ? null : await fonte.ler('.obsidian/app.json').catch(() => null);
        const pasta = pastaDosAnexos(app?.texto, nota.caminho, escolhida);
        const conhecidos = arquivosConhecidos() ?? [];
        const naPasta = conhecidos.filter(c => Dominio.paraComparar(c.slice(0, Math.max(0, c.lastIndexOf('/')))) === Dominio.paraComparar(pasta));
        const ocupados = naPasta.map(c => c.slice(c.lastIndexOf('/') + 1));
        let caminho = null;
        for (let tentativa = 0; tentativa < 5 && !criado; tentativa++) {
          const nome = nomeDeAnexoLivre(arquivo.name, ocupados);
          caminho = pasta ? pasta+'/'+nome : nome;
          // O próprio arquivo (um Blob): a fonte da pasta grava em fluxo, a de memória lê os bytes.
          if (await fonte.criarComBytes(caminho, arquivo)) criado = caminho;
          else ocupados.push(nome);
        }
        if (!criado) return {tipo:'recusada', motivo:'Não foi possível escolher um nome livre para “'+arquivo.name+'”.'};
        conhecidos.push(criado);
        const link = linkDoAnexo(criado, conhecidos.map(c => c.slice(c.lastIndexOf('/') + 1)));
        // No modo Escrever, o link entra no lugar do cursor e vai para o disco com o texto.
        if (folha.escrita?.caminho === nota.caminho) { paraAEscrita.push(link); return {tipo:'sem-mudancas'}; }
        return Dominio.naVezDoArquivo(fonte, nota.caminho, async aberto => {
          const aberta = await aberto.abrir();
          if (!aberta || !Dominio.mesmaVersao(aberta.versao, nota.versao)) return {tipo:'conflito', noDisco:aberta};
          if (aberta.bloqueio) return {tipo:'recusada', motivo:aberta.bloqueio};
          return aberto.salvar(aberta, acrescentarNoFim(aberta.texto, link));
        });
      }, 'Autorize a edição da pasta para anexar o arquivo.');
      if (!gravada) break;
      if (gravada.conflito) {
        mostrarRecado('O arquivo foi salvo em '+criado+', mas a nota mudou fora do EON e o link não entrou. Confira a nota.', true);
        break;
      }
      const barra = criado.lastIndexOf('/');
      anexados.push({nome:criado.slice(barra + 1), pasta:barra < 0 ? '' : criado.slice(0, barra), noVault:gravada.noVault});
    }
    if (paraAEscrita.length) inserirNaEscrita(paraAEscrita.join('\n'));
    if (anexados.length) {
      const pasta = anexados[0].pasta ? ' em '+anexados[0].pasta : ' na raiz do vault';
      const onde = anexados[0].noVault ? pasta : pasta+' · só nesta sessão (exemplo)';
      mostrarRecado((anexados.length === 1 ? 'Anexado: '+anexados[0].nome : quantidade(anexados.length, 'arquivo anexado', 'arquivos anexados'))+onde);
    }
  } catch (erro) {
    if (acesso === acessoAoVault) mostrarRecado(erro instanceof DOMException ? 'Falha ao gravar o anexo. Confira a permissão do vault e tente novamente.' : erro.message, true);
  } finally {
    folha.gravandoFicha = false;
    folha.fichaAberta = true;
    desenhar();
  }
}

// O $ de tela.js ainda não existe quando este arquivo carrega: os ouvintes usam o document.
const escolhaDeAnexo = Object.assign(document.createElement('input'), {type:'file', multiple:true, hidden:true});
document.body.append(escolhaDeAnexo);
escolhaDeAnexo.addEventListener('change', () => { anexarArquivos([...escolhaDeAnexo.files]); escolhaDeAnexo.value = ''; });

document.addEventListener('click', evento => {
  const botao = evento.target.closest('#folha button');
  if (!botao) return;
  const nota = notaDaFolha();
  if (!nota) return;
  const d = botao.dataset;
  if (d.editarAtributo !== undefined) {
    const atributo = atributosDaNota(nota).find(({chave}) => chave === d.editarAtributo);
    if (!atributo) return;
    folha.edicao = {caminho:nota.caminho, chave:atributo.chave, rascunho:rascunhoDoAtributo(atributo)};
    desenharFolha();
    const campo = $('#conteudo-da-folha .editor-do-atributo [name="valor"]');
    campo?.focus();
    campo?.select?.();
  } else if (d.alternarAtributo !== undefined) {
    const atributo = atributosDaNota(nota).find(({chave}) => chave === d.alternarAtributo);
    if (atributo) salvarNaFicha(nota, [alteracaoDoAtributo(atributo.chave, 'booleano', atributo.valor ? 'false' : 'true')], atributo.chave);
  } else if (d.novoAtributo !== undefined) {
    folha.edicao = {caminho:nota.caminho, nova:true, rascunho:'', rascunhoChave:''};
    desenharFolha();
    $('#conteudo-da-folha .editor-do-atributo [name="chave"]')?.focus();
  } else if (d.cancelarAtributo !== undefined) {
    const chave = folha.edicao?.chave;
    folha.edicao = null;
    desenharFolha();
    (chave ? $('#conteudo-da-folha [data-editar-atributo="'+CSS.escape(chave)+'"]') : $('#conteudo-da-folha [data-novo-atributo]'))?.focus();
  } else if (d.removerAtributo !== undefined && folha.edicao?.chave) {
    if (!folha.edicao.confirmarRemocao) {
      folha.edicao.confirmarRemocao = true;
      desenharFolha();
      $('#conteudo-da-folha [data-remover-atributo]')?.focus();
    } else salvarNaFicha(nota, [{chave:folha.edicao.chave, valor:null}], folha.edicao.chave);
  } else if (d.abrirAnexo !== undefined) abrirAnexo(d.abrirAnexo);
  else if (d.anexar !== undefined) escolhaDeAnexo.click();
});

document.addEventListener('submit', evento => {
  const form = evento.target.closest('#folha .editor-do-atributo');
  if (!form) return;
  evento.preventDefault();
  const nota = notaDaFolha();
  if (!nota) return;
  const valor = form.elements.valor.value;
  if ('novo' in form.dataset) {
    const novo = atributoNovo(form.elements.chave.value, valor);
    if (novo.erro) { mostrarRecado(novo.erro, true); form.elements.chave.focus(); return; }
    if (atributosDaNota(nota).some(({chave}) => Dominio.paraComparar(chave) === Dominio.paraComparar(novo.alteracao.chave))) {
      mostrarRecado('A nota já tem o atributo “'+novo.alteracao.chave+'”. Edite o valor dele na ficha.', true);
      return;
    }
    salvarNaFicha(nota, [novo.alteracao], novo.alteracao.chave);
  } else salvarNaFicha(nota, [alteracaoDoAtributo(form.dataset.chave, form.dataset.forma, valor)], form.dataset.chave);
});

document.addEventListener('input', evento => {
  const campo = evento.target.closest?.('#folha .editor-do-atributo [name]');
  if (!campo || !folha.edicao) return;
  if (campo.name === 'chave') folha.edicao.rascunhoChave = campo.value;
  else folha.edicao.rascunho = campo.value;
});

document.addEventListener('keydown', evento => {
  if (evento.key !== 'Escape' || !evento.target.closest?.('#folha .editor-do-atributo')) return;
  evento.preventDefault();
  evento.stopPropagation();
  evento.target.closest('.editor-do-atributo').querySelector('[data-cancelar-atributo]')?.click();
}, true);

document.addEventListener('toggle', evento => {
  if (evento.target.matches?.('#folha .ficha') && folha.modo !== 'mesa') folha.fichaAberta = evento.target.open;
}, true);

// O nome do item sob o cursor aparece embaixo dos espaços, como a descrição de um item num jogo.
for (const tipo of ['mouseover', 'focusin']) {
  document.addEventListener(tipo, evento => {
    const espaco = evento.target.closest?.('#folha .espaco');
    if (espaco) espaco.closest('.inventario').querySelector('.descricao-do-item').textContent = espaco.dataset.descricao;
  });
}

// Soltar arquivos em qualquer lugar da folha anexa à nota aberta.
const folhaDosAnexos = document.getElementById('folha');
const trazArquivos = evento => [...(evento.dataTransfer?.types ?? [])].includes('Files');
folhaDosAnexos.addEventListener('dragover', evento => {
  if (!trazArquivos(evento) || !folha.aberta) return;
  evento.preventDefault();
  evento.dataTransfer.dropEffect = podeMoverNoKanban() ? 'copy' : 'none';
  folhaDosAnexos.classList.add('recebe-anexo');
});
folhaDosAnexos.addEventListener('dragleave', evento => {
  if (!folhaDosAnexos.contains(evento.relatedTarget)) folhaDosAnexos.classList.remove('recebe-anexo');
});
folhaDosAnexos.addEventListener('drop', evento => {
  if (!trazArquivos(evento)) return;
  evento.preventDefault();
  folhaDosAnexos.classList.remove('recebe-anexo');
  anexarArquivos([...evento.dataTransfer.files]);
});
