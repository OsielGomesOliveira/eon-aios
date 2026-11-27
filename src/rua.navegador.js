// A cidade no Início: junta os números do vault, pinta a cena na maior escala inteira que cabe e põe uma porta
// clicável sobre cada construção. O pinguim do dock desce para o deque (habitante.navegador.js), com o pixel um
// degrau menor que o da cena, e anda até a construção escolhida antes de entrar. Na primeira vez do dia a cidade
// abre com a abertura (rua.js); depois fica viva: carros, o trem, o farol que aponta a construção sob o mouse e,
// de tempos em tempos, fica vermelho e aponta onde há atraso (tarefas atrasadas, projeto atrasado). As cores
// seguem a hora (data-momento do corpo) e o céu segue a previsão do tempo (data-tempo), quando o clima está ligado.
// No dia limpo o farol solta um show de fogos (uma vez no dia, quando você vê a cidade com o dia fechado) e, à
// noite, alguns fogos de tempos em tempos.
// Teclas: 0 a 9 (o número do lugar), ← → (andar), Enter (entrar), Esc (pular a abertura).
let ruaAtual = null;
let predioDoPinguim = 'entrada';
let caminhandoNaRua = false;
let apontadoNaRua = null;
let inicioDaCidade = null;
let pulosDoPinguimNaAbertura = [];
let quadroDaCidade = 0;
const chaveDaAbertura = 'eon-aios.abertura-da-cidade';
const chaveDosFogos = 'eon-aios.fogos-do-dia-limpo';
let showDosFogos = null;

const PREDIOS_FIXOS_DA_RUA = ['entrada', 'projetos', 'areas', 'resources', 'archive', 'novidades', 'notas'];
const ehPredioDaRua = id => PREDIOS_FIXOS_DA_RUA.includes(id) || Boolean(lugarProprio(id)?.menu);

function dadosDaRua() {
  const desde = new Date(hoje + 'T00:00:00').getTime() - 6 * 86400000;
  const recentes = lista => (lista ?? []).filter(n => (n.versao?.modificadoEm ?? 0) >= desde).length;
  const projetos = indice.projetos.filter(p => !p.pai);
  const raizDasAreas = indice.lugares.areas;
  const pastas = acessoAoVault?.pastas ?? indice.pastas ?? [];
  const entrada = indice.colecoes.entrada ?? [];
  return {
    entrada:{total:entrada.length, cartas:entrada.filter(ehCarta).length},
    projetos:{total:projetos.length, ativos:projetos.filter(p => ['no-ritmo', 'sem-prazo', 'em-risco', 'atrasado'].includes(p.saude.estado)).length,
      atrasados:projetos.filter(p => p.saude.estado === 'atrasado').length},
    areas:{notas:indice.colecoes.areas?.length ?? 0, pastas:raizDasAreas ? conteudoDaPasta(indice.colecoes.areas ?? [], [...pastas], raizDasAreas).pastas.length : 0},
    resources:{notas:indice.colecoes.resources?.length ?? 0, recentes:recentes(indice.colecoes.resources)},
    archive:{notas:indice.colecoes.archive?.length ?? 0, recentes:recentes(indice.colecoes.archive)},
    novidades:{total:indice.colecoes.novidades?.length ?? 0, hoje:(indice.colecoes.novidades ?? []).filter(n => diaDaEdicao(n) === hoje).length},
    proprios:indice.listaDeLugares.filter(l => l.proprio && l.menu).map(l => ({id:l.id, nome:l.nome, notas:indice.colecoes[l.id]?.length ?? 0})),
    notas:{total:indice.notas.length},
    teclas:Object.fromEntries(indice.listaDeLugares.filter(l => l.tecla).map(l => [l.id, l.tecla])),
    atrasadas:tarefasAtrasadasPorLugar()
  };
}

// As tarefas atrasadas, contadas pelo lugar da nota onde estão. As de fora dos lugares da cidade (a diária, uma
// pasta solta) contam na placa das Notas.
function tarefasAtrasadasPorLugar() {
  const contas = {};
  for (const item of indice.atrasadas) {
    const lugar = indice.lugarDe(item.nota.caminho)?.id;
    const id = lugar && ehPredioDaRua(lugar) ? lugar : 'notas';
    contas[id] = (contas[id] ?? 0) + 1;
  }
  return contas;
}

