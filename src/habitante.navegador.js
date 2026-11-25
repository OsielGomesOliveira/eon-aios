// O habitante mora em cima do dock. De dia fica parado (respira e pisca) e às vezes caminha, toma café de manhã
// ou escuta música. À noite dorme, na chuva abre o guarda-chuva, no calor toma sorvete, digita no notebook enquanto
// você escreve, comemora quando uma tarefa é concluída e dança quando o dia fica limpo. As animações são do CSS;
// aqui só se escolhe a pose. Desliga em Ajustes › Nesta máquina.
const habitante = document.getElementById('habitante');
let comemoracao = null, fimDaComemoracao = null, variacao = null, fimDaVariacao = null, passeio = null, fechamento = null;
let posicaoDoHabitante = 12, escrevendo = false;
const larguraDoHabitante = () => habitante.getBoundingClientRect().width || 96;
// Um passo do caminhar: 2 pixels do desenho, na escala da tela (2 px por pixel; 1 px em telas estreitas).
const passoDoHabitante = () => Math.max(1, Math.round(larguraDoHabitante() / ATLAS_DO_PINGUIM.largura)) * 2;
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');

function poseAtual() {
  const {momento, tempo, temperatura} = document.body.dataset;
  return poseDoHabitante({comemoracao, escrevendo, momento, tempo, temperatura:temperatura ? Number(temperatura) : null, variacao});
}

// Escrevendo: o foco num campo de escrita (o texto da nota, a captura de nota ou tarefa nova, o texto de uma
// tarefa ou um atributo da ficha).
const CAMPOS_DE_ESCRITA = '.texto-da-escrita, #texto-da-captura, .editor-do-bilhete [name=resto], #conteudo-da-folha :is([name=chave], [name=valor])';
function conferirEscrita() {
  const agora = Boolean(document.activeElement?.matches?.(CAMPOS_DE_ESCRITA));
  if (agora === escrevendo) return;
  escrevendo = agora;
  assentarHabitante();
}
document.addEventListener('focusin', conferirEscrita);
document.addEventListener('focusout', () => setTimeout(conferirEscrita));

// Troca a pose. O guarda-chuva fecha (dois quadros) antes da pose seguinte.
function mostrarPose(pose) {
  const anterior = habitante.dataset.pose;
  if (anterior === pose || (anterior === 'fechando' && pose !== 'guarda-chuva')) return;
  clearTimeout(fechamento);
  if (anterior === 'guarda-chuva' && !semMovimento.matches) {
    habitante.dataset.pose = 'fechando';
    fechamento = setTimeout(() => { habitante.dataset.pose = poseAtual(); }, 360);
    return;
  }
  habitante.dataset.pose = pose;
}

// No Início ele desce do dock para a calçada da rua, com o pixel um degrau menor que o da cena (rua.navegador.js).
function assentarNaRua(cena) {
  if (habitante.parentElement !== cena) cena.append(habitante);
  habitante.classList.add('na-rua');
  habitante.style.setProperty('--e', ruaAtual.pinguim);
  habitante.style.left = '0px';
  habitante.style.bottom = (ALTURA_DA_RUA - CHAO_DA_RUA - 4) * ruaAtual.escala + 'px';
  if (!caminhandoNaRua) {
    habitante.style.setProperty('--duracao-do-passeio', '0ms');
    posicaoDoHabitante = posicaoNaRua(predioDoPinguim);
    habitante.style.setProperty('--x', posicaoDoHabitante + 'px');
  }
  if (habitante.dataset.pose !== 'andando') mostrarPose(poseAtual());
}
function areaDoHabitante() {
  return (habitante.classList.contains('na-rua') ? habitante.parentElement : document.getElementById('dock')).getBoundingClientRect();
}

