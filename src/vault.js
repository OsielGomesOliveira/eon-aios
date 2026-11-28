const dataLocal = (d = new Date()) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');

function segundaDaSemana(dia) {
  return Dominio.somarDias(dia, -((Dominio.diaDaSemana(dia) + 6) % 7));
}

function atrasosPorPeriodo(atrasadas, hoje) {
  const ontem = Dominio.somarDias(hoje, -1);
  const segunda = segundaDaSemana(hoje);
  const segundaPassada = Dominio.somarDias(segunda, -7);
  const grupos = {ontem:[], semanaPassada:[], outras:[]};
  for (const item of atrasadas) {
    if (item.data === ontem) grupos.ontem.push(item);
    else if (item.data >= segundaPassada && item.data < segunda) grupos.semanaPassada.push(item);
    else grupos.outras.push(item);
  }
  return grupos;
}

// O texto em claro existe apenas enquanto o arquivo é interpretado.
function atividadesPorDia(notas, tarefas, diarias, configuracaoDaDiaria, vezes = [], hoje = '') {
  const dias = new Map();
  function incluir(data, atividade) {
    if (!dias.has(data)) dias.set(data, []);
    dias.get(data).push(atividade);
  }
  for (const nota of Dominio.semOsTemplates(notas, configuracaoDaDiaria)) {
    if (Dominio.encerrada(nota)) continue;
    const data = nota.tipo === 'diaria' || diarias.dataDe(nota.caminho) ? null : Dominio.dataMarcada(nota);
    const prazo = Dominio.prazoDaNota(nota);
    if (prazo && prazo !== data) incluir(prazo, {tipo:'prazo', nota});
    if (data) incluir(data, {tipo:'compromisso', nota, minutos:Dominio.horaMarcada(nota), vence: prazo === data});
  }
  for (const {data, nota, tarefa} of tarefas) {
    if (data) incluir(data, {tipo:'tarefa', nota, tarefa});
  }
  // A vez de cada tarefa recorrente e as seguintes, previstas pelo intervalo, até dois anos à frente.
  for (const vez of vezes) {
    datasDasProximas(vez.recorrente, Dominio.somarDias(hoje, 730)).forEach((data, i) =>
      incluir(data, {tipo:'recorrente', nota:vez.nota, vez, prevista:i > 0}));
  }
  return dias;
}

const pastasDoMenu = {
  entrada: {nome:'Caixa de entrada', padrao:'0. Inbox'},
  projetos: {nome:'Projetos', padrao:''},
  areas: {nome:'Areas', padrao:'2. Areas'},
  resources: {nome:'Resources', padrao:'3. Resources'},
  archive: {nome:'Archive', padrao:'4. Archives'},
  novidades: {nome:'Novidades', padrao:'Novidades'}
};

function caminhoDaPreferencia(valor) {
  const caminho = valor.trim().normalize('NFC');
  if (!caminho || /[\\:\x00-\x1f]/.test(caminho) ||
      caminho.split('/').some(parte => !parte.trim() || parte.startsWith('.') || parte !== parte.trim())) return null;
  return caminho;
}

function temasDistintos(lista) {
  const temas = new Map();
  for (const valor of lista) {
    if (typeof valor !== 'string' || !valor.trim()) continue;
    const tema = valor.trim();
    const chave = Dominio.paraComparar(tema);
    if (!temas.has(chave)) temas.set(chave, tema);
  }
  return [...temas.values()];
}

function organizacaoDoVault(chaves = {}) {
  const pastas = {};
  for (const [id, {padrao}] of Object.entries(pastasDoMenu)) {
    const valor = chaves['aios_' + id];
    pastas[id] = typeof valor === 'string' && caminhoDaPreferencia(valor) || padrao;
  }
  const temas = chaves.aios_temas;
  // A pasta dos anexos novos; em branco, o EON segue a configuração do Obsidian.
  const anexos = typeof chaves.aios_anexos === 'string' && caminhoDaPreferencia(chaves.aios_anexos) || '';
  return {pastas, anexos, temas:temasDistintos(Array.isArray(temas) ? temas : []), capas:temasDasPastas(chaves.aios_temas_das_capas),
    lugares:lugaresProprios(chaves.aios_lugares)};
}