function ruaDoInicio() {
  const construcoes = construcoesDaRua(dadosDaRua());
  const portas = construcoes.map(c => {
    const rotulo = c.predio+': '+c.nome+', '+c.rotulo+(c.tecla ? ' (tecla '+c.tecla+')' : '');
    return '<button type="button" class="porta-da-rua" data-predio="'+escapar(c.id)+'" aria-label="'+escapar(rotulo)+'" title="'+escapar(rotulo)+'"></button>';
  }).join('');
  const placas = construcoes.map(c => '<button type="button" class="placa-da-rua" data-predio="'+escapar(c.id)+'" tabindex="-1" aria-hidden="true">'+
    (c.tecla ? '<kbd>'+escapar(c.tecla)+'</kbd>' : '')+'<span><strong>'+escapar(c.nome)+'</strong><small>'+escapar(c.rotulo)+'</small></span></button>').join('');
  return '<section class="rua-do-inicio" aria-label="A cidade do vault. Setas andam, Enter entra, o número do lugar vai direto.">'+
    '<div class="cena-da-rua"><canvas class="arte-da-rua" aria-hidden="true"></canvas>'+ceuDaCapa()+constelacaoDaSemana()+
    '<div class="controles-da-capa">'+controleDeMovimento+'</div><div class="portas-da-rua">'+portas+'</div></div>'+
    '<div class="placas-da-rua">'+placas+'</div></section>';
}

// Pinta a cena na largura que a página tem e põe cada porta sobre a sua construção.
const observadorDaRua = new ResizeObserver(entradas => {
  const largura = Math.round(entradas[0]?.contentRect.width ?? 0);
  if (!largura || largura === ruaAtual?.larguraNaTela) return;
  montarRua();
  assentarHabitante();
});
function montarRua() {
  const secao = $('#principal .rua-do-inicio');
  if (!secao) { ruaAtual = null; observadorDaRua.disconnect(); return; }
  const larguraNaTela = Math.round(secao.clientWidth);
  const dados = dadosDaRua();
  const construcoes = construcoesDaRua(dados);
  const {escala, largura, posicoes} = medidasDaRua(larguraNaTela, construcoes.map(c => c.largura));
  const cena = secao.querySelector('.cena-da-rua');
  const canvas = cena.querySelector('.arte-da-rua');
  // A arte tem FINO_DA_RUA pixels por unidade da rua; a cena ocupa na tela o mesmo de sempre (a escala por unidade).
  canvas.width = largura * FINO_DA_RUA;
  canvas.height = ALTURA_DA_RUA * FINO_DA_RUA;
  cena.style.setProperty('--s', escala);
  cena.style.width = largura * escala + 'px';
  cena.style.height = ALTURA_DA_RUA * escala + 'px';
  // Numa tela estreita de densidade comum o pixel da arte fica menor que um ponto da tela: aí a redução é suave,
  // para os traços finos não sumirem.
  canvas.style.imageRendering = escala * devicePixelRatio >= FINO_DA_RUA ? '' : 'auto';
  // As quatro camadas da cidade (o fundo e as construções, apagados e acesos), pintadas uma vez por tamanho e hora.
  const hora = horaDaCidade(), nucleo = nucleoDaRua(largura);
  const alertas = alertasDaRua(construcoes), emAlerta = alertas.map(a => a.id);
  const camada = () => { const c = document.createElement('canvas'); c.width = largura * FINO_DA_RUA; c.height = ALTURA_DA_RUA * FINO_DA_RUA; return c; };
  const camadas = {fundoApagado:camada(), fundoAceso:camada(), construcoesApagadas:camada(), construcoesAcesas:camada()};
  for (const aceso of [false, true]) {
    pintarFundoDaRua((aceso ? camadas.fundoAceso : camadas.fundoApagado).getContext('2d'), aceso,
      {largura, ...nucleo, hora, sortear:sorteioDaCapa(sementeDaCapa('a cidade do eon'))});
    pintarConstrucoesDaRua((aceso ? camadas.construcoesAcesas : camadas.construcoesApagadas).getContext('2d'), aceso, {posicoes, construcoes, hora, emAlerta});
  }
  const centros = new Map(), lados = new Map();
  construcoes.forEach((c, i) => {
    centros.set(c.id, posicoes[i] + c.largura / 2);
    lados.set(c.id, posicoes[i] + c.largura - 6);
    const porta = cena.querySelector('.porta-da-rua[data-predio="'+CSS.escape(c.id)+'"]');
    // A porta cobre a construção e a plaqueta acima dela.
    Object.assign(porta.style, {left:posicoes[i] * escala + 'px', top:(CHAO_DA_RUA - c.alto - 16) * escala + 'px',
      width:c.largura * escala + 'px', height:(c.alto + 21) * escala + 'px'});
  });
  if (!centros.has(predioDoPinguim)) predioDoPinguim = 'entrada';
  ruaAtual = {escala, pinguim:escalaDoPinguimNaRua(escala), largura, larguraNaTela, centros, lados, ordem:construcoes.map(c => c.id), teclas:new Map(construcoes.filter(c => c.tecla).map(c => [c.tecla, c.id])),
    canvas, ctx:canvas.getContext('2d'), alertas, alertaNaPlaca:null, conferirFogos:true,
    cena:{largura, posicoes, construcoes, hora, tempo:tempoDaCidade(), emAlerta, diaLimpo:diaLimpo(indice.tarefas, hoje), show:showDosFogos, camadas, ...nucleo, ...voosDaAbertura(construcoes, posicoes, nucleo.cx)}};
  observadorDaRua.disconnect();
  observadorDaRua.observe(secao);
  pedirQuadroDaCidade();
}

