// Preferências desta máquina: ficam no navegador e não vão para o vault (o habitante e o som de 8 bits).
const PREFERENCIAS_LOCAIS = {
  habitante:{nome:'Habitante', detalhe:'Um filhote de pinguim mora em cima do dock e reage ao seu dia.', padrao:true},
  som:{nome:'Som de 8 bits', detalhe:'Bipes curtos ao concluir, capturar e fechar o dia.', padrao:false}
};

function preferenciaLocal(id) {
  try {
    const valor = localStorage.getItem('eon-aios.'+id);
    if (valor !== null) return valor === 'sim';
  } catch {}
  return PREFERENCIAS_LOCAIS[id].padrao;
}

function gravarPreferenciaLocal(id, ligado) {
  try { localStorage.setItem('eon-aios.'+id, ligado ? 'sim' : 'nao'); } catch {}
  document.dispatchEvent(new CustomEvent('eon:preferencia-local', {detail:{id, ligado}}));
}

function camposDestaMaquina() {
  return '<div class="cartoes-de-ajuste nesta-maquina">'+cartaoDeAjuste('maquina', 'configuracoes', 'Nesta máquina',
    'Valem só neste navegador, não vão para o vault e mudam na hora.',
    Object.entries(PREFERENCIAS_LOCAIS).map(([id, {nome, detalhe}]) =>
      '<label class="chave-local"><input type="checkbox" role="switch" data-local="'+id+'"'+(preferenciaLocal(id) ? ' checked' : '')+'>'+
      '<span class="interruptor-local" aria-hidden="true"></span><span><strong>'+nome+'</strong><small>'+detalhe+'</small></span></label>').join(''))+'</div>';
}

document.getElementById('preferencias').addEventListener('change', evento => {
  const campo = evento.target.closest?.('[data-local]');
  if (campo) gravarPreferenciaLocal(campo.dataset.local, campo.checked);
});
