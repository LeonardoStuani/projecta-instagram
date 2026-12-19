# Manual do algoritmo · agência Projecta

Base de toda decisão de conteúdo do @projectatech e dos clientes. Revisado em 03/12/2026.
Cada regra traz a origem: **[IG]** = dito pelo Instagram/Adam Mosseri; **[dados]** = medido nas nossas contas
(`ig.py aprender`, `ig.py testes`); **[prática]** = consenso de mercado, sem confirmação oficial. Quando os nossos
dados contradizem a prática, **os dados vencem**.

## 1. Como o Instagram decide quem vê
- Não existe "um algoritmo": Feed, Reels, Explorar e Stories ranqueiam separado. Reels e Explorar mostram
  sobretudo para **quem não segue**. É ali que conta pequena cresce. [IG]
- Os 3 sinais mais fortes (Mosseri, jan/2025): **tempo assistido**, **curtidas por alcance** e
  **envios por alcance** (compartilhar por DM). Envio é o sinal mais forte para alcançar quem não segue. [IG]
- Para seguidores, pesam também comentários, salvamentos e o histórico de interação com a conta. [IG]
- **Originalidade:** repostar conteúdo de terceiros, ou postar vídeo com marca d'água de outro app, perde
  recomendação. Desde 30/04/2026 isso vale também para fotos e carrosséis, avaliado numa janela de 30 dias. [IG]
- O post é testado primeiro com um grupo pequeno. Se a retenção e os envios forem bons, ele sobe para grupos
  maiores. Por isso as primeiras 2 h importam, mas um Reel pode "acordar" dias depois. [prática]
- Conta penalizada (conteúdo não recomendável) aparece em Configurações → Status da conta. Confira todo mês. [IG]

## 2. Reel: o que decide em cada segundo
- **0–1 s:** a tela decide. O gancho de tela tem no máximo 6 palavras e precisa de movimento no primeiro quadro.
  Nada de logo ou vinheta no início. [prática + hooks.json]
- **0–3 s:** a fala decide. Comece na frase que normalmente viria no segundo 6. Sem "oi, tudo bem". [prática]
- **Retenção:** a promessa do gancho tem que ser cumprida antes da metade. Cortes a cada 1,5–3 s e legenda
  palavra a palavra (já fazemos no `trilha.py`). [prática]
- **Duração:** 15–35 s para alcance e 45–90 s para autoridade. Acima de 3 min o vídeo não é recomendado para
  quem não segue. [prática; a regra dos 3 min não está confirmada na documentação]
- **Loop:** um final que emenda no começo aumenta o replay. [prática]
- **Áudio:** sempre com som, conforme a regra do Leo. Trilha original é nossa, então não corre risco de
  originalidade. [IG + regra interna]
- **Capa (`capa_s`):** escolha um quadro com texto legível na grade 3:4. A grade do perfil corta em 3:4
  desde jan/2025. [IG]

## 3. Testes de gancho (o motor da agência)
- **Reel de teste** (`trial_params` da API, desde 2025): vai **só para quem não segue**. O algoritmo julga
  o gancho sem gastar a base nem poluir o perfil. [IG]
- Todo Reel importante sai em **2 variantes**, com o mesmo corpo e **tipos de gancho diferentes**, no mesmo dia e hora.
  O fluxo está em `skills/ig-reel` → "Testes de gancho".
- A vencedora é escolhida em 48 h pela nota: alcance 30%, retenção 35%, envios/alcance 20%, interações/alcance 15%.
  Depois ela é levada ao perfil pelo app ("Compartilhar com seguidores").
- O placar (`instagram/aprendizados/ganchos-que-funcionam.md`) é **lido antes de escrever qualquer gancho**:
  use os tipos do topo e teste sempre um tipo novo ou de baixo (exploração).
- Abaixo de 100 de alcance por variante o resultado é só uma tendência. Repita o tipo antes de cravar.

