// A captura rápida: uma tarefa nova entra na diária de hoje, logo depois da última tarefa de primeiro
// nível (e das filhas dela), ou no fim da nota se ela ainda não tem nenhuma. Quando a data não é a da
// diária, a tarefa leva o 📅 na própria linha.

function linhaDaTarefaNova(texto, data, hoje) {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim().replace(/^(?:[-*+]\s+)?\[.\]\s*/, '').trim();
  if (!limpo) return null;
  return '- [ ] '+limpo+(data && data !== hoje ? ' 📅 '+data : '');
}

// O texto inteiro (sem BOM, com \n) com a tarefa nova; null se a última tarefa não está mais onde foi lida.
function acrescentarTarefa(texto, linha, ultima) {
  const {corpo} = Dominio.separar(texto);
  const cabeca = texto.slice(0, texto.length - corpo.length);
  if (!ultima) {
    const semFim = corpo.replace(/\n+$/, '');
    return cabeca+(semFim ? semFim+'\n\n' : '')+linha+'\n';
  }
  const linhas = corpo.split('\n');
  if (!Dominio.ehALinhaGuardada(linhas, ultima.linha, ultima.original)) return null;
  const recuo = texto => texto.match(/^[ \t]*/)[0].length;
  let fim = ultima.linha;
  while (fim + 1 < linhas.length && linhas[fim + 1].trim() && recuo(linhas[fim + 1]) > recuo(linhas[ultima.linha])) fim++;
  linhas.splice(fim + 1, 0, linha);
  return cabeca+linhas.join('\n');
}
