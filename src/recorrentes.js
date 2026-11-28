// A tarefa recorrente: uma nota (tipo: recorrente) com o que se repete, de quanto em quanto tempo e quando é
// a próxima vez. O EON não grava nada sozinho: a vez é calculada na hora, a partir da nota, e aparece nas
// listas e no calendário. O dono começa a vez (o EON cria a nota da vez com o checklist do molde) e a conclui
// (o EON avança a próxima e escreve a linha do histórico).
//
//   ---
//   tipo: recorrente
//   repete: a cada 3 meses
//   proxima: 2027-01-15
//   avisar: 7 dias antes
//   ---
//   ## O que fazer
//   - [ ] [[No-break Expedição]]
//   ## Histórico
//   - 2026-10-15 · feita em 2026-10-16 · [[Revisão dos no-breaks 2026-10-15]]
//
// O intervalo conta pelo calendário: venceu em 15/01, a próxima é 15/04, mesmo feita no dia 20. As vezes que
// já passaram quando a vez é concluída ficam para trás (feita em maio, a próxima é a de julho).

const paraLerNaRecorrente = texto => String(texto ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

const UNIDADES = {dia:'dia', dias:'dia', day:'dia', days:'dia', semana:'semana', semanas:'semana', week:'semana', weeks:'semana',
  mes:'mes', meses:'mes', month:'mes', months:'mes', ano:'ano', anos:'ano', year:'ano', years:'ano'};
const PELO_NOME = {diaria:[1,'dia'], diario:[1,'dia'], semanal:[1,'semana'], quinzenal:[2,'semana'], mensal:[1,'mes'], bimestral:[2,'mes'],
  trimestral:[3,'mes'], quadrimestral:[4,'mes'], semestral:[6,'mes'], anual:[1,'ano'], daily:[1,'dia'], weekly:[1,'semana'],
  monthly:[1,'mes'], yearly:[1,'ano']};

// "a cada 3 meses", "todo mês", "trimestral", "every 2 weeks" → {quantidade, unidade}; null quando não dá para ler.
function lerIntervalo(valor) {
  const texto = paraLerNaRecorrente(valor).replace(/\s+/g, ' ');
  if (PELO_NOME[texto]) { const [quantidade, unidade] = PELO_NOME[texto]; return {quantidade, unidade}; }
  const partes = /^(?:a cada|cada|todo|toda|todos os|todas as|de|every)? ?(\d{1,3})? ?([a-z]+)$/.exec(texto);
  const unidade = partes && UNIDADES[partes[2]];
  const quantidade = partes?.[1] ? Number(partes[1]) : 1;
  return unidade && quantidade > 0 ? {quantidade, unidade} : null;
}

const NOMES_DAS_UNIDADES = {dia:['dia','dias'], semana:['semana','semanas'], mes:['mês','meses'], ano:['ano','anos']};
function intervaloPorExtenso({quantidade, unidade}) {
  const [um, varios] = NOMES_DAS_UNIDADES[unidade];
  if (quantidade === 1) return unidade === 'semana' ? 'toda semana' : 'todo '+um;
  return 'a cada '+quantidade+' '+varios;
}

const doisDigitos = n => String(n).padStart(2, '0');
// Meses a mais (ou a menos) pelo calendário; o dia que o mês não tem vira o último dele (31/01 + 1 mês = 28/02).
function somarMeses(data, meses) {
  const [ano, mes, dia] = data.split('-').map(Number);
  const total = ano * 12 + (mes - 1) + meses;
  const novoAno = Math.floor(total / 12), novoMes = total % 12 + 1;
  const ultimo = new Date(Date.UTC(novoAno, novoMes, 0)).getUTCDate();
  return String(novoAno).padStart(4, '0')+'-'+doisDigitos(novoMes)+'-'+doisDigitos(Math.min(dia, ultimo));
}

function somarIntervalo(data, {quantidade, unidade}, vezes = 1) {
  const n = quantidade * vezes;
  if (unidade === 'dia') return Dominio.somarDias(data, n);
  if (unidade === 'semana') return Dominio.somarDias(data, 7 * n);
  return somarMeses(data, unidade === 'ano' ? 12 * n : n);
}

// "7 dias antes", "2 semanas", "1 mês antes", "no dia", 10 → o intervalo do aviso; sem nada, uma semana.
const AVISO_PADRAO = {quantidade:7, unidade:'dia'};
function lerAviso(valor) {
  if (valor === null || valor === undefined || valor === '') return AVISO_PADRAO;
  if (typeof valor === 'number') return valor >= 0 ? {quantidade:Math.floor(valor), unidade:'dia'} : AVISO_PADRAO;
  const texto = paraLerNaRecorrente(valor).replace(/\s+antes$/, '').trim();
  if (/^(no (proprio )?dia|0|0 dias?)$/.test(texto)) return {quantidade:0, unidade:'dia'};
  if (/^\d{1,3}$/.test(texto)) return {quantidade:Number(texto), unidade:'dia'};
  return lerIntervalo(texto) ?? AVISO_PADRAO;
}

// O valor da propriedade pelo nome, sem diferença de acento ou maiúscula (proxima = Próxima), e o nome como está escrito.
function propriedadeDaNota(nota, nome) {
  const chave = Object.keys(nota.propriedades ?? {}).find(k => paraLerNaRecorrente(k) === nome);
  return chave === undefined ? {chave:null, valor:null} : {chave, valor:nota.propriedades[chave]};
}

const ehRecorrente = nota => paraLerNaRecorrente(nota.tipo ?? propriedadeDaNota(nota, 'tipo').valor) === 'recorrente';

const LINHA_DO_HISTORICO = /^[ \t]*[-*+][ \t]+(\d{4}-\d{2}-\d{2})[ \t]*·[ \t]*feita em[ \t]+(\d{4}-\d{2}-\d{2})/;
function historicoDoTexto(texto) {
  return String(texto ?? '').split(/\r\n|\r|\n/).flatMap(linha => {
    const partes = LINHA_DO_HISTORICO.exec(linha);
    return partes && Dominio.dataValida(partes[1]) && Dominio.dataValida(partes[2]) ? [{vez:partes[1], feitaEm:partes[2]}] : [];
  });
}

// O destino de "[[Nota]]", "[[pasta/Nota|apelido]]" ou "Nota", sem a seção e sem o .md.
function alvoDoLink(valor) {
  const texto = String(valor ?? '').trim();
  const link = /^\[\[([^\]|#]*)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]$/.exec(texto);
  return (link ? link[1] : texto).trim().replace(/\.md$/i, '');
}

const semExtensao = caminho => caminho.replace(/\.md$/i, '');
const nomeDoArquivo = caminho => semExtensao(caminho).split('/').at(-1);

// A nota da vez aponta para a recorrente pelo nome do arquivo (ou pelo caminho) e diz que vez é.
function apontaPara(nota, recorrente) {
  const alvo = Dominio.paraComparar(alvoDoLink(propriedadeDaNota(nota, 'recorrente').valor));
  return Boolean(alvo) && (alvo === Dominio.paraComparar(nomeDoArquivo(recorrente.caminho)) || alvo === Dominio.paraComparar(semExtensao(recorrente.caminho)));
}

function textoDaData(valor) {
  const texto = typeof valor === 'string' ? valor.trim() : '';
  return Dominio.dataValida(texto) ? texto : null;
}

// A leitura de uma nota recorrente: o intervalo, a próxima vez, o aviso, o histórico e o problema, se houver.
function lerRecorrente(nota) {
  const intervalo = lerIntervalo(propriedadeDaNota(nota, 'repete').valor);
  const proxima = textoDaData(propriedadeDaNota(nota, 'proxima').valor);
  const aviso = lerAviso(propriedadeDaNota(nota, 'avisar').valor);
  const problema = !intervalo ? 'Escreva em “repete” de quanto em quanto tempo ela volta (ex.: a cada 3 meses).' :
    !proxima ? 'Escreva em “proxima” a data da próxima vez (AAAA-MM-DD).' : null;
  return {nota, intervalo, proxima, aviso, problema, rotulo:intervalo ? intervaloPorExtenso(intervalo) : '', historico:historicoDoTexto(nota.texto)};
}

// As notas recorrentes do dono (sem os templates e sem as encerradas, que estão pausadas ou arquivadas).
function recorrentesDoVault(notas, configuracaoDaDiaria) {
  return Dominio.semOsTemplates(notas, configuracaoDaDiaria).filter(nota => ehRecorrente(nota) && !Dominio.encerrada(nota)).map(lerRecorrente);
}

// A vez de cada recorrente, como um item das listas: a data é a próxima; visível desde o aviso; a nota da vez, se
// o dono já começou; o andamento é o do checklist dela.
function vezesDasRecorrentes(recorrentes, notas, tarefas, hoje) {
  return recorrentes.filter(r => !r.problema).map(recorrente => {
    const {nota, proxima, aviso} = recorrente;
    const daVez = notas.find(outra => outra !== nota && apontaPara(outra, nota) && textoDaData(propriedadeDaNota(outra, 'vez').valor) === proxima) ?? null;
    const doChecklist = daVez ? tarefas.filter(item => item.nota === daVez) : [];
    return {
      vez:true, nota, recorrente, data:proxima, notaDaVez:daVez,
      andamento:daVez ? {feitas:doChecklist.filter(item => item.tarefa.feita).length, total:doChecklist.length} : null,
      avisoDesde:somarIntervalo(proxima, aviso, -1),
      atrasada:proxima < hoje
    };
  });
}

const vezVisivel = (item, hoje) => item.atrasada || item.avisoDesde <= hoje || item.notaDaVez !== null;

// As datas das próximas vezes, da próxima até `ate` (para o calendário), no máximo 400.
function datasDasProximas({intervalo, proxima}, ate) {
  const datas = [];
  for (let i = 0, data = proxima; data <= ate && i < 400; i++, data = somarIntervalo(proxima, intervalo, i)) datas.push(data);
  return datas;
}

// A próxima vez depois de concluir a vez `vez` no dia `feitaEm`: pelo calendário, a primeira depois do dia em que foi feita.
function proximaDepoisDe(vez, intervalo, feitaEm) {
  let i = 1, data = somarIntervalo(vez, intervalo, i);
  while (data <= feitaEm && i < 10000) data = somarIntervalo(vez, intervalo, ++i);
  return data;
}

// O texto do arquivo (sem BOM, com \n) com a próxima nova e a linha da vez no fim do Histórico (que nasce no fim
// da nota se faltar); null quando o frontmatter não pôde ser editado.
function concluirNoTexto(texto, {chaveDaProxima, vez, feitaEm, proxima, linkDaVez = ''}) {
  const editado = Dominio.editarPropriedades(texto, [{chave:chaveDaProxima ?? 'proxima', valor:{emYaml:proxima}}]);
  if (editado.tipo !== 'editado') return null;
  const linha = '- '+vez+' · feita em '+feitaEm+(linkDaVez ? ' · '+linkDaVez : '');
  const {corpo} = Dominio.separar(editado.texto);
  const cabeca = editado.texto.slice(0, editado.texto.length - corpo.length);
  const linhas = corpo.split('\n');
  const titulo = linhas.findIndex(l => /^#{1,6}[ \t]+hist[oó]rico[ \t]*$/i.test(l.trim()));
  if (titulo < 0) {
    const semFim = corpo.replace(/\n+$/, '');
    return cabeca+(semFim ? semFim+'\n\n' : '')+'## Histórico\n\n'+linha+'\n';
  }
  const nivel = linhas[titulo].trim().match(/^#+/)[0].length;
  let fim = linhas.findIndex((l, i) => i > titulo && /^#{1,6}[ \t]/.test(l) && l.match(/^#+/)[0].length <= nivel);
  if (fim < 0) fim = linhas.length;
  let ultima = fim - 1;
  while (ultima > titulo && !linhas[ultima].trim()) ultima--;
  const novas = ultima === titulo ? ['', linha] : [linha];
  linhas.splice(ultima + 1, 0, ...novas);
  const resultado = linhas.join('\n');
  return cabeca+(resultado.endsWith('\n') ? resultado : resultado+'\n');
}

// O checklist que a nota da vez recebe: as linhas da seção "O que fazer" (sem ela, todas as tarefas do corpo),
// com as caixas abertas.
function checklistDoMolde(corpo) {
  const linhas = String(corpo ?? '').split(/\r\n|\r|\n/);
  const titulo = linhas.findIndex(l => /^#{1,6}[ \t]+o que fazer[ \t]*$/i.test(paraLerNaRecorrente(l)));
  let trecho;
  if (titulo >= 0) {
    const nivel = linhas[titulo].trim().match(/^#+/)[0].length;
    let fim = linhas.findIndex((l, i) => i > titulo && /^#{1,6}[ \t]/.test(l) && l.match(/^#+/)[0].length <= nivel);
    trecho = linhas.slice(titulo + 1, fim < 0 ? linhas.length : fim);
  } else trecho = linhas.filter(l => /^[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+\[[ xX]\]/.test(l));
  while (trecho.length && !trecho[0].trim()) trecho.shift();
  while (trecho.length && !trecho.at(-1).trim()) trecho.pop();
  return trecho.map(l => l.replace(/^([ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+\[)[xX](\])/, '$1 $2')).join('\n');
}

const dataEmPortugues = data => data.split('-').reverse().join('/');

// O texto da nota da vez: aponta para a recorrente e diz a vez; traz o checklist do molde e o lugar das anotações.
function textoDaNotaDaVez(recorrente) {
  const {nota, proxima} = recorrente;
  const checklist = checklistDoMolde(nota.texto);
  return '---\nrecorrente: "[['+nomeDoArquivo(nota.caminho)+']]"\nvez: '+proxima+'\n---\n# '+nota.titulo+' · '+dataEmPortugues(proxima)+'\n\n'+
    (checklist ? checklist+'\n\n' : '')+'## Anotações\n\n';
}

// O texto da nota recorrente nova, criada pela captura.
function textoDaRecorrenteNova(titulo, intervalo, proxima) {
  return '---\ntipo: recorrente\nrepete: '+intervaloPorExtenso(intervalo)+'\nproxima: '+proxima+'\navisar: 7 dias antes\n---\n# '+titulo+
    '\n\n## O que fazer\n\n- [ ] \n\n## Como\n\n\n## Histórico\n';
}

// O que a linha da vez diz embaixo do título: o intervalo, o prazo e o andamento.
function situacaoDaVez(item, hoje) {
  const {recorrente, data, andamento} = item;
  const dias = Math.round((Date.parse(data+'T12:00:00Z') - Date.parse(hoje+'T12:00:00Z')) / 864e5);
  const quando = dias === 0 ? 'vence hoje' : dias === 1 ? 'vence amanhã' : dias > 1 ? 'vence em '+dataEmPortugues(data).slice(0, 5)+' ('+dias+' dias)' :
    dias === -1 ? 'venceu ontem' : 'venceu em '+dataEmPortugues(data)+' ('+-dias+' dias)';
  const feito = andamento ? ' · em andamento'+(andamento.total ? ' · '+andamento.feitas+'/'+andamento.total : '') : '';
  return recorrente.rotulo+' · '+quando+feito;
}
