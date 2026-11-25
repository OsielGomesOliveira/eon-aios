// Cada trilha guarda os destinos que estavam à vista quando foi desenhada.
const destinosDasTrilhas = new WeakMap();

function niveisDaPagina() {
  const id = pagina;
  const niveis = [{nome:nomes.inicio, ir:()=>navegar('inicio')}];
  if (id !== 'inicio') {
    const caminho = ehPaginaDePasta(id) || id === 'novidades' ? raizDaPagina(id) : '';
    niveis.push({nome:nomeDaPagina(id), caminho, ir:()=>navegar(id)});
  }
  if (id === 'projetos' && projetoAtual) {
    // Os projetos de cima, do primeiro nível até o aberto: cada um leva à página dele.
    const cadeia = [];
    for (let p = projetoAtual; p; p = p.pai ? indice.projetos.find(q => q.caminho === p.pai) : null) cadeia.unshift(p);
    for (const p of cadeia) niveis.push({nome:p.titulo, caminho:p.pasta, ir:()=>abrirProjeto(p.caminho)});
  }
  if (id === 'novidades' && temaAberto) niveis.push({nome:temaAberto});
  if (pastaAberta && ehPaginaDePasta(id)) {
    const raiz = raizDaPagina(id);
    const partes = pastaAberta.split('/');
    for (let i = raiz.split('/').length; i < partes.length; i++) {
      const pasta = partes.slice(0,i+1).join('/');
      niveis.push({nome:partes[i], caminho:pasta, ir:()=>abrirPastaDaColecao(pasta)});
    }
  }
  // Na leitura e na busca, voltar a este nível conserva filtros, rolagem e vista.
  niveis.at(-1).ir = () => $('#principal').focus({preventScroll:true});
  return niveis;
}

function pintarTrilha(nav,niveis) {
  destinosDasTrilhas.set(nav,niveis);
  const ultimo = niveis.length-1;
  nav.classList.toggle('trilha-longa',niveis.length>5);
  nav.removeAttribute('data-expandida');
  const itens = niveis.map(({nome,nota,caminho},i) => {
    const atual = i === ultimo;
    const classe = i === 0 ? 'raiz' : i < ultimo-1 ? 'intermediario' : '';
    const rotulo = escapar(nome);
    const dica = caminho ? escapar(caminho) : rotulo;
    const simbolo = i === 0 ? icone('inicio') : atual && nota ? icone('notas') : '';
    const conteudo = simbolo+'<span>'+rotulo+'</span>';
    const controle = atual ? '<span class="nivel" aria-current="page" title="'+dica+'">'+conteudo+'</span>' :
      '<button type="button" class="nivel" data-nivel="'+i+'" aria-label="'+rotulo+'" title="'+dica+'">'+conteudo+'</button>';
    const expansor = i === 1 && niveis.length >= 4 ? '<li class="expansor"><button type="button" class="nivel" data-expandir-trilha aria-expanded="false" aria-label="Mostrar níveis intermediários" title="Mostrar níveis intermediários">…</button></li>' : '';
    return expansor+'<li class="'+classe+'">'+controle+'</li>';
  });
  nav.innerHTML = '<ol>'+itens.join('')+'</ol>';
}

function origemDaLeitura() {
  if ($('#busca-geral').open) return destinosDasTrilhas.get($('#trilha-busca'));
  const calendario = $('#consulta-calendario');
  if (!calendario.matches(':popover-open')) return niveisDaPagina();
  if (calendario.dataset.vista === 'mes') return niveisDoCalendario();
  const dia = origemDaConsulta?.dataset.diaSemana;
  const nome = dia ? porExtenso(dia,{dateStyle:'medium'}) : 'Tarefas atrasadas';
  return [...niveisDaPagina(), {nome, ir:()=>{
    const botao = dia ? $('[data-dia-semana="'+dia+'"]') : $('[data-atrasos]');
    if (botao) botao.click();
    else if (dia) voltarAoDiaDaTrilha(dia);
  }}];
}

function irPelaTrilha(nivel) {
  if (nivel.nota) { nivel.ir(); return; }
  if (folhaAberta()) {
    origemDoFoco = null;
    fecharFolha();
  }
  if ($('#busca-geral').open) $('#busca-geral').close();
  if (!nivel.calendario) fecharConsultaDoCalendario();
  nivel.ir();
}

document.addEventListener('click',evento => {
  const botao = evento.target.closest('.trilha button');
  if (!botao) return;
  const nav = botao.closest('.trilha');
  if (botao.hasAttribute('data-expandir-trilha')) {
    const aberta = nav.toggleAttribute('data-expandida');
    botao.setAttribute('aria-expanded',String(aberta));
    botao.title = aberta ? 'Recolher níveis intermediários' : 'Mostrar níveis intermediários';
    botao.setAttribute('aria-label',botao.title);
    return;
  }
  const nivel = destinosDasTrilhas.get(nav)?.[Number(botao.dataset.nivel)];
  if (nivel?.ir) irPelaTrilha(nivel);
});
