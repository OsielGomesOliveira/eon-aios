// Índice em memória sobre as notas já interpretadas e mascaradas do vault atual.
const BuscaDoVault = (() => {
  const normalizar = valor => Dominio.paraComparar(String(valor)).normalize('NFD').replace(/\p{M}/gu, '');
  const pesos = { nota: 9, tag: 7, lugar: 6, pasta: 5, tipo: 5, status: 4, caminho: 3, propriedades: 2, texto: 1 };
  const camposLivres = Object.keys(pesos);
  const indices = new WeakMap();
  const semLugar = () => null;

  // `lugarDe(caminho)` dá o lugar do PARA da nota (Entrada, Projetos...), pela pasta onde ela está.
  function indexar(notas, lugarDe = semLugar) {
    const guardado = indices.get(notas);
    if (guardado?.lugarDe === lugarDe) return guardado;
    const opcoes = { tag: new Set(), pasta: new Set(), tipo: new Set(), lugar: new Set() };
    const registros = notas.map(nota => {
      const partes = nota.caminho.split('/').slice(0, -1);
      const pasta = partes.join('/');
      for (let i = 1; i <= partes.length; i++) opcoes.pasta.add(partes.slice(0, i).join('/'));
      nota.tags.forEach(tag => opcoes.tag.add(tag));
      opcoes.tipo.add(nota.tipo);
      const lugar = lugarDe(nota.caminho);
      if (lugar) opcoes.lugar.add(lugar.nome);
      const campos = {
        lugar: lugar ? [lugar.nome, ...lugar.termos] : [],
        nota: [nota.titulo, nota.nome, ...nota.aliases], tag: nota.tags, pasta: [pasta],
        tipo: [nota.tipo], status: [nota.status?.original ?? ''], caminho: [nota.caminho],
        propriedades: [JSON.stringify(nota.propriedades), nota.contexto?.valor ?? ''], texto: [nota.texto]
      };
      for (const chave of Object.keys(campos)) campos[chave] = campos[chave].map(normalizar);
      return { nota, campos };
    });
    const indice = { registros, opcoes: {}, lugarDe };
    for (const [campo, valores] of Object.entries(opcoes)) {
      indice.opcoes[campo] = [...valores].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }
    indices.set(notas, indice);
    return indice;
  }

  function termosDaBusca(consulta, campoPadrao) {
    const termos = [];
    // Aspas mantêm uma expressão junta, inclusive durante a digitação.
    const tokens = /(?:(nota|tag|pasta|lugar|tipo|texto|status|caminho):|(#))?(?:"([^"]*)"?|([^\s"]+))/gi;
    for (const token of consulta.matchAll(tokens)) {
      const campo = token[2] ? 'tag' : token[1]?.toLowerCase() ?? campoPadrao;
      const valor = normalizar(token[3] ?? token[4]).trim();
      if (valor) termos.push({ campo, valor });
    }
    return termos;
  }

  function relevancia(campos, termo) {
    const chaves = termo.campo === 'tudo' ? camposLivres : [termo.campo];
    let melhor = 0;
    for (const chave of chaves) {
      for (const valor of campos[chave]) {
        if (valor.includes(termo.valor)) {
          const peso = pesos[chave] + (valor === termo.valor ? 4 : 0);
          melhor = Math.max(melhor, peso);
        }
      }
    }
    return melhor;
  }

  function buscar(notas, consulta, campo = 'tudo', lugarDe) {
    const termos = termosDaBusca(consulta, campo);
    if (!termos.length) return notas;
    const encontrados = [];
    for (const { nota, campos } of indexar(notas, lugarDe).registros) {
      let soma = 0;
      for (const termo of termos) {
        const peso = relevancia(campos, termo);
        if (!peso) { soma = 0; break; }
        soma += peso;
      }
      if (soma) encontrados.push({ nota, soma });
    }
    return encontrados.sort((a, b) => b.soma - a.soma).map(item => item.nota);
  }
  // As ações do Ctrl+K: cada palavra digitada precisa começar uma palavra do nome ou dos termos da ação.
  // Começar com ">" mostra só as ações (todas, se não vier mais nada).
  function acoes(lista, consulta) {
    const texto = String(consulta ?? '').trim();
    const soAcoes = texto.startsWith('>');
    const palavras = normalizar(soAcoes ? texto.slice(1) : texto).split(/\s+/).filter(Boolean);
    if (!palavras.length) return soAcoes ? [...lista] : [];
    return lista.map((acao, ordem) => {
      const nome = normalizar(acao.nome).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
      const termos = (acao.termos ?? []).flatMap(t => normalizar(t).split(/[^\p{L}\p{N}]+/u)).filter(Boolean);
      let pontos = 0;
      for (const palavra of palavras) {
        if (nome.some(p => p.startsWith(palavra))) pontos += 2;
        else if (termos.some(p => p.startsWith(palavra))) pontos += 1;
        else return null;
      }
      return {acao, pontos, ordem};
    }).filter(Boolean).sort((a, b) => b.pontos - a.pontos || a.ordem - b.ordem).map(item => item.acao);
  }
  return { buscar, indexar, acoes };
})();
