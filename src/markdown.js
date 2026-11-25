// O corpo de uma nota em HTML para a leitura na folha. Todo o texto é escapado antes de virar marcação,
// e cada bloco leva data-linha: a linha de origem no corpo, a mesma de tarefa.linha.

function escaparMarkdown(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
}

// Os links chegam à nota pelo nome (sem .md) ou pelo fim do caminho; sem arquivo, pelo alias.
// No empate, a nota da mesma pasta da origem e, depois, a de caminho mais curto.
function resolvedorDasNotas(notas) {
  const semMd = caminho => Dominio.paraComparar(caminho.replace(/\.md$/i, ''));
  const porNome = new Map(), porAlias = new Map();
  const juntar = (mapa, chave, valor) => (mapa.get(chave) ?? mapa.set(chave, []).get(chave)).push(valor);
  for (const nota of notas) {
    const comparavel = semMd(nota.caminho);
    juntar(porNome, comparavel.slice(comparavel.lastIndexOf('/') + 1), {caminho:nota.caminho, comparavel});
    for (const alias of nota.aliases ?? []) juntar(porAlias, Dominio.paraComparar(String(alias).trim()), {caminho:nota.caminho, comparavel});
  }
  const pasta = caminho => caminho.slice(0, Math.max(0, caminho.lastIndexOf('/')));
  function desempatar(candidatos, origem) {
    const daOrigem = Dominio.paraComparar(pasta(origem));
    return [...candidatos].sort((a, b) => Number(pasta(b.comparavel) === daOrigem) - Number(pasta(a.comparavel) === daOrigem) ||
      a.comparavel.length - b.comparavel.length || (a.comparavel < b.comparavel ? -1 : 1))[0]?.caminho ?? null;
  }
  return (alvo, origem) => {
    const limpo = alvo.split('#')[0].trim().replace(/^\.?\//, '');
    if (!limpo) return origem;
    const comparavel = semMd(limpo);
    const nome = comparavel.slice(comparavel.lastIndexOf('/') + 1);
    const candidatos = (porNome.get(nome) ?? []).filter(c => c.comparavel === comparavel || c.comparavel.endsWith('/'+comparavel));
    return desempatar(candidatos, origem) ?? desempatar(porAlias.get(Dominio.paraComparar(limpo)) ?? [], origem);
  };
}

// Um alvo de link com extensão que não é de nota: um anexo.
function extensaoDoAlvo(alvo) {
  const nome = alvo.split('#')[0].trim();
  const ponto = nome.lastIndexOf('.');
  const extensao = ponto > nome.lastIndexOf('/') ? nome.slice(ponto + 1).toLowerCase() : '';
  return extensao && extensao !== 'md' ? extensao : '';
}

// Negrito, itálico, riscado, realce e tags, sobre um trecho já escapado e sem links nem código.
function enfeitarTrecho(escapado) {
  return escapado
    .replace(/\*\*(?=\S)(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(?=\S)(.+?)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?=[^*\s])([^*]+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/(^|\s)_(?=\S)([^_]+?)_(?=$|[\s.,;:!?])/g, '$1<em>$2</em>')
    .replace(/~~(?=\S)(.+?)~~/g, '<s>$1</s>')
    .replace(/==(?=\S)(.+?)==/g, '<mark>$1</mark>')
    .replace(/(^|\s)#([\p{L}\p{N}_/-]*[\p{L}_/-][\p{L}\p{N}_/-]*)/gu, '$1<span class="tag-md">#$2</span>');
}

function linhaEmHtml(linha, opcoes) {
  let html = '';
  // O código em linha fica como está; o resto passa pelos links e pelos enfeites.
  for (const [i, parte] of linha.split(/(`[^`]+`)/).entries()) {
    if (i % 2) { html += '<code>'+escaparMarkdown(parte.slice(1, -1))+'</code>'; continue; }
    let ultimo = 0;
    // [[nota]] e ![[anexo]] do Obsidian; [texto](endereço) e ![imagem](arquivo) do Markdown comum.
    for (const achado of parte.matchAll(/(!?)\[\[([^\]]+?)\]\]|(!?)\[([^\]]*)\]\(<?([^)>\s]+)>?\)/g)) {
      html += enfeitarTrecho(escaparMarkdown(parte.slice(ultimo, achado.index)));
      ultimo = achado.index + achado[0].length;
      if (achado[2] !== undefined) {
        const [alvo, apelido] = achado[2].split('|');
        const rotulo = (apelido ?? alvo.replace(/#\^?/, ' › ')).trim();
        const caminho = opcoes.wikilink?.(alvo) ?? null;
        const anexo = !caminho && extensaoDoAlvo(alvo) ? opcoes.anexo?.(alvo.split('#')[0].trim(), {embutido:Boolean(achado[1]), rotulo}) : null;
        if (caminho) html += '<button type="button" class="wikilink'+(achado[1] ? ' embutido' : '')+'" data-nota="'+escaparMarkdown(caminho)+'">'+escaparMarkdown(rotulo)+'</button>';
        else if (anexo) html += anexo;
        else if (achado[1]) html += '<span class="anexo-md" title="Anexo">'+escaparMarkdown(rotulo)+'</span>';
        else html += '<span class="fantasma" title="Nota que ainda não existe">'+escaparMarkdown(rotulo)+'</span>';
      } else if (/^https?:\/\//i.test(achado[5])) {
        // Uma imagem da web não carrega (a página só aceita imagens dela mesma): vira link.
        html += '<a href="'+escaparMarkdown(achado[5])+'" target="_blank" rel="noopener noreferrer">'+enfeitarTrecho(escaparMarkdown(achado[4] || achado[5]))+'</a>';
      } else {
        let alvo = achado[5];
        try { alvo = decodeURI(alvo); } catch {}
        const rotulo = achado[4] || alvo.slice(alvo.lastIndexOf('/') + 1);
        const caminho = /\.md$/i.test(alvo) ? opcoes.wikilink?.(alvo) : null;
        const anexo = !caminho && extensaoDoAlvo(alvo) ? opcoes.anexo?.(alvo, {embutido:Boolean(achado[3]), rotulo}) : null;
        html += caminho ? '<button type="button" class="wikilink" data-nota="'+escaparMarkdown(caminho)+'">'+escaparMarkdown(rotulo)+'</button>' :
          anexo ?? enfeitarTrecho(escaparMarkdown(rotulo));
      }
    }
    html += enfeitarTrecho(escaparMarkdown(parte.slice(ultimo)));
  }
  return html;
}

function celulasDaTabela(linha) {
  const celulas = [];
  let atual = '';
  const texto = linha.trim().replace(/^\|/, '').replace(/\|$/, '');
  for (let i = 0; i < texto.length; i++) {
    if (texto[i] === '\\' && texto[i+1] === '|') { atual += '|'; i++; }
    else if (texto[i] === '|') { celulas.push(atual.trim()); atual = ''; }
    else atual += texto[i];
  }
  return [...celulas, atual.trim()];
}

// opcoes.wikilink(alvo) devolve o caminho da nota ou null; opcoes.caixa(linha) devolve {html, feita} ou null;
// opcoes.anexo(alvo, {embutido, rotulo}) devolve o HTML do anexo (já escapado) ou null.
// opcoes.titulo: o primeiro título # igual ao nome da nota sai, porque a folha já mostra o nome.
function markdownEmHtml(texto, opcoes = {}) {
  const linhas = String(texto ?? '').split('\n');
  const blocos = [];
  // data-bloco: a primeira e a última linha do bloco no corpo, para a Pena trocar só esse trecho.
  const bloco = (inicio, fim) => ' data-bloco="'+inicio+':'+fim+'"';
  let paragrafo = [];
  const fecharParagrafo = () => {
    if (paragrafo.length) blocos.push('<p data-linha="'+paragrafo[0][0]+'"'+bloco(paragrafo[0][0], paragrafo.at(-1)[0])+'>'+paragrafo.map(([, l]) => linhaEmHtml(l, opcoes)).join('<br>')+'</p>');
    paragrafo = [];
  };
  const item = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  const primeira = linhas.findIndex(l => l.trim());
  const repetido = primeira >= 0 && opcoes.titulo && linhas[primeira].match(/^#\s+(.*?)\s*#*\s*$/)?.[1];
  if (repetido && Dominio.paraComparar(repetido) === Dominio.paraComparar(opcoes.titulo)) linhas[primeira] = '';
  const separador = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
  let i = 0;
  while (i < linhas.length) {
    const linha = linhas[i];
    const cerca = linha.match(/^\s*(`{3,}|~{3,})/);
    if (cerca) {
      fecharParagrafo();
      const inicio = i, codigo = [];
      for (i++; i < linhas.length && !linhas[i].trim().startsWith(cerca[1]); i++) codigo.push(linhas[i]);
      blocos.push('<pre class="codigo-md" data-linha="'+inicio+'"'+bloco(inicio, Math.min(i, linhas.length - 1))+'><code>'+escaparMarkdown(codigo.join('\n'))+'</code></pre>');
      i++;
      continue;
    }
    if (!linha.trim()) { fecharParagrafo(); i++; continue; }
    const titulo = linha.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (titulo) {
      fecharParagrafo();
      const nivel = Math.min(titulo[1].length, 3);
      blocos.push('<h'+(nivel+2)+' class="md-h'+titulo[1].length+'" data-linha="'+i+'"'+bloco(i, i)+'>'+linhaEmHtml(titulo[2], opcoes)+'</h'+(nivel+2)+'>');
      i++;
      continue;
    }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(linha)) { fecharParagrafo(); blocos.push('<hr data-linha="'+i+'"'+bloco(i, i)+'>'); i++; continue; }
    if (/^\s*>/.test(linha)) {
      fecharParagrafo();
      const inicio = i, citacao = [];
      for (; i < linhas.length && /^\s*>/.test(linhas[i]); i++) citacao.push(linhas[i].replace(/^\s*>\s?/, ''));
      const aviso = citacao[0].match(/^\[!([\w-]+)\][+-]?\s*(.*)$/);
      const corpo = (aviso ? citacao.slice(1) : citacao).map(l => linhaEmHtml(l, opcoes)).join('<br>');
      blocos.push('<blockquote'+(aviso ? ' class="aviso-md" data-aviso="'+escaparMarkdown(aviso[1].toLowerCase())+'"' : '')+' data-linha="'+inicio+'"'+bloco(inicio, i - 1)+'>'+
        (aviso ? '<strong>'+linhaEmHtml(aviso[2] || aviso[1], opcoes)+'</strong>' : '')+corpo+'</blockquote>');
      continue;
    }
    if (/^\s*\|/.test(linha) && separador.test(linhas[i+1] ?? '')) {
      fecharParagrafo();
      const inicio = i, cabecalho = celulasDaTabela(linha);
      const corpo = [];
      for (i += 2; i < linhas.length && /^\s*\|/.test(linhas[i]); i++) corpo.push([i, celulasDaTabela(linhas[i])]);
      blocos.push('<div class="tabela-md" data-linha="'+inicio+'"'+bloco(inicio, i - 1)+'><table><thead><tr>'+cabecalho.map(c => '<th>'+linhaEmHtml(c, opcoes)+'</th>').join('')+
        '</tr></thead><tbody>'+corpo.map(([n, celulas]) => '<tr data-linha="'+n+'">'+celulas.map(c => '<td>'+linhaEmHtml(c, opcoes)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');
      continue;
    }
    if (item.test(linha)) {
      fecharParagrafo();
      const inicio = i, itens = [], recuos = [];
      for (; i < linhas.length && item.test(linhas[i]); i++) {
        const [, espaco, marcador, resto] = linhas[i].match(item);
        const largura = espaco.replace(/\t/g, '    ').length;
        while (recuos.length && largura < recuos.at(-1)) recuos.pop();
        if (!recuos.length || largura > recuos.at(-1)) recuos.push(largura);
        const nivel = Math.min(recuos.length - 1, 6);
        const tarefa = resto.match(/^\[(.)\]\s+(.*)$/);
        if (tarefa) {
          // A caixa da tela (a que grava) vem de fora; sem ela, a caixa é só desenho.
          const caixa = opcoes.caixa?.(i);
          const feita = caixa ? caixa.feita : /[xX]/.test(tarefa[1]);
          itens.push('<li class="tarefa-md" data-linha="'+i+'"'+(feita ? ' data-feita' : '')+' style="--nivel:'+nivel+'">'+
            (caixa ? caixa.html : '<span class="caixa-estatica" aria-hidden="true"></span>')+
            '<span class="riscavel">'+linhaEmHtml(tarefa[2], opcoes)+'</span></li>');
        } else {
          const numero = /\d/.test(marcador) ? '<span class="numero-md">'+escaparMarkdown(marcador)+'</span>' : '';
          itens.push('<li'+(numero ? ' class="numerado"' : '')+' data-linha="'+i+'" style="--nivel:'+nivel+'">'+numero+linhaEmHtml(resto, opcoes)+'</li>');
        }
      }
      blocos.push('<ul class="lista-md"'+bloco(inicio, i - 1)+'>'+itens.join('')+'</ul>');
      continue;
    }
    paragrafo.push([i, linha]);
    i++;
  }
  fecharParagrafo();
  return blocos.join('');
}
