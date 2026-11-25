// A captura rápida: N (ou o + do topo) abre um campo. Em Tarefa, Enter grava a tarefa na diária de hoje
// (criada antes, se faltar) e deixa o campo pronto para a próxima; em Nota, Enter cria a nota e a abre
// na folha, já para escrever. Esc fecha.
const captura = document.getElementById('captura');
const campoDaCaptura = document.getElementById('texto-da-captura');
let quandoDaCaptura = null;
let tipoDaCaptura = 'tarefa';
let gravandoCaptura = false;

// A nota nova nasce na pasta que está à vista (Entrada, Áreas, Recursos ou Arquivo); fora delas, na Entrada.
function pastaDaNotaNova() {
  if (['entrada', 'areas', 'resources', 'archive'].includes(pagina)) return pastaAberta || indice.organizacao.pastas[pagina];
  return indice.organizacao.pastas.entrada;
}

function prepararCaptura() {
  captura.querySelector('.tipo-da-captura').innerHTML = [['tarefa', 'Tarefa'], ['nota', 'Nota']].map(([id, rotulo]) =>
    '<button type="button" class="chip-do-bilhete" data-tipo-captura="'+id+'" aria-pressed="'+(id === tipoDaCaptura)+'">'+rotulo+'</button>').join('');
  captura.dataset.tipo = tipoDaCaptura;
  if (tipoDaCaptura === 'nota') {
    const pasta = pastaDaNotaNova();
    campoDaCaptura.placeholder = 'Título da nota';
    campoDaCaptura.setAttribute('aria-label', 'Título da nota nova');
    captura.querySelector('.quando-da-captura').innerHTML = '';
    document.getElementById('destino-da-captura').textContent = 'Nasce em '+(pasta || 'a raiz do vault')+' · Enter abre para escrever · Esc fecha';
    return;
  }
  campoDaCaptura.placeholder = 'Nova tarefa';
  campoDaCaptura.setAttribute('aria-label', 'Nova tarefa');
  const opcoes = quandoDoBilhete(hoje).filter(opcao => opcao.data);
  if (!opcoes.some(opcao => opcao.data === quandoDaCaptura)) quandoDaCaptura = hoje;
  captura.querySelector('.quando-da-captura').innerHTML = opcoes.map(({rotulo, data}) =>
    '<button type="button" class="chip-do-bilhete" data-quando-captura="'+data+'" aria-pressed="'+(data === quandoDaCaptura)+'">'+rotulo+'</button>').join('');
  const existe = indice?.diarias.de(hoje);
  document.getElementById('destino-da-captura').textContent = (existe ? 'Vai para a diária de hoje' : 'A diária de hoje será criada')+' · Enter grava · Esc fecha';
}

function abrirCaptura(tipo = tipoDaCaptura) {
  if (!indice || captura.matches(':popover-open')) return;
  tipoDaCaptura = tipo;
  atualizarRelogio();
  quandoDaCaptura = hoje;
  prepararCaptura();
  captura.showPopover();
  campoDaCaptura.focus();
}

async function criarNotaDaCaptura() {
  const titulo = campoDaCaptura.value.trim();
  if (!titulo || gravandoCaptura) return;
  gravandoCaptura = true;
  captura.setAttribute('aria-busy', 'true');
  try {
    const caminho = await criarNotaNova(titulo, pastaDaNotaNova());
    if (!caminho) return;
    campoDaCaptura.value = '';
    captura.hidePopover();
    document.dispatchEvent(new CustomEvent('eon:captura'));
    lerNota(caminho, origemDaLeitura());
    abrirEscrita({fim:true});
  } catch (erro) {
    mostrarRecado(erro instanceof DOMException ? 'Falha ao criar a nota. Confira a permissão do vault.' : erro.message, true);
  } finally {
    gravandoCaptura = false;
    captura.removeAttribute('aria-busy');
  }
}

