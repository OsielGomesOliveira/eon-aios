// A caixa que marca a tarefa nas listas e os efeitos em pixels que acompanham a marca.
// Os efeitos moram em #efeitos, fora de #principal: o redesenho da tela não os interrompe.
const efeitosReduzidos = matchMedia('(prefers-reduced-motion: reduce)');
// Tempo da caixa e das faíscas. A tela só se redesenha depois dele, para a animação terminar inteira.
const DURACAO_DA_MARCA = 420;
const marcasPendentes = new Map();
const marcasGravadas = [];
const avisosDasMarcas = [];
let filaDasMarcas = Promise.resolve();
let redesenhoDasMarcas = 0;
let recadoSome = 0;

// Caixa de 16 × 16 pixels com os cantos arredondados em degrau; o visto é desenhado da esquerda para a direita.
const desenhoDaCaixa = {
  moldura: ['..############..','.##############.','###..........###','##............##','##............##','##............##','##............##','##............##',
    '##............##','##............##','##............##','##............##','##............##','###..........###','.##############.','..############..'],
  visto: ['................','................','................','................','............##..','...........###..','..........###...','..##.....###....',
    '..###...###.....','...###.###......','....#####.......','.....###........','......#.........','................','................','................']
};
const caixaEmPixels = '<svg class="caixa-pixel" aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">'+
  '<rect class="miolo" x="2" y="2" width="12" height="12"/><path class="moldura" d="'+caminhoEmPixels(desenhoDaCaixa.moldura)+
  '"/><path class="visto" d="'+caminhoEmPixels(desenhoDaCaixa.visto)+'"/></svg>';

function feitaNaTela(item) {
  const chave = chaveDaTarefa(item);
  return marcasPendentes.has(chave) ? marcasPendentes.get(chave) : item.tarefa.feita;
}

function caixaDaTarefa(item, feita) {
  const livre = podeMoverNoKanban();
  return '<button type="button" class="caixa-tarefa" role="checkbox" data-marcar="'+escapar(chaveDaTarefa(item))+
    '" aria-checked="'+feita+'" aria-label="'+escapar(textoDaTarefa(item.tarefa))+'"'+
    (livre ? '' : ' aria-disabled="true" title="Abra o vault com permissão de escrita para marcar tarefas"')+'>'+caixaEmPixels+'</button>';
}

function efeitosLigados() {
  return !efeitosReduzidos.matches && typeof Element.prototype.animate === 'function';
}

function pixelDeEfeito(x, y, largura, altura, cor) {
  const pixel = document.createElement('span');
  pixel.className = 'pixel-de-efeito';
  Object.assign(pixel.style, {left:Math.round(x)+'px', top:Math.round(y)+'px', width:largura+'px', height:altura+'px', background:cor});
  document.getElementById('efeitos').append(pixel);
  return pixel;
}

function animarPixel(pixel, quadros, opcoes) {
  const animacao = pixel.animate(quadros, opcoes);
  animacao.onfinish = animacao.oncancel = () => pixel.remove();
}

function soltarFaiscas(botao) {
  if (!efeitosLigados()) return;
  const caixa = botao.querySelector('svg').getBoundingClientRect();
  const x = caixa.left + caixa.width / 2, y = caixa.top + caixa.height / 2;
  const acento = getComputedStyle(botao).getPropertyValue('--acento').trim() || '#ffc4ab';
  [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].forEach(([dx, dy], i) => {
    const tamanho = i % 2 ? 2 : 4;
    const perto = 8, longe = dx && dy ? 18 : 22;
    const pixel = pixelDeEfeito(x - tamanho / 2, y - tamanho / 2, tamanho, tamanho, i % 3 ? acento : '#fff4eb');
    animarPixel(pixel, [
      {transform:'translate('+dx*perto+'px,'+dy*perto+'px)', opacity:1},
      {transform:'translate('+dx*longe+'px,'+dy*longe+'px)', opacity:0}
    ], {duration:360, easing:'steps(4, end)'});
  });
}

