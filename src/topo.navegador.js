// O topo fica fixo e sempre à vista. --altura-do-topo é a altura de agora (a folha começa embaixo dele);
// --altura-do-topo-cheio é a altura com todas as linhas, reservada no começo da página. Em telas menores,
// rolar recolhe a linha dos fusos; como a reserva não muda, o conteúdo não pula quando ela some.
(() => {
  const topo = document.querySelector('.barra');
  const raiz = document.documentElement;
  // Recolhe depois de 64 px e só reabre perto do começo, para não piscar no limite.
  const RECOLHE = 64, REABRE = 4;
  let compacto = false;

  // A altura cheia é medida com a linha dos fusos à vista, mesmo com o topo recolhido: tirar e devolver
  // a classe no mesmo instante não chega a ser pintado.
  function medir() {
    raiz.style.setProperty('--altura-do-topo', Math.ceil(topo.getBoundingClientRect().height)+'px');
    if (compacto) document.body.classList.remove('topo-compacto');
    raiz.style.setProperty('--altura-do-topo-cheio', Math.ceil(topo.getBoundingClientRect().height)+'px');
    if (compacto) document.body.classList.add('topo-compacto');
  }

  function acompanharRolagem() {
    document.body.classList.toggle('rolou', scrollY > 0);
    const agora = scrollY > (compacto ? REABRE : RECOLHE);
    if (agora === compacto) return;
    compacto = agora;
    document.body.classList.toggle('topo-compacto', compacto);
  }

  new ResizeObserver(medir).observe(topo);
  addEventListener('scroll', acompanharRolagem, {passive:true});
  addEventListener('resize', () => { acompanharRolagem(); medir(); });
  acompanharRolagem();
  medir();
})();
