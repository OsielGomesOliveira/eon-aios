# Kit do wiki

Este kit instala no seu vault o método "LLM Wiki": você alimenta a pasta `raw/` com fontes, e o Claude as transforma numa biblioteca de consulta em `wiki/`. Tudo roda com o Claude que você já usa, pela sua assinatura. O EON AIOS só lê e mostra as pastas.

A instalação vale só para o vault: as regras e as skills ficam dentro dele e não aparecem nos seus outros projetos. As regras ficam no `AGENTS.md`, que o Claude Code lê e outros agentes (como o Codex) também.

## O que o kit contém

| Arquivo | Para onde vai no vault | O que faz |
|---|---|---|
| `AGENTS.vault.md` | `AGENTS.md` | As regras do wiki: as pastas, como escrever, o que nunca fazer. |
| — | `CLAUDE.md` | Só a linha `@AGENTS.md`, para o Claude achar as regras em qualquer versão. |
| `skills/guardar` | `.claude/skills/guardar` | "Guarda isso na raw de inglês." |
| `skills/pesquisar` | `.claude/skills/pesquisar` | Pesquisa um tema na web e grava as fontes na raw. |
| `skills/ingest` | `.claude/skills/ingest` | Processa a raw e atualiza o wiki. |
| `skills/lint` | `.claude/skills/lint` | Revisão de saúde do wiki. |
| `skills/carta` | `.claude/skills/carta` | A carta da semana na Caixa de entrada do EON AIOS. |
| `modelos/` | `wiki/index.md` e `wiki/log.md` | O índice e o registro, vazios. |

## 1. Instalar

Rode o instalador com o caminho do seu vault. Sem mais nada, as pastas são `raw/` e `wiki/`; com `--fontes` e `--wiki`, você escolhe os nomes, e o kit troca os caminhos nas regras e nas skills:

```bash
./instalar.sh "/caminho/do/seu/vault" --fontes "01. Bruto" --wiki "02. Wiki"
```

O caminho do vault só é usado na hora de copiar. As regras e as skills falam de pastas relativas ao vault, então mudar o vault de lugar não quebra nada.

Ele cria `raw/`, `raw/assets/` e `wiki/`, e copia as regras e as skills. Nada que já existe é sobrescrito:
- se o vault já tiver um `AGENTS.md` seu, as regras do wiki vão para `AGENTS.wiki.md`, para você copiar para o seu;
- se já tiver um `CLAUDE.md` seu, o instalador diz a linha `@AGENTS.md` a acrescentar nele.

## 2. Configurar os lugares no EON AIOS

Em **Configurações › Lugares próprios**, crie dois lugares:

| Nome | Pasta | Tags ao mover | No menu | Tecla |
|---|---|---|---|---|
| Bruto | `01. Bruto` (ou `raw`) | `#raw` | não | — |
| Wiki | `02. Wiki` (ou `wiki`) | `#wiki` | sim | W |

Com isso, o Bruto fica na caixa Mover (tecla 5) e no filtro Lugar do Ctrl+K, e o Wiki ganha botão no dock, página e a tecla W.

## 3. Usar no dia a dia

Abra o Claude (Desktop, aba Code, ou o `claude` no terminal) **na pasta do vault**. As regras e as skills carregam sozinhas. Outro agente aberto na mesma pasta lê o `AGENTS.md` e acha o passo a passo das operações em `.claude/skills/`.

| Você quer | Diga |
|---|---|
| Guardar um achado da conversa | "guarda isso na raw de inglês" |
| Buscar material novo | `/pesquisar ingles: phrasal verbs com get` |
| Processar o que entrou | "processa a raw" ou `/ingest` |
| Processar tudo sem perguntas | `/ingest em lote` |
| Perguntar à biblioteca | "o que o wiki diz sobre phrasal verbs separáveis?" |
| Revisar a saúde do wiki | `/lint` |

Outras formas de alimentar a raw:
- **Arrastar arquivos** (PDF, Markdown) para `raw/<assunto>/` pelo gerenciador de arquivos.
- **Obsidian Web Clipper**, salvando artigos direto em `raw/<assunto>/`.
- **Pelo EON AIOS:** com uma nota aberta, M, depois 5 e Enter. No modo Escrever, Alt+M leva só o trecho selecionado.

## 4. Rotinas agendadas (opcional)

No Claude Desktop, crie tarefas agendadas com a pasta do vault como pasta de trabalho. Elas rodam na sua máquina e precisam do app aberto e do computador acordado na hora marcada.

**Pesquisa, nos dias que você escolher:**

```
/pesquisar ingles: <o tema da semana>
```

**Ingest e revisão, uma vez por semana:**

```
/ingest em lote
Depois, /lint.
```

Comece sem rotina. Faça alguns ingests acompanhando na conversa, ajuste as regras no `AGENTS.md` ao seu gosto, e só então agende.

## Cuidados

- **Assinatura, não API:** se existir a variável `ANTHROPIC_API_KEY` no seu sistema, o `claude -p` passa a cobrar pela API. Sem ela, vale a assinatura. As rotinas na nuvem do Claude não servem aqui, porque não enxergam uma pasta local.
- **Tarefas na raw:** o EON trata toda linha `- [ ]` como tarefa sua. O agente não escreve essas caixas, mas um artigo salvo pelo Web Clipper pode trazer. Se aparecer tarefa estranha na sua lista, a origem é uma fonte da raw.
- **A raw não se altera:** o agente só cria arquivos novos lá. Para tirar uma fonte, apague você mesmo.
- **Backup:** o wiki é reescrito pela IA a cada ingest. Se o vault estiver no git ou num backup, você consegue voltar atrás.

## Atualizar as skills

Quando o kit mudar, rode de novo com `--atualizar` e os mesmos nomes de pasta. Só as skills são trocadas; o `AGENTS.md` do vault nunca é sobrescrito. Se o do kit mudou, ele chega como `AGENTS.wiki.novo.md`, para você comparar.

```bash
./instalar.sh "/caminho/do/seu/vault" --fontes "01. Bruto" --wiki "02. Wiki" --atualizar
```
