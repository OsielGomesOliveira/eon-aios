// Recompensas que vêm de dado real: a barra de blocos mostra quantas tarefas do projeto estão feitas
// (um bloco por tarefa, até 10; acima disso, cada bloco vale uma fração e só enche quando ela está feita).

function blocosDoProgresso(feitas, total, maximo = 10) {
  if (!total) return {cheios:0, vazios:0};
  if (total <= maximo) return {cheios:feitas, vazios:total - feitas};
  const cheios = feitas >= total ? maximo : Math.min(maximo - 1, Math.floor(feitas / total * maximo));
  return {cheios, vazios:maximo - cheios};
}

function barraDeBlocos(feitas, total) {
  const {cheios, vazios} = blocosDoProgresso(feitas, total);
  if (!cheios && !vazios) return '';
  return '<span class="barra-de-blocos'+(feitas >= total ? ' completa' : '')+'" aria-hidden="true">'+
    '<i class="cheio"></i>'.repeat(cheios)+'<i></i>'.repeat(vazios)+'</span>';
}
