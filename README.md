# EON AIOS

O EON AIOS é **outro front-end do EON**, feito com a ideia de **pixel art**. Ele trabalha sobre o mesmo
vault do Obsidian que o EON OS, mas com outra cara: uma cidade em pixel art que muda com o tempo e a hora
do dia, capas ilustradas para as pastas, um pinguim que mora no dock, e o painel do dia com tarefas,
projetos e notas.

## EON AIOS × EON OS

| | EON OS | EON AIOS (esta pasta) |
|---|---|---|
| Onde fica | a pasta-mãe, `EonOS/` | `EonOS/eon-aios/` |
| Feito com | Svelte 5 + TypeScript, montado pelo Vite | JavaScript puro, sem framework e sem dependências |
| Visual | painel de vidro, sóbrio | pixel art: cidade, capas, sprites e o pinguim |
| Arquivo final | `dist/EON.html` | `EON-AIOS.html` |
| Repositório | `eonos` | este (git próprio, fora do repositório do EON OS) |

Os dois são **dois jeitos de abrir o mesmo vault**, não duas versões do mesmo programa. As ideias passam de
um para o outro: o Alt+M (levar o trecho selecionado para uma nota nova) e o renomear pasta do EON OS
vieram daqui.

## Como usar

Abra o `EON-AIOS.html` num navegador baseado no Chromium (Chrome, Edge) e escolha a pasta do vault (a
"carteira"). O arquivo é portátil: tudo vai dentro dele, inclusive as imagens e a fonte, e ele não
precisa de servidor (a rede só entra para o tempo da cidade).

## Como desenvolver

- **Montar o HTML portátil:** `node montar.mjs`. Junta `src/` (scripts, estilo, página), as capas, o
  pinguim e a fonte, e grava `src/pagina.html` e `EON-AIOS.html`.
- **Testes:** `cd testes && node --test`. Usa o executor de testes do próprio Node, sem dependências.
- **Ver no navegador durante o trabalho:** `.claude/launch.json` serve `src/` em `http://127.0.0.1:8642` e
  os esboços em `http://127.0.0.1:8644`.

## Pastas

- `src/`: o programa. `x.js` é a lógica pura; `x.navegador.js` é a parte que mexe na tela e no navegador.
- `testes/`: os testes da lógica pura.
- `capas/`, `sprites/`, `pinguim/`: a pixel art (as capas das pastas, as animações do pinguim e o atlas dele que vai no HTML).
- `esbocos/`: páginas de rascunho usadas para testar a arte antes de levá-la ao programa.
- `design/`: mockups e referências visuais.
- `fontes/`: a fonte Geist, com a licença.
- `kit-do-wiki/`: modelos e skills para montar o wiki dentro do vault.
