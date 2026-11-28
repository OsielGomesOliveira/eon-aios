import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const ctx = createContext({TextEncoder, TextDecoder});
for (const nome of ['dominio','capas-das-pastas','projetos','mover','recorrentes', 'vault']) {
  runInContext(readFileSync(new URL('../src/'+nome+'.js', import.meta.url), 'utf8'), ctx);
}
const { interpretarArquivo, montarIndice, Dominio } = ctx;
const configuracao = Dominio.lerConfiguracao('');
const diaria = Dominio.lerConfiguracaoDaDiaria({templates:'Modelos'}).configuracao;
const nota = (caminho, campos, corpo = '') =>
  interpretarArquivo(caminho, '---\nexemplo: true\n'+campos+'\n---\n'+corpo, configuracao);

test('as marcas reúnem as atividades na sua data e remetem à nota de origem', () => {
  const notas = [
    nota('Diárias/2024.02.29.md', 'tipo: diaria\ndata: 2024-02-29', '- [x] Revisar o roteiro\n- [ ] Ensaiar 📅 2024-03-01'),
    nota('Diárias/2024.02.24.md', 'tipo: diaria\ndata: 2024-02-24'),
    nota('Encontro.md', 'tipo: reuniao\ndata: 2024-02-29T11:30\nprazo: 2024-02-29'),
    nota('Oficina.md', 'tipo: atividade\ndata: 2024-02-29\nprazo: 2024-03-02'),
    nota('Conta.md', 'vencimento: 2024-03-01'),
    nota('Avulsa.md', 'tipo: atividade', '- [ ] Uma tarefa sem data'),
    nota('Encerrada.md', 'tipo: reuniao\nstatus: arquivado\ndata: 2024-02-29'),
    nota('Modelos/Reunião.md', 'tipo: reuniao\ndata: 2024-02-29', '- [ ] Exemplo de tarefa 📅 2024-02-29')
  ];
  const {atividades} = montarIndice(notas, diaria, '2024-03-05');
  assert.deepEqual(Array.from(atividades.keys()).sort(), ['2024-02-29','2024-03-01','2024-03-02']);
  const quinta = atividades.get('2024-02-29');
  assert.equal(quinta.length,3);
  const encontro = quinta.find(a => a.nota.caminho === 'Encontro.md');
  assert.equal(encontro.minutos,690);
  assert.equal(encontro.vence,true);
  assert.equal(quinta.find(a => a.tipo === 'tarefa').tarefa.feita,true);
  assert.deepEqual(Array.from(atividades.get('2024-03-01'), a => a.tipo).sort(), ['prazo','tarefa']);
  assert.equal(atividades.get('2024-03-02')[0].nota.caminho,'Oficina.md');
});

