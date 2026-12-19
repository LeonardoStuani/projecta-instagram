# Checagem final · calendário do @projectatech

Regra fixa: antes de entregar qualquer coisa desta tarefa ao Leo, confira item por item.
Se algum falhar, corrija e confira de novo. Só entregue quando tudo passar, mostrando a lista com ✓ ou ✗ em cada item.
Juntou em 12/12/2026 a conferência da `ig-ciclo`, o checklist da `projecta-instagram` e o "antes de subir" do `MAPA-INSTAGRAM.md`.

## Calendário
- [ ] Rodei `python scripts/ig.py plano` depois de mexer e li o resultado?
- [ ] A semana tem 4 posts de feed, às 19h, e nenhum dia tem mais de 1? (exceção: as 2 variantes de um teste de gancho no mesmo horário)
- [ ] Nenhuma data/hora repetida no feed fora de teste A/B?
- [ ] Os posts que já estavam no calendário ficaram intactos (data, hora, status, legenda)?
- [ ] Todo post novo entrou como `pendente`, e nenhum foi aprovado sem o OK do Leo para aquele post?
- [ ] Story novo entrou com `"auto": false` no `stories.json`?
- [ ] Pelo menos 3 reels entre os 4 posts da semana?

## Post
- [ ] O reel tem `"look"` e `"trilha"` diferentes dos dois reels vizinhos?
- [ ] A voz é a narração do Muse (Helio) ou o roteiro diz `"voz": "falta a narração do Muse"`? Nenhuma voz provisória?
- [ ] A legenda termina em 1 CTA só ("Comenta PALAVRA", 1 palavra em maiúsculas, ou "Manda PALAVRA no WhatsApp")?
- [ ] No máximo 5 hashtags, com #Lages #LagesSC #SerraCatarinense, e localização Lages-SC?
- [ ] Sem preço?
- [ ] Gancho com até 9 palavras na capa/1º slide?
- [ ] Logo real da Projecta (nada de logo genérico) e rodapé padrão (projectatech.com.br · WhatsApp · Lages-SC)?
- [ ] Tela de sistema com dados fictícios e marcada "Ilustrativo"?
- [ ] O painel mostra o post sem "!" (checagem da legenda sem erro)?

## Números e bases
- [ ] Nenhum número, depoimento ou resultado inventado? O que faltou está entre [colchetes]?
- [ ] Todo número tirado de base ou de `ig.py desempenho` cita a data e a hora da leitura?
- [ ] Não somei períodos diferentes nem calculei taxa de engajamento?
- [ ] Nenhum endereço de base, token ou chave aparece em arquivo, log, página ou mensagem?

## Anúncio (só se o post for impulsionado)
- [ ] O post NÃO tem "Comenta PALAVRA"? (post com "Comenta X" nunca é impulsionado)
- [ ] O CTA do anúncio é "Chama no direct", sem pedir comentar, curtir, compartilhar, seguir, marcar ou salvar?
- [ ] Sem promessa de venda, cliente ou 1º lugar no Google, sem logo da Meta/Google, sem botão, seta ou notificação falsa?

## Subir
- [ ] Fiz `git pull --rebase` e depois `git push` (a VPS só vê o que está no GitHub)?

## Revisor externo (14/12/2026)
- [ ] Antes do push, rodei o agente `revisor-conteudo` (D:\PLANO\.claude\agents) nos posts novos e ele deu APROVADO?
- [ ] O `git push` espera a liberação do Leo na Mesa do CEO (Escritório 3D) ou no VS Code.
