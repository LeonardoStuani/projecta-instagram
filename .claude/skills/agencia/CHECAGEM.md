# Checagem final · conteúdo e calendário de cliente da agência

Regra fixa: antes de entregar qualquer coisa de cliente ao Leo, confira item por item.
Se algum falhar, corrija e confira de novo. Só entregue quando tudo passar, mostrando a lista com ✓ ou ✗ em cada item.
Criado em 12/12/2026.

## Calendário
- [ ] Fiz `git pull` em `clientes/` antes de mexer (o calendário da VPS pode estar mais novo)?
- [ ] O post está no calendário do cliente certo (`--cliente <slug>`), com data, hora e formato certos?
- [ ] Post novo entrou como `pendente`? (exceção: cliente com `"auto_aprovar": true`, hoje só a @spitzzaroca, entra `aprovado`)
- [ ] Nenhum post de feed duplicado no mesmo dia e hora, fora as 2 variantes de um teste de gancho?
- [ ] Não mudei status, data ou hora de post que já estava no calendário sem o Leo pedir?
- [ ] Se usei o `preparar` num post que já existia, usei `--manter` (para não apagar o histórico)?

## Post
- [ ] Usa a marca do cliente (`clientes/<slug>/marca/`), sem "PROJECTA TECH" e sem logo inventado?
- [ ] Voz, CTA e hashtags fixas são os do `cliente.json`, não os da Projecta?
- [ ] 1 CTA só, no máximo 5 hashtags, sem preço?
- [ ] Só fotos que o cliente mandou ou autorizou por escrito? Pessoa na foto tem autorização?
- [ ] Não cita outro cliente nem a Projecta?
- [ ] O tema e a foto combinam com a estação da data (geada, frio e neve só no inverno)?
- [ ] Reel: trilha e look diferentes dos dois reels vizinhos da mesma conta?
- [ ] Story semanal: o link do adesivo é o WhatsApp do cliente? (quem posta é o cliente, à mão)
- [ ] Story no calendário sai pela API sem adesivo: nenhum quadro diz "toca aqui", aponta link ou depende de enquete (link só "na bio").
- [ ] Marca parceira do cliente (cupom, publi) está em `"parceiros"` do `cliente.json`.
- [ ] O painel mostra o post sem "!" (checagem da legenda sem erro)? Rode depois do preparar, sempre no contexto do
      cliente (sem ele, valem as regras da Projecta): `ig.CTX.update(slug/root de clientes.contexto(slug))` e
      `painel.checar(painel.legenda_de(e), e)` para cada post novo. O checklist "benchmark" que o preparar imprime é o
      da Projecta (rodapé projectatech, "Comenta PALAVRA") e não vale para cliente. Lição de 13/12: os posts do cupom
      da Zara saíram sem o CTA do cliente porque essa conferência foi pulada.

## Números
- [ ] Nenhum número, depoimento ou resultado inventado? O que faltou está entre [colchetes]?
- [ ] Todo número de desempenho cita a data e a hora da leitura? Nada de somar períodos diferentes?
- [ ] Nada de `segredos/`, token ou chave do portal em arquivo, log ou mensagem?

## Anúncio (só se o post for impulsionado)
- [ ] O post NÃO tem "Comenta PALAVRA"?
- [ ] CTA "Chama no direct", sem pedir comentar, curtir, compartilhar, seguir, marcar ou salvar, sem promessa de resultado?

## Pedido do portal (14/12/2026)
- [ ] O pedido passou pelas etapas no pedidos.json (`visto_em`, `em_producao_em`, `concluido` + `concluido_em`)?
- [ ] O post enviado tem `"pedido": "<id>"` no calendário e o pedido tem o recado "Pronto!" na conversa?
- [ ] Rodei o autosync e o `conferir-portal.mjs` deu "CHEGOU"? Disse ao Leo quanto tempo levou?

## Revisor externo (14/12/2026)
- [ ] Rodei o agente `revisor-conteudo` (D:\PLANO\.claude\agents, abrir o Claude na pasta PLANO) nos posts novos e ele deu APROVADO?
