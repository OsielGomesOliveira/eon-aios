// O modo Escrever: o corpo inteiro da nota (o frontmatter é da ficha) num editor de Markdown que salva
// sozinho. Regras puras: o realce do texto, o que gravar no disco e o nome de uma nota nova.

const MASCARA_DA_ESCRITA = '••••••';

function escaparEscrita(texto) {
  return texto.replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
}

// As marcas dentro de uma linha: links, código, negrito, itálico, riscado, tags, datas e senhas.
const MARCAS_NA_LINHA = new RegExp([
  '(!?\\[\\[[^\\]\\n]*\\]\\])',
  '(`[^`\\n]+`)',
  '(\\*\\*[^*\\n]+\\*\\*|__[^_\\n]+__)',
  '(~~[^~\\n]+~~)',
  '(\\[[^\\]\\n]+\\]\\([^)\\n]*\\))',
  '((?<![\\p{L}\\p{N}_])#[\\p{L}\\p{N}_/-]*[\\p{L}_/-][\\p{L}\\p{N}_/-]*)',
  '(📅\\uFE0F?\\s*\\d{4}-\\d{2}-\\d{2})',
  '('+MASCARA_DA_ESCRITA+')',
  '((?<![*\\p{L}\\p{N}])\\*(?![\\s*])[^*\\n]*[^\\s*]\\*(?![*\\p{L}\\p{N}]))'
].join('|'), 'gu');
const CLASSES_DAS_MARCAS = ['link', 'codigo', 'negrito', 'riscado', 'url', 'tag', 'data', 'senha', 'italico'];

function marcasDaLinha(linha) {
  let html = '', posicao = 0;
  for (const achado of linha.matchAll(MARCAS_NA_LINHA)) {
    const qual = achado.slice(1).findIndex(Boolean);
    html += escaparEscrita(linha.slice(posicao, achado.index));
    const texto = achado[0], classe = CLASSES_DAS_MARCAS[qual];
    if (classe === 'link') {
      const abre = texto.startsWith('!') ? 3 : 2;
      html += '<span class="m">'+escaparEscrita(texto.slice(0, abre))+'</span><span class="link">'+escaparEscrita(texto.slice(abre, -2))+'</span><span class="m">]]</span>';
    } else if (classe === 'negrito' || classe === 'riscado') {
      html += '<span class="m">'+texto.slice(0, 2)+'</span><span class="'+classe+'">'+escaparEscrita(texto.slice(2, -2))+'</span><span class="m">'+texto.slice(-2)+'</span>';
    } else if (classe === 'italico') {
      html += '<span class="m">*</span><span class="italico">'+escaparEscrita(texto.slice(1, -1))+'</span><span class="m">*</span>';
    } else html += '<span class="'+classe+'">'+escaparEscrita(texto)+'</span>';
    posicao = achado.index + texto.length;
  }
  return html + escaparEscrita(linha.slice(posicao));
}

