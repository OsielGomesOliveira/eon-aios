// O Bilhete: a tarefa se resolve onde está. Regras puras da data (o 📅 do plugin Tasks, na própria linha),
// das opções de quando, das linhas vizinhas e da troca do texto da tarefa.

const DATA_NA_LINHA = /[ \t]*📅️?[ \t]*\d{4}-\d{2}-\d{2}(?!\d)/u;
const ID_DO_BLOCO = /([ \t]+\^[\w-]+)[ \t]*$/;
const PREFIXO_DA_TAREFA = /^((?:[ \t]*>)*[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+\[.\][ \t]+)(.*)$/;

// Hoje, amanhã, a próxima segunda (a da semana que vem, se hoje é segunda) e sem data.
function quandoDoBilhete(hoje) {
  const ate = ((8 - Dominio.diaDaSemana(hoje)) % 7) || 7;
  return [
    {id:'hoje', rotulo:'Hoje', data:hoje},
    {id:'amanha', rotulo:'Amanhã', data:Dominio.somarDias(hoje, 1)},
    {id:'segunda', rotulo:'Próx. segunda', data:Dominio.somarDias(hoje, ate)},
    {id:'sem', rotulo:'Sem data', data:null}
  ];
}

// A linha com a data trocada: o 📅 que já existe muda no lugar; um novo entra no fim (antes do ^id do bloco).
function linhaComData(linha, data) {
  if (DATA_NA_LINHA.test(linha)) return linha.replace(DATA_NA_LINHA, data ? ' 📅 '+data : '');
  if (!data) return linha;
  const bloco = linha.match(ID_DO_BLOCO);
  const corpo = bloco ? linha.slice(0, bloco.index) : linha.replace(/[ \t]+$/, '');
  return corpo+' 📅 '+data+(bloco ? bloco[1] : '');
}

// O texto inteiro (sem BOM, com \n) com a data da tarefa trocada; null se a linha não é mais a lida.
function textoComData(texto, tarefa, data) {
  const {corpo} = Dominio.separar(texto);
  const linhas = corpo.split('\n');
  if (!Dominio.ehALinhaGuardada(linhas, tarefa.linha, tarefa.original)) return null;
  linhas[tarefa.linha] = linhaComData(linhas[tarefa.linha], data);
  return texto.slice(0, texto.length - corpo.length)+linhas.join('\n');
}

// A caixa e o marcador ficam; só o que vem depois deles se edita no Bilhete.
function partesDaTarefa(linha) {
  const partes = linha.match(PREFIXO_DA_TAREFA);
  return partes ? {prefixo:partes[1], resto:partes[2]} : null;
}

// As linhas em volta da tarefa na nota (as vazias não contam), para o Bilhete mostrar onde ela mora.
function vizinhasDaTarefa(texto, linha, raio = 2) {
  const linhas = texto.split('\n');
  const antes = [], depois = [];
  for (let i = linha - 1; i >= 0 && antes.length < raio; i--) if (linhas[i].trim()) antes.unshift({linha:i, texto:linhas[i]});
  for (let i = linha + 1; i < linhas.length && depois.length < raio; i++) if (linhas[i].trim()) depois.push({linha:i, texto:linhas[i]});
  return [...antes, {linha, texto:linhas[linha] ?? '', atual:true}, ...depois];
}
