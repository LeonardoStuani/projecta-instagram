---
name: agencia
description: Opera o Instagram de um CLIENTE da agência (não o @projectatech) - criar o espaço do cliente, montar a voz da marca, planejar o mês, criar carrossel/reel/legenda no ramo dele, produzir pedidos que o cliente mandou pelo portal e enviar para aprovação. Use quando o Leo disser "/agencia <cliente> ...", citar um cliente da agência pelo nome (ex.: Eixo Sul, padaria, clínica) junto de post, conteúdo, Instagram, pedido ou portal, ou pedir para cadastrar um cliente novo no painel.
---

# Agência: Instagram de clientes

O painel (`scripts/painel.py`) é a central: o @projectatech fica na raiz do repositório,
cada cliente em `clientes/<slug>/`. Clientes e credenciais NÃO vão para o GitHub
(`clientes/` e `segredos/` estão no .gitignore). Nunca mova arquivo de cliente para a raiz.

```
clientes/<slug>/
  cliente.json      nome, @, ramo, cidade, regras (cta, hashtags_fixas, palavras_busca, proibidas, promessas)
  voice.md          voz da marca DESTE cliente (manda no tom)
  calendario.json   posts e status · posts/<nn>-<nome>/ · media/
  pedidos.json      o que o cliente mandou pelo portal · pedidos/<id>/ (fotos dele)
  radar/contas.json contas de referência e palavras do ramo · radar/ultimo.json
segredos/<slug>.env token do cliente e chave do portal (nunca ler em voz alta, imprimir ou commitar)
```

## Antes de qualquer coisa
1. Descubra o slug: `python scripts/clientes.py listar`. Se não existir e o Leo pediu, crie:
   `python scripts/clientes.py criar "Nome" --arroba x --ramo "y" --cidade "Lages-SC" --cta "..."`.
2. Leia `clientes/<slug>/cliente.json` e `clientes/<slug>/voice.md`. **Para este cliente, o voice.md dele
   substitui `~/.claude/instagram/voice.md` e `instagram/voice.md`.** Quando uma skill ig-* mandar ler
   o voice.md global, leia o do cliente. Idem `swipe.md`: use `clientes/<slug>/radar/ultimo.json` como referência do ramo.
   O CTA e as hashtags fixas são os do `cliente.json`, não os da Projecta.
3. Se o voice.md ainda for o modelo (tem "[quem compra"), o primeiro trabalho é montar a voz:
   leia o site e o Instagram público do cliente, proponha o voice.md preenchido e peça o OK do Leo.
   Nada de inventar público, números ou diferenciais: o que não souber vai entre [colchetes].
4. `python scripts/ig.py --cliente <slug> plano` mostra o calendário dele.

## Regras que não mudam (valem para todo cliente)
- **Fluxo de aprovação: agência cria → Leo envia ao cliente → cliente aprova ou pede ajuste no portal → aprovou = agendado sozinho → a VPS publica.**
  Você (Claude) só cria e coloca no calendário como pendente. Não envia ao cliente e não publica:
  isso é clique do Leo no painel (ou um "sim" dele para aquele post específico).
- **Aprovou = agendado (regra de 09/12/2026, `ig.agendar_aprovado`).** Aprovação depois do horário: próximo horário
  livre do mesmo dia; sem horário livre, mesmo horário do dia seguinte. O rastro fica em `agendamento_auto`.
- **Sem aprovação até o horário (regra de 12/12/2026, `ig.remanejar_sem_aprovacao`).** O portal avisa o cliente
  5 h antes. Se a hora chegar com o post em `aguardando_cliente` ou `ajuste`, a VPS passa o post para o próximo dia
  **sem nenhum post do mesmo tipo**, no mesmo horário, e registra em `remanejos` e no histórico. O status não muda.
- **Situações do post:** `pendente` (esperando o Leo) · `aguardando_cliente` (no portal) · `ajuste` (cliente pediu
  mudança; trava a publicação até ele aprovar de novo) · `aprovado_cliente` (passagem de segundos, vira `aprovado`)
  · `aprovado` (agendado, sai sozinho) · `publicado` · `erro`. Só `aprovado` é publicado.
- **Horário:** nenhum dia ou horário é proibido. Escolha pelos melhores horários medidos da conta e vá aprendendo
  (ainda não existe placar de horários: até existir, mantenha os horários que a conta já usa e diga isso ao Leo).
