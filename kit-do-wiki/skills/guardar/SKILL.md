---
name: guardar
description: Guarda um achado da conversa como fonte nova em raw/<assunto>/, para o wiki processar depois. Use quando o dono disser "guarda isso na raw" (ou no bruto), "salva na raw de inglês", "põe na raw" ou pedir para guardar uma pesquisa, um trecho ou um link para o wiki.
---

# Guardar na raw

Grava o que o dono apontou como um arquivo novo em `raw/<assunto>/`. Não escreve no wiki: isso é trabalho do ingest.

## Passos

1. **Descubra o assunto.** Se o dono disse ("raw de inglês"), use. Se não, veja as subpastas de `raw/` e escolha a que serve; na dúvida entre duas, pergunte. Um assunto novo vira uma subpasta nova, em minúsculas e sem acento (`arquitetura-de-software`).
2. **Monte o conteúdo.** Guarde o que foi pedido: o trecho, a explicação ou o resultado da pesquisa desta conversa, do jeito que serve como fonte. De uma página da web, guarde um resumo fiel com os pontos principais, citações curtas entre aspas e o link. Não copie o artigo inteiro.
3. **Grave o arquivo** em `raw/<assunto>/<AAAA-MM-DD> <título curto>.md`, com este começo:

   ```yaml
   ---
   tipo: fonte
   assunto: ingles
   tags: [raw]
   capturado: 2026-11-23
   fonte: https://exemplo.com/artigo
   autor: Nome, se houver
   ---
   ```

   Se a origem for a própria conversa, escreva `fonte: conversa com o Claude`. Não use as propriedades `data`, `prazo` nem `status`. Não escreva caixas de tarefa (`- [ ]`).
4. **Não sobrescreva.** Se o nome já existe, acrescente um número ao título.
5. **Registre** no fim de `wiki/log.md`:

   ```
   ## [2026-11-23] guardar | raw/ingles/2026-11-23 Phrasal verbs com get.md
   Origem: conversa sobre phrasal verbs.
   ```

6. **Diga ao dono** onde ficou, em uma linha, e que o ingest ainda vai processar.

## Limites

- Só crie arquivos novos em `raw/`. Nunca edite nem apague o que já está lá.
- Senhas, chaves e dados pessoais de terceiros ficam de fora.
