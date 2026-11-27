let observadorDasCapas;
const escolhasNoFormulario = new WeakMap();
const cenariosPorIndice = new WeakMap();

function distribuicaoNoVault(escolhas) {
  const definitiva = escolhas === indice.organizacao.capas;
  if (definitiva && cenariosPorIndice.has(indice)) return cenariosPorIndice.get(indice);
  const pastas = new Set(acessoAoVault?.pastas);
  for (const nota of indice.notas) {
    const barra = nota.caminho.lastIndexOf('/');
    if (barra >= 0) pastas.add(nota.caminho.slice(0, barra));
  }
  for (const projeto of indice.projetos) pastas.add(caminhoDaCapaDoProjeto(projeto));
  const distribuicao = distribuirCenarios(pastas, escolhas);
  if (definitiva) cenariosPorIndice.set(indice, distribuicao);
  return distribuicao;
}

// A cena fixa de um lugar do menu (a raiz de Áreas, Recursos, Arquivo, Entrada ou Novidades).
function quadroDoLugar(id) {
  return '<span class="quadro-da-pasta capa-da-pasta" data-quadro-pasta="" data-lugar="'+cenasDosLugares[id]+'" aria-hidden="true"></span>';
}
function cenaDoLugar(lugar) {
  return {tema:'lugar', cenario:lugar, semente:sementeDaCapa(lugar), cores:ilustracoesDasPastas[lugar].cores};
}

function quadroDaCapa(caminho, classe = 'faixa-projeto') {
  return '<span class="quadro-da-pasta '+classe+'" data-quadro-pasta="'+escapar(caminho)+'" aria-hidden="true"></span>';
}

// A arte é pintada em 288×96 e mostrada em escala inteira de pixels da tela: cada pixel da arte vira um
// quadrado igual, sem coluna mais larga que a vizinha. Ela cobre o quadro, centrada, e as bordas sobram.
const escalaDasCapas = new ResizeObserver(entradas => {
  const tela = devicePixelRatio || 1;
  for (const {target, contentRect:{width, height}} of entradas) {
    if (!width || !height) continue;
    const escala = Math.ceil(Math.max(width/larguraDaArte, height/alturaDaArte)*tela - .001)/tela;
    const medida = (total, arte) => [arte*escala+'px', Math.round((total - arte*escala)/2*tela)/tela+'px'];
    const [largura, x] = medida(width, larguraDaArte), [altura, y] = medida(height, alturaDaArte);
    Object.entries({'--largura-da-arte':largura, '--altura-da-arte':altura, '--sobra-x':x, '--sobra-y':y})
      .forEach(([nome, valor]) => target.style.setProperty(nome, valor));
  }
});

function pintarQuadroDaPasta(quadro, escolhas, emMovimento = false) {
  const cena = quadro.dataset.lugar ? cenaDoLugar(quadro.dataset.lugar) :
    composicaoDaCapa(quadro.dataset.quadroPasta, escolhas, distribuicaoNoVault(escolhas));
  function camada(classe) {
    // A tela tem FINO_DAS_CAPAS pixels por unidade da grade; o contexto já sai escalado para a grade de 288 × 96.
    const canvas = document.createElement('canvas');
    canvas.width = larguraDaArte * FINO_DAS_CAPAS;
    canvas.height = alturaDaArte * FINO_DAS_CAPAS;
    canvas.className = classe;
    quadro.append(canvas);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(FINO_DAS_CAPAS, 0, 0, FINO_DAS_CAPAS, 0, 0);
    return ctx;
  }
  quadro.replaceChildren();
  escalaDasCapas.observe(quadro);
  const paisagem = camada('paisagem-em-pixels');
  pintarPaisagem(paisagem, cena);
  quadro.dataset.tema = cena.tema;
  quadro.dataset.cenario = cena.cenario;
  quadro.dataset.efeito = ilustracoesDasPastas[cena.cenario]?.efeito ?? '';
  pintarMovimentoDaCapa(emMovimento ? camada('movimento-em-pixels') : paisagem, cena);
  return cena;
}

