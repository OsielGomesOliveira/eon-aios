function ligarSobreOEon() {
  const dialogo = $('#sobre-eon');
  const marca = $('#abrir-sobre');
  const filme = $('#filme-sobre');
  const controle = $('#movimento-sobre');
  let movimentoEscolhido = null;

  function mostrarEstado() {
    controle.setAttribute('aria-pressed', String(!filme.paused && !filme.error));
    controle.disabled = Boolean(filme.error);
    controle.title = filme.error ? 'Animação indisponível' : filme.paused ? 'Reproduzir animação' : 'Pausar animação';
  }

  function atualizarFilme() {
    const animar = movimentoEscolhido ?? escolhaDeMovimento ?? !movimentoReduzido.matches;
    if (dialogo.open && !document.hidden && animar && !filme.error) {
      filme.play().catch(mostrarEstado);
    } else {
      filme.pause();
    }
    mostrarEstado();
  }

  marca.addEventListener('click', () => {
    if (dialogo.open) return;
    fecharConsultaDoCalendario();
    dialogo.showModal();
    atualizarFilme();
  });
  controle.addEventListener('click', () => {
    movimentoEscolhido = filme.paused;
    atualizarFilme();
  });
  dialogo.addEventListener('close', () => {
    if (dialogo.open) return;
    filme.pause();
    if (filme.readyState > 0) filme.currentTime = 0;
    movimentoEscolhido = null;
  });
  for (const evento of ['play', 'pause', 'error']) filme.addEventListener(evento, mostrarEstado);
  document.addEventListener('visibilitychange', () => { if (dialogo.open) atualizarFilme(); });
  movimentoReduzido.addEventListener('change', () => { if (dialogo.open) atualizarFilme(); });
}
