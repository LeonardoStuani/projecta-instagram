# Relatório · 11/12/2026 (17h40 às 21h)

Tudo o que você pediu antes de sair, item por item. Onde tem ⚠️, depende de você.

## 1. Checagem do CTA (os erros vermelhos no painel)

- **Regra nova no código:** a checagem aceita "Comenta PALAVRA" (ex.: Comenta SITE), "Manda PALAVRA no WhatsApp" e "link na bio".
  Rodei a checagem nos **59 posts da fila: 0 erros.**
- **Por que o painel da nuvem ainda mostra o erro:** a VPS baixa o código novo, mas o painel continua rodando a versão antiga
  na memória, até reiniciar. Fiz duas coisas:
  1. O painel agora **reinicia sozinho** quando o código muda (só na VPS, entre duas publicações).
  2. Uma rota pública `/api/versao` mostra a versão no ar: https://insta.148-230-78-122.sslip.io/api/versao
     (sem dados; enquanto aparecer a tela "Acesso bloqueado", é o código antigo).
- ⚠️ **Falta um reinício manual, uma vez só.** Até 21h a VPS não tinha reiniciado. Vai reiniciar sozinha depois do próximo
  post que publicar (story de amanhã, 10h). Para resolver já, rode na VPS:
  ```bash
  cd /opt/projecta-insta/app/deploy
  docker compose -f docker-compose.vps.yml -p projecta-insta exec painel git -C /app pull --ff-only
  docker compose -f docker-compose.vps.yml -p projecta-insta restart painel
  ```
  Depois abra o link `/api/versao`: tem que aparecer `{"codigo": ..., "no_ar_desde": ...}`.
  Eu não tenho acesso SSH à VPS, por isso não rodei.
- O story de 09/12 que deu erro na Meta (mídia expirada) saiu do calendário. Era passado, não valia republicar.
- 2 avisos de palavra-chave corrigidos (28 e 30: "Lages" na primeira linha).

## 2. Narrações do Muse (pasta Downloads)

- **Validei as 14 narrações contra o roteiro** com o whisper (reconhecimento de fala local).
  Todas batem com o texto. As diferenças são só a grafia do reconhecedor ("24" no lugar de "vinte e quatro", "projeta").
- **13 reels refeitos com a voz nova:** 40, 41, 25, 50, 27, 51, 31, 32, 52, 53, 36, 54, 38.
  Legenda sincronizada palavra por palavra: atraso médio de 0,02 a 0,03 s.
- **15-reel-planilha** saiu às 18h04 com a narração do Muse que já tinha. Não troquei para não arriscar o horário.
- **20-reel-procurei-no-google** já foi publicado em 07/12: a narração nova dele não tem onde entrar.
- ⚠️ **24 A/B:** não tinha narração deles na pasta Downloads. Refiz os dois sem o Antonio: saem só com legenda e música (look azul).
  As fichas para gravar estão no fim de `instagram/narracoes-muse.md`. Gravou, me diz "troca as vozes".

## 3. Edição de estúdio

- **Voz tratada:** corte de ronco, compressor (volume uniforme), presença (voz mais clara), de-esser (tira o "s" chiado) e limitador.
- **Volume no padrão das redes:** -14 LUFS no mix (cerca de -15 no MP4 final), pico em -1,5 dB. Todos os reels ficam com o mesmo volume.
- **Trilhas:** as 5 calmas continuam se revezando, agora abaixo da voz tratada.

## 4. "Posts muito padrão e iguais": 4 looks novos

Cada reel agora tem uma identidade, e dois vizinhos no calendário nunca repetem o look:

| Look | Fundo | Transição | Legenda | Extra |
|---|---|---|---|---|
| **noite** (o de antes) | escuro e laranja | a câmera desce | caixa laranja | |
| **papel** | claro, editorial, título serifado, número da cena | a câmera anda para o lado | karaokê (acende palavra a palavra) | zoom no ritmo |
| **azul** | azul tecnologia | zoom com desfoque | caixa azul | zoom no ritmo |
| **bloco** | laranja, preto e papel alternando, tipo enorme | corte seco com flash | uma palavra grande por vez | zoom no ritmo |