async function gravarCaptura() {
  if (tipoDaCaptura === 'nota') return criarNotaDaCaptura();
  const linha = linhaDaTarefaNova(campoDaCaptura.value, quandoDaCaptura, hoje);
  if (!linha || gravandoCaptura) return;
  if (!podeMoverNoKanban()) { mostrarRecado('Pasta aberta somente para leitura. Para capturar tarefas, abra o vault com permissão de escrita.', true); return; }
  const acesso = acessoAoVault;
  gravandoCaptura = true;
  captura.setAttribute('aria-busy', 'true');
  try {
    const diaria = indice.diarias.de(hoje)?.nota ?? await abrirDiariaDaData(hoje, {abrir:false});
    if (!diaria) { mostrarRecado($('#aviso').textContent || 'Não foi possível preparar a diária de hoje.', true); return; }
    // A nova entra depois da última tarefa de primeiro nível (as de dentro de citação ou recuadas não contam).
    const ultima = indice.tarefas.filter(item => item.nota.caminho === diaria.caminho && !/^[ \t>]/.test(item.tarefa.original))
      .map(item => item.tarefa).sort((a, b) => a.linha - b.linha).at(-1) ?? null;
    const gravada = await gravarNoVault(diaria, fonte => Dominio.naVezDoArquivo(fonte, diaria.caminho, async arquivo => {
      const aberta = await arquivo.abrir();
      if (!aberta || !Dominio.mesmaVersao(aberta.versao, diaria.versao)) return {tipo:'conflito', noDisco:aberta};
      if (aberta.bloqueio) return {tipo:'recusada', motivo:aberta.bloqueio};
      const texto = acrescentarTarefa(aberta.texto, linha, ultima);
      return texto === null ? {tipo:'conflito', noDisco:aberta} : arquivo.salvar(aberta, texto);
    }), 'Autorize a edição da pasta para capturar a tarefa.');
    if (!gravada) return;
    if (gravada.conflito) { mostrarRecado('A diária mudou fora do EON e já foi relida. Tente gravar de novo.', true); return; }
    const texto = linha.replace(/^- \[ \] /, '').replace(/ 📅 \S+$/, '');
    const quando = quandoDaCaptura === hoje ? 'hoje' : porExtenso(quandoDaCaptura, {weekday:'long', day:'numeric', month:'short'});
    campoDaCaptura.value = '';
    captura.classList.remove('capturou');
    void captura.offsetWidth;
    captura.classList.add('capturou');
    document.dispatchEvent(new CustomEvent('eon:captura'));
    mostrarRecado('Capturada para '+quando+': '+texto+(gravada.noVault ? ' · salvo no vault' : ' · só nesta sessão (exemplo)'));
  } catch (erro) {
    if (acesso === acessoAoVault) mostrarRecado(erro instanceof DOMException ? 'Falha ao gravar a diária. Confira a permissão do vault.' : erro.message, true);
  } finally {
    gravandoCaptura = false;
    captura.removeAttribute('aria-busy');
    desenhar();
    prepararCaptura();
    if (captura.matches(':popover-open')) campoDaCaptura.focus();
  }
}

document.getElementById('abrir-captura').innerHTML = icone('mais');
document.getElementById('abrir-captura').addEventListener('click', abrirCaptura);
captura.querySelector('.sinal-da-captura').innerHTML = icone('mais');
captura.addEventListener('submit', evento => { evento.preventDefault(); gravarCaptura(); });
captura.addEventListener('click', evento => {
  const tipo = evento.target.closest('[data-tipo-captura]');
  if (tipo) {
    tipoDaCaptura = tipo.dataset.tipoCaptura;
    prepararCaptura();
    campoDaCaptura.focus();
    return;
  }
  const chip = evento.target.closest('[data-quando-captura]');
  if (!chip) return;
  quandoDaCaptura = chip.dataset.quandoCaptura;
  prepararCaptura();
  campoDaCaptura.focus();
});
captura.addEventListener('toggle', evento => {
  document.getElementById('abrir-captura').setAttribute('aria-expanded', String(evento.newState === 'open'));
});
