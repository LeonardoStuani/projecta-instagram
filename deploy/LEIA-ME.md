# Painel da agência na VPS

**No ar desde 03/12/2026, ~16h42.** A VPS publica 24 h (@projectatech e clientes) e aplica em ~2 min o que o
cliente faz no portal online (Vercel). O PC continua sendo o estúdio: produz, edita e aprova, mas não publica
(`PAINEL_AGENDADOR=0` no `Abrir Painel Projecta.bat`).

Guia completo, com regras de segurança e rollback: repositório privado PLANO, `documentos/VPS-instagram-guia-cowork.md`.

## Como está montado
- **Containers** (projeto `projecta-insta`, em `/opt/projecta-insta/app/deploy`, **sempre** com `-f docker-compose.vps.yml`):
  - `painel`: o `painel.py` com o agendador, só em `127.0.0.1:8765`. Serve `/midia/<cliente>` (só post aprovado) para a Meta baixar as imagens.
  - `sync`: o `ciclo.sh` a cada 2 min. Faz `git pull` (dados e calendário), `sincronizar.mjs` no escopo `instagram` e `git push`.
- **HTTPS** pelo nginx que já existia na VPS (arquivo novo `conf.d/projecta-insta.conf` + certbot), em um subdomínio `sslip.io` da VPS.
  **Não use o `docker-compose.yml` antigo**: ele sobe o Caddy em 80/443 e derruba o nginx e os outros sites.
- **Dados:**
  - `clientes/` é o repositório **privado** `projecta-agencia-dados`. O PC sincroniza a cada 10 min (tarefa "Projecta - sincronizar clientes") e a VPS a cada 2 min.
  - `segredos/` e `.env` foram copiados à mão. Nunca vão para o git.
- **Divisão do Supabase:** o PC sincroniza só leads, prospecção, demos e vitrine (`SYNC_ESCOPO=pc`); a VPS faz o resto (`instagram`).
- **Reserva:** o GitHub Actions continua publicando o @projectatech se algo atrasar 25 min ou mais.

## Atualizar o código
```bash
cd /opt/projecta-insta/app/deploy
docker compose -f docker-compose.vps.yml -p projecta-insta exec painel git -C /app pull --ff-only   # como uid 1000, nunca como root
DOMINIO=<subdominio-sslip> AGENDADOR=1 SYNC=1 docker compose -f docker-compose.vps.yml -p projecta-insta up -d --build
```
Se `AGENDADOR=1 SYNC=1` faltar no `up`, a publicação e a sincronização **desligam**. Para não depender de lembrar,
deixe na VPS o arquivo `deploy/.env` (fora do git) com `DOMINIO=...`, `AGENDADOR=1` e `SYNC=1`.

## Ver se está tudo bem
```bash
cd /opt/projecta-insta/app/deploy
docker compose -f docker-compose.vps.yml -p projecta-insta ps
docker compose -f docker-compose.vps.yml -p projecta-insta logs --since 30m sync   # ciclos a cada 2 min, sem CONFLITO
docker stats --no-stream | grep projecta-insta
```

## Desligar (rollback)
1. `docker compose -f docker-compose.vps.yml -p projecta-insta down` (só este projeto).
2. No PC, tire `set PAINEL_AGENDADOR=0` do `Abrir Painel Projecta.bat` e `set SYNC_ESCOPO=pc` do `dashboard-projecta/scripts/sincronizar.bat`.

O PC volta a publicar, como antes de 03/12.