// O realce do editor: o mesmo texto, letra por letra, com as marcas do Markdown em cor. Ele fica atrás do
// campo de texto, que é transparente; por isso nada aqui pode mudar a largura de uma letra.
function realceDoMarkdown(texto) {
  let cerca = null;
  return texto.split('\n').map(linha => {
    const abreCerca = linha.match(/^\s*(```+|~~~+)/);
    if (cerca || abreCerca) {
      if (!cerca) cerca = abreCerca[1];
      else if (linha.trim().startsWith(cerca)) cerca = null;
      return '<span class="cerca">'+escaparEscrita(linha)+'</span>';
    }
    const titulo = linha.match(/^(#{1,6})(\s.*)?$/);
    if (titulo) return '<span class="m">'+titulo[1]+'</span><span class="titulo">'+marcasDaLinha(titulo[2] ?? '')+'</span>';
    if (/^\s*(?:---+|\*\*\*+)\s*$/.test(linha)) return '<span class="m">'+escaparEscrita(linha)+'</span>';
    const item = linha.match(/^((?:\s*>)*\s*(?:[-*+]|\d{1,9}[.)])\s+)(\[(.)\]\s+)?/) ?? linha.match(/^((?:\s*>)+\s*)/);
    if (!item) return marcasDaLinha(linha);
    const caixa = item[2] ? '<span class="caixa'+(item[3] === ' ' ? '' : ' feita')+'">'+escaparEscrita(item[2])+'</span>' : '';
    return '<span class="m">'+escaparEscrita(item[1])+'</span>'+caixa+marcasDaLinha(linha.slice(item[0].length));
  }).join('\n');
}

// O texto inteiro para gravar: o frontmatter do disco + o corpo novo. As linhas com senha aparecem
// mascaradas no editor; elas precisam continuar iguais e na mesma ordem, e voltam do disco em claro.
// {texto}, {conflito} quando o corpo do disco não é mais o que o editor recebeu, ou {senha} quando
// uma linha protegida mudou.
function corpoParaGravar(textoDoDisco, base, novo) {
  const {corpo} = Dominio.separar(textoDoDisco);
  const cabeca = textoDoDisco.slice(0, textoDoDisco.length - corpo.length);
  const doDisco = corpo.split('\n'), daBase = base.split('\n');
  if (doDisco.length !== daBase.length || daBase.some((linha, i) => !Dominio.ehALinhaGuardada(doDisco, i, linha))) return {conflito:true};
  const protegidas = daBase.map((linha, i) => ({mascarada:linha, real:doDisco[i]})).filter(({mascarada, real}) => mascarada !== real);
  let proxima = 0;
  const linhas = novo.split('\n').map(linha => {
    if (!linha.includes(MASCARA_DA_ESCRITA)) return linha;
    const protegida = protegidas[proxima];
    if (!protegida || protegida.mascarada !== linha) { proxima = Infinity; return linha; }
    proxima++;
    return protegida.real;
  });
  if (proxima !== protegidas.length) return {senha:true};
  return {texto:cabeca+linhas.join('\n')};
}

// O nome de arquivo de uma nota nova: sem os caracteres que o sistema ou os [[links]] não aceitam.
function nomeDeNotaNova(titulo) {
  const limpo = String(titulo ?? '').replace(/[\\/:*?"<>|#^[\]]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '').slice(0, 120).trim();
  return limpo || 'Sem título';
}

// O caminho livre para a nota nova na pasta: "Nome.md", depois "Nome 2.md", "Nome 3.md"...
function caminhoDaNotaNova(pasta, titulo, ocupado) {
  const nome = nomeDeNotaNova(titulo);
  for (let n = 1; ; n++) {
    const caminho = (pasta ? pasta+'/' : '')+nome+(n > 1 ? ' '+n : '')+'.md';
    if (!ocupado(caminho)) return caminho;
  }
}

// Negrito ou itálico em volta da seleção (ou tirar, se ela já está entre as marcas).
function alternarMarca(texto, inicio, fim, marca) {
  const antes = texto.slice(inicio - marca.length, inicio), depois = texto.slice(fim, fim + marca.length);
  if (antes === marca && depois === marca) {
    return {texto:texto.slice(0, inicio - marca.length)+texto.slice(inicio, fim)+texto.slice(fim + marca.length), inicio:inicio - marca.length, fim:fim - marca.length};
  }
  return {texto:texto.slice(0, inicio)+marca+texto.slice(inicio, fim)+marca+texto.slice(fim), inicio:inicio + marca.length, fim:fim + marca.length};
}

// A linha vira tarefa (ou deixa de ser): texto solto ganha "- [ ] ", um item de lista ganha a caixa,
// e uma tarefa volta a ser texto solto.
function alternarTarefa(linha) {
  const tarefa = linha.match(/^(\s*)(?:[-*+]|\d{1,9}[.)])\s+\[.\]\s?(.*)$/);
  if (tarefa) return tarefa[1]+tarefa[2];
  const item = linha.match(/^(\s*(?:[-*+]|\d{1,9}[.)])\s+)(.*)$/);
  if (item) return item[1]+'[ ] '+item[2];
  const recuo = linha.match(/^\s*/)[0];
  return recuo+'- [ ] '+linha.slice(recuo.length);
}

// A posição (no texto do editor) do começo de uma linha.
function inicioDaLinha(texto, linha) {
  let posicao = 0;
  for (let i = 0; i < linha && posicao >= 0; i++) posicao = texto.indexOf('\n', posicao) + 1 || -1;
  return posicao < 0 ? texto.length : posicao;
}
