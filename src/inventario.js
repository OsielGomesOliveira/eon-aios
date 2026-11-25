// O inventário da nota: os anexos que ela cita (![[x.png]], [[x.pdf]], ![](x.jpg)), a pasta onde um anexo
// novo entra e o nome livre para ele. Anexo é todo arquivo citado que não é nota (.md) nem endereço da web.

const TIPOS_DE_ANEXO = {
  imagem:['png','jpg','jpeg','gif','webp','bmp','svg','avif','heic'],
  pdf:['pdf'],
  planilha:['xls','xlsx','ods','csv','tsv'],
  texto:['doc','docx','odt','rtf','txt'],
  midia:['mp3','wav','ogg','m4a','flac','mp4','webm','mov','mkv'],
  pacote:['zip','rar','7z','tar','gz']
};

function extensaoDe(nome) {
  const ponto = nome.lastIndexOf('.');
  return ponto > 0 && ponto > nome.lastIndexOf('/') ? nome.slice(ponto + 1).toLowerCase() : '';
}

function tipoDoAnexo(nome) {
  const extensao = extensaoDe(nome);
  return Object.keys(TIPOS_DE_ANEXO).find(tipo => TIPOS_DE_ANEXO[tipo].includes(extensao)) ?? 'arquivo';
}

// Os anexos na ordem em que aparecem; o mesmo alvo citado duas vezes conta uma vez. Código não conta.
function anexosDaNota(texto) {
  const anexos = new Map();
  let emCodigo = false;
  for (const linha of String(texto ?? '').split('\n')) {
    if (/^\s*(```|~~~)/.test(linha)) { emCodigo = !emCodigo; continue; }
    if (emCodigo) continue;
    const semCodigo = linha.replace(/`[^`]*`/g, '');
    for (const achado of semCodigo.matchAll(/(!?)\[\[([^\]|#^]+)(?:[#^][^\]|]*)?(?:\|[^\]]*)?\]\]|(!?)\[[^\]]*\]\(<?([^)>\s]+)>?\)/g)) {
      let alvo = (achado[2] ?? achado[4]).trim();
      if (/^[a-z][a-z0-9+.-]*:/i.test(alvo)) continue;
      try { alvo = decodeURI(alvo); } catch {}
      const extensao = extensaoDe(alvo);
      if (!extensao || extensao === 'md') continue;
      const chave = Dominio.paraComparar(alvo);
      if (!anexos.has(chave)) anexos.set(chave, {alvo, nome:alvo.slice(alvo.lastIndexOf('/') + 1), extensao, tipo:tipoDoAnexo(alvo), embutido:Boolean(achado[1] || achado[3])});
    }
  }
  return [...anexos.values()];
}

// Onde um anexo novo entra. A pasta escolhida nas Configurações do EON vale primeiro; sem ela, a do Obsidian
// (attachmentFolderPath de .obsidian/app.json): "/" é a raiz do vault, "./" é a pasta da nota, "./x" uma pasta
// dentro dela, "x" uma pasta do vault. Sem nenhuma das duas, o padrão do próprio Obsidian: a raiz do vault.
function pastaDosAnexos(appJson, caminhoDaNota, escolhida = '') {
  if (escolhida) return escolhida;
  const pastaDaNota = caminhoDaNota.slice(0, Math.max(0, caminhoDaNota.lastIndexOf('/')));
  const juntar = (a, b) => [a, b].filter(Boolean).join('/');
  let destino;
  try { destino = JSON.parse(appJson || '{}')?.attachmentFolderPath; } catch {}
  if (typeof destino !== 'string') return '';
  destino = destino.trim().replace(/\\/g, '/');
  if (destino === '' || destino === '/') return '';
  if (destino === '.' || destino === './') return pastaDaNota;
  if (destino.startsWith('./')) return juntar(pastaDaNota, destino.slice(2).replace(/\/+$/, ''));
  return destino.replace(/^\/+|\/+$/g, '');
}

// O que a pasta do Obsidian quer dizer, para a dica das Configurações.
function descricaoDaPastaDoObsidian(appJson) {
  const pasta = pastaDosAnexos(appJson, 'x/nota.md');
  if (pasta === 'x') return 'a pasta da própria nota';
  if (pasta.startsWith('x/')) return 'a subpasta “'+pasta.slice(2)+'” ao lado da nota';
  return pasta ? '“'+pasta+'”' : 'a raiz do vault';
}

// Tudo o que é colado entra com a data e a hora no nome, como "Colado 2026-11-20 14.32.05.png": um print,
// uma imagem copiada de uma página ou um arquivo copiado de uma pasta. A extensão vem do nome ou do tipo.
const EXTENSOES_DA_COLAGEM = {'image/png':'png', 'image/jpeg':'jpg', 'image/gif':'gif', 'image/webp':'webp', 'image/bmp':'bmp',
  'image/svg+xml':'svg', 'image/avif':'avif', 'image/heic':'heic', 'application/pdf':'pdf', 'text/plain':'txt'};

function nomeDaColagem(nome, tipo, quando) {
  const extensao = extensaoDe(String(nome ?? '').trim()) || EXTENSOES_DA_COLAGEM[tipo] || '';
  const dois = n => String(n).padStart(2, '0');
  const dia = quando.getFullYear()+'-'+dois(quando.getMonth() + 1)+'-'+dois(quando.getDate());
  const hora = dois(quando.getHours())+'.'+dois(quando.getMinutes())+'.'+dois(quando.getSeconds());
  return 'Colado '+dia+' '+hora+(extensao ? '.'+extensao : '');
}

// O nome do arquivo sem o que quebra um link do Obsidian; se já existe na pasta, ganha " 1", " 2"...
function nomeDeAnexoLivre(nome, ocupados) {
  const limpo = String(nome).replace(/[\\/:*?"<>|#^[\]]/g, '-').replace(/\s+/g, ' ').trim() || 'anexo';
  const extensao = extensaoDe(limpo) ? limpo.slice(limpo.lastIndexOf('.') + 1) : '';
  const base = extensao ? limpo.slice(0, -(extensao.length + 1)) : limpo;
  const usados = new Set([...ocupados].map(item => Dominio.paraComparar(item)));
  for (let n = 0; ; n++) {
    const candidato = (n ? base+' '+n : base)+(extensao ? '.'+extensao : '');
    if (!usados.has(Dominio.paraComparar(candidato))) return candidato;
  }
}

// O link vai pelo nome quando ele é único no vault; senão, pelo caminho inteiro.
function linkDoAnexo(caminho, nomesNoVault) {
  const nome = caminho.slice(caminho.lastIndexOf('/') + 1);
  const repetido = nomesNoVault.filter(outro => Dominio.paraComparar(outro) === Dominio.paraComparar(nome)).length > 1;
  return '![['+(repetido ? caminho : nome)+']]';
}

// O texto da nota com uma linha nova no fim, sem juntar com a última linha nem deixar linhas em branco a mais.
function acrescentarNoFim(texto, linha) {
  const semFim = texto.replace(/\s+$/, '');
  return (semFim ? semFim+'\n\n' : '')+linha+'\n';
}

// O anexo citado chega a um arquivo do vault pelo caminho inteiro, pelo fim do caminho ou pelo nome;
// no empate, o da pasta da nota (ou de dentro dela) e, depois, o de caminho mais curto.
function arquivoDoAnexo(anexo, arquivos, caminhoDaNota) {
  const alvo = Dominio.paraComparar(anexo.alvo.replace(/^\.?\//, ''));
  const pastaDaNota = Dominio.paraComparar(caminhoDaNota.slice(0, Math.max(0, caminhoDaNota.lastIndexOf('/'))));
  const candidatos = arquivos.filter(caminho => {
    const comparavel = Dominio.paraComparar(caminho);
    return comparavel === alvo || comparavel.endsWith('/'+alvo) || comparavel === [pastaDaNota, alvo].filter(Boolean).join('/');
  });
  const perto = caminho => pastaDaNota && Dominio.paraComparar(caminho).startsWith(pastaDaNota+'/') ? 0 : 1;
  return candidatos.sort((a, b) => perto(a) - perto(b) || a.length - b.length)[0] ?? null;
}
