# Rotina do @projectatech

Painel: dois cliques em `PLANO\Abrir Painel Projecta.bat` (ou o atalho na Área de Trabalho), aba Instagram. Nada é publicado nem respondido sem o seu OK.

> **Desde 11/12/2026 a rotina mora no painel:** Hoje → quadro **"Rotina de hoje"**, com caixinhas, o "como fazer" de cada
> item e a lista de 5 posts para comentar (Lages + ramo) com o botão **"Copiar pedido pro Claude"**. Os itens mudam por dia
> da semana (`instagram/rotina-diaria.json`). Aprovar e narrar se marcam sozinhos. Na nuvem o radar roda sozinho às 7h.
> Perfis de Lages para comentar: aba Radar → "Perfis de Lages para comentar".

## Todo dia · 15 minutos
1. **Painel → Hoje.** Resolva o que estiver em vermelho: post pendente para os próximos 7 dias, erro de publicação ou conexão.
2. **Comentários** (aba Comentários do painel, ou `ig comentarios`). Peça ao Claude: "/ig-reply nos comentários de hoje". Ele rascunha, você aprova cada resposta.
3. **5 comentários de valor em perfis de empresas locais.** Peça "/ig-comment para estes 5 posts" (cole os links). O Claude só escreve o texto, e você posta pelo app. Nada de "ótimo post!": comente algo útil sobre o negócio da pessoa.
4. **Quem pedir a análise gratuita** (DM ou comentário com "SITE"): peça "/ig-dm para quem pediu análise". Você envia pelo app e marca a conversa no WhatsApp: https://wa.me/5549999592640
5. **Stories (dias úteis), de 4 a 5 quadros.** O quadro 1 já vem pronto como **vídeo animado** (baixe pelo botão no painel e poste; a localização Lages, SC você põe no app). Se quiser, ainda pode gravar o seu, que alcança mais. Enquete, caixinha ou link no quadro 4. Pelo app, porque a API não põe adesivo. Tudo fica na aba **Stories** do painel: imagem, o que é cada uma, adesivo, link e horário. Quando o painel avisar que os Stories estão acabando, peça ao Claude "/ig-story da semana". Responda no direct quem votou ou respondeu, nunca quem não interagiu.

## Toda segunda · 20 minutos
0. **Validação:** `python scripts/ig.py desempenho` (ou "valida o Instagram da Projecta"). Mostra alcance x mediana, envios por alcance e retenção dos reels. Metas e plano de 12 semanas: `PLANO/documentos/plano-crescimento-instagram-projecta.md`.
1. **"/ig-audit da semana passada"**: o que teve mais alcance, salvamentos e cliques no perfil.
2. **Ajuste do plano**: arraste posts no Calendário do painel se algo precisar mudar de dia.
3. **Aprove os posts da semana** (Calendário → abrir post → Aprovar). Depois clique em **Enviar para o GitHub**. O robô publica cada um no horário.

## Toda segunda · 5 minutos · RADAR DO INSTAGRAM
1. **Painel → Radar → "Atualizar radar"** (ou `python scripts/radar.py`). Leva menos de 1 minuto e usa só a API oficial do Instagram. Mostra:
   - seus posts: o que deu certo, o que não deu, por formato, pilar e dia;
   - as contas do nicho que você escolheu: os posts que mais superaram a média da própria conta, filtrados pelo seu ramo;
   - temas e ganchos que funcionaram.
2. Peça ao Claude: **"lê o instagram/radar/ultimo.json e me dá 5 ganchos na voz da Projecta"**. O `/ig-plan` da semana parte daí.
3. Viu um post bom do nicho no app? Anote em `instagram/radar/manual.json` (formato na aba Radar) ou mande para o Claude anotar.

O painel avisa em **Hoje** quando o radar passa de 7 dias. A pesquisa antiga do YouTube (`scripts/viral.py`) continua disponível, mas fica escondida no Radar porque trazia muita coisa fora do ramo.

## Ritmo de crescimento (o painel cobra na aba Hoje, para a Projecta e para cada cliente)
- **4 a 5 posts por semana, pelo menos 3 reels.** Nunca dois posts do mesmo tipo seguidos.
- **Palavra de busca nos primeiros 125 caracteres** da legenda (é o que aparece antes do "mais" e o que a busca lê primeiro). A checagem avisa.
- Toda 1ª segunda do mês: "/ig-viral" no nicho e "/ig-profile" (nota do perfil). Última nota: `PLANO/documentos/perfis-instagram-2026-12-01.md`.
- A publicação automática já manda o texto alternativo das imagens (texto dos slides). Localização: `IG_LOCATION_ID` no .env (ID de uma Página do Facebook com endereço); sem ele, ponha no app.
- Clientes: "/agencia <cliente> rotina da semana" (skill agencia, seção Rotina de crescimento). Zara é página de teste e fica de fora.

## Regras que valem sempre
- Sem preços. No máximo 5 hashtags (#Lages #LagesSC #SerraCatarinense + 2). CTA "Comenta PALAVRA" no fim (1 palavra em maiúsculas: SITE, MESA, GUIA...; o Leo responde no direct à mão). Também vale "Manda PALAVRA no WhatsApp".
- Cliente citado só com autorização (Eixo Sul: autorizada em 17/11/2026). Telas de sistema sempre com dados fictícios e marcadas como ilustrativas.
- Copie a fórmula, nunca o vídeo de outra pessoa.
- Não comente, não siga e não mande DM pela automação: só pelo app, por você.