// ---- A cidade viva ----
const horaDaCidade = () => HORAS_DA_RUA[document.body.dataset.momento] ? document.body.dataset.momento : momentoDoDia(new Date().getHours() + new Date().getMinutes() / 60);
// A animação da cidade segue a da capa (o botão no canto e o movimento reduzido do sistema, em tela.js).
const cidadeAnimada = () => document.body.hasAttribute('data-capas-animadas');
// O tempo de verdade, da previsão (Ajustes › Clima); sem o clima ligado, o céu fica limpo.
const tempoDaCidade = () => document.body.dataset.tempo ?? null;
const relogioDaCidade = () => performance.now() - inicioDaCidade;
const abrindoACidade = () => ruaAtual && inicioDaCidade !== null && relogioDaCidade() < ruaAtual.cena.fim;

function pedirQuadroDaCidade() {
  if (!quadroDaCidade) quadroDaCidade = requestAnimationFrame(girarCidade);
}
function girarCidade() {
  quadroDaCidade = 0;
  if (!ruaAtual?.canvas.isConnected) return;
  pintarCidade();
  if (cidadeAnimada() && !document.hidden) pedirQuadroDaCidade();
}

// A abertura toca na primeira vez que o Início aparece no dia, se as animações estiverem ligadas.
function decidirAbertura() {
  let jaAbriu = true;
  try { jaAbriu = localStorage.getItem(chaveDaAbertura) === hoje; } catch {}
  if (cidadeAnimada() && !jaAbriu) { abrirACidade(); return; }
  inicioDaCidade = performance.now() - ruaAtual.cena.fim - 1;
}
function abrirACidade() {
  try { localStorage.setItem(chaveDaAbertura, hoje); } catch {}
  inicioDaCidade = performance.now();
  // O pinguim dorme até a energia chegar e comemora quando os lugares partem.
  pulosDoPinguimNaAbertura.forEach(clearTimeout);
  pulosDoPinguimNaAbertura = [];
  if (habitante.hidden) return;
  comemorar('dormindo', TEMPOS_DA_ABERTURA.energia + 400);
  pulosDoPinguimNaAbertura.push(setTimeout(() => comemorar('comemorando', 700), TEMPOS_DA_ABERTURA.lanca));
}
function pularAbertura() {
  if (!abrindoACidade()) return false;
  inicioDaCidade = performance.now() - ruaAtual.cena.fim - 1;
  if (pulosDoPinguimNaAbertura.length) { pulosDoPinguimNaAbertura.forEach(clearTimeout); pulosDoPinguimNaAbertura = []; if (!habitante.hidden) comemorar('comemorando', 700); }
  pedirQuadroDaCidade();
  return true;
}
// Um quadro: o farol aponta a construção sob o mouse ou em foco. Sem isso, a cada 9 segundos ele fica vermelho e
// aponta, por uns 3 segundos, um lugar com atraso (um de cada vez, em rodízio), e a placa dele embaixo acende em
// vermelho com o motivo. Sem animação, a cidade fica acesa e parada, com o farol no primeiro atraso.
function pintarCidade() {
  const {cena, ctx, alertas} = ruaAtual;
  if (inicioDaCidade === null) decidirAbertura();
  if (ruaAtual.conferirFogos) { ruaAtual.conferirFogos = false; conferirFogos(); }
  const animada = cidadeAnimada();
  if (!animada && abrindoACidade()) pularAbertura();
  const t = animada ? relogioDaCidade() : cena.fim + 4000;
  const aberta = t >= cena.fim, depois = Math.max(0, t - cena.fim);
  const daVez = alertas.length && (!animada || depois % 9000 > 5600) ? alertas[Math.floor(depois / 9000) % alertas.length] : null;
  const destaque = !aberta ? null : apontadoNaRua ?? daVez?.id ?? null;
  const alerta = aberta && !apontadoNaRua && Boolean(daVez);
  marcarPlacaEmAlerta(alerta ? daVez : null);
  pintarQuadroDaRua(ctx, cena, t, {destaque, alerta, avanco:animada ? t / 900 : 0});
}
// O show de fogos toca uma vez no dia, na primeira vez que a cidade aparece com o dia limpo (depois da abertura,
// se ela estiver tocando), ou na hora em que a última tarefa de hoje é marcada com o Início aberto.
function conferirFogos() {
  if (!ruaAtual.cena.diaLimpo || !cidadeAnimada()) return;
  let jaSoltou = true;
  try { jaSoltou = localStorage.getItem(chaveDosFogos) === hoje; } catch {}
  if (!jaSoltou) soltarFogos();
}
function soltarFogos() {
  try { localStorage.setItem(chaveDosFogos, hoje); } catch {}
  const agora = relogioDaCidade();
  showDosFogos = Math.max(agora, ruaAtual.cena.fim + 200);
  ruaAtual.cena.show = showDosFogos;
  // O pinguim dança junto.
  if (!habitante.hidden) setTimeout(() => comemorar('dia-limpo', 5000), showDosFogos - agora);
  pedirQuadroDaCidade();
}
document.addEventListener('eon:conclusao', evento => {
  if (!evento.detail?.diaLimpo || evento.detail.triagem || pagina !== 'inicio' || !ruaAtual?.canvas.isConnected) return;
  ruaAtual.cena.diaLimpo = true;
  if (cidadeAnimada()) soltarFogos();
});

