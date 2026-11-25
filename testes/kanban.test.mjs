import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
const ctx = createContext({TextEncoder,TextDecoder});
for (const nome of ['dominio','projetos','kanban']) runInContext(readFileSync(new URL('../src/'+nome+'.js',import.meta.url),'utf8'),ctx);
const D = ctx.Dominio;
const caminho='1. Projects/Ensaio/Ensaio.md';
const fonteDe=texto=>D.criarFonteEmMemoria({[caminho]:texto});
const ler=async fonte=>D.interpretarNota(caminho,await fonte.ler(caminho),D.lerConfiguracao(''));
const tarefaDe=async(fonte,linha=0)=>D.tarefasDoVault([await ler(fonte)])[linha];

test('mover uma tarefa cita a linha certa e conserva título, data, ID, BOM e CRLF',async()=>{
  const corpo='> 1. [ ]\tRevisar [[Pauta]] 📅 2026-11-19 ^pauta  ';
  const inicial='\uFEFF---\r\nexemplo: true\r\n---\r\n- [ ] Replicar\r\n'+corpo+'\r\n- [ ] Replicar\r\n';
  const fonte=fonteDe(inicial);
  for(const [etapa,caixa] of [['andamento','[ ]\t#em-andamento '],['feita','[x]\t'],['aberta','[ ]\t']]){
    const item=await tarefaDe(fonte,1);
    assert.equal((await ctx.moverCartaoNoVault(fonte,item,etapa)).tipo,'salva');
    assert.equal((await fonte.ler(caminho)).texto,inicial.replace('[ ]\t',caixa));
    const atual=await tarefaDe(fonte,1);
    assert.equal(ctx.etapaDaTarefa(atual.tarefa),etapa);
    assert.equal(atual.tarefa.feita,etapa==='feita');assert.equal(atual.data,'2026-11-19');
  }
});
test('uma mudança externa impede a gravação; linhas com dados mascarados são editadas em claro',async()=>{
  const inicial='---\nexemplo: true\n---\n- [ ] Senha: teste-sintetico\n';
  const fonte=fonteDe(inicial);
  const item=await tarefaDe(fonte);
  assert.ok(!item.tarefa.original.includes('teste-sintetico'));
  assert.equal((await ctx.moverCartaoNoVault(fonte,item,'andamento')).tipo,'salva');
  assert.match((await fonte.ler(caminho)).texto, /#em-andamento Senha: teste-sintetico/);
  const lida=await tarefaDe(fonte);
  const deFora=inicial+'Observação feita no Obsidian.';
  await fonte.gravar(caminho,deFora);
  assert.equal((await ctx.moverCartaoNoVault(fonte,lida,'feita')).tipo,'conflito');
  assert.equal((await fonte.ler(caminho)).texto,deFora);
});
test('as colunas de projetos usam o vocabulário do vault e preservam as demais propriedades',async()=>{
  const fonte=fonteDe('---\nexemplo: true\ntipo: projeto\nStatus: Em andamento # manter\nextra: sim\n---\n- [ ] tarefa\n');
  assert.equal(ctx.etapaDoProjeto(await ler(fonte)),'ativo');
  for(const status of ['pausado','concluído','ideia','ativo']){
    const nota=await ler(fonte);
    const r=await ctx.moverCartaoNoVault(fonte,{nota,projeto:{caminho}},status);
    assert.equal(r.tipo,'gravada');assert.equal(ctx.etapaDoProjeto(r.nota),status);
    assert.ok((await fonte.ler(caminho)).texto.includes('Status: '+status+' # manter\nextra: sim'));
  }
  const removido=await ctx.moverCartaoNoVault(fonte,{nota:await ler(fonte),projeto:{caminho}},'sem-etapa');
  assert.equal(removido.tipo,'gravada');
  assert.equal(removido.nota.status,null);
  assert.equal(ctx.etapaDoProjeto(removido.nota),'sem-etapa');
  assert.equal(ctx.etapaDoProjeto({status:{original:'Personalizado',normalizado:null}}),'sem-etapa');
});

test('o projeto que existe só pela pasta ganha a nota principal ao mudar de etapa', async () => {
  const fonte = D.criarFonteEmMemoria({'1. Projects/Viagem/Roteiro.md':'- [ ] Reservar'});
  const principal = '1. Projects/Viagem/Viagem.md';
  const item = {nota:{caminho:principal}, projeto:{caminho:principal, semNota:true}};
  const r = await ctx.moverCartaoNoVault(fonte, item, 'pausado');
  assert.equal(r.tipo, 'gravada');
  assert.equal((await fonte.ler(principal)).texto, '---\nstatus: pausado\n---\n');
  assert.equal(ctx.etapaDoProjeto(r.nota), 'pausado');
  const deNovo = await ctx.moverCartaoNoVault(fonte, item, 'ativo');
  assert.equal(deNovo.tipo, 'conflito');
  assert.equal((await fonte.ler(principal)).texto, '---\nstatus: pausado\n---\n');
  assert.throws(() => ctx.moverCartaoNoVault(fonte, item, 'inventado'), /desconhecida/);
});

test('a faixa grava início e prazo sem aspas, usa a chave que a nota já tem e tira a data apagada', async () => {
  const fonte = fonteDe('---\nstatus: ativo\nvencimento: 2026-01-10\n---\n- [ ] tarefa\n');
  const projeto = {caminho, semNota:false};
  let r = await ctx.gravarNoProjeto(fonte, projeto, await ler(fonte), 'prazo', '2026-02-01');
  assert.equal(r.tipo, 'gravada');
  r = await ctx.gravarNoProjeto(fonte, projeto, r.nota, 'inicio', '2026-01-05');
  assert.equal((await fonte.ler(caminho)).texto, '---\nstatus: ativo\nvencimento: 2026-02-01\ninicio: 2026-01-05\n---\n- [ ] tarefa\n');
  r = await ctx.gravarNoProjeto(fonte, projeto, r.nota, 'prazo', null);
  assert.equal((await fonte.ler(caminho)).texto, '---\nstatus: ativo\ninicio: 2026-01-05\n---\n- [ ] tarefa\n');
  assert.throws(() => ctx.gravarNoProjeto(fonte, projeto, r.nota, 'prazo', '2026-13-40'), /inválida/);
  assert.throws(() => ctx.gravarNoProjeto(fonte, projeto, r.nota, 'cor', 'azul'), /desconhecido/);
  const nova = D.criarFonteEmMemoria({'1. Projects/Sala/Foto.md':''});
  const sala = {caminho:'1. Projects/Sala/Sala.md', semNota:true};
  assert.equal((await ctx.gravarNoProjeto(nova, sala, {caminho:sala.caminho}, 'prazo', null)).tipo, 'sem-mudancas');
  assert.equal((await ctx.gravarNoProjeto(nova, sala, {caminho:sala.caminho}, 'prazo', '2026-03-01')).tipo, 'gravada');
  assert.equal((await nova.ler(sala.caminho)).texto, '---\nprazo: 2026-03-01\n---\n');
});
