// Os projetos pela árvore de pastas. Toda pasta dentro da pasta dos projetos é um projeto, e cada subpasta dela
// é um subprojeto, com a mesma página. A barra de um projeto soma as tarefas de tudo que está dentro da pasta.
// A nota com o nome da pasta guarda status, início e prazo; sem ela, o projeto existe só pela pasta e a nota
// nasce na primeira mudança.

// A pasta dos projetos: a escolhida em Ajustes; sem escolha, as pastas de cima chamadas Projects ou Projetos,
// com ou sem número na frente (`1. Projects`, `1.projects`).
const NOMES_DA_PASTA_DE_PROJETOS = new Set(['projects', 'projetos']);
function pastasDeProjetos(organizacao, caminhosDasPastas) {
  if (organizacao.pastas.projetos) return [organizacao.pastas.projetos];
  const raizes = new Map();
  for (const caminho of caminhosDasPastas) {
    const primeira = caminho.split('/')[0];
    const nome = primeira.replace(/^\d+[.)_-]?\s*/, '') || primeira;
    if (NOMES_DA_PASTA_DE_PROJETOS.has(Dominio.paraComparar(nome))) raizes.set(Dominio.paraComparar(primeira), primeira);
  }
  return [...raizes.values()];
}

const pastaDoCaminho = caminho => caminho.includes('/') ? caminho.slice(0, caminho.lastIndexOf('/')) : '';
const ultimaParte = caminho => caminho.slice(caminho.lastIndexOf('/') + 1);

// O status que a página e o Kanban oferecem, nessa ordem.
const STATUS_DO_PROJETO = ['ideia', 'ativo', 'pausado', 'concluído'];
// As chaves de data que a faixa grava. A primeira é a usada quando a nota ainda não tem nenhuma.
const CHAVES_DA_FAIXA = {inicio:['inicio', 'início'], prazo:['prazo', 'vencimento']};

function dataDaPropriedade(nota, campo) {
  if (!nota) return null;
  const aceitas = CHAVES_DA_FAIXA[campo];
  for (const [chave, valor] of Object.entries(nota.propriedades ?? {})) {
    if (!aceitas.includes(Dominio.paraComparar(chave))) continue;
    const texto = valor instanceof Date ? valor.toISOString().slice(0, 10) : String(valor ?? '').trim().slice(0, 10);
    if (Dominio.dataValida(texto)) return texto;
  }
  return null;
}

const diasEntre = (de, ate) => Math.round((Date.parse(ate + 'T00:00:00Z') - Date.parse(de + 'T00:00:00Z')) / 864e5);

// O rótulo é o status que o dono escreveu. Com prazo, um aviso aparece ao lado quando o projeto está atrasado
// (prazo vencido) ou em risco (tarefa atrasada, ou o feito 20 pontos atrás do tempo corrido).
function saudeDoProjeto({status, inicio, prazo, feitas, total, atrasadas, hoje}) {
  const normalizado = status?.normalizado ?? null;
  const rotulo = status?.original || 'sem status';
  const feito = total ? Math.round(feitas / total * 100) : null;
  const tempo = inicio && prazo && inicio <= prazo ? (() => {
    const dias = Math.max(1, diasEntre(inicio, prazo));
    const passados = Math.min(dias, Math.max(0, diasEntre(inicio, hoje)));
    return {passados, dias, corrido:Math.round(passados / dias * 100)};
  })() : null;
  let aviso = null, motivo = '';
  if (prazo && normalizado !== 'concluído') {
    if (prazo < hoje) {
      const dias = diasEntre(prazo, hoje);
      aviso = 'atrasado';
      motivo = 'prazo vencido há ' + dias + (dias === 1 ? ' dia' : ' dias');
    } else if (atrasadas > 0) {
      aviso = 'em risco';
      motivo = atrasadas + (atrasadas === 1 ? ' tarefa atrasada' : ' tarefas atrasadas');
    } else if (feito !== null && tempo && feito - tempo.corrido <= -20) {
      aviso = 'em risco';
      motivo = feito + '% feito · ' + tempo.corrido + '% do prazo corrido';
    }
  }
  const estado = normalizado === 'concluído' ? 'concluido' : aviso === 'atrasado' ? 'atrasado' : aviso ? 'em-risco' :
    normalizado === 'pausado' ? 'pausado' : normalizado === 'ativo' ? (prazo ? 'no-ritmo' : 'sem-prazo') : 'aberto';
  return {estado, rotulo, aviso, motivo, feito, tempo};
}