function marcarPlacaEmAlerta(daVez) {
  const id = daVez?.id ?? null;
  if (ruaAtual.alertaNaPlaca === id) return;
  ruaAtual.alertaNaPlaca = id;
  for (const placa of document.querySelectorAll('#principal .placa-da-rua')) {
    const agora = placa.dataset.predio === id;
    placa.classList.toggle('em-alerta', agora);
    if (agora) placa.title = daVez.motivo; else placa.removeAttribute('title');
  }
}

document.addEventListener('visibilitychange', () => { if (!document.hidden) pedirQuadroDaCidade(); });
// A hora muda as cores (as camadas são repintadas); ligar ou desligar a animação liga ou para o relógio da cidade.
new MutationObserver(() => {
  if (!ruaAtual?.canvas.isConnected) return;
  if (ruaAtual.cena.hora !== horaDaCidade()) montarRua();
  ruaAtual.cena.tempo = tempoDaCidade();
  pedirQuadroDaCidade();
}).observe(document.body, {attributes:true, attributeFilter:['data-momento', 'data-tempo', 'data-capas-animadas']});

// Onde o pinguim fica, em pixels da tela: na porta, para entrar; parado, no canto direito da construção,
// para não tapar o que ela mostra.
function posicaoNaRua(id, naPorta = false) {
  const ponto = (naPorta ? ruaAtual?.centros : ruaAtual?.lados)?.get(id);
  return ponto === undefined ? 0 : Math.round(ponto * ruaAtual.escala - ATLAS_DO_PINGUIM.largura / 2 * ruaAtual.pinguim);
}