function mostrarCapasDasPastas(principal) {
  observadorDasCapas?.disconnect();
  const escolhas = indice.organizacao.capas;
  const destaque = principal.querySelector('.banner [data-quadro-pasta]');
  const cores = destaque && pintarQuadroDaPasta(destaque, escolhas, true).cores;
  for (const [i, variavel] of [[2,'--luz-da-capa'],[5,'--meio-da-capa'],[8,'--halo']]) {
    if (cores) document.body.style.setProperty(variavel, cores[i]);
    else document.body.style.removeProperty(variavel);
  }
  const cartoes = principal.querySelectorAll(':is(.cartao,.cartao-kanban) [data-quadro-pasta]');
  if (cartoes.length) {
    observadorDasCapas = new IntersectionObserver((entradas, observador) => {
      for (const {target, isIntersecting} of entradas) {
        if (!isIntersecting || !target.isConnected) continue;
        pintarQuadroDaPasta(target, escolhas);
        observador.unobserve(target);
      }
    }, {rootMargin:'240px'});
    cartoes.forEach(cartao => observadorDasCapas.observe(cartao));
  }
}

function editorDoTema(seletorDePasta = '') {
  const temas = Object.entries(temasDasCapas).map(([id, nome]) => '<option value="'+id+'">'+nome+'</option>').join('');
  return '<div class="editor-de-capa"><div>'+
    '<div class="campos-da-capa">'+seletorDePasta+'<label>Tema<select class="seletor-eon" id="tema-da-capa"><option value="">Automático</option>'+
    temas+'</select></label></div></div>'+quadroDaCapa('', 'previa-da-pasta')+'</div>';
}

function camposDasCapas(pastasConhecidas, selecionada) {
  const raizes = [...['entrada','areas','resources','archive'].map(id => indice.organizacao.pastas[id]),
    ...indice.listaDeLugares.filter(lugar => lugar.proprio && lugar.menu).map(lugar => lugar.pasta)];
  const pastas = temasDistintos([
    ...pastasConhecidas.filter(p => raizes.some(raiz => estaNaColecao(p, raiz))),
    ...indice.projetos.map(caminhoDaCapaDoProjeto)
  ]).sort((a, b) => a.localeCompare(b, 'pt-BR', {numeric:true}));
  if (!pastas.length) return '';
  const opcoes = pastas.map(p => '<option value="'+escapar(p)+'"'+
    (Dominio.paraComparar(p) === Dominio.paraComparar(selecionada) ? ' selected' : '')+'>'+escapar(p)+'</option>').join('');
  return editorDoTema('<label>Pasta<select class="seletor-eon" id="pasta-da-capa">'+opcoes+'</select></label>');
}

function atualizarPreviaDaPasta(form, mudouTema = false) {
  const caminho = form.dataset.pasta || form.querySelector('#pasta-da-capa').value;
  const seletor = form.querySelector('#tema-da-capa');
  const chave = Dominio.paraComparar(caminho);
  let escolhas = escolhasNoFormulario.get(form);
  if (!escolhas) {
    escolhas = new Map(indice.organizacao.capas);
    escolhasNoFormulario.set(form, escolhas);
  }
  if (mudouTema) {
    if (seletor.value) escolhas.set(chave, {caminho, tema:seletor.value});
    else escolhas.delete(chave);
  }
  seletor.value = escolhas.get(chave)?.tema ?? '';
  const quadro = form.querySelector('.previa-da-pasta');
  quadro.dataset.quadroPasta = caminho;
  pintarQuadroDaPasta(quadro, escolhas);
}

document.addEventListener('change', evento => {
  if (evento.target.matches('#pasta-da-capa,#tema-da-capa')) {
    atualizarPreviaDaPasta(evento.target.form, evento.target.id === 'tema-da-capa');
  }
});