test('a grade exibe o mês inteiro, alinha a segunda-feira e diferencia hoje do dia selecionado', () => {
  ctx.quantidade = (n, uma, varias) => n+' '+(n === 1 ? uma : varias);
  ctx.hoje = '2024-02-01';
  ctx.icone = id => '<svg data-icone="'+id+'"></svg>';
  ctx.indice = {atividades:new Map([['2024-02-29', [{tarefa:{feita:true}}]]])};
  const grade = runInContext(readFileSync(new URL('../src/calendario.navegador.js', import.meta.url), 'utf8')+'\nbotoesDoMes', ctx);
  const html = grade('2024-02-29');
  assert.equal((html.match(/data-dia=/g) ?? []).length, 29);
  assert.match(html, /data-dia="2024-02-01"[^>]*aria-current="date"[^>]*grid-column-start:4/);
  assert.match(html, /data-dia="2024-02-29"[^>]*Tudo concluído[^>]*aria-pressed="true"[^>]*tabindex="0"/);
  assert.equal((html.match(/class="marca-atividade/g) ?? []).length, 0);
  assert.match(html, /data-dia="2024-02-29"[^>]*>.*?class="selo-do-dia"[^>]*><svg data-icone="selo">/);
  assert.equal((grade('2025-02-28').match(/data-dia=/g) ?? []).length, 28);
});

test('consultar outro mês atualiza apenas o pop-up e mantém a data do painel', () => {
  const consulta = {innerHTML:''};
  const consultaCtx = createContext({
    Dominio, hoje:'2026-11-19', indice:{atividades:new Map(), diarias:{de:() => null}},
    $:seletor => seletor === '#consulta-calendario' ? consulta : null,
    pintarTrilha(){}, niveisDaPagina:()=>[],
    quantidade:n => String(n), porExtenso:data => data, vazio:msg => msg, mostrarClimaDoCalendario(){}
  });
  const codigo = readFileSync(new URL('../src/calendario.navegador.js', import.meta.url), 'utf8');
  const selecionar = runInContext(codigo+'\nselecionarDia', consultaCtx);
  selecionar('2026-12-31');
  assert.match(consulta.innerHTML, /data-dia="2026-12-31"[^>]*aria-pressed="true"/);
  assert.equal(consultaCtx.hoje, '2026-11-19');
  const antes = consulta.innerHTML;
  selecionar('2026-11-31');
  assert.equal(consulta.innerHTML, antes);
});

test('a faixa do Início atravessa o ano de segunda a domingo e usa as mesmas marcas do mês', () => {
  const sabado = '2027-01-02';
  const domingo = '2027-01-03';
  const tela = createContext({
    Dominio, segundaDaSemana:ctx.segundaDaSemana, hoje:domingo, icone:() => '', letreiro:String, quantidade:(n, uma, varias) => n+' '+(n === 1 ? uma : varias),
    indice:{atrasadas:[], atividades:new Map([[sabado,[{tarefa:{feita:true}}]], [domingo,[{tipo:'prazo'}, {tipo:'compromisso'}]]])}
  });
  const {semana, mes} = runInContext(readFileSync(new URL('../src/calendario.navegador.js', import.meta.url), 'utf8')+
    '\n({semana:semanaDoInicio, mes:botoesDoMes})', tela);
  const faixa = semana();
  assert.deepEqual(Array.from(faixa.matchAll(/data-dia-semana="([^"]+)"/g), m => m[1]),
    ['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01',sabado,domingo]);
  assert.match(faixa, /data-dia-semana="2027-01-03"[^>]*aria-current="date"/);
  for (const html of [faixa, mes(domingo)]) {
    assert.equal((html.match(/class="marca-atividade/g) ?? []).length, 1);
    assert.equal((html.match(/class="selo-do-dia/g) ?? []).length, 1);
    assert.match(html, /class="marca-atividade"[^>]*>2</);
  }
  tela.hoje = '2027-01-04';
  assert.match(semana(), /data-dia-semana="2027-01-04"[^>]*aria-current="date"/);
  assert.doesNotMatch(semana(), /data-dia-semana="2027-01-03"/);
});

test('na mesma grade o primeiro clique muda o dia sem desmontar o alvo do duplo clique', () => {
  const atributos = () => ({setAttribute(chave, valor) { this[chave] = valor; }, focus() {}});
  const anterior = atributos(), proximo = atributos(), detalhe = {replaceChildren() {}}, agenda = {};
  const seletores = {
    '.dias-do-mes [aria-pressed="true"]':anterior, '[data-dia="2026-11-20"]':proximo,
    '.agenda-do-dia':agenda, '#detalhe-atividade':detalhe
  };
  const consulta = {innerHTML:'',querySelector:seletor=>seletores[seletor]};
  const tela = createContext({Dominio, hoje:'2026-11-19', $:seletor=>seletor === '#consulta-calendario' ? consulta : null, quantidade:String,
    pintarTrilha(){}, niveisDaPagina:()=>[],
    porExtenso:data=>data, vazio:msg=>msg, indice:{atividades:new Map(),diarias:{de:()=>null}}, mostrarClimaDoCalendario(){}});
  const selecionar = runInContext(readFileSync(new URL('../src/calendario.navegador.js',import.meta.url),'utf8')+'\nselecionarDia',tela);
  selecionar('2026-11-19');
  const grade = consulta.innerHTML;
  selecionar('2026-11-20');
  assert.equal(consulta.innerHTML,grade);
  assert.equal(anterior['aria-pressed'],'false');
  assert.equal(proximo['aria-pressed'],'true');
  assert.equal(proximo.tabIndex,0);
  assert.equal(detalhe.hidden,true);
  assert.match(agenda.outerHTML,/<header>[\s\S]*data-clima-do-dia="2026-11-20"[\s\S]*<\/header>/);
  assert.match(agenda.outerHTML,/data-diaria-da-data="2026-11-20"/);
});

test('cada atividade de uma mesma nota tem seu detalhe no mês e abre a nota na consulta semanal', () => {
  const data='2026-11-19';
  const registro=nota('Diárias/Registro.md','tipo: diaria\ndata: '+data,'# Registro\n\nPreparar materiais.\n\n- [ ] Preparar papéis\n- [x] Separar tintas');
  const indice=montarIndice([registro],diaria,data);
  const itens=indice.atividades.get(data);
  const tela=createContext({Dominio, hoje:data, indice,
    exemplo:true, escapar:String, porExtenso:()=>data, quantidade:String,
    botaoNota:(nota,texto)=>'<button data-nota="'+nota.caminho+'">'+texto+'</button>'});
  const codigo=readFileSync(new URL('../src/calendario.navegador.js',import.meta.url),'utf8');
  const {calendarioMensal,agendaDoDia,detalheDaAtividade}=runInContext(codigo+'\n({calendarioMensal,agendaDoDia,detalheDaAtividade})',tela);
  const mes=calendarioMensal(data);
  assert.match(mes,/data-atividade="0" aria-expanded="false"/);
  assert.match(mes,/data-atividade="1" aria-expanded="false"/);
  assert.match(mes,/<aside id="detalhe-atividade"[^>]+hidden><\/aside>/);
  const detalhe=detalheDaAtividade(itens[1],data);
  assert.match(detalhe,/Tarefa concluída/);
  assert.match(detalhe,/<h3[^>]+>Separar tintas<\/h3>/);
  assert.match(detalhe,/data-nota="Diárias\/Registro.md"/);
  const semana=agendaDoDia(data);
  assert.match(semana,/data-nota="Diárias\/Registro.md"/);
  assert.doesNotMatch(semana,/data-atividade|detalhe-atividade|data-clima-do-dia/);
});