// Os projetos que pedem atenção (todos menos os concluídos), na ordem do que é mais urgente: atrasados, em risco,
// em andamento com prazo, em andamento sem prazo, ideias e sem status, e por fim os pausados. Dentro de cada grupo
// fica a ordem que veio (a das pastas).
const ATENCAO_DOS_PROJETOS = ['atrasado', 'em-risco', 'no-ritmo', 'sem-prazo', 'aberto', 'pausado'];
function projetosEmAberto(projetos) {
  const peso = p => { const i = ATENCAO_DOS_PROJETOS.indexOf(p.saude.estado); return i < 0 ? ATENCAO_DOS_PROJETOS.length : i; };
  return projetos.map((p, i) => [p, i]).filter(([p]) => p.saude.estado !== 'concluido')
    .sort((a, b) => peso(a[0]) - peso(b[0]) || a[1] - b[1]).map(([p]) => p);
}

// As notas com status concluído vão para o fim da lista; as outras ficam antes, na ordem que vieram.
const notaConcluida = nota => nota.status?.normalizado === 'concluído';
function concluidasPorUltimo(notas) {
  return [...notas.filter(n => !notaConcluida(n)), ...notas.filter(notaConcluida)];
}

// Todas as pastas conhecidas, com as de cima de cada nota (uma nota em A/B/C conta A, A/B e A/B/C).
function todasAsPastas(notas, pastas) {
  const todas = new Map();
  const incluir = caminho => {
    for (let pasta = caminho; pasta; pasta = pastaDoCaminho(pasta)) {
      const chave = Dominio.paraComparar(pasta);
      if (todas.has(chave)) break;
      todas.set(chave, pasta);
    }
  };
  for (const pasta of pastas) incluir(pasta);
  for (const nota of notas) incluir(pastaDoCaminho(nota.caminho));
  return [...todas.values()];
}

