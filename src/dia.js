// O dia como um lugar: o resumo das tarefas no alto da página Hoje (o céu de lá é o da previsão do tempo), a semana vira uma constelação de dias limpos,
// o pinguim traz lembranças do vault e a carta da semana chega pelo correio. Aqui ficam só as regras puras.

// O dia em poucas palavras, para o banner de Hoje: os atrasos primeiro, depois o que falta de hoje.
function resumoDoDia({abertas = 0, feitas = 0, atrasadas = 0} = {}) {
  const contar = (n, uma, varias) => n + ' ' + (n === 1 ? uma : varias);
  if (atrasadas) return contar(atrasadas, 'tarefa atrasada', 'tarefas atrasadas');
  if (!abertas && feitas) return 'dia limpo';
  if (!abertas) return 'nada marcado para hoje';
  if (!feitas) return contar(abertas, 'tarefa para hoje', 'tarefas para hoje');
  return feitas + ' de ' + (abertas + feitas) + ' feitas';
}

// A constelação da semana: uma estrela por dia, de segunda a domingo. Ela acende quando o dia ficou limpo
// (tinha atividades e todas estão feitas). Os dias que ainda não chegaram ficam apagados.
// `dias` são as datas da semana; `atividades` é o Map data → itens do índice.
function estrelasDaSemana(dias, atividades, hoje) {
  return dias.map(data => {
    const itens = atividades.get(data) ?? [];
    const limpo = data <= hoje && itens.length > 0 && itens.every(item => item.tarefa?.feita);
    return {data, limpo, futuro:data > hoje};
  });
}

// Um número estável para a data: o mesmo dia sempre sorteia a mesma lembrança.
function sementeDoDia(data) {
  let semente = 2166136261;
  for (const letra of String(data)) semente = Math.imul(semente ^ letra.charCodeAt(0), 16777619) >>> 0;
  return semente;
}

// A diária do mesmo dia, um ano antes (29 de fevereiro cai em 28).
function dataDeUmAnoAtras(data) {
  const ano = Number(data.slice(0, 4)) - 1;
  const mes = data.slice(5, 7);
  let dia = data.slice(8, 10);
  if (mes === '02' && dia === '29') dia = '28';
  return String(ano).padStart(4, '0') + '-' + mes + '-' + dia;
}

// Uma nota guardada que ninguém mexe há muito tempo, sorteada pelo dia. `elegivel(nota)` diz quais notas valem
// (as dos lugares onde se guarda, sem diárias); `dias` é quanto tempo sem mudança conta como antiga.
function notaAntigaDoDia(notas, hoje, elegivel = () => true, dias = 90) {
  const limite = new Date(hoje + 'T00:00:00').getTime() - dias * 86400000;
  const antigas = notas.filter(nota => {
    const quando = nota.versao?.modificadoEm;
    return Number.isFinite(quando) && quando > 0 && quando < limite && elegivel(nota);
  }).sort((a, b) => a.caminho.localeCompare(b.caminho));
  return antigas.length ? antigas[sementeDoDia(hoje) % antigas.length] : null;
}

// A carta da semana é uma nota com `tipo: carta`. A da semana atual é a mais nova escrita desde a segunda.
const ehCarta = nota => String(nota?.tipo ?? '').trim().toLowerCase() === 'carta';
function cartaDaSemana(notas, segunda) {
  const desde = new Date(segunda + 'T00:00:00').getTime();
  return notas.filter(nota => ehCarta(nota) && (nota.versao?.modificadoEm ?? 0) >= desde)
    .sort((a, b) => b.versao.modificadoEm - a.versao.modificadoEm)[0] ?? null;
}

// A fila da triagem: as notas da Entrada, das mais antigas para as mais novas (a primeira que chegou sai primeiro).
function filaDaTriagem(notas) {
  return [...notas].sort((a, b) => (a.versao?.modificadoEm ?? 0) - (b.versao?.modificadoEm ?? 0) || a.caminho.localeCompare(b.caminho));
}