function estaNaColecao(caminho, pasta) {
  return !pasta || Dominio.dentroDaPasta(caminho, pasta);
}

// Um cartão por filha direta; a contagem inclui as notas dos níveis seguintes.
function conteudoDaPasta(notas, pastas, caminho) {
  const nivel = caminho.split('/').length;
  const filhas = new Map();
  const soltas = [];
  function filha(partes) {
    const nome = partes[nivel];
    const chave = Dominio.paraComparar(nome);
    if (!filhas.has(chave)) filhas.set(chave, {nome, caminho:partes.slice(0,nivel+1).join('/'), total:0});
    return filhas.get(chave);
  }
  for (const pasta of pastas) {
    if (estaNaColecao(pasta, caminho)) filha(pasta.split('/'));
  }
  for (const nota of notas) {
    if (!estaNaColecao(nota.caminho, caminho)) continue;
    const partes = nota.caminho.split('/');
    if (partes.length === nivel+1) soltas.push(nota);
    else filha(partes).total++;
  }
  return {pastas:[...filhas.values()].sort((a,b) => a.nome.localeCompare(b.nome,'pt-BR',{numeric:true})), notas:soltas};
}

function diaDaEdicao(nota) {
  const publicada = nota.propriedades.publicado;
  if (typeof publicada === 'string' && Dominio.dataValida(publicada)) return publicada;
  const data = Dominio.dataMarcada(nota);
  if (data) return data;
  return nota.versao.modificadoEm ? dataLocal(new Date(nota.versao.modificadoEm)) : '';
}

function montarIndice(notas, configuracaoDaDiaria, hoje, organizacao = organizacaoDoVault(), pastas = []) {
  notas.sort((a,b) => a.caminho.localeCompare(b.caminho, 'pt-BR'));
  pastas = [...pastas];
  const conexoes = Dominio.resolverConexoes({ notas, anexos: [] });
  // As caixas da nota recorrente são o molde da vez: não são tarefas do dono (como as dos templates).
  const tarefas = Dominio.tarefasDoVault(notas, configuracaoDaDiaria).filter(item => !ehRecorrente(item.nota));
  const recorrentes = recorrentesDoVault(notas, configuracaoDaDiaria);
  const vezes = vezesDasRecorrentes(recorrentes, notas, tarefas, hoje);
  const diarias = Dominio.indexarDiarias(notas, configuracaoDaDiaria);
  const elegiveis = Dominio.semOsTemplates(notas, configuracaoDaDiaria);
  const projetos = projetosDaArvore({notas, pastas, organizacao, configuracaoDaDiaria, tarefas, hoje});
  const {raizes:lugares, lista:listaDeLugares, tags:tagsDosLugares} = lugaresDaOrganizacao(organizacao, todasAsPastas(notas, pastas));
  const colecoes = {};
  for (const [id, pasta] of Object.entries(organizacao.pastas)) {
    if (id !== 'projetos') colecoes[id] = elegiveis.filter(n => estaNaColecao(n.caminho, pasta));
  }
  for (const lugar of listaDeLugares) {
    if (lugar.proprio) colecoes[lugar.id] = elegiveis.filter(n => Dominio.dentroDaPasta(n.caminho, lugar.pasta));
  }
  colecoes.novidades.sort((a,b) => diaDaEdicao(b).localeCompare(diaDaEdicao(a)) || b.versao.modificadoEm - a.versao.modificadoEm);
  return {
    notas, configuracaoDaDiaria, porCaminho: new Map(notas.map(n => [n.caminho, n])), conexoes,
    tarefas, diarias, atividades: atividadesPorDia(notas, tarefas, diarias, configuracaoDaDiaria, vezes, hoje),
    organizacao, colecoes, abertas:tarefas.filter(t => !t.tarefa.feita).length,
    // A vez atrasada de uma recorrente conta entre as atrasadas (ela tem `vez: true` e não tem linha).
    atrasadas:[...tarefas.filter(t => Dominio.atrasada(t, hoje)), ...vezes.filter(v => v.atrasada)].sort((a,b) => a.data.localeCompare(b.data)),
    // As recorrentes (com o problema de leitura, se houver) e a vez de cada uma.
    recorrentes, vezes,
    projetos,
    // As notas principais dos projetos (a de mesmo nome da pasta): a ficha oferece o status de projeto.
    notasDeProjeto: new Set(projetos.filter(p => !p.semNota).map(p => p.caminho)),
    // A pasta de cada lugar (os cinco do PARA e os próprios), a lista deles, as tags que contam como de lugar
    // e o lugar de um caminho. A busca, o dock e o Mover usam.
    lugares, listaDeLugares, tagsDosLugares, lugarDe: caminho => lugarDoCaminho(caminho, lugares, listaDeLugares),
    pastas
  };
}

