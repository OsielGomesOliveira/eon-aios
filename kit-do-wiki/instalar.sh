#!/usr/bin/env bash
# Instala o kit do wiki num vault: a pasta das fontes, a do wiki, as regras (AGENTS.md) e as skills, só neste vault.
# Uso: ./instalar.sh "/caminho/do/vault" [--fontes "01. Bruto"] [--wiki "02. Wiki"] [--atualizar]
# Sem --fontes e --wiki, as pastas são raw/ e wiki/. Nada que já existe no vault é sobrescrito; com --atualizar,
# só as skills são trocadas pela versão do kit.
set -euo pipefail

atualizar=0
vault=""
fontes="raw"
wiki="wiki"
while [ $# -gt 0 ]; do
  case "$1" in
    --atualizar) atualizar=1 ;;
    --fontes) fontes="${2:?Falta o nome da pasta das fontes}"; shift ;;
    --wiki) wiki="${2:?Falta o nome da pasta do wiki}"; shift ;;
    *) vault="$1" ;;
  esac
  shift
done
if [ -z "$vault" ] || [ ! -d "$vault" ]; then
  echo "Uso: ./instalar.sh \"/caminho/do/vault\" [--fontes \"01. Bruto\"] [--wiki \"02. Wiki\"] [--atualizar]"
  echo "A pasta do vault precisa existir."
  exit 1
fi
case "$fontes$wiki" in */*|*\|*) echo "Os nomes das pastas não podem ter / nem |."; exit 1 ;; esac

origem="$(cd "$(dirname "$0")" && pwd)"
# Uma cópia do kit com os nomes das pastas trocados nos caminhos (raw/ e wiki/ viram os nomes escolhidos).
kit="$(mktemp -d)"
trap 'rm -rf "$kit"' EXIT
cp -r "$origem/AGENTS.vault.md" "$origem/skills" "$origem/modelos" "$kit/"
find "$kit" -name '*.md' -print0 | FONTES="$fontes" WIKI="$wiki" xargs -0 perl -CSD -i -pe \
  's{(^|[`\[ (|"])raw/}{$1$ENV{FONTES}/}g; s{(^|[`\[ (|"])wiki/}{$1$ENV{WIKI}/}g'

feito() { echo "  criado:   $1"; }
mantido() { echo "  mantido:  $1 (já existia)"; }

echo "Instalando o kit do wiki em: $vault (fontes em $fontes/, wiki em $wiki/)"
mkdir -p "$vault/$fontes/assets" "$vault/$wiki" "$vault/.claude/skills"

for nome in index.md log.md; do
  if [ -e "$vault/$wiki/$nome" ]; then mantido "$wiki/$nome"
  else cp "$kit/modelos/$nome" "$vault/$wiki/$nome"; feito "$wiki/$nome"; fi
done

for skill in guardar pesquisar ingest lint carta; do
  destino="$vault/.claude/skills/$skill"
  if [ -e "$destino/SKILL.md" ] && [ "$atualizar" -eq 0 ]; then mantido ".claude/skills/$skill"
  elif [ -e "$destino/SKILL.md" ]; then cp "$kit/skills/$skill/SKILL.md" "$destino/SKILL.md"; echo "  trocado:  .claude/skills/$skill"
  else mkdir -p "$destino"; cp "$kit/skills/$skill/SKILL.md" "$destino/SKILL.md"; feito ".claude/skills/$skill"; fi
done

# As regras ficam no AGENTS.md, que o Claude Code, o Codex e outros agentes leem. Ele nunca é sobrescrito,
# nem com --atualizar: evolui com o uso, e as mudanças são do dono.
if [ ! -e "$vault/AGENTS.md" ]; then
  cp "$kit/AGENTS.vault.md" "$vault/AGENTS.md"; feito "AGENTS.md"
elif grep -q "^# Wiki do vault" "$vault/AGENTS.md"; then
  mantido "AGENTS.md"
  if [ "$atualizar" -eq 1 ] && ! cmp -s "$kit/AGENTS.vault.md" "$vault/AGENTS.md"; then
    cp "$kit/AGENTS.vault.md" "$vault/AGENTS.wiki.novo.md"; feito "AGENTS.wiki.novo.md"
    echo "  O seu AGENTS.md está diferente do kit. Compare com AGENTS.wiki.novo.md e traga o que quiser."
  fi
else
  cp "$kit/AGENTS.vault.md" "$vault/AGENTS.wiki.md"; feito "AGENTS.wiki.md"
  echo
  echo "O vault já tem um AGENTS.md seu, e ele não foi alterado."
  echo "Copie o conteúdo de AGENTS.wiki.md para o fim do seu AGENTS.md."
fi

# O Claude Code lê o AGENTS.md sozinho, mas só quando não há um CLAUDE.md na pasta ou acima dela, e versões
# antigas leem só o CLAUDE.md. A linha @AGENTS.md cobre os dois casos e não faz o AGENTS.md ser lido duas vezes.
if [ ! -e "$vault/CLAUDE.md" ]; then
  printf '@AGENTS.md\n' > "$vault/CLAUDE.md"; feito "CLAUDE.md (só a linha @AGENTS.md)"
elif grep -q "^@AGENTS.md" "$vault/CLAUDE.md"; then
  mantido "CLAUDE.md"
else
  echo
  echo "O vault já tem um CLAUDE.md seu, e ele não foi alterado."
  echo "Para o Claude ler as regras do wiki, acrescente esta linha a ele:"
  echo "  @AGENTS.md"
fi

echo
echo "Pronto. Abra o Claude nesta pasta e leia o LEIA-ME.md do kit para os próximos passos."
