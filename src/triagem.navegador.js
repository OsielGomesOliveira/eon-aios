// A triagem da Entrada: uma nota por vez, da mais antiga para a mais nova. O número do lugar abre a caixa Mover
// já nele (Enter move, como sempre); → pula, ← volta, Enter abre a nota na folha e Esc sai. A pilha de cartas da
// cena do correio mostra quantas notas esperam, e cada nota despachada sai voando.
let triagem = null;

const triando = () => Boolean(triagem) && pagina === 'entrada' && !pastaAberta;

function comecarTriagem() {
  if (!indice) return;
  navegar('entrada');
  const fila = filaDaTriagem(indice.colecoes.entrada);
  triagem = {pos:0, antes:fila.length, despachadas:0, voando:0};
  desenhar('pagina');
  $('#principal').focus({preventScroll:true});
}

function sairDaTriagem() {
  triagem = null;
  desenhar();
  $('#principal [data-triar]')?.focus({preventScroll:true});
}

function passoNaTriagem(passo) {
  const total = filaDaTriagem(indice.colecoes.entrada).length;
  triagem.pos = Math.max(0, Math.min(total, triagem.pos + passo));
  desenhar();
}

// A pilha de envelopes no canto da cena: até oito à vista; o que acabou de sair voa por cima.
// O envelope em 20 × 14: o papel, a aba sombreada, o vinco em V, a sombra fina na base e na direita e, na carta da semana, o selo.
function envelopeEmPixels(selo = false) {
  let aba = '', vinco = '';
  for (let y = 0; y < 10; y++) {
    vinco += 'M'+y+' '+y+'h1v1h-1zM'+(19-y)+' '+y+'h1v1h-1z';
    if (y < 9) aba += 'M'+(y+1)+' '+y+'h'+(18-2*y)+'v1h-'+(18-2*y)+'z';
  }
  return '<svg viewBox="0 0 20 14" shape-rendering="crispEdges" aria-hidden="true"><rect width="20" height="14" fill="#fff4d4"/>'+
    '<path fill="#f3e6c4" d="'+aba+'"/><rect y="13" width="20" height="1" fill="#d9c9a6"/><rect x="19" width="1" height="14" fill="#d9c9a6"/>'+
    '<path fill="#4a4962" d="'+vinco+'"/>'+
    (selo ? '<rect x="8" y="8" width="4" height="4" fill="#d8574a"/><rect x="8" y="8" width="1" height="1" fill="#f08a7e"/><rect x="11" y="11" width="1" height="1" fill="#b8443a"/>' : '')+'</svg>';
}
function pilhaDeCartas(total, voando = 0, cartas = 0) {
  const vistas = Math.min(total, 8);
  const envelopes = Array.from({length:vistas}, (_, i) => '<i class="carta-da-pilha" style="--i:'+i+'">'+envelopeEmPixels(i === vistas - 1 && cartas > 0)+'</i>').join('');
  const voo = Array.from({length:Math.min(voando, 3)}, (_, i) => '<i class="carta-da-pilha voando" style="--i:'+(vistas + i)+'">'+envelopeEmPixels()+'</i>').join('');
  const mais = total > vistas ? '<b class="mais-cartas">+'+(total - vistas)+'</b>' : '';
  return '<span class="pilha-de-cartas" aria-hidden="true">'+envelopes+voo+mais+'</span>';
}

function botaoDeTriar() {
  return '<div class="barra-da-entrada"><button type="button" class="neutro" data-triar>Triar a caixa <kbd aria-hidden="true">R</kbd></button>'+
    '<small>Uma nota por vez: o número do lugar move, → pula, Esc sai.</small></div>';
}