- **Antes de entregar qualquer coisa de cliente, confira contra `CHECAGEM.md` (nesta pasta)**, item por item, e mostre o resultado.
- Sem preços, máx. 5 hashtags, um CTA só, nunca número/depoimento/resultado inventado.
- Só usar fotos que o cliente mandou (pedidos/) ou que ele autorizou por escrito. Pessoas na foto: precisa de autorização.
- Não citar outros clientes da agência nem a Projecta no conteúdo do cliente (a menos que ele peça).
- Sem comentários automáticos, DMs ou follows. Comentários só com confirmação.
- Nunca ler, imprimir ou colar o conteúdo de `segredos/`.

## Criar conteúdo
Use as skills de sempre, com a voz do cliente:
- Identidade do cliente: `clientes/<slug>/marca/` (modelo.html do carrossel, reel.html do Reel, logo, ícones).
  Se ainda não existir, crie a partir das cores, fontes e logo do site do cliente (exemplo pronto: `clientes/eixosulengenharia/marca/`).
- Carrossel: escreva `clientes/<slug>/posts/<nn>-<nome>/slides.json` e rode
  `node scripts/carrossel/renderizar.mjs clientes/<slug>/posts/<nn>-<nome>`. O renderizador usa sozinho
  `clientes/<slug>/marca/modelo.html` quando existe: nunca saia com "PROJECTA TECH" no slide de cliente.
- **EixoSul: nunca usar o voz.py (Antonio). Só Muse: mandar o texto ao Leo (`narracoes-muse.md`); até o mp3 chegar, vídeo só com legenda.**
- Reel narrado: copie `marca/reel.html` para `posts/<pasta>/fonte/`, escreva `fonte/roteiro.json` (falas) e
  `fonte/cenas.js` (uma cena por fala; `fala` conta do 0) e rode `scripts/video/voz.py` (voz Antonio) →
  `scripts/video/trilha.py` → `scripts/video/renderizar.mjs fonte/reel.html fonte/mudo.mp4` → ffmpeg com `fonte/audio/mix.wav`.
- Reel de montagem (vídeos/fotos reais do cliente, sem narração): escreva `posts/<pasta>/fonte/montagem.json`
  (clipes com `arq` relativo a `clientes/<slug>/media/`, `ini`, `dur`, `texto`, `sub`; `fim` = cartela final) e rode
  `python scripts/video/montagem.py clientes/<slug>/posts/<pasta>`. Textos usam `marca/rotulo.html` do cliente; trilha
  original do trilha.py (sem música de terceiros) + som original dos vídeos. Exemplo: `clientes/spitzzaroca/posts/01-reel-voltei`.
  Depois do preparar, ponha `capa_s` no calendário (segundo da capa do Reel).
  Narração na montagem (13/12/2026): `"falas": [{"t", "texto"}]` + `"voz"` (padrão Antonio) no montagem.json; o montagem.py
  roda o voz.py, a trilha abaixa sob a voz e o som dos vídeos também. Zara: voz feminina `pt-BR-FranciscaNeural`, ela fala em 1ª pessoa. Escreva a fala como se lê ("Spitz Zara", não "SPITZZARA").
  Antes de escolher o trecho (`ini`), olhe os quadros do vídeo (1 por segundo): o cliente/pet precisa aparecer no trecho.
- Carrossel da Zara: além de creme/coral/mel, `"fundo": "noite"` (escuro) e `"ticket": {loja, codigo, desconto}` (cupom).
  Varie o fundo entre posts para o feed não ficar igual.
- Stories da semana: `clientes/<slug>/posts/stories-AAAA-MM-DD/stories.json` (mesmo formato do @projectatech:
  dias → quadros com `tela`, `img`, `adesivo`, `link`, `sobre`; quadro "gravar" = foto/vídeo do cliente) e rode
  `node scripts/stories/renderizar.mjs clientes/<slug>/posts/stories-AAAA-MM-DD` (usa `marca/story.html` do cliente).
  Aparecem na aba Stories do painel com a conta do cliente selecionada. Link do adesivo = WhatsApp do cliente, nunca o da Projecta.
  **Quem posta os stories da semana é o cliente** (EixoSul, confirmado pelo Leo em 12/12/2026): ele baixa no portal
  e posta à mão no horário indicado. A agência não publica stories semanais pela API.
  O quadro 1 em vídeo animado (scripts/video/stories.mjs) ainda é só da Projecta.
