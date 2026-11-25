// O céu das cenas: a hora tinge a capa, o tempo da Open-Meteo vira chuva, neve, névoa ou trovoada,
// e a saúde de cada projeto vira o clima do cartão dele.

function momentoDoDia(hora) {
  if (hora < 5 || hora >= 19.5) return 'noite';
  if (hora < 7) return 'aurora';
  if (hora >= 17.5) return 'entardecer';
  return 'dia';
}

const TEMPO_DA_CENA = {limpo:'limpo', poucas:'limpo', parcial:'parcial', nublado:'nublado', nevoa:'nevoa',
  garoa:'garoa', gelada:'garoa', chuva:'chuva', neve:'neve', trovoada:'trovoada'};
function tempoDaCena(desenho) {
  return TEMPO_DA_CENA[desenho] ?? null;
}

// No ritmo é céu limpo; atrasado é tempestade; pausado é neve; concluído é noite estrelada.
// Os outros status fora de ativo (ideia, sem status) ficam com algumas nuvens.
const CLIMA_DOS_PROJETOS = {'no-ritmo':'limpo', 'sem-prazo':'parcial', 'sem-tarefas':'nevoa', 'em-risco':'garoa',
  atrasado:'trovoada', pausado:'neve', concluido:'estrelas'};
const NOMES_DO_CLIMA = {limpo:'céu limpo', parcial:'algumas nuvens', nublado:'nublado', nevoa:'névoa', garoa:'garoa',
  chuva:'chuva', neve:'neve', trovoada:'tempestade', estrelas:'céu estrelado'};
function climaDoProjeto(estado, rotulo = '') {
  if (estado === 'pausado' && !/paus|parad|congel|espera/i.test(rotulo)) return 'parcial';
  return CLIMA_DOS_PROJETOS[estado] ?? 'parcial';
}