function soltarConfete(alvo) {
  if (!efeitosLigados() || !alvo) return;
  const caixa = alvo.getBoundingClientRect();
  const topo = Math.max(0, caixa.top);
  const cores = ['#ffc4ab','#ffd49c','#a7d9c4','#c9c5ff','#ee7873','#fff4eb'];
  for (let i = 0; i < 40; i++) {
    const x = caixa.left + 12 + Math.random() * Math.max(0, caixa.width - 24);
    const pixel = pixelDeEfeito(x, topo + 10 + Math.random() * 24, 6, i % 3 ? 6 : 8, cores[i % cores.length]);
    const queda = 140 + Math.random() * 160, deriva = (Math.random() - .5) * 70, salto = -(18 + Math.random() * 34);
    animarPixel(pixel, [
      {transform:'translate(0,0)', opacity:1},
      {transform:'translate('+deriva * .3+'px,'+salto+'px)', opacity:1, offset:.22},
      {transform:'translate('+deriva * .7+'px,'+queda * .5+'px) scaleY(.5)', opacity:1, offset:.62},
      {transform:'translate('+deriva+'px,'+queda+'px)', opacity:0}
    ], {duration:1100 + Math.random() * 500, delay:Math.random() * 160, easing:'steps(14, end)', fill:'backwards'});
  }
}

// acao: {rotulo, executar} vira um botão no recado (o Desfazer da Pena), que fica mais tempo à vista.
function mostrarRecado(texto, alerta = false, acao = null) {
  const recado = document.getElementById('recado');
  clearTimeout(recadoSome);
  recado.textContent = texto;
  if (acao) {
    const botao = Object.assign(document.createElement('button'), {type:'button', className:'acao-do-recado', textContent:acao.rotulo});
    botao.onclick = () => { recado.textContent = ''; acao.executar(); };
    recado.append(' ', botao);
  }
  recado.toggleAttribute('data-alerta', alerta);
  recado.classList.remove('surgiu');
  void recado.offsetWidth;
  recado.classList.add('surgiu');
  recadoSome = setTimeout(() => { recado.textContent = ''; }, acao ? 9000 : alerta ? 7000 : 2800);
}

// A caixa muda na hora; o arquivo é gravado logo depois, e a tela se redesenha quando a fila esvazia.
function mostrarMarca(botao, concluir) {
  const linha = botao.closest('.linha-tarefa,.tarefa-md');
  botao.setAttribute('aria-checked', String(concluir));
  linha?.toggleAttribute('data-feita', concluir);
  const alvos = [botao, linha].filter(Boolean);
  for (const alvo of alvos) alvo.classList.remove('anima-marca', 'anima-desmarca');
  void botao.offsetWidth;
  for (const alvo of alvos) alvo.classList.add(concluir ? 'anima-marca' : 'anima-desmarca');
  if (concluir) soltarFaiscas(botao);
}

// Um mapa por índice: o índice novo (depois de uma gravação ou releitura) refaz o mapa.
const tarefasPorChave = new WeakMap();
function itemDaChave(chave) {
  if (!tarefasPorChave.has(indice)) tarefasPorChave.set(indice, new Map(indice.tarefas.map(item => [chaveDaTarefa(item), item])));
  return tarefasPorChave.get(indice).get(chave);
}

function marcarTarefa(botao) {
  const chave = botao.dataset.marcar;
  if (marcasPendentes.has(chave)) return;
  const item = itemDaChave(chave);
  if (!item) return;
  if (!podeMoverNoKanban()) {
    mostrarRecado('Pasta aberta somente para leitura. Para marcar tarefas, abra o vault com permissão de escrita.', true);
    return;
  }
  const concluir = !item.tarefa.feita;
  marcasPendentes.set(chave, concluir);
  mostrarMarca(botao, concluir);
  const pedido = {chave, concluir, inicio:performance.now(), texto:textoDaTarefa(item.tarefa), data:item.data};
  const acesso = acessoAoVault;
  filaDasMarcas = filaDasMarcas.then(() => gravarMarca(pedido, acesso));
}