- Legenda: `legenda.md` na pasta do post, entre ``` ```, passando por /ig-human.
- Depois: `python scripts/ig.py --cliente <slug> preparar clientes/<slug>/posts/<pasta> --data AAAA-MM-DD --hora 18:00`
  (ou o Leo clica em Preparar no Calendário). Mostre o print ao Leo.
  No PC, o preparar de cliente já dispara o `autosync-clientes.bat` na hora (desde 13/12/2026): em 2 a 3 min aparece
  no portal. Mudou o calendário sem o preparar (ex.: `capa_s`, `pilar`)? Rode `cmd /c scripts\autosync-clientes.bat`.

## Diagnóstico e plano de crescimento orgânico (todo cliente novo, e toda segunda)
Modelo pronto, feito para o @projectatech em 20/11/2026: `PLANO/documentos/plano-crescimento-instagram-projecta.md`.
1. **Validar:** `python scripts/ig.py --cliente <slug> desempenho` (alcance x mediana, envios por alcance, retenção dos reels,
   totais de 28 dias). Alcance perto do nº de seguidores = o post não sai da base (falta envio/retenção), não é bloqueio.
   Pedir ao cliente o print de Configurações → Status da conta → Recomendações para descartar restrição.
2. **Diagnóstico** em tabela com os números reais (seguidores, alcance mediano, reel x carrossel, envios, comentários,
   buracos no calendário, posts genéricos de data, dois posts no mesmo dia, link na legenda).
3. **Métodos** (sinais confirmados pelo Mosseri: tempo assistido, curtidas e envios; envio pesa mais para quem não segue):
   conteúdo feito para ser enviado · gancho em até 2 s com texto na tela · pessoa real na câmera · séries fixas ·
   collab com clientes/parceiros · primeiros 100 seguidores pela rede local (convite pessoal, nunca comprar) ·
   responder na 1ª hora · SEO do Instagram (palavras de busca + localização) · Trial Reels quando liberar · constância.
4. **Plano de 12 semanas** (base → séries e testes → escala) com metas estimadas, marcadas como estimativa, e a lista
   do que parar de fazer. Impulsionar só o melhor reel orgânico, se o cliente quiser.

## Cliente com aprovação automática (`"auto_aprovar": true` no cliente.json)
Hoje só a **@spitzzaroca** (página do próprio Leo, autorizado em 03/12/2026): post novo entra direto como `aprovado`
(sem etapa do cliente), com a data num dia livre. Mesmo assim: checagem da legenda sem erro, Reel com som e
mostrar ao Leo o que entrou. Reels dela: montagem com vídeo real do acervo + **emoções animadas**
(`"emocoes"` no montagem.json: balao, fala, coracoes, patinhas, brilhos, zzz, susto, risada, confete, emoji, drama,
chuva; ver `scripts/video/emocoes.html`). Modelo: `clientes/spitzzaroca/posts/26-reel-pensamentos`.

## Rotina de crescimento (todo cliente ativo; `"teste": true` no cliente.json = página de teste, fica de fora)
Método do Instagram Agent Skill (as 13 skills ig-* desta pasta, adaptadas ao pt-BR) + plano de 12 semanas.
O painel cobra isto na aba Hoje de cada conta (função `ritmo`). "/agencia <slug> rotina da semana" = fazer, nesta ordem:
1. `python scripts/ig.py --cliente <slug> desempenho` → alcance × mediana, envios por alcance (meta ≥ 1%), retenção.
2. `RADAR_CLIENTE=<slug> python scripts/radar.py` → ganchos do ramo (contas em `clientes/<slug>/radar/contas.json`).
3. **/ig-audit** da semana anterior (o que superou a mediana e por quê) → 3 linhas para o Leo.
4. **/ig-plan** da semana seguinte, com a voz do cliente: **4 a 5 posts, pelo menos 3 reels**, nunca dois do mesmo
   tipo seguidos (Prova, Ensino, Opinião, Bastidor; Oferta a cada 15 dias), cada um com gancho de fórmula numerada
   (/ig-reel dá nota ao gancho: corte os fracos). Produza, rode o preparar como pendente e avise o Leo para enviar.
