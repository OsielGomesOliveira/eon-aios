// A faixa do projeto grava status, início e prazo na nota com o nome da pasta, pela mesma gravação segura do
// Kanban e da ficha. O projeto que só existe pela pasta ganha a nota na primeira mudança.
let gravandoNaFaixa = false;

const NOMES_DA_FAIXA = {status:'Status', inicio:'Início', prazo:'Prazo'};

async function mudarNaFaixa(campo, entrada) {
  const projeto = projetoAtual;
  if (!projeto || gravandoNaFaixa || !podeMoverNoKanban()) return;
  const valor = entrada === '' ? null : entrada;
  const atual = campo === 'status' ? projeto.status?.original ?? null : projeto[campo];
  if (valor === atual) return;
  const acesso = acessoAoVault;
  const nota = indice.porCaminho.get(projeto.caminho) ?? {caminho:projeto.caminho, exemplo:false};
  gravandoNaFaixa = true;
  const faixa = document.querySelector('.faixa-do-projeto');
  if (faixa) faixa.inert = true;
  let mensagem;
  try {
    const gravada = await gravarNoVault(nota, fonte => gravarNoProjeto(fonte, projeto, nota, campo, valor),
      'Autorize a edição da pasta para mudar o projeto.');
    if (!gravada) return;
    const onde = gravada.noVault ? ' e salvo em ' + ultimaParte(projeto.caminho) + '.' : ' no exemplo desta sessão.';
    mensagem = gravada.conflito ? 'A nota do projeto mudou fora do EON. A versão do vault já está na tela; confira antes de mudar de novo.' :
      gravada.semMudancas ? 'Nada mudou.' :
      NOMES_DA_FAIXA[campo] + (valor === null ? ' removido' : ' alterado') + onde;
  } catch (erro) {
    if (acesso !== acessoAoVault) return;
    mensagem = erro instanceof DOMException ? 'Falha ao acessar a nota. Confira a permissão do vault e tente novamente.' : erro.message;
  } finally {
    gravandoNaFaixa = false;
    if (faixa) faixa.inert = false;
  }
  if (pagina !== 'projetos' || !projetoAtual) return;
  desenhar();
  const estado = document.querySelector('#estado-da-faixa');
  if (estado) estado.textContent = mensagem;
  document.querySelector('[data-faixa="' + campo + '"]')?.focus({preventScroll:true});
}

document.addEventListener('change', evento => {
  const campo = evento.target.closest('[data-faixa]');
  if (!campo) return;
  const valor = campo.value;
  if (campo.type === 'date' && valor && !Dominio.dataValida(valor)) return;
  mudarNaFaixa(campo.dataset.faixa, valor);
});
