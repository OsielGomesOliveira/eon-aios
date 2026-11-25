// A Pena: editar um bloco da nota no lugar. O bloco é um trecho de linhas do corpo (data-bloco do
// markdown.js); gravar troca só esse trecho no texto lido do disco, que pode ter mudado em outras partes.

// As linhas do bloco como estavam quando a edição começou.
function trechoDoBloco(corpo, inicio, fim) {
  return corpo.split('\n').slice(inicio, fim + 1).join('\n');
}

// O texto inteiro (frontmatter + corpo, sem BOM, com \n) com o trecho trocado. O trecho é procurado na linha
// de onde veio; se o Obsidian acrescentou linhas antes dele, vale o lugar onde ele aparece uma vez só.
// null quando o trecho mudou ou se repete: aí o EON não sabe o que trocar e não grava.
function trocarBloco(texto, {inicio, original}, novo) {
  const {corpo} = Dominio.separar(texto);
  const cabeca = texto.slice(0, texto.length - corpo.length);
  const linhas = corpo.split('\n');
  const procurado = original.split('\n');
  const confere = em => procurado.every((linha, i) => linhas[em + i] === linha);
  let onde = confere(inicio) ? inicio : -1;
  if (onde < 0) {
    const lugares = [];
    for (let em = 0; em + procurado.length <= linhas.length; em++) if (confere(em)) lugares.push(em);
    if (lugares.length === 1) onde = lugares[0];
  }
  if (onde < 0) return null;
  const novas = novo === '' ? [] : novo.split('\n');
  linhas.splice(onde, procurado.length, ...novas);
  // Apagar um bloco inteiro não deixa duas linhas em branco seguidas no lugar dele.
  if (!novas.length && onde > 0 && !linhas[onde - 1]?.trim() && !linhas[onde]?.trim()) linhas.splice(onde, 1);
  return cabeca + linhas.join('\n');
}

// Enter no fim de um item de lista continua a lista: o mesmo recuo e marcador; a tarefa nova nasce aberta;
// o número cresce. Num item vazio, Enter encerra a lista (devolve '' para tirar o marcador).
function continuarLista(linha) {
  const item = linha.match(/^(\s*)([-*+]|(\d+)([.)]))\s+(\[.\]\s+)?(.*)$/);
  if (!item) return null;
  const [, recuo, marcador, numero, fecho, caixa, resto] = item;
  if (!resto.trim()) return '';
  return recuo + (numero ? (Number(numero) + 1) + fecho : marcador) + ' ' + (caixa ? '[ ] ' : '');
}

// O que foi digitado depois de [[ ainda sem fechar: a consulta do portal; null fora de um link aberto.
function consultaDoPortal(antesDoCursor) {
  return antesDoCursor.match(/\[\[([^\]\n|#^]*)$/)?.[1] ?? null;
}

// As notas que o portal sugere: as que começam com a consulta, depois as que a contêm; sem consulta,
// as ligadas à nota aberta primeiro.
function notasDoPortal(notas, consulta, ligadas = [], limite = 6) {
  const alvo = Dominio.paraComparar(consulta.trim());
  const preferidas = new Set(ligadas);
  const pontos = nota => {
    const titulo = Dominio.paraComparar(nota.titulo);
    if (!alvo) return preferidas.has(nota.caminho) ? 0 : 2;
    return titulo.startsWith(alvo) ? 0 : titulo.includes(alvo) ? 1 : Dominio.paraComparar(nota.caminho).includes(alvo) ? 2 : -1;
  };
  return notas.map(nota => [pontos(nota), nota]).filter(([p]) => p >= 0)
    .sort(([a, x], [b, y]) => a - b || x.titulo.localeCompare(y.titulo, 'pt-BR'))
    .slice(0, limite).map(([, nota]) => nota);
}

// O link pelo nome do arquivo, como o Obsidian; pelo caminho (sem .md) quando o nome se repete no vault.
function linkDaNota(caminho, notas) {
  const nome = caminho.slice(caminho.lastIndexOf('/') + 1).replace(/\.md$/i, '');
  const repetido = notas.filter(nota => Dominio.paraComparar(nota.caminho.slice(nota.caminho.lastIndexOf('/') + 1)) ===
    Dominio.paraComparar(nome+'.md')).length > 1;
  return '[['+(repetido ? caminho.replace(/\.md$/i, '') : nome)+']]';
}
