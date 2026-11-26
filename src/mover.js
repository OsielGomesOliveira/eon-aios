// Mover notas e pastas entre os lugares do vault. Aqui fica o que não depende da tela: os lugares do PARA,
// a troca da tag do lugar, a troca dos links que usam o caminho, o plano de cada mudança e a gravação dela
// (com o registro para desfazer). A caixa "Mover para" fica em mover.navegador.js.

// Os lugares, na ordem das teclas 0 a 4 (a numeração do PARA no vault). `tags` é o que a mudança grava na
// nota, em português e inglês e no singular (só archives fica no plural, como o dono pediu); `termos` é o que a
// busca aceita para achar o lugar.
const LUGARES = [
  {id:'entrada', tecla:'0', nome:'Entrada', tags:['entrada', 'inbox'], termos:['entrada', 'inbox', 'caixa de entrada']},
  {id:'projetos', tecla:'1', nome:'Projetos', tags:['projeto', 'project'], termos:['projeto', 'projetos', 'project', 'projects']},
  {id:'areas', tecla:'2', nome:'Areas', tags:['area'], termos:['area', 'areas']},
  {id:'resources', tecla:'3', nome:'Resources', tags:['recurso', 'resource'], termos:['resource', 'resources', 'recurso', 'recursos']},
  {id:'archive', tecla:'4', nome:'Archive', tags:['arquivo', 'archives'], termos:['archive', 'archives', 'arquivo', 'arquivos', 'arquivado']}
];
const lugarPeloId = (id, lista = LUGARES) => lista.find(lugar => lugar.id === id) ?? null;
const semAcento = valor => Dominio.paraComparar(String(valor)).normalize('NFD').replace(/\p{M}/gu, '');
const tagComparavel = tag => semAcento(String(tag).trim().replace(/^#/, ''));
// As que saem ao mudar de lugar: as de hoje e as do plural que a primeira versão gravava.
const TAGS_DOS_LUGARES = new Set([...LUGARES.flatMap(lugar => lugar.tags), 'projects', 'areas', 'resources']);
const mesmoCaminho = (a, b) => Dominio.paraComparar(a) === Dominio.paraComparar(b);
const dentroOuIgual = (caminho, pasta) => mesmoCaminho(caminho, pasta) || Dominio.dentroDaPasta(caminho, pasta);

// A pasta de cada lugar. A de Projetos segue a regra dos projetos (Ajustes ou a pasta Projects/Projetos).
function raizesDosLugares(organizacao, caminhosDasPastas) {
  const raizes = {};
  for (const {id} of LUGARES) {
    raizes[id] = id === 'projetos' ? pastasDeProjetos(organizacao, caminhosDasPastas)[0] ?? null : organizacao.pastas[id] || null;
  }
  return raizes;
}

// O lugar de um caminho (nota ou pasta); null fora de todos. `lista` traz os lugares próprios junto dos cinco.
function lugarDoCaminho(caminho, raizes, lista = LUGARES) {
  for (const lugar of lista) {
    const raiz = raizes[lugar.id];
    if (raiz && dentroOuIgual(caminho, raiz)) return lugar;
  }
  return null;
}

// Os lugares próprios ficam em aios_lugares, uma linha por lugar: nome|pasta|tecla|ícone|tags|menu. No menu, o
// lugar ganha botão no dock, página e (se houver) tecla; fora dele, aparece só na busca e na caixa Mover.
const TECLAS_DO_APP = new Set(['h', 't', 'd', 'p', 'n', 'r', 'm', 'e', 'f', 'j', 'k', 'z']);
const ICONES_DOS_LUGARES = {notas:'Nota', pacote:'Caixa', pena:'Pena', arquivo:'Arquivo', imagem:'Imagem', midia:'Mídia',
  planilha:'Planilha', selo:'Selo', disquete:'Disquete', mesa:'Mesa', cadeado:'Cadeado', tema:'Paleta'};
const tagDoNome = nome => semAcento(nome).replace(/[^a-z0-9/_-]+/g, '-').replace(/^-+|-+$/g, '');
const tagValida = tag => /^[\p{L}\p{N}_/-]+$/u.test(tag) && !/^\d+$/.test(tag);
function tagsDoTexto(texto) {
  return [...new Set(String(texto ?? '').split(/[\s,]+/).map(tag => tag.replace(/^#+/, '')).filter(Boolean))];
}
function caminhoDoLugar(pasta) {
  const caminho = String(pasta ?? '').normalize('NFC').trim().replace(/^\/+|\/+$/g, '');
  return caminho && caminho.split('/').every(parte => parte.trim() === parte && !problemaNoNome(parte)) ? caminho : null;
}

// O problema de um lugar próprio, com o campo que o causa; null se ele serve. `ocupados` são os outros lugares
// ({nome, pasta}); `teclas`, as letras do dock já tomadas por outros lugares próprios.
function problemaDoLugar({nome, pasta, tecla = '', tags = [], menu = true}, {ocupados = [], teclas = []} = {}) {
  if (!nome?.trim()) return {campo:'nome', motivo:'Dê um nome ao lugar.'};
  if (nome.includes('|')) return {campo:'nome', motivo:'O nome do lugar não pode ter |.'};
  const caminho = caminhoDoLugar(pasta);
  if (!caminho) return {campo:'pasta', motivo:'Escolha a pasta do lugar, como raw ou Trabalho/Leituras.'};
  const ocupado = ocupados.find(outro => outro.pasta && (dentroOuIgual(caminho, outro.pasta) || dentroOuIgual(outro.pasta, caminho)));
  if (ocupado) return {campo:'pasta', motivo:'A pasta '+caminho+' encontra a de '+ocupado.nome+': um lugar não pode ficar dentro de outro.'};
  const invalida = tags.find(tag => !tagValida(tag));
  if (invalida) return {campo:'tags', motivo:'A tag #'+invalida+' tem caracteres que o Obsidian não aceita.'};
  const letra = tecla.toLowerCase();
  if (menu && letra) {
    if (!/^[a-z]$/.test(letra)) return {campo:'tecla', motivo:'A tecla do dock é uma letra só, de A a Z.'};
    if (TECLAS_DO_APP.has(letra)) return {campo:'tecla', motivo:'A tecla '+letra.toUpperCase()+' já é usada pelo app.'};
    if (teclas.includes(letra)) return {campo:'tecla', motivo:'A tecla '+letra.toUpperCase()+' já é de outro lugar.'};
  }
  return null;
}

function linhaDoLugar({nome, pasta, tecla = '', icone = 'notas', tags = [], menu = true}) {
  return [nome.trim(), caminhoDoLugar(pasta), menu ? tecla.toLowerCase() : '', icone, tags.join(' '), menu ? 'sim' : 'nao'].join('|');
}

// Os lugares próprios das linhas guardadas; os que não servem ficam de fora.
function lugaresProprios(linhas) {
  const lista = [];
  for (const linha of Array.isArray(linhas) ? linhas : []) {
    if (typeof linha !== 'string') continue;
    const [nome = '', pasta = '', tecla = '', icone = '', tags = '', menu = ''] = linha.split('|').map(parte => parte.trim());
    const lugar = {nome, pasta, tecla, tags:tagsDoTexto(tags), menu:menu !== 'nao'};
    if (problemaDoLugar(lugar, {ocupados:lista, teclas:lista.map(l => l.teclaDoDock).filter(Boolean)})) continue;
    const caminho = caminhoDoLugar(pasta);
    lista.push({id:'lugar:'+caminho, nome:nome.trim(), pasta:caminho, teclaDoDock:lugar.menu ? tecla.toLowerCase() : '',
      icone:Object.hasOwn(ICONES_DOS_LUGARES, icone) ? icone : 'notas', tags:lugar.tags, menu:lugar.menu, proprio:true});
  }
  return lista;
}

// Os lugares do vault: os cinco do PARA e os próprios que não encontram a pasta de um dos cinco. Os próprios
// ganham as teclas 5 a 9 da caixa Mover e entram nas raízes. Devolve {raizes, lista, tags}.
function lugaresDaOrganizacao(organizacao, caminhosDasPastas) {
  const raizes = raizesDosLugares(organizacao, caminhosDasPastas);
  const fixos = LUGARES.filter(l => raizes[l.id]).map(l => ({nome:l.nome, pasta:raizes[l.id]}));
  const proprios = (organizacao.lugares ?? []).filter(l => !problemaDoLugar(l, {ocupados:fixos}))
    .map((l, i) => ({...l, tecla:i < 5 ? String(5 + i) : '', termos:[l.nome, ultimaParte(l.pasta), ...l.tags].map(semAcento)}));
  for (const lugar of proprios) raizes[lugar.id] = lugar.pasta;
  const lista = [...LUGARES, ...proprios];
  return {raizes, lista, tags:new Set([...TAGS_DOS_LUGARES, ...proprios.flatMap(l => l.tags.map(tagComparavel))])};
}

// As tags escritas no frontmatter (tags ou tag), como lista.
function tagsDaNota(nota) {
  for (const [chave, valor] of Object.entries(nota?.propriedades ?? {})) {
    if (!['tags', 'tag'].includes(Dominio.paraComparar(chave))) continue;
    if (Array.isArray(valor)) return valor.filter(item => item !== null && item !== undefined && String(item).trim()).map(item => String(item).trim());
    if (typeof valor === 'string') return valor.split(/[,\s]+/).filter(Boolean);
    return [];
  }
  return [];
}

// As tags depois de chegar ao lugar: saem as de qualquer lugar, entram as do novo (null tira sem pôr).
// `dosLugares` são as tags que contam como de lugar (as dos cinco e as dos lugares próprios).
function tagsNoLugar(tags, lugar, dosLugares = TAGS_DOS_LUGARES) {
  const outras = tags.filter(tag => !dosLugares.has(tagComparavel(tag)));
  const novas = [...outras, ...(lugar?.tags ?? [])];
  const antes = tags.map(tagComparavel).join('\n'), depois = novas.map(tagComparavel).join('\n');
  return {tags:novas, mudou:antes !== depois};
}

// O problema de um nome de arquivo ou pasta, explicado; null se serve.
function problemaNoNome(nome) {
  if (!nome) return 'Escreva um nome.';
  if (/[\\/:*?"<>|#^[\]]/.test(nome)) return 'O nome não pode ter estes caracteres: \\ / : * ? " < > | # ^ [ ]';
  if (/[\u0000-\u001f\u007f]/.test(nome)) return 'O nome não pode ter caracteres de controle.';
  if (nome.startsWith('.')) return 'O nome não pode começar com ponto.';
  if (nome.endsWith('.')) return 'O nome não pode terminar com ponto.';
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(nome)) return 'Esse nome é reservado pelo Windows.';
  return null;
}

const juntarCaminho = (pasta, nome) => pasta ? pasta + '/' + nome : nome;
const extensaoDoNome = nome => /\.[^./]+$/.test(nome) ? nome.slice(nome.lastIndexOf('.')) : '';
const semExtensaoMd = caminho => caminho.replace(/\.md$/i, '');

// O nome livre na pasta: "Nome", "Nome 2", "Nome 3"...
function nomeLivre(pasta, nome, extensao, ocupado) {
  for (let n = 1; n < 1000; n++) {
    const candidato = n === 1 ? nome : nome + ' ' + n;
    if (!ocupado(juntarCaminho(pasta, candidato + extensao))) return candidato;
  }
  throw new Error('Não há um nome livre para "' + nome + '" nesta pasta.');
}

// O nome sugerido para a nota que nasce de um trecho: a primeira linha, sem as marcas do Markdown.
function nomeDoTrecho(texto, reserva = 'Nota nova') {
  const linha = texto.split('\n').map(l => l.trim()).find(Boolean) ?? '';
  let nome = linha.replace(/^(#{1,6}\s+|>\s*|[-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+)/, '')
    .replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2').replace(/[*_`~=]/g, '')
    .replace(/[\\/:*?"<>|#^[\]]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|\.+$/g, '');
  if (nome.length > 60) nome = nome.slice(0, 60).replace(/\s+\S*$/, '').trim() || nome.slice(0, 60);
  return nome || reserva;
}

// O plano de uma mudança: que arquivo vai para onde. `alvo` é {tipo:'nota'|'pasta', caminho}; `destino` é a
// pasta que recebe ('' é a raiz do vault); `arquivos` e `subpastas` são o conteúdo da pasta que muda;
// `ocupado(caminho)` diz se o caminho já existe; `nome`, quando dado, troca o nome da nota ou da pasta.
// A pasta que a nota deixa vazia sai, menos as `protegidas` (as dos lugares) e as que contêm uma delas.
function planoDeMover({alvo, destino, arquivos = [], subpastas = [], ocupado, nome = null, protegidas = []}) {
  const pastaDeOrigem = alvo.tipo === 'pasta' ? alvo.caminho : pastaDoCaminho(alvo.caminho);
  if (alvo.tipo === 'pasta' && dentroOuIgual(destino, alvo.caminho)) return {erro:'Uma pasta não pode ir para dentro dela mesma.'};
  const nomeAtual = alvo.tipo === 'pasta' ? ultimaParte(alvo.caminho) : semExtensaoMd(ultimaParte(alvo.caminho));
  const extensao = alvo.tipo === 'pasta' ? '' : extensaoDoNome(ultimaParte(alvo.caminho));
  const pedido = (nome ?? nomeAtual).normalize('NFC').trim();
  const problema = problemaNoNome(pedido);
  if (problema) return {erro:problema};
  if (alvo.tipo === 'nota' && mesmoCaminho(pastaDeOrigem, destino) && mesmoCaminho(pedido, nomeAtual)) return {erro:'A nota já está nesta pasta.'};
  if (alvo.tipo === 'pasta' && mesmoCaminho(pastaDoCaminho(alvo.caminho), destino) && mesmoCaminho(pedido, nomeAtual)) return {erro:'A pasta já está aqui.'};
  const livre = nomeLivre(destino, pedido, extensao, caminho => !mesmoCaminho(caminho, alvo.caminho) && ocupado(caminho));
  if (alvo.tipo === 'nota') {
    const para = juntarCaminho(destino, livre + extensao);
    return {movimentos:[{de:alvo.caminho, para}], pastaNova:null, pastasCriar:[], renomeada:mesmoCaminho(livre, nomeAtual) ? null : {de:nomeAtual, para:livre},
      pastasRemover:[pastaDeOrigem].filter(pasta => pasta && !protegidas.some(p => dentroOuIgual(p, pasta)))};
  }
  const pastaNova = juntarCaminho(destino, livre);
  const trocar = caminho => pastaNova + caminho.slice(alvo.caminho.length);
  const dentro = subpastas.filter(pasta => Dominio.dentroDaPasta(pasta, alvo.caminho));
  return {
    movimentos:arquivos.filter(caminho => Dominio.dentroDaPasta(caminho, alvo.caminho)).map(de => ({de, para:trocar(de)})),
    pastaNova, pastasCriar:[pastaNova, ...dentro.map(trocar)], renomeada:mesmoCaminho(livre, nomeAtual) ? null : {de:nomeAtual, para:livre},
    // As de dentro primeiro, a própria pasta por último.
    pastasRemover:[...dentro].sort((a, b) => b.split('/').length - a.split('/').length).concat(alvo.caminho)
  };
}

// O mapa dos caminhos que mudaram, para trocar os links: com e sem `.md`, sem diferença de maiúsculas.
function mapaDosCaminhos(movimentos) {
  const mapa = new Map();
  for (const {de, para} of movimentos) {
    mapa.set(Dominio.paraComparar(de), para);
    if (/\.md$/i.test(de)) mapa.set(Dominio.paraComparar(semExtensaoMd(de)), semExtensaoMd(para));
  }
  return mapa;
}

// Troca os links que apontam para os caminhos antigos. `[[pasta/Nota]]`, `![[pasta/img.png]]` e `[x](pasta/Nota.md)`
// mudam pelo caminho; `nomes` troca `[[Nome]]` pelo nome novo. Os blocos de código ficam como estão.
function trocarLinks(texto, {caminhos = new Map(), nomes = new Map()} = {}) {
  let trocas = 0, codigo = false;
  const linhas = texto.split('\n').map(linha => {
    if (/^\s*(```|~~~)/.test(linha)) { codigo = !codigo; return linha; }
    if (codigo) return linha;
    let nova = linha.replace(/(!?\[\[)([^\[\]|#\n]+)((?:#[^\[\]|\n]*)?(?:\|[^\[\]\n]*)?\]\])/g, (todo, abre, alvo, resto) => {
      const limpo = alvo.trim();
      const trocado = limpo.includes('/') ? caminhos.get(Dominio.paraComparar(limpo.replace(/^\/+/, ''))) : nomes.get(Dominio.paraComparar(limpo));
      if (trocado === undefined) return todo;
      trocas++;
      return abre + trocado + resto;
    });
    nova = nova.replace(/(\]\()([^)\s]+)(\))/g, (todo, abre, alvo, fecha) => {
      let decodificado;
      try { decodificado = decodeURI(alvo); } catch { return todo; }
      if (!decodificado.includes('/') || /^[a-z]+:/i.test(decodificado)) return todo;
      const trocado = caminhos.get(Dominio.paraComparar(decodificado.replace(/^\/+/, '')));
      if (trocado === undefined) return todo;
      trocas++;
      return abre + encodeURI(trocado) + fecha;
    });
    return nova;
  });
  return {texto:linhas.join('\n'), trocas};
}

async function lerAberta(fonte, caminho) {
  return Dominio.naVezDoArquivo(fonte, caminho, arquivo => arquivo.abrir());
}

// Grava a mudança. Confere os destinos antes de mexer; se um movimento falha no meio, os já feitos voltam.
// Depois troca a tag do lugar (com `lugar` definido; null tira as tags de lugar), troca os links nas notas de
// `revisar` (caminhos de antes da mudança) e apaga as pastas que esvaziaram. Devolve o registro para desfazer.
async function gravarMudanca(fonte, plano, {lugar, tagsDosLugares = TAGS_DOS_LUGARES, revisar = [], nomes = new Map(), criarPasta = async () => {}} = {}) {
  for (const {para} of plano.movimentos) {
    if (await fonte.consultar(para)) throw new Error('Já existe "' + para + '" no destino. Nada foi movido.');
  }
  const feitos = [];
  try {
    for (const movimento of plano.movimentos) {
      await fonte.mover(movimento.de, movimento.para);
      feitos.push(movimento);
    }
  } catch (erro) {
    for (const {de, para} of [...feitos].reverse()) await fonte.mover(para, de).catch(() => {});
    throw erro;
  }
  for (const pasta of plano.pastasCriar) await criarPasta(pasta);
  const registro = {movimentos:feitos, textos:[], pastasRemovidas:[], pastasCriadas:[...plano.pastasCriar], tags:0, links:0, falhas:[]};
  if (lugar !== undefined) {
    for (const {para} of feitos) {
      if (!/\.md$/i.test(para)) continue;
      const aberta = await lerAberta(fonte, para);
      if (!aberta) continue;
      const nota = await Dominio.notaDaAberta(fonte, aberta);
      const {tags, mudou} = tagsNoLugar(tagsDaNota(nota), lugar, tagsDosLugares);
      if (!mudou) continue;
      const feita = await Dominio.mudarPropriedadesNoDisco(fonte, nota, () => [{campo:'tags', valor:tags}]);
      if (feita.tipo !== 'gravada') { registro.falhas.push(para); continue; }
      registro.textos.push({caminho:para, antes:aberta.texto, depois:(await lerAberta(fonte, para)).texto});
      registro.tags++;
    }
  }
  const caminhos = mapaDosCaminhos(feitos);
  const depois = new Map(feitos.map(({de, para}) => [Dominio.paraComparar(de), para]));
  const vistos = new Set();
  for (const antigo of revisar) {
    const caminho = depois.get(Dominio.paraComparar(antigo)) ?? antigo;
    if (vistos.has(Dominio.paraComparar(caminho))) continue;
    vistos.add(Dominio.paraComparar(caminho));
    const trocada = await Dominio.naVezDoArquivo(fonte, caminho, async arquivo => {
      const aberta = await arquivo.abrir();
      if (!aberta || aberta.bloqueio) return null;
      const {texto, trocas} = trocarLinks(aberta.texto, {caminhos, nomes});
      if (!trocas) return null;
      const salva = await arquivo.salvar(aberta, texto);
      return salva.tipo === 'salva' ? {antes:aberta.texto, depois:texto, trocas} : null;
    });
    if (!trocada) continue;
    const anterior = registro.textos.find(t => mesmoCaminho(t.caminho, caminho));
    if (anterior) anterior.depois = trocada.depois;
    else registro.textos.push({caminho, antes:trocada.antes, depois:trocada.depois});
    registro.links += trocada.trocas;
  }
  for (const pasta of plano.pastasRemover) {
    if (await fonte.removerPastaVazia(pasta)) registro.pastasRemovidas.push(pasta);
  }
  return registro;
}

// Desfaz a mudança: os textos voltam (só os que ninguém mexeu depois), os arquivos voltam ao lugar, as
// pastas apagadas renascem e as criadas que ficaram vazias saem. Devolve o que não deu para desfazer.
async function desfazerMudanca(fonte, registro, criarPasta = async () => {}) {
  const pendentes = [];
  for (const {caminho, antes, depois} of [...registro.textos].reverse()) {
    const voltou = await Dominio.naVezDoArquivo(fonte, caminho, async arquivo => {
      const aberta = await arquivo.abrir();
      if (!aberta || aberta.texto !== depois) return false;
      return (await arquivo.salvar(aberta, antes)).tipo === 'salva';
    });
    if (!voltou) pendentes.push(caminho);
  }
  for (const {de, para} of [...registro.movimentos].reverse()) {
    if (!await fonte.consultar(para) || await fonte.consultar(de)) { pendentes.push(para); continue; }
    await fonte.mover(para, de);
  }
  for (const pasta of [...registro.pastasRemovidas].reverse()) await criarPasta(pasta);
  const criadas = [...registro.pastasCriadas].sort((a, b) => b.split('/').length - a.split('/').length);
  for (const pasta of criadas) await fonte.removerPastaVazia(pasta);
  return pendentes;
}

// A nota que nasce de um trecho: as tags do lugar no frontmatter, quando pedidas, e o texto como veio.
function textoDaNotaDoTrecho(texto, lugar) {
  const tags = lugar?.tags ?? [];
  return (tags.length ? '---\ntags:\n' + tags.map(tag => '  - ' + tag + '\n').join('') + '---\n' : '') + texto.replace(/^\n+/, '');
}