// Uma marca por vez: a próxima relê a tarefa no índice já atualizado, com a versão nova da nota.
async function gravarMarca(pedido, acesso) {
  try {
    if (acesso !== acessoAoVault) return;
    const item = itemDaChave(pedido.chave);
    if (!item) throw new Error('A tarefa “'+pedido.texto+'” mudou de lugar na nota. A lista já mostra a versão do vault.');
    if (item.tarefa.feita === pedido.concluir) return;
    const gravada = await gravarEtapaNoVault(item, pedido.concluir ? 'feita' : 'aberta', 'Autorize a edição da pasta para marcar a tarefa.');
    if (!gravada) return;
    if (gravada.conflito) avisosDasMarcas.push('A nota “'+item.nota.titulo+'” mudou fora do EON. A versão do vault já está na tela; confira a tarefa.');
    else marcasGravadas.push({...pedido, noVault:gravada.noVault});
  } catch (erro) {
    if (acesso === acessoAoVault) avisosDasMarcas.push(erro instanceof DOMException ?
      'Falha ao acessar a nota. Confira a permissão do vault e tente novamente.' : erro.message);
  } finally {
    marcasPendentes.delete(pedido.chave);
    clearTimeout(redesenhoDasMarcas);
    redesenhoDasMarcas = setTimeout(redesenharDepoisDasMarcas, Math.max(0, pedido.inicio + DURACAO_DA_MARCA - performance.now()));
  }
}

function redesenharDepoisDasMarcas() {
  if (marcasPendentes.size || !indice) return;
  const gravadas = marcasGravadas.splice(0), avisos = avisosDasMarcas.splice(0);
  // O foco volta à mesma caixa; se a tarefa saiu da lista, à vizinha do mesmo grupo.
  const focada = document.activeElement?.closest?.('[data-marcar]');
  const recipiente = focada?.closest('#principal,#consulta-calendario,#folha');
  const grupoDe = elemento => elemento.closest('section') ?? recipiente;
  const posicao = focada ? [...grupoDe(focada).querySelectorAll('[data-marcar]')].indexOf(focada) : -1;
  const ordemDoGrupo = focada ? [...recipiente.querySelectorAll('section')].indexOf(grupoDe(focada)) : -1;
  // A mesma tarefa pode ter mais de uma caixa (na folha: o destaque, o trilho e a nota); vale a mesma posição.
  const iguais = onde => [...onde.querySelectorAll('[data-marcar="'+CSS.escape(focada.dataset.marcar)+'"]')];
  const ordemEntreIguais = focada ? iguais(recipiente).indexOf(focada) : -1;
  const consulta = $('#consulta-calendario');
  const atrasosAbertos = consulta.matches(':popover-open') && consulta.dataset.vista === 'atrasos';
  desenhar();
  if (atrasosAbertos) document.querySelector('#principal [data-atrasos]')?.click();
  if (recipiente) {
    const novo = document.getElementById(recipiente.id);
    const mesmas = iguais(novo);
    const mesma = mesmas[Math.min(ordemEntreIguais, mesmas.length - 1)];
    const grupo = ordemDoGrupo >= 0 ? novo.querySelectorAll('section')[ordemDoGrupo] : null;
    const vizinhas = [...(grupo ?? novo).querySelectorAll('[data-marcar]')];
    const destino = mesma ?? vizinhas[Math.min(posicao, vizinhas.length - 1)] ?? grupo?.querySelector('button');
    (destino ?? (novo.id === 'consulta-calendario' ? novo : $('#principal'))).focus({preventScroll:true});
  }
  const concluidas = gravadas.filter(marca => marca.concluir);
  if (concluidas.length) document.querySelector('#dock [data-pagina="tarefas"] .pill-dock')?.classList.add('pulo');
  const ultima = gravadas.at(-1);
  const onde = ultima?.noVault ? ' · salvo no vault' : ' · só nesta sessão (exemplo)';
  const fechouODia = !avisos.length && concluidas.some(marca => marca.data === hoje) && diaLimpo(indice.tarefas, hoje);
  if (concluidas.length) document.dispatchEvent(new CustomEvent('eon:conclusao', {detail:{diaLimpo:fechouODia}}));
  if (avisos.length) mostrarRecado(avisos.at(-1), true);
  else if (fechouODia) {
    soltarConfete(document.activeElement?.closest('section') ?? $('#principal'));
    mostrarRecado('Dia limpo! Todas as tarefas de hoje estão concluídas'+onde);
  } else if (ultima) mostrarRecado((ultima.concluir ? 'Concluída: ' : 'Reaberta: ')+ultima.texto+onde);
}

document.addEventListener('click', evento => {
  const botao = evento.target.closest('[data-marcar]');
  if (botao) marcarTarefa(botao);
});