function interpretarArquivo(caminho, texto, configuracao, modificadoEm = 0, tamanho = texto.length) {
  return Dominio.interpretarNota(caminho, { texto, versao: { modificadoEm, tamanho } }, configuracao);
}

let fonteDoExemplo;

function exemploDoDia(hoje, organizacao) {
  const amanha = Dominio.somarDias(hoje, 1);
  const depois = Dominio.somarDias(hoje, 3);
  const marcacao = (tipo, corpo, extras = '') => '---\nexemplo: true\ntipo: ' + tipo + '\n' + extras + '---\n' + corpo;
  const textos = [
    ['Diárias/' + hoje.replaceAll('-', '.') + '.md', marcacao('diária', '# Diário de bordo\n\nReservar a manhã para a [[Oficina Aurora]].\n\n- [ ] Separar referências para a oficina\n- [ ] Confirmar a visita à biblioteca', 'data: ' + hoje + '\n')],
    ['1. Projects/Oficina Aurora/Oficina Aurora.md', marcacao('projeto', '# Oficina Aurora\n\nPreparar o espaço para uma oficina de impressão.\n\n- [x] Escolher o espaço\n- [ ] Revisar o orçamento 📅 ' + hoje + '\n- [ ] #em-andamento Conferir os materiais 📅 ' + amanha + '\n\n[[Pauta da oficina]]', 'status: ativo\ncontexto: profissional\ntags: [oficina, planejamento]\n')],
    ['1. Projects/Oficina Aurora/Pauta da oficina.md', marcacao('reunião', '# Pauta da oficina\n\nComparar os papéis e escolher dois formatos para a primeira tiragem.\n\nProjeto: [[Oficina Aurora]]')],
    ['1. Projects/Biblioteca de Bairro/Biblioteca de Bairro.md', marcacao('projeto', '# Biblioteca de Bairro\n\nOrganizar o acervo de livros do bairro.\n\n- [x] Separar os títulos\n- [ ] Catalogar as doações 📅 ' + depois, 'status: ideia\ncontexto: pessoal\ntags: [biblioteca]\n')],
    ['3. Resources/Impressão em duas cores.md', marcacao('artigo', '# Impressão em duas cores\n\nUsar a primeira camada para as áreas maiores e a segunda para os detalhes.\n\n[[Oficina Aurora]]')],
    ['2. Areas/Cultura do bairro.md', marcacao('area', '# Cultura do bairro\n\n- [ ] Enviar a pauta ao ateliê 📅 ' + Dominio.somarDias(hoje,-2))],
    ['4. Archives/Mostra de inverno.md', marcacao('nota', '# Mostra de inverno\n\nMemória da exposição de gravuras.')],
    ['3. Resources/Gravura/Guia de tintas.md', marcacao('artigo', '# Guia de tintas\n\nProvas de cor para impressão em papel.')],
    ['2. Areas/Ateliê/Organização da bancada.md', marcacao('nota', '# Organização da bancada\n\nCuidados com os materiais da oficina.')],
    ['2. Areas/Ateliê/Limpeza dos rolos da prensa.md', marcacao('recorrente', '# Limpeza dos rolos da prensa\n\n## O que fazer\n\n- [ ] Rolo de tinta\n- [ ] Rolo de pressão\n- [ ] Conferir a folga da mesa\n\n'+
      '## Como\n\nPano sem fiapo e solvente leve; o rolo seca deitado, longe do sol.\n\n## Histórico\n\n- '+somarMeses(depois, -3)+' · feita em '+somarMeses(depois, -3)+'\n',
      'repete: a cada 3 meses\nproxima: '+depois+'\navisar: 7 dias antes\n')],
    ['4. Archives/Exposições/Mostra de primavera.md', marcacao('nota', '# Mostra de primavera\n\nRegistro da exposição de ilustrações.')],
    ['0. Inbox/Ideia para o cartaz.md', marcacao('nota', '# Ideia para o cartaz\n\nUsar a gravura da mostra de inverno no cartaz da oficina.')],
    ['0. Inbox/Fornecedor de papel.md', marcacao('nota', '# Fornecedor de papel\n\nAnotar o contato que a vizinha indicou.')],
    ['Novidades/Boletim da oficina.md', marcacao('nota', '# Boletim da oficina\n\nEdição de exemplo sobre impressão artesanal.', 'publicado: '+hoje+'\ntags: [gravura]\n')]
  ];
  const arquivos = Object.fromEntries(textos.map(([caminho,texto]) => [caminho,{texto,modificadoEm:0}]));
  const configExemplo = '---\ndiaria:\n  pasta: Diárias\n  modelo: Modelos/Diária.md\n---';
  arquivos['.eon/config.md'] = {texto:configExemplo,modificadoEm:0};
  arquivos['Modelos/Diária.md'] = {texto:marcacao('diaria','# {{title}}\n', 'data: {{date}}\n'),modificadoEm:0};
  fonteDoExemplo = Dominio.criarFonteEmMemoria(arquivos);
  const codificador = new TextEncoder();
  const notas = textos.map(([caminho, texto]) => interpretarArquivo(caminho, texto, Dominio.lerConfiguracao(''), 0, codificador.encode(texto).length));
  return montarIndice(notas, preferenciasDaDiaria(configExemplo).configuracao, hoje, organizacao);
}

