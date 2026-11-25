// Regras da caixa que marca a tarefa nas listas.

// A mesma tarefa continua com a mesma chave depois de marcada: marcar não muda o número da linha.
function chaveDaTarefa({nota, tarefa}) {
  return JSON.stringify([nota.caminho, tarefa.linha]);
}

function textoDaTarefa(tarefa) {
  return tarefa.texto.replace(tagDeAndamento, '');
}

function tarefaEmAndamento(tarefa) {
  return etapaDaTarefa(tarefa) === 'andamento';
}

// O dia está limpo quando havia tarefa para hoje e nenhuma ficou aberta.
function diaLimpo(tarefas, hoje) {
  const deHoje = tarefas.filter(item => item.data === hoje);
  return deHoje.length > 0 && deHoje.every(item => item.tarefa.feita);
}
