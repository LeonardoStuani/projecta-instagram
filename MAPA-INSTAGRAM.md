# Mapa do Instagram · quem chamar e quem valida

Tudo do Instagram da Projecta mora em `D:\PLANO\projecta-instagram-agent\`. Comece por aqui.
Atualizado em 11/12/2026.

## Quem faz o quê

| Quem | Papel | Onde |
|---|---|---|
| **Claude Code** | Cria, monta, renderiza, põe no calendário e sobe para o GitHub | esta pasta |
| **Muse** | Lê os números, critica ganchos, narra (voz Helio), rascunha respostas | prompts em `.claude/skills/ig-ciclo/prompts.md` |
| **Leo** | Aprova cada post, grava as narrações no Muse, responde directs à mão | painel da nuvem (VPS, link com a chave); o painel do PC não publica |
| **VPS / GitHub** | A VPS publica o aprovado na hora marcada (confere a cada 5 min) e puxa o GitHub a cada 2 min; o GitHub Actions é a reserva (atraso de 25 min ou mais) | `deploy/`, só depois do push. O painel da VPS reinicia sozinho quando o código muda; `/api/versao` mostra a versão no ar |

## Pedido → o que chamar → quem valida

| Pedido | Chame | Valida antes de seguir |
|---|---|---|
| Calendário, plano da semana, ciclo de posts | skill `ig-ciclo` (7 passos) | Leo aprova o plano (passo 2) |
| Reel novo | `ig-ciclo` passo 3 + `ig-reel` | Muse critica o gancho (passo 4) |
| Legenda | `ig-caption` e depois `ig-human` | checagem do painel sem "!" |
| Carrossel | `ig-carousel` → `node scripts/carrossel/renderizar.mjs posts/<id>` (PNG) e, para animar, `node scripts/carrossel/animar.mjs posts/<id>` (cada slide vira MP4 de 5 s; o `preparar` usa os vídeos) | checagem do painel + prévia |
| Stories da semana | `ig-story` (`"auto": false` no `stories.json`) | Leo, no painel (aba Stories) |
| Narração | Muse, prompt 5 da `ig-ciclo` → `Narração <id>.mp3` em Downloads | ficha em `instagram/narracoes-muse.md` |
| Trocar a voz / sincronizar a legenda | `node scripts/video/trocar-voz.mjs <id>` | conferir o MP4 (voz e legenda juntas) |
| Postar, agendar, aprovar | skill `projecta-instagram` (`ig.py aprovar`) | **só o Leo aprova** |
| Comentários e directs | `ig-reply`, `ig-dm` (Muse rascunha no passo 7) | Leo envia à mão (ManyChat desligado) |
| Ideias que estão funcionando | `ig-viral`, radar (`scripts/radar.py`) | Leo escolhe |
| Rotina do dia do Leo | painel → Hoje → "Rotina de hoje" (`instagram/rotina-diaria.json`; radar diário às 7h na VPS gera a lista "comentar": `locais` + ramo em `instagram/radar/contas.json`) | Leo marca; aprovar/narrar marcam sozinhos |
| Auditoria do que saiu | `ig-audit`, `ig-profile` | placar em `instagram/aprendizados/` |
| Cliente da agência (não o @projectatech) | skill `agencia` | cliente aprova no portal |

## Regras que a checagem confere

Arquivo das regras: `instagram/voice.md`. A checagem automática fica em `scripts/painel.py` (`checar`).

- **CTA no fim:** "Comenta PALAVRA" (1 palavra em maiúsculas: SITE, MESA, GUIA...). Também valem "Manda PALAVRA no WhatsApp" e o antigo "link na bio". Um CTA por post.
- Sem preço. Máximo 5 hashtags, com #Lages #LagesSC #SerraCatarinense.
- Cliente só com autorização (`instagram/autorizacoes.json`). Tensini: fora até 2027.
- 4 posts no feed por semana, às 19h, nunca 2 no mesmo dia. Todo post é animado. Tudo entra como `pendente`.
- Cliente: aprovou = agendado sozinho. Sem aprovação até o horário, a VPS passa o post para o próximo dia livre; o portal avisa 5 h antes (12/12/2026).
- Conferência final de cada tarefa: `CHECAGEM.md` da skill (`ig-ciclo` ou `agencia`).

## Vídeo: voz, legenda e trilha

- **Voz:** só a narração do Muse (Helio). **Sem voz provisória** (Leo, 11/12/2026): sem o mp3, o roteiro leva `"voz": "falta a narração do Muse"`, o `voz.py` grava silêncio do tamanho das falas e o vídeo sai só com legenda e música. O Antonio fica só para clientes da agência. O painel avisa quando falta a narração.
- **Validar a narração:** antes de encaixar, o whisper compara o que foi gravado com o roteiro (frase faltando ou trocada aparece na hora).
- **Legenda sincronizada:** `scripts/video/voz_externa.py` reconhece a narração com o faster-whisper (local, modelo em `D:\PLANO\ferramentas\modelos`) e grava o tempo real de cada palavra em `fonte/voz/palavras.json`. O `trilha.py` usa esse tempo nas legendas.
- **Trilha:** 5 trilhas calmas e originais (`lofi`, `ambiente`, `piano`, `marimba`, `clean`) em `scripts/video/trilha.py`. Defina `"trilha"` no `roteiro.json`, diferente dos reels vizinhos.
- **Áudio de estúdio (11/12/2026):** o `trilha.py` trata a voz (corta ronco, compressor, presença, de-esser, limitador) e entrega o mix em -14 LUFS com pico -1,5 dB, o volume das redes. Só música: -19 LUFS.
- **Looks (11/12/2026):** `"look"` no `cenas.json` muda a cara inteira do reel. `noite` (escuro e laranja, câmera desce), `papel` (editorial claro, título serifado, câmera para o lado, legenda karaokê), `azul` (tecnologia, entrada com zoom e desfoque, destaque azul), `bloco` (cores chapadas, corte seco com flash, uma palavra grande por vez). Todos, menos o `noite`, dão um "zoom no ritmo" na palavra do CTA e nos números. **Nunca 2 reels seguidos com o mesmo look.** Sem `look`, sai `noite`. Dá para trocar só uma parte: `"transicao"` (chicote, lateral, zoom, corte), `"legenda"` (caixa, karaoke, palavra), `"punch"` (true/false).
- **Estúdio 3D (22/12/2026, aprovado pelo Leo):** `scripts/video/estudio3d.js` (celular 3D, letras 3D, luz de estúdio, foco, borrão de movimento, brilho) + `estudio3d.css` e `estudio3d-textos.js`. Cada reel tem `fonte/filme.js` com cena, cor e final próprios; modelos: posts `31`, `45`, `47`, `49`, `60` (pasta `-v2`) e `63-natal-araucaria`. Trilha: `trilha.py`. Render: `node scripts/video/renderizar.mjs <pasta>/fonte/reel.html <saida.mp4> --abas 3 --qualidade 96` (3 a 8 min). Com `--preview 0,3,8` confira os quadros antes. Texto entre 200 e 1500 px; nunca repetir a cena do vizinho.
- **Reels de vídeo real (Zara, EixoSul; 12/12/2026):** o `scripts/video/montagem.py` também leva `"trilha"` e `"look"` no `montagem.json`. Looks: `classico` (cartão da marca, corte seco, whoosh, ding), `suave` (texto limpo sem caixa, fusão, zoom lento, sem efeito nos cortes), `dinamico` (faixa de ponta a ponta, deslize lateral, punch no começo da cena, subida no fim), `bloco` (bloco de cor chapada, flash branco, texto seco, clique). Cada `marca/rotulo.html` tem os 4 estilos com as cores e fontes da marca. **Nunca 2 reels seguidos da mesma conta com o mesmo look ou a mesma trilha.** Dá para trocar só uma parte: `transicao`, `rotulo`, `entrada`, `punch`, `kenburns`, `efeitos`, `final` (ver o topo do montagem.py).

## Antes de subir (conferência)

1. Calendário: 4 posts de feed por semana, sem data/hora repetida, novos como `pendente`.
2. Painel sem "!" nos posts da fila.
3. Reel: voz do Muse, legenda junto com a voz, trilha e look diferentes dos do vizinho.
4. `git pull --rebase` e depois `git push` (a VPS só vê o que está no GitHub).

## Outros arquivos

| Arquivo | Para quê |
|---|---|
| `calendario.json` | o que sai, quando e em que status |
| `posts/<id>/` | artes e fonte dos vídeos · `media/<id>/` é a versão que o Instagram baixa |
| `instagram/algoritmo.md` | manual do algoritmo e dos testes A/B |
| `instagram/rotina.md`, `rotina-mesa-posta.md` | rotina semanal e pilar Mesa Posta |
| `removidos/` | posts tirados do calendário (fora do git) |
| `../kit-generico-instagram-claude/` | kit genérico antigo (7 comandos, sem dados). Só referência |