5. **Stories de 3 a 5 quadros nos dias úteis**: "/agencia <slug> stories da semana" quando o painel avisar que acabam.
6. **Testes de gancho** (manual: `instagram/algoritmo.md`): `python scripts/ig.py --cliente <slug> testes` fecha os
   testes de 48 h e `... aprender` atualiza `clientes/<slug>/aprendizados/ganchos-que-funcionam.md`. Antes de escrever
   ganchos do cliente, leia esse placar. Pelo menos 1 Reel por semana sai em 2 variantes (Reels de teste, skill ig-reel
   → "Testes de gancho"), e **o cliente aprova as duas no portal**. Para o cliente, o relatório mensal mostra o placar
   ("o que o seu público prefere").
Todo mês (1ª segunda): **/ig-viral** no ramo e **/ig-profile** (nota de 0 a 100, nome com palavra de busca, bio, fixados).
Regras de busca em toda legenda (a checagem do painel avisa): palavra de `palavras_busca` **nos primeiros 125 caracteres**,
até 5 hashtags com as fixas, um CTA, pergunta para comentar, capa do reel definida (`capa_s`).
Publicação automática: o publicador manda `alt_text` (texto dos slides) nas imagens e `location_id` se houver
`"location_id"` no cliente.json (ID de uma Página do Facebook com endereço; sem isso, a localização é posta pelo app).
Engajamento (20 min, antes de postar, sempre pelo app e pelo Leo/cliente): /ig-comment em 5 contas do ramo e /ig-reply
nos comentários da 1ª hora. Nada de comentário, DM ou follow automático.

## Pedidos do portal
`clientes/<slug>/pedidos.json`: cada pedido tem tipo, texto, data_desejada, arquivos e conversa.
"Produzir os pedidos novos" = para cada pedido com status `novo`: ler o texto, olhar as fotos em
`clientes/<slug>/pedidos/<id>/`, criar o material com elas e avisar o Leo para mudar a situação para
"Em produção" e responder o cliente pelo painel. Não escreva no pedidos.json sem o Leo pedir.
**Etapas do pedido no portal (Leo, 14/12/2026): o cliente sempre sabe em que pé está e quanto falta.**
Enviado → A agência viu (`visto_em`) → Em produção (`em_producao_em` + previsão) → Pronto para você aprovar (`concluido`).
Previsão padrão (portal/index.html, `PREV_MIN`): story 30 min · post com foto e legenda 1 h · carrossel (3+ fotos) 2 h ·
reel 3 h · sugestão/outro 1 h. Abrir a aba Pedidos (painel da VPS ou da Vercel) marca `visto_em`; "Copiar prompt"
marca `em_producao`. Pedido feito à mão no Claude Code (autorizado pelo Leo, 14/12/2026), sempre nesta sequência:
1. **Ao começar:** `git pull` em `clientes/`; no pedidos.json, se ainda `novo`: `status: "em_producao"`,
   `em_producao_em` (agora, "AAAA-MM-DD HH:MM" de Lages) e `visto_em` se faltar. Rode o autosync (abaixo).
2. **Produza** e rode o preparar (pendente). Mostre a CHECAGEM ao Leo.
3. **Enviou ao cliente** (`aguardando_cliente`, pelo Leo ou com o "sim" dele)? Feche na hora: `status: "concluido"`,
   `concluido_em`, recado "Pronto! ... está na aba Aprovar" na `conversa`, `producao: {estado: "enviado", post}`;
   no calendario.json, `"pedido": "<id>"` na entrada do post.
4. **Sincronize e confira:** `cmd /c scripts\autosync-clientes.bat` e depois
   `node ../../dashboard-projecta/scripts/conferir-portal.mjs <slug> --pedido <id> --post <post> --esperar 6`.
   Diga ao Leo "chegou ao portal em X min" ou o que faltou. Caminho: PC → GitHub → VPS (a cada 2 min) → portal;
   leva ~2 a 3 min (medido em 14/12/2026: 2,5 min). Passou de 10 min: avise o Leo, não espere calado.
Sem Python no PC: edite os JSON com `node -e` (lê, muda, grava com `JSON.stringify(x, null, 2)`), nunca à mão no meio de um sync.

**O campo `tipo` do pedido manda no formato. Produza só aquele formato, uma peça só, nada a mais**
(sem "bônus" de carrossel, reel ou stories extras):
- `story` → 1 story (1 quadro, ou 1 por foto se ele mandou várias e o texto pedir sequência) em
  `posts/stories-AAAA-MM-DD/` com a data_desejada, só aquele dia. Sem legenda, sem hashtags.
