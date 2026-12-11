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
| 2 | Claude | Planejar a semana | 1 post por dia às 18h, sem buraco |
| 3 | Claude | Criar os posts animados | roteiro, cenas, slides, legenda |
| 4 | Muse | Criticar os ganchos | 1 melhoria por post |
| 5 | Muse | Narrar com a voz Helio | mp3 `Narração <id>.mp3` em Downloads |
| 6 | Claude | Montar e pôr no calendário | tudo `pendente` |
| 7 | Muse | Rascunhar respostas e medir | rascunhos e placar |

## Regras do ciclo

- 1 post no feed por dia, 18h, geotag Lages. Nunca 2 no mesmo dia.
- Não mexer no que já está no calendário.
- **Todo post é animado**: reel por cenas (`scripts/video/reel-cenas.mjs`, só `roteiro.json` + `cenas.json`) é o padrão.
- **Feed variado**: cada reel com `"look"` (noite, papel, azul, bloco) e `"trilha"` diferentes dos vizinhos no calendário. Ver `MAPA-INSTAGRAM.md`.
  Mínimo 4 reels em 7 dias. Carrossel só quando o conteúdo pede passo a passo.
- CTA de 1 palavra (GUIA, MESA, SITE...). 1 CTA por post. Máximo 5 hashtags. Sem preço.
- Tudo entra `pendente`. Só o Leo aprova. Aprovou = agendado sozinho (`ig.py aprovar`).
- Story novo entra `pendente`: use `"auto": false` no `stories.json` (o `stories-agendar` aprovaria sozinho).
- ManyChat e resposta automática: **desligados** (pedido do Leo em 10/12/2026). Direct é enviado à mão.
- A Muse só lê as bases. Mudança no calendário é do Claude Code.
- CTA no fim: "Comenta PALAVRA" (a checagem do painel também aceita "Manda PALAVRA no WhatsApp").
- Passo 6: `trocar-voz.mjs` já sincroniza a legenda palavra a palavra (faster-whisper). Cada reel leva um `"trilha"` diferente do vizinho.
- Medir salvamentos, compartilhamentos, directs e cliques no site, não curtidas.

## Conferência final

Liste o calendário do período e confirme: 1 post de feed por dia, sem data/hora repetida, antigos intactos,
novos como `pendente`. Se algum dia ficar com 2 posts no feed, pare e avise antes de salvar.