function assentarHabitante() {
  const dock = document.getElementById('dock');
  const ligado = preferenciaLocal('habitante') && Boolean(indice) && dock.getClientRects().length > 0;
  habitante.hidden = !ligado;
  if (!ligado) return;
  const cena = pagina === 'inicio' && ruaAtual ? document.querySelector('#principal .cena-da-rua') : null;
  if (cena) { assentarNaRua(cena); return; }
  if (habitante.classList.contains('na-rua')) {
    habitante.classList.remove('na-rua');
    habitante.style.removeProperty('--e');
    document.body.insertBefore(habitante, document.getElementById('recado'));
    posicaoDoHabitante = 12;
    habitante.style.setProperty('--duracao-do-passeio', '0ms');
  }
  const caixa = dock.getBoundingClientRect();
  const limite = Math.max(0, caixa.width - larguraDoHabitante() - 16);
  posicaoDoHabitante = Math.min(posicaoDoHabitante, limite);
  habitante.style.left = Math.round(caixa.left + 8)+'px';
  habitante.style.bottom = Math.round(innerHeight - caixa.top - 2)+'px';
  habitante.style.setProperty('--x', posicaoDoHabitante+'px');
  if (habitante.dataset.pose !== 'andando') mostrarPose(poseAtual());
}

// Parado por um tempo: café de manhã, música no resto do dia.
function variar() {
  const agora = new Date();
  variacao = variacaoDoParado(agora.getHours() + agora.getMinutes() / 60);
  clearTimeout(fimDaVariacao);
  fimDaVariacao = setTimeout(() => { variacao = null; mostrarPose(poseAtual()); }, variacao === 'cafe' ? 9000 : 12000);
  mostrarPose(poseAtual());
}

// De vez em quando, parado e de dia, ele anda até outro ponto do dock (2 pixels do desenho por quadro) ou
// faz uma das variações.
function agendarPasseio() {
  clearTimeout(passeio);
  passeio = setTimeout(() => {
    agendarPasseio();
    if (habitante.hidden || semMovimento.matches || !document.body.hasAttribute('data-capas-animadas') || poseAtual() !== 'parado') return;
    if (Math.random() < 0.35) { variar(); return; }
    const passo = passoDoHabitante();
    if (caminhandoNaRua) return;
    const largura = areaDoHabitante().width;
    const destino = Math.round(Math.random() * Math.max(0, largura - larguraDoHabitante() - 16) / passo) * passo;
    const distancia = Math.abs(destino - posicaoDoHabitante);
    if (distancia < passo * 8) return;
    habitante.dataset.direcao = destino < posicaoDoHabitante ? 'esquerda' : 'direita';
    habitante.dataset.pose = 'andando';
    habitante.style.setProperty('--duracao-do-passeio', Math.round(distancia / passo * 110)+'ms');
    habitante.style.setProperty('--passos-do-passeio', String(Math.round(distancia / passo)));
    posicaoDoHabitante = destino;
    habitante.style.setProperty('--x', destino+'px');
  }, 15000 + Math.random() * 25000);
}

habitante.addEventListener('transitionend', evento => {
  if (evento.propertyName !== 'transform') return;
  habitante.dataset.pose = poseAtual();
});

// Comemora: o pulo (uma tarefa ou uma captura) ou a dança com a estrela (o dia limpo). A animação recomeça
// mesmo se ele já estava comemorando.
function comemorar(qual, duracao) {
  clearTimeout(fimDaComemoracao);
  comemoracao = qual;
  if (habitante.dataset.pose === qual) { delete habitante.dataset.pose; void habitante.offsetWidth; }
  mostrarPose(qual);
  fimDaComemoracao = setTimeout(() => { comemoracao = null; mostrarPose(poseAtual()); }, duracao);
}

document.addEventListener('eon:conclusao', evento => {
  if (habitante.hidden) return;
  if (evento.detail?.diaLimpo) comemorar('dia-limpo', 2800);
  else comemorar('comemorando', 2000);
});
document.addEventListener('eon:captura', () => { if (!habitante.hidden) comemorar('comemorando', 1000); });
document.addEventListener('eon:preferencia-local', evento => { if (evento.detail.id === 'habitante') assentarHabitante(); });
new ResizeObserver(assentarHabitante).observe(document.getElementById('dock'));
addEventListener('resize', assentarHabitante);
new MutationObserver(assentarHabitante).observe(document.body, {attributes:true, attributeFilter:['data-momento', 'data-tempo', 'data-temperatura']});
agendarPasseio();