function telaDaTriagem() {
  const fila = filaDaTriagem(indice.colecoes.entrada);
  // A fila encolhe quando uma nota sai pelo Mover e cresce de novo com o Desfazer.
  if (fila.length < triagem.antes) { triagem.despachadas += triagem.antes - fila.length; triagem.voando = triagem.antes - fila.length; }
  else if (fila.length > triagem.antes) triagem.despachadas = Math.max(0, triagem.despachadas - (fila.length - triagem.antes));
  triagem.antes = fila.length;
  triagem.pos = Math.min(triagem.pos, fila.length);
  const voando = triagem.voando;
  triagem.voando = 0;
  if (voando) queueMicrotask(() => document.dispatchEvent(new CustomEvent('eon:conclusao', {detail:{triagem:true, diaLimpo:!fila.length}})));
  const cartas = fila.filter(ehCarta).length;
  const detalhe = fila.length ? quantidade(fila.length,'nota para processar','notas para processar') : 'Caixa vazia';
  const topo = banner('notas', nomeDaPagina('entrada'), detalhe, '', 'entrada', '', {extra:pilhaDeCartas(fila.length, voando, cartas)});
  const despachadas = triagem.despachadas ? quantidade(triagem.despachadas,'nota despachada','notas despachadas') : '';
  const sair = '<button type="button" class="neutro" data-sair-triagem>Sair <kbd aria-hidden="true">Esc</kbd></button>';
  const nota = fila[triagem.pos];
  if (!nota) {
    const fim = fila.length ? 'Fim da fila: '+quantidade(fila.length,'nota ficou','notas ficaram')+' na Entrada.' : 'A Entrada está vazia.';
    return topo+'<section class="painel triagem fim-da-triagem" aria-label="Triagem da Entrada"><h2>'+escapar(fim)+'</h2>'+
      (despachadas ? '<p>'+escapar(despachadas)+' nesta triagem.</p>' : '')+'<div class="passos-da-triagem">'+
      (fila.length ? '<button type="button" class="neutro" data-triagem-passo="-'+fila.length+'"><kbd aria-hidden="true">←</kbd> Recomeçar</button>' : '')+sair+'</div></section>';
  }
  const lugares = indice.listaDeLugares.filter(l => l.id !== 'entrada' && l.tecla && indice.lugares[l.id]);
  const destinos = lugares.map(l => '<button type="button" data-triar-lugar="'+escapar(l.id)+'"><kbd aria-hidden="true">'+l.tecla+'</kbd>'+
    icone(l.icone ?? l.id)+'<span>'+escapar(l.nome)+'</span></button>').join('');
  const quando = nota.versao?.modificadoEm > 0 ? ' · '+new Date(nota.versao.modificadoEm).toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric'}) : '';
  const corpo = corpoDaNota(nota);
  // A carta só esmaece no pé quando o texto não cabe nela.
  queueMicrotask(() => { const carta = $('#principal .carta-da-triagem'); carta?.classList.toggle('cortada', carta.scrollHeight > carta.clientHeight + 4); });
  return topo+'<section class="painel triagem" aria-label="Triagem da Entrada">'+
    '<div class="cabeca-da-triagem"><small>Nota '+(triagem.pos+1)+' de '+fila.length+(despachadas ? ' · '+escapar(despachadas) : '')+'</small>'+sair+'</div>'+
    '<article class="carta-da-triagem'+(ehCarta(nota) ? ' e-carta' : '')+'"><h2>'+escapar(nota.titulo)+'</h2><p class="caminho">'+escapar(nota.caminho+quando)+'</p>'+
    '<div class="corpo-md">'+(corpo || '<p class="vazio">Nota sem texto.</p>')+'</div></article>'+
    '<p class="dica-da-triagem">Para onde vai?</p><div class="destinos-da-triagem">'+destinos+'</div>'+
    '<div class="passos-da-triagem"><button type="button" class="neutro" data-triagem-passo="-1"'+(triagem.pos ? '' : ' disabled')+'><kbd aria-hidden="true">←</kbd> Anterior</button>'+
    botaoNota(nota,'Abrir na folha <kbd aria-hidden="true">Enter</kbd>','neutro')+
    '<button type="button" class="neutro" data-triagem-passo="1">Pular <kbd aria-hidden="true">→</kbd></button></div></section>';
}

function notaDaTriagem() {
  return filaDaTriagem(indice.colecoes.entrada)[triagem.pos] ?? null;
}
function triarPara(lugar) {
  const nota = notaDaTriagem();
  if (nota) abrirMover({tipo:'nota', caminho:nota.caminho, nome:nota.nome}, {lugar});
}

document.addEventListener('click', evento => {
  const botao = evento.target.closest('[data-triar],[data-sair-triagem],[data-triagem-passo],[data-triar-lugar]');
  if (!botao || !indice) return;
  if (botao.hasAttribute('data-triar')) return comecarTriagem();
  if (!triando()) return;
  if (botao.hasAttribute('data-sair-triagem')) return sairDaTriagem();
  if (botao.dataset.triagemPasso) return passoNaTriagem(Number(botao.dataset.triagemPasso));
  triarPara(botao.dataset.triarLugar);
});

document.addEventListener('keydown', evento => {
  if (!indice || !triando() || evento.defaultPrevented || evento.isComposing) return;
  if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.shiftKey) return;
  if (folhaAberta() || document.querySelector('dialog[open]')) return;
  const alvo = evento.target;
  if (alvo.isContentEditable || alvo.closest?.('input,textarea,select,[role="textbox"]')) return;
  const noBotao = alvo.closest?.('button,a');
  const lugar = /^[0-9]$/.test(evento.key) && indice.listaDeLugares.find(l => l.tecla === evento.key && l.id !== 'entrada' && indice.lugares[l.id]);
  let feito = true;
  if (lugar) triarPara(lugar.id);
  else if (evento.key === 'ArrowRight' || (evento.key === ' ' && !noBotao)) passoNaTriagem(1);
  else if (evento.key === 'ArrowLeft') passoNaTriagem(-1);
  else if (evento.key === 'Escape') sairDaTriagem();
  else if (evento.key === 'Enter' && !noBotao) { const nota = notaDaTriagem(); if (nota) lerNota(nota.caminho); }
  else feito = false;
  if (feito) evento.preventDefault();
});
