// Monta o HTML portátil usando apenas o Node e os arquivos desta pasta.
import { readFile, writeFile } from 'node:fs/promises';

const local = (nome) => new URL(nome, import.meta.url);
const ler = (nome) => readFile(local(nome), 'utf8');
let pagina = await ler('src/pagina.html.in');
let estilo = (await Promise.all(['src/estilo.css', 'src/seletor.css'].map(ler))).join('\n');
for (const nome of ['seta', 'mao']) {
  const caminho = 'cursores/' + nome + '.svg';
  const desenho = await readFile(local('src/' + caminho));
  estilo = estilo.replace('url(' + caminho + ')', 'url("data:image/svg+xml;base64,' + desenho.toString('base64') + '")');
}
const fonte = await readFile(local('fontes/geist.woff2'));
estilo += '\n@font-face{font-family:Geist;src:url("data:font/woff2;base64,' + fonte.toString('base64') + '") format("woff2");font-weight:100 900;font-display:swap}';
estilo += '\n/* ' + await ler('fontes/LICENCA-Geist.txt') + ' */';
for (const nome of ['tarefas', 'projetos', 'notas']) {
  const imagem = async arquivo => 'url("data:image/webp;base64,' + (await readFile(local('capas/' + arquivo + '.webp'))).toString('base64') + '")';
  const [capa, animada] = await Promise.all([imagem(nome), imagem(nome + '-animada')]);
  estilo += '\n.capa-' + nome + '{--arte:' + capa + ';--arte-animada:' + animada + '}';
}
// O pinguim do dock: o atlas das poses, o zZ do sono e as notas da música (pixel art; a escala vem do CSS).
const pixelArt = async nome => 'url("data:image/png;base64,' + (await readFile(local('pinguim/' + nome + '.png'))).toString('base64') + '")';
estilo += '\n#habitante{--pinguim:' + await pixelArt('pinguim') + ';--sono:' + await pixelArt('sono') + ';--notas:' + await pixelArt('notas') + '}';
pagina = pagina.replace('<!-- estilo -->', () => '<style>' + estilo + '</style>');
for (const [campo, arquivo, tipo] of [
  ['filme-sobre', 'capas/sobre-eon.webm', 'video/webm'],
  ['poster-sobre', 'capas/sobre-eon.webp', 'image/webp'],
  ['assinatura-sobre', 'src/assinatura-osiel.svg', 'image/svg+xml']
]) {
  const dados = await readFile(local(arquivo));
  pagina = pagina.replace('{{' + campo + '}}', () => 'data:' + tipo + ';base64,' + dados.toString('base64'));
}
const scripts = await Promise.all(['dominio','markdown','ficha','inventario','pena','escrita','bilhete','captura','letra','recompensa','ceu','habitante','cenas-tematicas','cenarios-ilustrados','lugares','capas-das-pastas','kanban','marcar-tarefa','projetos','mover','recorrentes','vault','busca','dia','rua','relogios.navegador','atalhos.navegador','diaria.navegador','calendario.navegador','clima','clima.navegador','clima-do-calendario.navegador','icones','topo.navegador','capas-das-pastas.navegador','colecoes.navegador','preferencias.navegador','kanban.navegador','projetos.navegador','mover.navegador','renomear.navegador','marcar-tarefa.navegador','recorrentes.navegador','folha.navegador','bilhete.navegador','captura.navegador','ceu.navegador','nesta-maquina.navegador','habitante.navegador','som.navegador','ficha.navegador','escrita.navegador','trilha.navegador','carteira.navegador','sobre.navegador','hoje.navegador','triagem.navegador','rua.navegador','tela','busca.navegador'].map(nome => ler('src/' + nome + '.js')));
// Um vigia à parte: se o programa parar antes de abrir a carteira, o aviso mostra o erro em vez de ficar em
// "Verificando a última carteira…" para sempre.
const vigia = "addEventListener('error', e => { const a = document.getElementById('aviso'); " +
  "if (a && a.textContent.startsWith('Verificando')) a.textContent = 'O painel parou ao abrir (' + (e.message || 'erro desconhecido') + '). Recarregue a página.'; });";
pagina = pagina.replace('<!-- programa -->', () => '<script>' + vigia + '</script>\n<script>\n' + scripts.join('\n').replace(/<\/script/gi, '<\\/script') + '\n</script>');
// O endereço usado no chat e o arquivo portátil abrem a mesma página diretamente.
await Promise.all(['src/pagina.html', 'EON-AIOS.html'].map(nome => writeFile(local(nome), pagina)));
