---
name: lint
description: Revisão de saúde do wiki — contradições, afirmações superadas, páginas órfãs, links quebrados, conceitos sem página e fontes sem resumo. Use quando o dono disser "revisa o wiki", "faz o lint", "confere o wiki", ou numa rotina agendada de revisão.
---

# Lint do wiki

Confere o `wiki/` inteiro, corrige o que é mecânico e lista o resto para o dono decidir. O pedido pode limitar a um assunto: `/lint ingles`.

## O que conferir

1. **Links quebrados:** um `[[link]]` que não leva a nenhuma página do wiki nem a um arquivo de `raw/`.
2. **Páginas órfãs:** página do wiki sem nenhum link de entrada (fora `index.md` e `log.md`).
3. **Fora do índice:** página que existe e não está em `wiki/index.md`, ou linha do índice que aponta para página que não existe.
4. **Fontes sem resumo:** arquivo de `raw/` com entrada `ingest` no log, mas sem página em `fontes/`; e fontes pendentes (sem entrada `ingest`).
5. **Conceitos sem página:** um termo citado em três páginas ou mais que ainda não tem a sua.
6. **Quase duplicadas:** duas páginas sobre a mesma ideia com nomes diferentes.
7. **Contradições:** páginas que afirmam coisas opostas sem registrar a divergência.
8. **Afirmações superadas:** o que uma fonte mais nova corrigiu e a página antiga ainda diz.
9. **Afirmações sem origem:** parágrafo sem citação de fonte.
10. **Regras de forma:** caixa de tarefa (`- [ ]`), propriedade `data`, `prazo`, `vencimento` ou `status`, nome de arquivo que é só uma data, frontmatter faltando.

## O que fazer com cada achado

- **Corrija direto** o que é mecânico e sem risco: incluir a página no índice, consertar um link com o nome errado, completar o frontmatter, trocar uma caixa de tarefa por item de lista, ligar uma página órfã ao conceito de que ela trata.
- **Não decida sozinho** o que muda o conteúdo: juntar duas páginas, escolher entre duas fontes que discordam, apagar uma página. Liste para o dono, com a sua recomendação.
- **Nunca apague uma página** no lint. Proponha.

## Relatório

Grave no fim de `wiki/log.md`:

```
## [2026-11-23] lint | wiki inteiro
Corrigido: 3 páginas incluídas no índice, 2 links consertados.
Para decidir: [[Phrasal verbs]] e [[Verbos frasais]] parecem a mesma página; recomendo juntar em [[Phrasal verbs]].
Lacunas: nenhuma fonte cobre pronúncia; sugiro pesquisar "connected speech".
Pendentes na raw: 2 fontes.
```

Depois diga ao dono, em poucas linhas: o que foi corrigido, o que espera uma decisão dele e que fontes ou perguntas novas valeria buscar.

## Limites

- `raw/` não se altera.
- Fora de `wiki/`, não escreva nada.
