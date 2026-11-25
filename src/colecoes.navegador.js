let temaAberto = '';
let pastaAberta = '';
let limiteDaColecao = 60;
let consultaDeNovidades = null;

// As páginas de pasta: as quatro do PARA que têm página e os lugares próprios que estão no menu.
const PAGINAS_DE_PASTA = ['entrada', 'areas', 'resources', 'archive'];
const lugarProprio = id => indice?.listaDeLugares?.find(lugar => lugar.proprio && lugar.id === id) ?? null;
const ehPaginaDePasta = id => PAGINAS_DE_PASTA.includes(id) || Boolean(lugarProprio(id)?.menu);
const raizDaPagina = id => lugarProprio(id)?.pasta ?? indice.organizacao.pastas[id];
const nomeDaPagina = id => lugarProprio(id)?.nome ?? nomes[id];

function itensDaColecao(id, notas, mensagem) {
  const linhas = notas.slice(0,limiteDaColecao).map(nota => {
    const data = id === 'novidades' && diaDaEdicao(nota);
    return botaoNota(nota, '<span class="icone-lista">'+icone(id)+'</span><span><strong>'+escapar(nota.titulo)+'</strong><small>'+
      (data ? escapar(porExtenso(data,{day:'numeric',month:'short',year:'numeric'}))+' · ' : '')+
      escapar(nota.caminho)+'</small></span><span class="seta" aria-hidden="true">↗</span>','linha-colecao');
  }).join('');
  return '<div class="lista-colecao">'+(linhas||vazio(mensagem))+'</div>'+
    (notas.length > limiteDaColecao ? '<button class="neutro" data-mais-colecao>Mostrar mais</button>' : '');
}

function telaDaColecao(id) {
  if (id === 'novidades') return telaDeNovidades();
  if (id === 'entrada' && triando()) return telaDaTriagem();
  const proprio = lugarProprio(id);
  const raiz = raizDaPagina(id);
  const pasta = pastaAberta || raiz;
  const naRaiz = Dominio.paraComparar(pasta) === Dominio.paraComparar(raiz);
  const {pastas, notas} = conteudoDaPasta(indice.colecoes[id], acessoAoVault?.pastas ?? [], pasta);
  const capa = id === 'areas' ? 'projetos' : 'notas';
  const cartoes = pastas.map(filha => '<button class="cartao" draggable="true" data-abrir-pasta="'+escapar(filha.caminho)+'">'+
    quadroDaCapa(filha.caminho)+
    '<span class="corpo-cartao"><strong>'+escapar(filha.nome)+'</strong><span>'+quantidade(filha.total,'nota','notas')+
    '</span></span></button>').join('');
  const painelDasPastas = pastas.length ? '<section class="painel colecao" aria-labelledby="titulo-pastas">'+
    '<header><h2 id="titulo-pastas">Pastas <small>'+pastas.length+'</small></h2></header>'+
    '<div class="grade cartoes-pastas">'+cartoes+'</div></section>' : '';
  const painelDasNotas = notas.length ? '<section class="painel colecao" aria-labelledby="titulo-notas-da-pasta">'+
    '<header><h2 id="titulo-notas-da-pasta">Notas nesta pasta <small>'+notas.length+'</small></h2></header>'+
    itensDaColecao(id,notas,'')+'</section>' : '';
  const total = indice.colecoes[id].length;
  const detalhe = !naRaiz ? '' : id === 'entrada' ? (total ? quantidade(total,'nota para processar','notas para processar') : 'Caixa vazia') : quantidade(total,'nota','notas');
  // O lugar próprio não tem cena de lugar: a capa dele é a da pasta, como nas subpastas.
  // Na raiz da Entrada, a cena do correio ganha a pilha de cartas e a página, o botão de triar.
  const naEntrada = id === 'entrada' && naRaiz;
  const extra = naEntrada ? pilhaDeCartas(total, 0, indice.colecoes.entrada.filter(ehCarta).length) : '';
  return banner(capa,naRaiz ? nomeDaPagina(id) : pasta.split('/').at(-1),detalhe,naRaiz && !proprio ? '' : pasta,naRaiz && !proprio ? id : '',naRaiz ? '' : pasta,{extra})+
    (naEntrada && total ? botaoDeTriar() : '')+
    (painelDasPastas+painelDasNotas || '<div class="painel">'+vazio('Nenhuma nota ou subpasta visível nesta pasta.')+'</div>');
}

function telaDeNovidades() {
  const lista = indice.colecoes.novidades;
  const temas = indice.organizacao.temas;
  const chips = temas.length ? '<div class="abas temas" aria-label="Temas de interesse">'+['', ...temas].map(tema =>
    '<button data-tema="'+escapar(tema)+'" aria-pressed="'+(temaAberto === tema)+'">'+escapar(tema || 'Todos')+'</button>').join('')+'</div>' : '';
  const achadas = temaAberto ? new Set(BuscaDoVault.buscar(lista,temaAberto)) : null;
  const mostrar = achadas ? lista.filter(n => achadas.has(n)) : lista;
  const pasta = indice.organizacao.pastas.novidades;
  return banner('tarefas',nomes.novidades,quantidade(lista.length,'edição','edições'),'','novidades')+
    '<section class="painel colecao"><header><h2>Edições <small>'+quantidade(mostrar.length,'edição','edições')+'</small></h2></header>'+
    '<p class="detalhe-colecao">'+(acessoAoVault?.pasta ?
      'Enquanto Novidades estiver aberta, o painel verifica a pasta a cada minuto.' : exemplo ?
      'Esta edição faz parte do vault de exemplo.' : 'Para receber edições mais recentes, abra a pasta do vault novamente.')+'</p>'+
    chips+itensDaColecao('novidades',mostrar,temaAberto ? 'Nenhuma edição para este tema.' : 'Nenhuma nota em '+pasta+'. Você pode escolher outra pasta em Ajustes.')+
    '<p id="estado-novidades" role="status"></p></section>';
}