"Zoom no ritmo" = a câmera dá um soco curto na palavra do CTA e nos números, como no HYPE Reels.

Calendário: 12/12 noite · 13/12 papel · 16/12 azul · 18/12 bloco · 21/12 noite · 23/12 papel · 28/12 azul · 30/12 noite ·
03/01 bloco · 04/01 papel · 06/01 azul · 07/01 bloco · 08/01 papel. Os especiais de Natal e Ano Novo têm visual próprio.

O fim dos vídeos não diz mais "análise gratuita no link da bio" (era o CTA antigo): agora assina "@projectatech · Lages, SC".

## 5. HYPE Lab: o que já temos

Comparativo completo em `instagram/hype-lab-comparativo.md`. Resumo:

- **HYPE Motion** (ideia → vídeo): já é o nosso dia a dia (reel por cenas + looks + trilhas).
- **HYPE Reels** (corte, legenda, zoom no ritmo): legenda pelo whisper e zoom no ritmo prontos. Falta só a entrada de vídeo gravado (útil para clientes que mandam filmagem).
- **HYPE Clone** (recriar uma referência): as skills `reverse-any-video` e `style-sampling` estão instaladas. Funcionam pela HyperFrames, com conta e telemetria da HeyGen.
- **HYPE Carrosséis** (frase → carrossel animado): **feito hoje.** `scripts/carrossel/animar.mjs` transforma cada slide em vídeo de 5 s
  (texto entrando em camadas, marca-texto no destaque, pílula do CTA pulsando). O **42-site-nao-vende (14/12)** já está animado no calendário.
  O publicador também foi corrigido para aceitar vídeo dentro do carrossel.

## 6. Vídeo "Escritório Projecta"

- Narração nova validada contra o texto (95%; a diferença é a grafia do reconhecedor).
- Renderizando com a voz nova desde 20h10 (cerca de 1 hora). Fica em `D:\PLANO\escritorio-projecta\filme\saida\escritorio-projecta.mp4`.
  O vídeo anterior foi guardado em `filme/saida/antigos/antes-voz-nova-20261211/`.

## 7. Agentes e skills validados

- Varredura automática em 107 arquivos (skills, mapa, manuais): frontmatter, arquivos citados, comandos do `ig.py` e regras antigas.
- Corrigido: as skills `projecta-instagram` e `ig-reel` ainda mandavam usar o Antonio como voz padrão. Agora é só o Muse, sem voz provisória.
- `MAPA-INSTAGRAM.md` atualizado: você usa o painel da nuvem, a VPS publica na hora, os looks, o áudio de estúdio e o carrossel animado.
- `trocar-voz.mjs` agora acha a pasta Downloads sozinho e aceita "Narração X (1).mp3", usando a gravação mais nova.
- Corrigido no painel: a capa do "Próximo post" aparecia quebrada quando o post era vídeo.
- Corrigido nos vídeos: palavra "presa" na legenda quando a palavra é muito curta (afetava o look bloco; os 3 reels bloco foram refeitos).

## Pendências que são suas

1. ⚠️ Reiniciar o painel da VPS (comando acima) ou esperar o post de amanhã, 10h.
2. ⚠️ Gravar 24-reel-teste-google e 24-reel-teste-google-B no Muse (fichas em `instagram/narracoes-muse.md`).
3. Aprovar no painel da nuvem os posts pendentes (40 sai amanhã, 12/12, às 18h).

## Conferência final (20h15)

- Calendário de 11/12 a 08/01: 1 post no feed por dia, nenhum horário repetido, toda mídia existe.
- 59 posts na fila: 0 erros na checagem. 3 avisos, todos de posts sem data (24 A/B e 03-case-eixo-sul).
- Tudo enviado ao GitHub (commit 0321c5d). O GitHub já serve os vídeos novos (tamanho conferido).
- Sincronia legenda × voz nos 13 reels: atraso médio de 0,02 a 0,03 s (o reel 40 chegava a 4 s de manhã).
