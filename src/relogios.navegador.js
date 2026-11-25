const relogiosDasCidades = Array.from(document.querySelectorAll('[data-zona]'), elemento => {
  const timeZone = elemento.dataset.zona;
  return {
    elemento,
    hora: new Intl.DateTimeFormat('pt-BR', {timeZone, hour:'2-digit', minute:'2-digit', hourCycle:'h23', timeZoneName:'shortOffset'}),
    data: new Intl.DateTimeFormat('pt-BR', {timeZone, dateStyle:'full'})
  };
});

function atualizarHorasDasCidades(agora) {
  for (const {elemento, hora, data} of relogiosDasCidades) {
    const partes = Object.fromEntries(hora.formatToParts(agora).map(p => [p.type, p.value]));
    const horario = partes.hour + ':' + partes.minute;
    const fuso = partes.timeZoneName.replace('GMT', 'UTC');
    const tempo = elemento.querySelector('time');
    tempo.innerHTML = letreiro(horario);
    tempo.dateTime = agora.toISOString();
    elemento.querySelector('small').textContent = fuso;
    elemento.title = elemento.ariaLabel + ' · ' + data.format(agora) + ' · ' + horario + ' ' + fuso;
  }
}
