// A camada de céu fica sobre a arte parada das capas (e dos cartões de projeto). O que ela mostra vem do
// corpo da página: data-momento (a hora) e data-tempo (o tempo agora, se o clima estiver ligado). O habitante
// também lê data-temperatura (a temperatura agora, em °C).
function ceuDaCapa(tempo = '') {
  const passaros = tempo ? '' : '<i class="passaro"></i><i class="passaro"></i><i class="passaro"></i>';
  return '<span class="ceu-da-capa"'+(tempo ? ' data-tempo="'+tempo+'"' : '')+' aria-hidden="true">'+passaros+'</span>';
}

function atualizarCeu(agora = new Date()) {
  document.body.dataset.momento = momentoDoDia(agora.getHours() + agora.getMinutes() / 60);
  const recebido = typeof dadosDoClima === 'undefined' ? null : dadosDoClima?.atual;
  const atual = recebido?.data === hoje ? recebido : null;
  const tempo = tempoDaCena((atual ?? dadosDoClima?.dias.get(hoje))?.desenho);
  if (tempo) document.body.dataset.tempo = tempo;
  else delete document.body.dataset.tempo;
  if (Number.isFinite(atual?.temperatura)) document.body.dataset.temperatura = String(atual.temperatura);
  else delete document.body.dataset.temperatura;
}
