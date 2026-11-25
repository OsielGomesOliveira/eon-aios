// Uma tarefa em andamento continua sendo uma checkbox aberta no Obsidian.
// A tag ocupa o primeiro lugar depois da caixa, sem deslocar datas ou o ID do bloco.
const etapasDasTarefas = {aberta:'A fazer', andamento:'Em andamento', feita:'Concluídas'};
const etapasDosProjetos = {'sem-etapa':'Sem etapa', ideia:'Ideias', ativo:'Em andamento', pausado:'Pausados', concluído:'Concluídos'};
const caixaDoKanban = /\[([ xX])\]([ \t]+)/;
const tagDeAndamento = /^#em-andamento[ \t](?=\s*\S)/i;

function etapaDaTarefa(tarefa) {
  if (tarefa.feita) return 'feita';
  const caixa = caixaDoKanban.exec(tarefa.original);
  return caixa && tagDeAndamento.test(tarefa.original.slice(caixa.index + caixa[0].length)) ? 'andamento' : 'aberta';
}

function etapaDoProjeto(projeto) {
  const status = projeto.status?.normalizado;
  return Object.hasOwn(etapasDosProjetos, status) ? status : 'sem-etapa';
}

function textoDaMudancaDeEtapa(texto, tarefa, destino) {
  if (!Object.hasOwn(etapasDasTarefas, destino)) throw new Error('Etapa de tarefa desconhecida.');
  const {corpo} = Dominio.separar(texto);
  const linhas = corpo.split('\n');
  if (!Dominio.ehALinhaGuardada(linhas, tarefa.linha, tarefa.original)) return null;
  const linha = linhas[tarefa.linha];
  const caixa = caixaDoKanban.exec(linha);
  if (!caixa) return null;
  const inicio = caixa.index;
  const descricao = linha.slice(inicio + caixa[0].length).replace(tagDeAndamento, '');
  linhas[tarefa.linha] = linha.slice(0, inicio) + (destino === 'feita' ? '[x]' : '[ ]') +
    caixa[2] + (destino === 'andamento' ? '#em-andamento ' : '') + descricao;
  return texto.slice(0, texto.length - corpo.length) + linhas.join('\n');
}

function moverCartaoNoVault(fonte, item, destino) {
  if (item.projeto) {
    if (destino!=='sem-etapa' && !STATUS_DO_PROJETO.includes(destino)) throw new Error('Etapa de projeto desconhecida.');
    return gravarNoProjeto(fonte, item.projeto, item.nota, 'status', destino==='sem-etapa' ? null : destino);
  }
  const {nota, tarefa} = item;
  return Dominio.naVezDoArquivo(fonte, nota.caminho, async arquivo => {
    const aberta = await arquivo.abrir();
    if (!aberta || !Dominio.mesmaVersao(aberta.versao, nota.versao)) return {tipo:'conflito', noDisco:aberta};
    if (aberta.bloqueio) return {tipo:'recusada', motivo:aberta.bloqueio};
    const texto = textoDaMudancaDeEtapa(aberta.texto, tarefa, destino);
    if (texto === null) return {tipo:'conflito', noDisco:aberta};
    return arquivo.salvar(aberta, texto);
  });
}
