# HYPE Lab × o que a Projecta já tem (11/12/2026)

Referência: post https://www.instagram.com/p/DfqQEQUB4Qc/ (o Instagram não deixa ler o vídeo por fora; a análise usa a descrição do post).
O HYPE Lab vende 4 ferramentas de conteúdo com IA rodando no Claude. Quase tudo já existe aqui, em código nosso ou em skills instaladas.

| Ferramenta HYPE | O que faz | O que temos | Situação |
|---|---|---|---|
| **HYPE Motion** | descreve a ideia, recebe o vídeo animado | `scripts/video/reel-cenas.mjs` (roteiro + cenas → MP4), **looks** novos (noite, papel, azul, bloco), 5 trilhas, áudio de estúdio; skills `bang-motion` e `hyperframes` | **Pronto.** É o que roda todo dia. |
| **HYPE Reels** | manda a gravação, ele corta, legenda e põe zoom no ritmo | legenda palavra a palavra pelo whisper (`scripts/video/alinhar.py`), zoom no ritmo nas palavras-chave (looks), cadeia de estúdio da voz (`trilha.py`) | **Falta só a entrada de vídeo gravado** (cortar silêncio e gaguejo de uma filmagem). O Leo não filma, mas serve para clientes da agência que mandam vídeo. Próximo passo: `scripts/video/reel-gravado.mjs`. |
| **HYPE Clone** | manda uma referência, ele recria com a sua marca | skills `reverse-any-video` (refaz um vídeo quadro a quadro, editável) e `style-sampling` (episódio novo num estilo provado) | **Instalado, não usado ainda.** Roda pela HyperFrames (CLI com conta e telemetria da HeyGen). Usar só com referência que temos direito de usar e trocando tudo pela marca da Projecta. |
| **HYPE Carrosséis** | uma frase vira um carrossel animado | skill `ig-carousel` + renderizador de slides; o publicador agora aceita **vídeo dentro do carrossel** (corrigido em 11/12/2026: item de vídeo vai como `VIDEO`) | **Quase pronto.** Falta o molde que anima cada slide (reaproveitar `especial.js`). |

## Por que os posts pareciam "tudo igual" e o que mudou

1. **Um só visual:** todo reel era escuro e laranja, com a mesma câmera descendo e a mesma legenda em caixa.
   Agora há 4 looks, cada um com fundo, transição e legenda próprios, e a regra de nunca repetir o look do vizinho.
2. **Um só ritmo:** nada acompanhava a fala. Agora a câmera dá um soco curto na palavra do CTA e nos números.
3. **Áudio cru:** a voz entrava sem tratamento e o volume variava. Agora tem cadeia de estúdio e -14 LUFS.
4. **Música repetida:** resolvido antes (5 trilhas calmas que se revezam).

## Próximos passos sugeridos (precisam do OK do Leo)

1. Carrossel animado: molde em que cada slide vira um MP4 curto (ex.: o 42-site-nao-vende).
2. `reel-gravado.mjs` para os clientes que mandam vídeo (corte de silêncio, legenda, zoom no ritmo).
3. Testar o `style-sampling` num reel de dica, com o estilo "Collage Explainer", e comparar o alcance com os looks.
