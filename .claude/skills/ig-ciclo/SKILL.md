---
name: ig-ciclo
description: Rotina "Claude cria, Muse executa" para montar o calendário do @projectatech. Use sempre que o Leo pedir para criar, refazer ou completar o calendário, o plano da semana, o ciclo de posts ou "a rotina do post" da Projecta.
---

# Ciclo Claude + Muse (calendário da Projecta)

Inspirado no post https://www.instagram.com/p/DgxZDDEAFDE/ ("Claude cria. Muse executa.", 7 prompts).
O vídeo do post não pôde ser lido: os 7 prompts abaixo são nossos.

Siga os 7 passos em ordem. Cada um tem dono. Os prompts prontos estão em `prompts.md`.

| # | Dono | Passo | Sai daqui |
|---|---|---|---|
| 1 | Muse | Ler os números | resumo de 10 linhas |
| 2 | Claude | Planejar a semana | 4 posts por semana às 19h, espalhados na semana |
| 3 | Claude | Criar os posts animados | roteiro, cenas, slides, legenda |
| 4 | Muse | Criticar os ganchos | 1 melhoria por post |
| 5 | Muse | Narrar com a voz Helio | mp3 `Narração <id>.mp3` em Downloads |
| 6 | Claude | Montar e pôr no calendário | tudo `pendente` |
| 7 | Muse | Rascunhar respostas e medir | rascunhos e placar |

## Regras do ciclo

- 4 posts no feed por semana, 19h, geotag Lages. Nunca 2 no mesmo dia. (Leo, 19/12/2026: 1 por dia era demais.)
- Não mexer no que já está no calendário.
- **Todo post é animado**: reel por cenas (`scripts/video/reel-cenas.mjs`, só `roteiro.json` + `cenas.json`) é o padrão.
- **Feed variado**: cada reel com `"look"` (noite, papel, azul, bloco) e `"trilha"` diferentes dos vizinhos no calendário. Ver `MAPA-INSTAGRAM.md`.
  Mínimo 3 reels entre os 4 posts da semana. Carrossel só quando o conteúdo pede passo a passo.
- CTA de 1 palavra (GUIA, MESA, SITE...). 1 CTA por post. Máximo 5 hashtags. Sem preço.
- Tudo entra `pendente`. Só o Leo aprova. Aprovou = agendado sozinho (`ig.py aprovar`).
- Story novo entra `pendente`: use `"auto": false` no `stories.json` (o `stories-agendar` aprovaria sozinho).
- ManyChat e resposta automática: **desligados** (pedido do Leo em 10/12/2026). Direct é enviado à mão.
- A Muse só lê as bases. Mudança no calendário é do Claude Code.
- CTA no fim: "Comenta PALAVRA" (a checagem do painel também aceita "Manda PALAVRA no WhatsApp").
- Passo 6: `trocar-voz.mjs` já sincroniza a legenda palavra a palavra (faster-whisper). Cada reel leva um `"trilha"` diferente do vizinho.
- Medir salvamentos, compartilhamentos, directs e cliques no site, não curtidas.

## Conferência final

Antes de entregar, confira item por item contra `CHECAGEM.md` (nesta pasta) e mostre ao Leo a lista com o resultado.
Se algum dia ficar com 2 posts no feed, pare e avise antes de salvar.

## Horários

Nenhum dia ou horário é proibido. O padrão hoje é 19h no feed (teste de 4 semanas a partir de 21/12/2026). A regra do Leo (12/12/2026) é usar os melhores
horários medidos e ir aprendendo. **Em aberto:** ainda não existe placar de horários; até existir, mantenha 19h e diga isso.
Reavaliar com cerca de 8 reels às 19h com mais de 48 h no ar. Não contar post com anúncio na comparação.

## Errou? Corrija na fonte

Erro de instrução se corrige aqui (SKILL.md ou CHECAGEM.md), não só no chat: ache a regra que permitiu o erro,
mostre o antes/depois ao Leo, e se o erro não estava coberto, crie a regra e um item novo no CHECAGEM.md.