function abrirPastaDaColecao(caminho) {
  const anterior = pastaAberta;
  pastaAberta = caminho;
  limiteDaColecao = 60;
  desenhar('pagina');
  window.scrollTo(0,0);
  const origem = anterior && $('#principal').querySelector('[data-abrir-pasta="'+CSS.escape(anterior)+'"].cartao');
  (origem || $('#principal')).focus({preventScroll:true});
}

document.addEventListener('click', evento => {
  const pasta = evento.target.closest('[data-abrir-pasta]');
  if (pasta) return abrirPastaDaColecao(pasta.dataset.abrirPasta);
  const botao = evento.target.closest('button[data-tema],[data-mais-colecao]');
  if (!botao) return;
  if (botao.hasAttribute('data-tema')) { temaAberto = botao.dataset.tema; limiteDaColecao = 60; }
  else limiteDaColecao += 60;
  desenhar();
  const alvo = [...document.querySelectorAll('button[data-tema],[data-mais-colecao]')].find(b =>
    b.dataset.tema === botao.dataset.tema && b.hasAttribute('data-mais-colecao') === botao.hasAttribute('data-mais-colecao'));
  (alvo ?? $('#principal')).focus({preventScroll:true});
});

// A consulta lê apenas Markdown local. O seletor de arquivos entrega uma fotografia do vault.
async function arquivosDaColecao(raiz, caminho) {
  let pasta = raiz;
  let prefixo = '';
  for (const parte of caminho.split('/')) {
    try { pasta = await pasta.getDirectoryHandle(parte); }
    catch (erro) {
      if (erro.name !== 'NotFoundError') throw erro;
      let encontrada;
      for await (const [nome, item] of pasta.entries()) {
        if (item.kind === 'directory' && Dominio.paraComparar(nome) === Dominio.paraComparar(parte)) { encontrada=item; break; }
      }
      if (!encontrada) return [];
      pasta = encontrada;
    }
    prefixo += pasta.name + '/';
  }
  return arquivosDaPasta(pasta, prefixo);
}

async function relerNovidades() {
  const acesso = acessoAoVault;
  if (pagina !== 'novidades' || !acesso?.pasta || document.hidden || consultaDeNovidades === acesso) return;
  const base = indice;
  const caminho = base.organizacao.pastas.novidades;
  consultaDeNovidades = acesso;
  try {
    const candidatas = await arquivosDaColecao(acesso.pasta, caminho);
    const antigas = base.notas.filter(n => estaNaColecao(n.caminho, caminho));
    const atuais = [];
    let alterada = candidatas.length !== antigas.length;
    let configuracao;
    for (const {caminho:arquivo, obter} of candidatas) {
      const anterior = base.porCaminho.get(arquivo);
      const lido = await obter();
      if (anterior && lido.size === anterior.versao.tamanho && lido.lastModified === anterior.versao.modificadoEm) {
        atuais.push(anterior);
      } else {
        if (!configuracao) {
          const cfg = await Dominio.fonteDaPasta(acesso.pasta).ler('.eon/config.md');
          configuracao = Dominio.lerConfiguracao(cfg?.texto ?? '');
        }
        atuais.push(interpretarArquivo(arquivo,await lido.text(),configuracao,lido.lastModified,lido.size));
        alterada = true;
      }
    }
    if (base !== indice || acesso !== acessoAoVault || pagina !== 'novidades') return;
    if (alterada) {
      const fora = base.notas.filter(n => !estaNaColecao(n.caminho,caminho));
      indice = montarIndice([...fora,...atuais],base.configuracaoDaDiaria,hoje,base.organizacao,base.pastas);
      const foco = document.activeElement?.dataset;
      desenhar();
      const destino = foco?.nota ? '[data-nota="'+CSS.escape(foco.nota)+'"]' :
        foco?.tema !== undefined ? '[data-tema="'+CSS.escape(foco.tema)+'"]' : '';
      if (destino) $('#principal').querySelector(destino)?.focus({preventScroll:true});
    }
    $('#estado-novidades').textContent = '';
  } catch {
    if (acesso === acessoAoVault && pagina === 'novidades') $('#estado-novidades').textContent =
      'A leitura da pasta falhou. As edições da última leitura continuam disponíveis.';
  } finally { if (consultaDeNovidades === acesso) consultaDeNovidades = null; }
}

window.addEventListener('focus', relerNovidades);
document.addEventListener('visibilitychange', () => { if (!document.hidden) relerNovidades(); });
