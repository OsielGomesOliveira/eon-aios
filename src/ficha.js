// A ficha da nota: as propriedades do frontmatter, cada uma com a forma que decide como ela aparece e
// como ela se edita. A gravação muda só a chave pedida, pelo texto do disco (mudarPropriedadesNoDisco).

const MASCARA_DA_FICHA = '••••••';
// Chaves que não entram na ficha: "exemplo" já aparece no cabeçalho da nota.
const CHAVES_FORA_DA_FICHA = new Set(['exemplo']);
const CHAVES_DE_LISTA = new Set(['tags', 'aliases', 'cssclasses']);
const CHAVES_DE_DATA = new Set(['prazo', 'data', 'vencimento', 'inicio', 'início', 'fim', 'publicado', 'criado', 'revisado']);
const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

function formaDoAtributo(chave, valor) {
  const comparavel = Dominio.paraComparar(chave);
  if (typeof valor === 'string' && valor.includes(MASCARA_DA_FICHA)) return 'protegido';
  if (Array.isArray(valor)) return valor.every(item => typeof item === 'string' || typeof item === 'number') ? 'lista' : 'outro';
  if (valor === null || valor === undefined) return CHAVES_DE_LISTA.has(comparavel) ? 'lista' : CHAVES_DE_DATA.has(comparavel) ? 'data' : 'texto';
  if (typeof valor === 'boolean') return 'booleano';
  if (typeof valor === 'number') return 'numero';
  if (typeof valor === 'string') return DATA_ISO.test(valor) || (!valor && CHAVES_DE_DATA.has(comparavel)) ? 'data' : 'texto';
  return 'outro';
}

function atributosDaNota(nota) {
  return Object.entries(nota.propriedades ?? {})
    .filter(([chave]) => !CHAVES_FORA_DA_FICHA.has(Dominio.paraComparar(chave)))
    .map(([chave, valor]) => ({chave, valor, forma:formaDoAtributo(chave, valor)}));
}

// O valor como ele vai para o campo de edição.
function rascunhoDoAtributo({valor, forma}) {
  if (forma === 'lista') return (valor ?? []).join(', ');
  if (forma === 'booleano') return valor ? 'true' : 'false';
  return valor === null || valor === undefined ? '' : String(valor);
}

// O pedido de mudança para mudarPropriedadesNoDisco a partir do que foi digitado. A forma decide o YAML:
// a lista vira lista; o número e o booleano vão como estão; o resto vai como texto (o YAML cuida das aspas).
function alteracaoDoAtributo(chave, forma, entrada) {
  const texto = String(entrada ?? '').trim();
  if (forma === 'lista') return {chave, valor:texto.split(',').map(item => item.trim().replace(/^#/, '')).filter(Boolean)};
  if (forma === 'booleano') return {chave, valor:{emYaml:/^(true|sim|1)$/i.test(texto) ? 'true' : 'false'}};
  if (forma === 'numero' && /^-?\d+(\.\d+)?$/.test(texto)) return {chave, valor:{emYaml:texto}};
  return {chave, valor:texto};
}

// Uma chave nova: a forma sai do nome (tags vira lista, prazo vira data) ou do valor digitado.
function atributoNovo(chave, entrada) {
  const limpa = String(chave ?? '').trim();
  if (!limpa) return {erro:'Dê um nome ao atributo.'};
  if (/[:#\n]/.test(limpa)) return {erro:'O nome do atributo não pode ter dois-pontos, # ou quebra de linha.'};
  const comparavel = Dominio.paraComparar(limpa);
  const texto = String(entrada ?? '').trim();
  const forma = CHAVES_DE_LISTA.has(comparavel) ? 'lista' : CHAVES_DE_DATA.has(comparavel) ? 'data' :
    /^(true|false)$/i.test(texto) ? 'booleano' : /^-?\d+(\.\d+)?$/.test(texto) ? 'numero' : 'texto';
  return {alteracao:alteracaoDoAtributo(limpa, forma, entrada), forma};
}