- `post` → 1 post no feed: foto única (até 2 fotos) ou carrossel (3+ fotos, ou se o texto pedir) + legenda.md.
- `reel` → 1 Reel de montagem com os vídeos/fotos dele + legenda.md. Narração só se o texto pedir.
- `sugestao` / `outro` → não produza nada ainda: resuma o pedido e proponha 1 formato ao Leo, esperando o OK.
"Usar a foto como está" (ou similar no texto) = foto original sem arte por cima, só a legenda (no story, a foto pura).
Foto do cliente direto no feed: escreva só `posts/<nn>-<nome>/legenda.md` e rode o preparar com
`--foto clientes/<slug>/pedidos/<id>/<arquivo>` (várias separadas por vírgula = carrossel; `--story-foto` para Story).
O preparar cria a pasta, gira pela orientação da câmera, ajusta para 4:5–1,91:1 e reduz para 1440 px. Não converta com python -c.
Data do calendário = `data_desejada` do pedido.

**Story de pedido entra no calendário (e no portal):** pasta `posts/<nn>-story-<nome>/` com `story-01.png`
(`story-02.png`... se for sequência), arte pelo `marca/story.html` ou a foto do cliente copiada. O `preparar` vê os
`story-*` e cria a entrada `tipo: "story"` (ajusta para 1080x1920 com fundo desfocado, sem legenda). O cliente aprova
no portal e o agendador publica pela API (`media_type=STORIES`, precisa de URL pública como as imagens; sem adesivos).
As semanas de Stories (`stories-AAAA-MM-DD/`) continuam como antes, postadas à mão.

**Botão "Produzir com Claude" (aba Pedidos):** o clique do Leo autoriza produzir E enviar aquela peça ao cliente.
O painel roda `claude -p` com esta skill (só escreve em `clientes/<slug>/`, só roda `scripts/`), avisa o cliente
("Recebemos..."), e quando o Claude grava `pedidos/<id>/resultado.json` (`{"post","resumo","recado"}` ou `{"erro"}`)
o painel confere (checar), muda o post para `aguardando_cliente`, marca o pedido como concluído, responde o cliente
e manda notificação do Windows ao Leo. Se a checagem falhar, fica "revisar" e nada vai ao cliente.
Rodando assim, sozinho: não pergunte nada, não escreva em pedidos.json, não mude status, termine no `preparar`.
Log em `pedidos/<id>/producao.log`. Agendar e publicar continuam sendo clique do Leo.

**Botão "Corrigir com Claude" (post do calendário com status `ajuste`):** o clique do Leo autoriza refazer a peça
conforme o último "pediu ajuste" do cliente e reenviar ao portal. O painel roda `claude -p` (escreve só em
`clientes/<slug>/posts/`), o Claude edita slides.json/legenda.md (cópia em `*.antes-ajuste.*`), renderiza e termina com
`ig.py --cliente <slug> preparar <pasta> --manter` (troca mídia e legenda, MANTÉM data, status e histórico; o preparar
sem --manter recria a entrada e apaga o histórico). Resultado em `posts/<id>/ajuste-resultado.json`, log em
`posts/<id>/ajuste.log`. Se a checagem passar, o painel muda para `aguardando_cliente` com o recado. Ajuste feito à mão
no Claude Code: use o mesmo `preparar --manter` e o Leo clica em Enviar.

**Remover do calendário** (botão no post, qualquer status menos publicado): tira a entrada do calendario.json e move
`posts/<id>` e `media/<id>` para `removidos/<id>-<data>/` (com `entrada-calendario.json`). Nada é apagado; some do
portal no próximo sincronizar. Para voltar, mova as pastas de volta e rode o preparar.

## Radar do ramo
No painel (conta do cliente → Radar), o Leo cadastra contas de referência e palavras do ramo.
O radar consulta as contas com a conexão da agência. Ganchos: adapte a estrutura, nunca copie.

## Conexão e nuvem
- Conectar o Instagram do cliente: com o painel na nuvem (HTTPS + META_APP_ID/META_APP_SECRET),
  o cliente toca em "Conectar meu Instagram" no portal. Sem nuvem: o Leo cola o token em Conexões.
- Carrossel/foto de cliente precisa de URL pública para as imagens (painel na nuvem ou IG_MEDIA_BASE_URL do cliente).
  Reel não precisa (upload direto).
- Publicação dos clientes: o agendador do painel, a cada 5 min, enquanto o painel estiver aberto
  (no PC do Leo ou na VPS). O @projectatech continua no GitHub Actions.
- Deploy: `deploy/LEIA-ME.md`.