## 4. Carrossel
- O carrossel ganha uma **segunda chance**: quem não deslizou recebe o post de novo mostrando o 2º slide.
  Faça o slide 2 funcionar sozinho, como um segundo gancho. [IG]
- De 7 a 10 slides rendem mais tempo de tela e salvamentos. O último slide pede **uma** ação (comentar uma
  palavra, salvar ou mandar para alguém). [prática]
- Carrossel com música aparece também na aba de Reels. [prática]
- Use `alt_text` em cada imagem (o `ig.py` já envia). Ajuda acessibilidade e entendimento do conteúdo. [IG]

## 5. Legenda, busca e SEO
- O Instagram é buscador: **palavra-chave na 1ª linha e no nome do perfil** ("site para empresas em Lages").
  Hashtag virou só etiqueta. Use no máximo 5, específicas. [IG + prática]
- A 1ª linha da legenda repete ou completa o gancho. É ela que aparece no feed e na busca.
- CTA de comentário com palavra ("comenta SITE") gera comentário e conversa por DM. Só use quando houver
  resposta pronta: a skill ig-comment/ig-dm rascunha e o Leo aprova. [prática]
- Localização (Lages-SC) em todo post. O `ig.py` envia o `location_id` quando configurado. [prática]
- Desde 2025, posts públicos podem aparecer no Google. Legenda clara ajuda a ser achado fora do app. [IG]

## 6. Frequência, horário e consistência
- Constância vence volume: 3–5 posts de feed por semana mais Stories diários. Nunca "sumir" 2 semanas. [prática]
- O horário certo é o **nosso dado**: o painel (Instagram → Melhor horário) e o `ig.py desempenho` mostram.
  Até haver dado, use 19h (teste no @projectatech de 21/12/2026 a 17/01/2027). [prática]
- Não apague post fraco. Arquive, se for preciso. Apagar não melhora a conta. [prática]

## 7. Stories e relacionamento
- Stories servem para **quem já segue**. Enquete, pergunta e caixinha aumentam a proximidade, e isso puxa o feed
  dessas pessoas. [IG]
- Todo Reel novo vai para o Stories com um adesivo de link ou de "novo post". [prática]
- Responder comentários na 1ª hora alimenta a conversa e o alcance. O Leo aprova cada resposta. [prática]
- **Collab** (coautoria) com cliente ou parceiro soma as duas audiências num só post. Peça sempre que o cliente
  aparecer (ex.: Tensini). [IG]

## 8. O que derruba alcance
- Marca d'água de outro app (TikTok, CapCut) e repost sem transformação. [IG]
- Comprar seguidores, usar "engajamento em grupo" ou automação de curtir/seguir. [IG]
- Texto pedindo "curta e compartilhe" de forma insistente (engagement bait). [IG]
- Links clicáveis na legenda não funcionam. Use o link da bio ou o adesivo de link no Stories. [IG]
- Vídeo com baixa resolução ou letreiro cortado na área de interface (deixe 250 px livres embaixo e 200 px em cima). [prática]

## 9. Medir toda semana (segunda-feira)
1. `python scripts/ig.py desempenho`: alcance, envios/alcance (meta ≥1%) e retenção.
2. `python scripts/ig.py testes`: fecha os testes de 48 h e diz qual Reel levar ao perfil.
3. `python scripts/ig.py aprender`: atualiza o placar de ganchos com todos os Reels.
4. O plano da semana seguinte (`/ig-plan`) parte do placar: 70% do que funciona, 30% de exploração.
Clientes: as mesmas linhas com `--cliente <slug>`. O placar de cada cliente fica no repositório privado.

## Fontes
- Mosseri, sinais de ranking (jan/2025), resumidos em https://buffer.com/resources/instagram-algorithms/
- Originalidade em fotos e carrosséis (30/04/2026): https://www.dataslayer.ai/blog/instagram-algorithm-2025-complete-guide-for-marketers
- Reels de teste na API (`trial_params`): https://developers.facebook.com/docs/instagram-platform/changelog
