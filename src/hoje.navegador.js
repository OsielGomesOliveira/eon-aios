// As partes da página Hoje que não são a lista de tarefas: a diária de hoje, o clima do dia no céu do banner,
// a constelação da semana e o que o pinguim trouxe (a carta da semana, a diária de um ano atrás, uma nota antiga).

// A diária de hoje, como na folha: os links abrem, as caixas marcam e D (ou dois cliques) escreve nela.
function diariaDeHoje() {
  const achada = indice.diarias.de(hoje);
  const escrever = rotulo => '<button type="button" class="neutro" data-diaria>'+rotulo+' <kbd aria-hidden="true">D</kbd></button>';
  if (!achada) return '<section class="painel diaria-de-hoje" aria-label="Diária de hoje"><h2>Diária</h2>'+
    vazio('A diária de hoje ainda não existe.')+'<div class="acoes-da-diaria">'+escrever('Criar a diária')+'</div></section>';
  const nota = achada.nota;
  return '<section class="painel diaria-de-hoje" aria-label="Diária de hoje"><h2>Diária</h2><div class="acoes-da-diaria">'+
    escrever('Escrever')+botaoNota(nota,'Abrir na folha','neutro')+'</div>'+
    '<div class="corpo-md">'+(corpoDaNota(nota) || '<p class="vazio">Diária sem texto.</p>')+'</div></section>';
}

// As contas do dia: as tarefas de hoje (abertas e feitas) e as atrasadas.
function contasDoDia() {
  const deHoje = indice.tarefas.filter(item => item.data === hoje);
  const feitas = deHoje.filter(item => feitaNaTela(item)).length;
  // A vez de uma recorrente que vence hoje conta como aberta (concluída, ela passa para a próxima data).
  const vezes = indice.vezes.filter(item => item.data === hoje).length;
  return {abertas:deHoje.length - feitas + vezes, feitas, atrasadas:indice.atrasadas.length};
}


// Sete estrelas, de segunda a domingo, numa grade de 116 × 28. As dos dias limpos acendem num brilho de quatro pontas e se
// ligam às vizinhas acesas por um traço fino; hoje brilha mais fraco; as outras são um ponto.
const PONTOS_DA_CONSTELACAO = [[4,22],[20,10],[38,16],[56,4],[74,14],[92,6],[110,20]];
function linhaEmPixels([x0, y0], [x1, y1]) {
  const pontos = [];
  const passos = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 5; i < passos - 5; i++) pontos.push([Math.round(x0 + (x1 - x0) * i / passos), Math.round(y0 + (y1 - y0) * i / passos)]);
  return pontos;
}
const BRILHO_DA_ESTRELA = [[[0,0],[-1,0],[1,0],[0,-1],[0,1]], [[-2,0],[2,0],[0,-2],[0,2]], [[-3,0],[3,0],[0,-3],[0,3],[-1,-1],[1,-1],[-1,1],[1,1]]];
function constelacaoDaSemana() {
  const segunda = segundaDaSemana(hoje);
  const dias = Array.from({length:7}, (_, i) => Dominio.somarDias(segunda, i));
  const estrelas = estrelasDaSemana(dias, indice.atividades, hoje);
  const acesas = estrelas.filter(e => e.limpo).length;
  const pixel = (x, y, classe, opacidade = '') => '<rect class="'+classe+'" x="'+x+'" y="'+y+'" width="1" height="1"'+(opacidade && ' fill-opacity="'+opacidade+'"')+'/>';
  let desenho = '';
  for (let i = 1; i < 7; i++) {
    if (estrelas[i - 1].limpo && estrelas[i].limpo) desenho += linhaEmPixels(PONTOS_DA_CONSTELACAO[i - 1], PONTOS_DA_CONSTELACAO[i]).map(([x, y]) => pixel(x, y, 'traco')).join('');
  }
  estrelas.forEach((estrela, i) => {
    const [x, y] = PONTOS_DA_CONSTELACAO[i];
    const classe = estrela.limpo ? 'acesa' : estrela.data === hoje ? 'hoje' : estrela.futuro ? 'futura' : 'apagada';
    desenho += estrela.limpo || estrela.data === hoje ?
      BRILHO_DA_ESTRELA.map((pontos, k) => pontos.map(([dx, dy]) => pixel(x + dx, y + dy, classe, ['', '.7', '.35'][k])).join('')).join('') :
      pixel(x, y, classe) + pixel(x + 1, y, classe, '.5') + pixel(x, y + 1, classe, '.5');
  });
  const rotulo = 'Constelação da semana: '+quantidade(acesas, 'dia limpo', 'dias limpos')+' de 7';
  return '<span class="constelacao" role="img" aria-label="'+rotulo+'" title="'+rotulo+'"><svg viewBox="0 0 116 28" shape-rendering="crispEdges">'+desenho+'</svg></span>';
}

// O que o pinguim trouxe hoje: a carta da semana (se chegou), a diária de um ano atrás e uma nota antiga.
function mesesDesde(quando) {
  const meses = Math.floor((new Date(hoje + 'T12:00:00').getTime() - quando) / (30.44 * 86400000));
  return meses >= 12 ? quantidade(Math.floor(meses / 12), 'ano', 'anos') : quantidade(Math.max(meses, 1), 'mês', 'meses');
}
function lembrancasDeHoje() {
  const itens = [];
  const carta = cartaDaSemana(indice.notas, segundaDaSemana(hoje));
  if (carta) itens.push(botaoNota(carta, '<span class="icone-lista">'+icone('entrada')+'</span><span><small>Chegou pelo correio</small><strong>'+
    escapar(carta.titulo)+'</strong></span>', 'linha-colecao lembranca e-carta'));
  const umAno = dataDeUmAnoAtras(hoje);
  const antiga = indice.diarias.de(umAno)?.nota;
  if (antiga) itens.push(botaoNota(antiga, '<span class="icone-lista">'+icone('diaria')+'</span><span><small>Neste dia, há um ano</small><strong>Diária de '+
    escapar(porExtenso(umAno, {day:'numeric', month:'long', year:'numeric'}))+'</strong></span>', 'linha-colecao lembranca'));
  const semTemplates = new Set(Dominio.semOsTemplates(indice.notas, indice.configuracaoDaDiaria));
  const guardada = notaAntigaDoDia(indice.notas, hoje, nota => semTemplates.has(nota) && !indice.diarias.dataDe(nota.caminho) &&
    ['areas', 'resources', 'archive'].includes(indice.lugarDe(nota.caminho)?.id));
  if (guardada) itens.push(botaoNota(guardada, '<span class="icone-lista">'+icone(indice.lugarDe(guardada.caminho).id)+'</span><span><small>Guardada há '+
    escapar(mesesDesde(guardada.versao.modificadoEm))+' e sem mudança desde então</small><strong>'+escapar(guardada.titulo)+'</strong></span>', 'linha-colecao lembranca'));
  if (!itens.length) return '';
  return '<section class="painel lembrancas" aria-labelledby="titulo-lembrancas"><h2 id="titulo-lembrancas">O pinguim trouxe</h2>'+
    '<div class="lista-colecao">'+itens.join('')+'</div></section>';
}