async function arquivosDaPasta(pasta, prefixo = '', pastas, encontrados = []) {
  for await (const [nome, item] of pasta.entries()) {
    const caminho = prefixo + nome;
    if (nome.startsWith('.') && Dominio.paraComparar(caminho) !== '.eon') continue;
    if (Dominio.paraComparar(prefixo) === '.eon/' && Dominio.paraComparar(nome) !== 'config.md') continue;
    if (item.kind === 'directory') {
      if (!nome.startsWith('.')) pastas?.add(caminho);
      await arquivosDaPasta(item, caminho + '/', pastas, encontrados);
    } else if (/\.md$/i.test(nome)) encontrados.push({ caminho, obter: () => item.getFile() });
  }
  return encontrados;
}

function arquivosDoSeletor(lista, pastas) {
  return [...lista].map(arquivo => {
    const partes = arquivo.webkitRelativePath.split('/').slice(1);
    const diretorios = partes.slice(0,-1);
    if (diretorios.length && diretorios.every(p => !p.startsWith('.'))) pastas?.add(diretorios.join('/'));
    return {caminho:partes.join('/'), obter:() => arquivo};
  });
}

function preferenciasDaDiaria(texto) {
  const { propriedades, problema } = Dominio.lerMetadados(texto);
  return Dominio.diariaDasPreferencias({
    lidas:true, chaves:propriedades, aviso:problema === 'yaml-invalido' ? 'Confira o YAML de .eon/config.md.' : null
  });
}

async function lerPasta(candidatos, hoje, pastas = []) {
  const visiveis = candidatos.filter(({ caminho }) => /\.md$/i.test(caminho) && !caminho.split('/').some(p => p.startsWith('.')));
  const cfg = candidatos.find(a => Dominio.paraComparar(a.caminho) === '.eon/config.md');
  const texto = cfg ? await (await cfg.obter()).text() : '';
  const configuracao = Dominio.lerConfiguracao(texto);
  const diaria = preferenciasDaDiaria(texto).configuracao;
  const notas = [];
  for (let i = 0; i < visiveis.length; i += 24) {
    const lote = await Promise.all(visiveis.slice(i, i + 24).map(async ({ obter, caminho }) => {
      const arquivo = await obter();
      return interpretarArquivo(caminho, await arquivo.text(), configuracao, arquivo.lastModified, arquivo.size);
    }));
    notas.push(...lote);
  }
  return montarIndice(notas, diaria, hoje, organizacaoDoVault(Dominio.lerMetadados(texto).propriedades), pastas);
}