// Anda até a construção (2 pixels do pinguim por quadro) e, se `entrar`, abre a página dela ao chegar.
let passeioNaRua = 0;
function caminharNaRua(id, entrar = false) {
  if (!ruaAtual?.centros.has(id)) return;
  // Pedir para entrar no meio de uma caminhada entra direto.
  if (caminhandoNaRua) { if (entrar) { passeioNaRua++; caminhandoNaRua = false; predioDoPinguim = id; navegar(id); } return; }
  const este = ++passeioNaRua;
  const abrir = () => { if (este !== passeioNaRua) return; caminhandoNaRua = false; predioDoPinguim = id; if (entrar) navegar(id); };
  const animar = habitante.classList.contains('na-rua') && !habitante.hidden && !semMovimento.matches && document.body.hasAttribute('data-capas-animadas');
  const destino = posicaoNaRua(id, entrar);
  const passo = 2 * ruaAtual.pinguim;
  const passos = Math.round(Math.abs(destino - posicaoDoHabitante) / passo);
  predioDoPinguim = id;
  if (!animar || passos < 2) { if (!animar) { posicaoDoHabitante = destino; habitante.style.setProperty('--x', destino + 'px'); } abrir(); return; }
  caminhandoNaRua = true;
  const duracao = Math.min(entrar ? 900 : 1400, passos * (entrar ? 40 : 70));
  habitante.dataset.direcao = destino < posicaoDoHabitante ? 'esquerda' : 'direita';
  habitante.dataset.pose = 'andando';
  habitante.style.setProperty('--duracao-do-passeio', duracao + 'ms');
  habitante.style.setProperty('--passos-do-passeio', String(passos));
  posicaoDoHabitante = destino;
  habitante.style.setProperty('--x', destino + 'px');
  setTimeout(abrir, duracao + 80);
}

function portaDaRua(id) {
  return $('#principal .porta-da-rua[data-predio="'+CSS.escape(id)+'"]');
}

document.addEventListener('click', evento => {
  if (pagina !== 'inicio') return;
  const alvo = evento.target.closest('.porta-da-rua,.placa-da-rua');
  // Durante a abertura, o primeiro clique na cena só pula para a cidade acesa.
  if (evento.target.closest('.cena-da-rua') && pularAbertura()) return;
  if (alvo) caminharNaRua(alvo.dataset.predio, true);
});

// Passar o mouse acende a placa e a porta juntas.
document.addEventListener('mouseover', evento => {
  if (pagina !== 'inicio') return;
  const alvo = evento.target.closest?.('.porta-da-rua,.placa-da-rua');
  const id = alvo?.dataset.predio ?? '';
  for (const el of document.querySelectorAll('#principal [data-predio]')) el.classList.toggle('acesa', el.dataset.predio === id);
  apontar(id || null);
});
// A porta em foco (pelas setas ou pelo Tab) também faz o farol apontar.
document.addEventListener('focusin', evento => { if (pagina === 'inicio') apontar(evento.target.closest?.('.porta-da-rua')?.dataset.predio ?? null); });
function apontar(id) {
  if (id === apontadoNaRua) return;
  apontadoNaRua = id;
  if (ruaAtual) pedirQuadroDaCidade();
}

document.addEventListener('keydown', evento => {
  if (pagina !== 'inicio' || !ruaAtual || evento.defaultPrevented || evento.isComposing) return;
  if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.shiftKey) return;
  if (folhaAberta() || document.querySelector('dialog[open], :popover-open')) return;
  const alvo = evento.target;
  if (alvo.isContentEditable || alvo.closest?.('input,textarea,select,[role="textbox"]')) return;
  const naPorta = alvo.closest?.('.porta-da-rua');
  if (evento.key === 'Escape' && pularAbertura()) { evento.preventDefault(); return; }
  // As teclas da rua também pulam a abertura, e seguem valendo.
  if (ruaAtual.teclas.has(evento.key) || ['ArrowLeft', 'ArrowRight', 'Enter'].includes(evento.key)) pularAbertura();
  const porTecla = ruaAtual.teclas.get(evento.key);
  if (porTecla) { evento.preventDefault(); caminharNaRua(porTecla, true); return; }
  if (evento.key === 'ArrowLeft' || evento.key === 'ArrowRight') {
    if (alvo.closest?.('.semana-atual')) return;
    const {ordem} = ruaAtual;
    const atual = ordem.indexOf(naPorta?.dataset.predio ?? predioDoPinguim);
    const proximo = ordem[Math.max(0, Math.min(ordem.length - 1, atual + (evento.key === 'ArrowRight' ? 1 : -1)))];
    evento.preventDefault();
    portaDaRua(proximo)?.focus({preventScroll:true});
    caminharNaRua(proximo);
    return;
  }
  if (evento.key === 'Enter' && !alvo.closest?.('button,a')) { evento.preventDefault(); caminharNaRua(predioDoPinguim, true); }
});