// Os projetos de todos os níveis, na ordem das pastas. `pai` é o caminho do projeto de cima (null no primeiro nível).
// Só a pasta com nota, em qualquer profundidade, é projeto: a vazia e a só com anexos (Banheiro/anexos), não.
function projetosDaArvore({notas, pastas = [], organizacao, configuracaoDaDiaria, tarefas, hoje}) {
  const caminhos = todasAsPastas(notas, []);
  const templates = configuracaoDaDiaria?.pastaDosTemplates;
  const doTemplate = pasta => templates && (Dominio.paraComparar(pasta) === Dominio.paraComparar(templates) || Dominio.dentroDaPasta(pasta, templates));
  const raizes = pastasDeProjetos(organizacao, todasAsPastas(notas, pastas));
  const daArvore = new Map();
  for (const caminho of caminhos) {
    if (doTemplate(caminho) || !raizes.some(raiz => Dominio.dentroDaPasta(caminho, raiz))) continue;
    daArvore.set(Dominio.paraComparar(caminho), {pasta:caminho, principal:null, tarefas:[]});
  }
  for (const nota of notas) {
    const projeto = daArvore.get(Dominio.paraComparar(pastaDoCaminho(nota.caminho)));
    if (projeto && Dominio.paraComparar(nota.nome) === Dominio.paraComparar(ultimaParte(projeto.pasta))) projeto.principal = nota;
  }
  for (const item of tarefas) {
    for (let pasta = pastaDoCaminho(item.nota.caminho); pasta; pasta = pastaDoCaminho(pasta)) {
      daArvore.get(Dominio.paraComparar(pasta))?.tarefas.push(item);
    }
  }
  const caminhoDe = ({pasta, principal}) => principal?.caminho ?? pasta + '/' + ultimaParte(pasta) + '.md';
  const projetos = [...daArvore.values()].map(projeto => {
    const {pasta, principal} = projeto;
    const caminho = caminhoDe(projeto);
    const pai = daArvore.get(Dominio.paraComparar(pastaDoCaminho(pasta)));
    const daPasta = projeto.tarefas.sort((a, b) => (a.nota.caminho === caminho ? 0 : 1) - (b.nota.caminho === caminho ? 0 : 1) ||
      a.nota.caminho.localeCompare(b.nota.caminho, 'pt-BR', {numeric:true}) || a.tarefa.linha - b.tarefa.linha);
    const feitas = daPasta.filter(item => item.tarefa.feita).length;
    const atrasadas = daPasta.filter(item => Dominio.atrasada(item, hoje)).length;
    const status = principal?.status ?? null;
    const inicio = dataDaPropriedade(principal, 'inicio');
    const prazo = dataDaPropriedade(principal, 'prazo');
    return {
      caminho, pasta, titulo:ultimaParte(pasta), pai:pai ? caminhoDe(pai) : null, semNota:!principal,
      status, inicio, prazo, tarefas:{feitas, total:daPasta.length}, daPasta, atrasadas,
      saude:saudeDoProjeto({status, inicio, prazo, feitas, total:daPasta.length, atrasadas, hoje}),
      exemplo:principal?.exemplo ?? false
    };
  });
  return projetos.sort((a, b) => a.pasta.localeCompare(b.pasta, 'pt-BR', {numeric:true}));
}

// A nota principal que nasce com a primeira mudança: só a propriedade pedida.
function textoDaNotaDaPasta(campo, valor) {
  return '---\n' + campo + ': ' + valor + '\n---\n';
}

// O pedido para mudarPropriedadesNoDisco. A data vai sem aspas, como o Obsidian grava; null tira a chave.
function alteracaoDoProjeto(nota, campo, valor) {
  if (campo === 'status') return {campo:'status', valor};
  const existente = Object.keys(nota?.propriedades ?? {}).find(chave => CHAVES_DA_FAIXA[campo].includes(Dominio.paraComparar(chave)));
  return {chave:existente ?? CHAVES_DA_FAIXA[campo][0], valor:valor === null ? null : {emYaml:valor}};
}

function validarMudancaDoProjeto(campo, valor) {
  if (campo === 'status') {
    if (valor !== null && !STATUS_DO_PROJETO.includes(valor)) throw new Error('Status de projeto desconhecido.');
  } else if (!Object.hasOwn(CHAVES_DA_FAIXA, campo)) throw new Error('Campo de projeto desconhecido.');
  else if (valor !== null && !Dominio.dataValida(valor)) throw new Error('Data inválida.');
}

// Muda status, início ou prazo na nota do projeto. O projeto que só existe pela pasta ganha a nota agora.
function gravarNoProjeto(fonte, projeto, nota, campo, valor) {
  validarMudancaDoProjeto(campo, valor);
  if (projeto.semNota) {
    if (valor === null) return Promise.resolve({tipo:'sem-mudancas'});
    return Dominio.naVezDoArquivo(fonte, projeto.caminho, async arquivo => {
      const criada = await arquivo.criar(textoDaNotaDaPasta(campo === 'status' ? 'status' : CHAVES_DA_FAIXA[campo][0], valor));
      if (!criada) return {tipo:'conflito', noDisco:await arquivo.abrir()};
      return {tipo:'gravada', nota:await Dominio.notaDaAberta(fonte, criada)};
    });
  }
  return Dominio.mudarPropriedadesNoDisco(fonte, nota, () => [alteracaoDoProjeto(nota, campo, valor)]);
}
