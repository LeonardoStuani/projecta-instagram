@echo off
rem Sincroniza os dados dos clientes (clientes/, repositório privado projecta-agencia-dados) entre este PC e a VPS.
rem Roda a cada 10 min pela tarefa "Projecta - sincronizar clientes". Log em autosync.log (na pasta do agente).
rem Se o GitHub não conectar pela rota normal (aconteceu em 03/12/2026), tenta pelos IPs globais do GitHub.
setlocal
set "AG=D:\PLANO\projecta-instagram-agent\projecta-instagram-agent"
set "GIT=S:\Git\cmd\git.exe"
set "LOG=%AG%\autosync.log"
cd /d "%AG%\clientes" || exit /b 1
if not exist ".git" exit /b 0
echo --- %date% %time% >> "%LOG%"
rem 25/12/2026: previas leves do portal do cliente, antes do push (so refaz o que mudou; se falhar, o portal usa o original)
"S:\Node\node.exe" "D:\PLANO\dashboard-projecta\scripts\previas-portal.mjs" --max=12 >> "%LOG%" 2>&1
"%GIT%" add -A >> "%LOG%" 2>&1
"%GIT%" diff --cached --quiet || "%GIT%" commit -q -m "PC: alteracoes dos clientes" >> "%LOG%" 2>&1
call :rede pull --rebase --autostash -q origin main
if errorlevel 1 (
  echo CONFLITO ou falha no pull: rebase abortado, resolver a mao >> "%LOG%"
  "%GIT%" rebase --abort >nul 2>&1
  exit /b 1
)
call :rede push -q origin main
if errorlevel 1 echo push falhou >> "%LOG%"
exit /b %errorlevel%

:rede
"%GIT%" %* >> "%LOG%" 2>&1 && exit /b 0
for %%I in (140.82.121.3 140.82.121.4 140.82.112.3) do (
  "%GIT%" -c http.curloptResolve=github.com:443:%%I %* >> "%LOG%" 2>&1 && exit /b 0
)
exit /b 1
