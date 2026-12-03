#!/bin/sh
# A cada 2 min: puxa os dados, sincroniza com o Supabase (escopo instagram) e devolve o que mudou ao GitHub.
# Só trabalha com SYNC_LIGADO=1 (o corte liga). CICLO_UMA_VEZ=1 roda um ciclo e sai (teste). Conflito de git: aborta o rebase, avisa no log e tenta no próximo ciclo.
while true; do
  if [ "${SYNC_LIGADO:-0}" = "1" ]; then
    echo "--- $(date '+%d/%m %H:%M')"
    git -C /plano pull -q --ff-only || echo "plano: pull falhou"
    for r in /app/clientes /app; do
      git -C "$r" pull -q --rebase --autostash || { echo "CONFLITO em $r: rebase abortado, ver à mão"; git -C "$r" rebase --abort 2>/dev/null; }
    done
    (cd /plano/dashboard-projecta && node scripts/sincronizar.mjs) || echo "sincronizar falhou"
    git -C /app/clientes add -A
    git -C /app/clientes diff --cached --quiet || git -C /app/clientes commit -qm "VPS: portal e publicação"
    git -C /app/clientes push -q || echo "push clientes falhou"
    git -C /app add calendario.json
    git -C /app diff --cached --quiet || git -C /app commit -qm "Instagram: atualiza calendário (VPS)"
    git -C /app push -q || echo "push principal falhou"
  fi
  [ "${CICLO_UMA_VEZ:-0}" = "1" ] && exit 0
  sleep 120
done
