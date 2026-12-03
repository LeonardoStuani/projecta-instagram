"""
testes.py — testes de gancho (A/B) com Reels de teste do Instagram e o placar do que funciona.

Como funciona:
  1. teste-criar: copia o Reel para <pasta>-B e troca só o gancho (1ª fala, 1ª cena e 1ª linha da legenda).
     Depois renderize a variante com reel-cenas.mjs, como qualquer Reel.
  2. teste-agendar: põe A e B no calendário como Reels de TESTE (trial_params da API), no mesmo dia e hora.
     Reel de teste aparece primeiro só para quem NÃO segue: o algoritmo julga o gancho sem gastar a base.
     Os dois entram pendentes; nada sai sem o OK do Leo.
  3. testes (48 h depois): mede alcance, retenção, envios e interações de cada variante, escolhe a vencedora,
     grava o resultado e atualiza o placar de tipos de gancho. A vencedora é levada ao perfil pelo app
     (Reel → "Compartilhar com seguidores"), porque a API não gradua Reel de teste.
  4. aprender: pontua todos os Reels publicados (não só os testes) contra a mediana da conta e soma ao placar.

O placar fica em instagram/aprendizados/ (@projectatech) ou clientes/<slug>/aprendizados/ (cliente, repositório
privado). As skills ig-reel/agencia leem ganchos-que-funcionam.md antes de escrever ganchos novos.
"""
import json, os, re, shutil, subprocess, sys
from datetime import datetime, timedelta

# Quando chamado por "ig.py <comando>", usa o próprio ig em execução (__main__), com o contexto do cliente.
_m = sys.modules.get("__main__")
if _m is not None and hasattr(_m, "publish_entry"):
    ig = _m
else:
    import ig

HORAS_MIN = 48          # antes disso o Reel de teste ainda está sendo distribuído
ALCANCE_MIN = 100       # abaixo disso o resultado é só uma tendência
PESOS = {"alcance": 0.30, "retencao": 0.35, "envios": 0.20, "interacoes": 0.15}

# Tipos de gancho em pt-BR, do mais específico ao mais genérico (o primeiro que casar vence).
TIPOS = [
    ("desafio", "Teste ou desafio ao espectador", r"(^\s*(pesquisa|abre|pega|conta|tenta|faz|faça|digita|olha|procura)\b)|\b(teste|desafio|abre (o|seu|a)|faz isso|faça isso|pega (o|seu) celular|tenta)\b"),
    ("erro", "Erro, alerta ou proibição", r"\b(erro|errad|para de|pare de|nunca|não faça|nao faca|cuidado|evite|perdendo|espant)"),
    ("prejuizo", "Custo ou prejuízo concreto", r"(r\$\s?\d|\bcust(a|ou)\b|\bperde(u|ndo)?\b.*\b(cliente|dinheiro|venda))"),
    ("historia", "História ou caso real", r"(^\s*(sexta|sábado|sabado|domingo|segunda|ontem|era uma|imagina)\b)|\b(procurei|um cliente|uma cliente|ontem|semana passada|aconteceu|me pediu|chegou aqui|fiz o site)\b"),
    ("bastidor", "Bastidor ou em construção", r"\b(em construção|em construcao|bastidor|por dentro|episódio|episodio|ep\.? ?\d|parte \d)\b"),
    ("prova", "Antes e depois ou resultado", r"\b(antes e depois|resultado|em \d+ dias|virou|transform)"),
    ("opiniao", "Opinião forte ou contraintuitivo", r"\b(não é|nao e|mentira|esquece|ninguém (te )?(conta|fala)|ninguem|ninguém precisa|polêmic|verdade)\b"),
    ("lista", "Número ou lista", r"(\b\d+\s+(sinais|erros|dicas|coisas|passos|motivos|formas|segundos|minutos)\b|^\s*\d+\b)"),
    ("pergunta", "Pergunta direta", r"\?"),
    ("direto", "Benefício direto / afirmação", r"."),
]


def classificar(texto):
    t = (texto or "").lower()
    for tid, _, rx in TIPOS:
        if re.search(rx, t):
            return tid
    return "direto"


def nome_tipo(tid):
    return next((n for t, n, _ in TIPOS if t == tid), tid)


# ---------- caminhos ----------

def pasta_aprend():
    raiz = ig._root()
    p = os.path.join(raiz, "aprendizados") if ig.CTX.get("slug") else os.path.join(raiz, "instagram", "aprendizados")
    os.makedirs(p, exist_ok=True)
    return p


def ler(nome, padrao):
    f = os.path.join(pasta_aprend(), nome)
    return json.load(open(f, encoding="utf-8")) if os.path.exists(f) else padrao


def gravar(nome, dado):
    json.dump(dado, open(os.path.join(pasta_aprend(), nome), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def pasta_post(pid):
    for base in (os.path.join(ig._root(), "posts"), os.path.join(ig.ROOT, "posts")):
        if os.path.isdir(os.path.join(base, pid)):
            return os.path.join(base, pid)
    return None


def roteiro(pid):
    p = pasta_post(pid)
    f = p and os.path.join(p, "fonte", "roteiro.json")
    return json.load(open(f, encoding="utf-8")) if f and os.path.exists(f) else None


def gancho_do_post(pid, e=None):
    """Gancho = 1ª fala do roteiro; sem roteiro, a 1ª linha da legenda."""
    r = roteiro(pid)
    if r and r.get("falas"):
        return r["falas"][0]["texto"].strip()
    if e is not None:
        return (ig.legenda(e).strip().split("\n") or [""])[0][:160]
    return ""


def hookscore(texto):
    hs = os.path.join(ig.ROOT, ".claude", "skills", "ig-reel", "hookscore.py")
    try:
        out = subprocess.run([sys.executable, hs, "-"], input=texto + "\n", capture_output=True, text=True,
                             encoding="utf-8", timeout=30, env={**os.environ, "PYTHONUTF8": "1"}).stdout
        m = re.search(r"(\d+(?:[.,]\d+)?)\s*/\s*100", out) or re.search(r"\b(\d{2}(?:\.\d)?)\b", out)
        return float(m.group(1).replace(",", ".")) if m else None
    except Exception:
        return None


# ---------- 1. criar a variante ----------

def cmd_criar(a):
    if len(a) < 2:
        sys.exit('Uso: ig.py teste-criar <pasta-do-reel> B --fala "gancho falado" --tela "gancho na tela" [--legenda "1ª linha"]')
    origem = a[0].rstrip("/\\")
    src = origem if os.path.isabs(origem) else os.path.join(ig._root(), origem)
    if not os.path.isdir(src):
        src = os.path.join(ig.ROOT, origem)
    if not os.path.exists(os.path.join(src, "fonte", "roteiro.json")):
        sys.exit("A pasta precisa ter fonte/roteiro.json (Reel por cenas).")
    var = a[1].upper()
    op = dict(zip(a[2::2], a[3::2]))
    fala, tela = op.get("--fala", "").strip(), op.get("--tela", "").strip()
    if not fala or not tela:
        sys.exit("Informe --fala (o que a voz diz no 1º segundo) e --tela (até 6 palavras, *destaque* entre asteriscos).")
    dst = f"{src}-{var}"
    if os.path.exists(dst):
        sys.exit(f"Já existe {dst}. Apague para recriar.")
    os.makedirs(dst)
    shutil.copytree(os.path.join(src, "fonte"), os.path.join(dst, "fonte"),
                    ignore=shutil.ignore_patterns("voz", "audio", "reel.html", "*.mp4", "*.png", "prev*"))
    rf = os.path.join(dst, "fonte", "roteiro.json")
    r = json.load(open(rf, encoding="utf-8"))
    antigo = r["falas"][0]["texto"]
    r["falas"][0]["texto"] = fala
    json.dump(r, open(rf, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    cf = os.path.join(dst, "fonte", "cenas.json")
    c = json.load(open(cf, encoding="utf-8"))
    # A 1ª cena vira uma frase com o gancho de tela (mesmo "em" e fundo); outros campos da cena antiga
    # (número, subtítulo, lista) contariam outra história no 1º segundo.
    i0 = next(i for i, x in enumerate(c["cenas"]) if x.get("tipo") != "fim")
    velha = c["cenas"][i0]
    c["cenas"][i0] = {"tipo": "frase", "em": velha.get("em", 1), "texto": tela,
                      **({"fundo": velha["fundo"]} if velha.get("fundo") else {})}
    json.dump(c, open(cf, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # Legenda: a 1ª linha vira o gancho da variante (também evita a trava de post duplicado).
    leg_src = os.path.join(src, "legenda.md")
    leg = open(leg_src, encoding="utf-8").read() if os.path.exists(leg_src) else ""
    linha = op.get("--legenda", "").strip() or fala.split(".")[0].strip().rstrip("?!") + ("?" if fala.split(".")[0].strip().endswith("?") else ".")
    if "```" in leg:
        partes = leg.split("```")
        corpo = partes[1].strip("\n").split("\n")
        corpo[0] = linha
        partes[1] = "\n" + "\n".join(corpo) + "\n"
        leg = "```".join(partes)
    else:
        corpo = leg.strip("\n").split("\n") if leg.strip() else [""]
        corpo[0] = linha
        leg = "\n".join(corpo) + "\n"
    open(os.path.join(dst, "legenda.md"), "w", encoding="utf-8").write(leg)

    # Tempo: a fala nova precisa caber antes da 2ª fala (~2,8 palavras por segundo no Antonio).
    if len(r["falas"]) > 1:
        cabe = r["falas"][1]["t"] - r["falas"][0]["t"]
        precisa = len(fala.split()) / 2.8
        if precisa > cabe:
            print(f"ATENÇÃO: a fala nova leva ~{precisa:.1f}s e só cabem {cabe:.1f}s antes da próxima. Encurte o gancho.")
    for rot, t in (("A", antigo), (var, fala)):
        print(f"{rot}: [{nome_tipo(classificar(t))}] hookscore {hookscore(t) or '?'} · {t}")
    if classificar(antigo) == classificar(fala):
        print("Dica: as duas variantes são do mesmo tipo de gancho. O teste ensina mais com tipos diferentes.")
    rel = os.path.relpath(dst, ig.ROOT).replace("\\", "/")
    print(f"\nVariante criada em {rel}. Próximo passo:\n  node scripts/video/reel-cenas.mjs {rel}\n"
          f"  python scripts/ig.py {'--cliente ' + ig.CTX['slug'] + ' ' if ig.CTX.get('slug') else ''}teste-agendar "
          f"{os.path.basename(src)} {os.path.basename(dst)} --data AAAA-MM-DD --hora 18:00")


# ---------- 2. agendar o par ----------

def cmd_agendar(a):
    if len(a) < 2:
        sys.exit("Uso: ig.py teste-agendar <pasta-A> <pasta-B> [<pasta-C>] --data AAAA-MM-DD --hora HH:MM [--graduacao MANUAL|SS_PERFORMANCE]")
    pos, op, i = [], {}, 0
    while i < len(a):
        if a[i].startswith("--"):
            op[a[i]] = a[i + 1] if i + 1 < len(a) else ""; i += 2
        else:
            pos.append(a[i]); i += 1
    ids = [os.path.basename(x.rstrip("/\\")) for x in pos]
    data, hora = op.get("--data", ""), op.get("--hora", "18:00")
    grad = op.get("--graduacao", "MANUAL").upper()
    if grad not in ("MANUAL", "SS_PERFORMANCE"):
        sys.exit("--graduacao: MANUAL (você escolhe a vencedora) ou SS_PERFORMANCE (o Instagram leva ao perfil sozinho).")
    if not data:
        sys.exit("Informe --data.")
    cal = ig.cal_load()
    for pid in ids:
        if not any(e["id"] == pid for e in cal):
            pasta = os.path.relpath(pasta_post(pid) or pid, ig._root())
            ig.cmd_preparar([pasta, "--data", data, "--hora", hora])
            cal = ig.cal_load()
    grupo = f"t-{data}-{ids[0].split('-', 1)[-1][:30]}"
    legendas = set()
    for i, pid in enumerate(ids):
        e = ig.find(cal, pid)
        if e["tipo"] != "reel":
            sys.exit(f"{pid} não é Reel: o Instagram só faz teste com Reel.")
        g = gancho_do_post(pid, e)
        r = roteiro(pid) or {}
        e.update(data=data, hora=hora, status="pendente", trial=grad,
                 teste={"grupo": grupo, "variante": "ABCDE"[i], "gancho": g, "tipo_gancho": classificar(g),
                        "duracao_s": r.get("fim")})
        e.setdefault("historico", []).append({"quando": datetime.now(ig.TZ).strftime("%Y-%m-%d %H:%M"), "quem": "agência",
                                              "acao": "teste", "texto": f"Reel de teste {'ABCDE'[i]} do grupo {grupo}"})
        legendas.add(" ".join(ig.legenda(e).split())[:120])
    if len(legendas) < len(ids):
        sys.exit("As variantes têm a mesma legenda: a trava de duplicado bloquearia a segunda. Troque a 1ª linha.")
    ig.cal_save(sorted(cal, key=lambda x: (x["data"] or "9999", x["hora"])))
    regs = ler("testes.json", [])
    regs = [x for x in regs if x["grupo"] != grupo] + [{"grupo": grupo, "criado": datetime.now(ig.TZ).strftime("%Y-%m-%d"),
                                                          "data": data, "hora": hora, "graduacao": grad, "variantes": ids, "status": "agendado"}]
    gravar("testes.json", regs)
    print(f"Grupo {grupo}: {', '.join(ids)} em {data} às {hora}, como Reels de teste ({grad}), pendentes.")
    print("Aprove cada variante no painel. 48 h depois: python scripts/ig.py testes")


# ---------- 3. medir ----------

def insights_reel(mid):
    base = ("reach", "views", "ig_reels_avg_watch_time", "ig_reels_video_view_total_time", "shares", "saved", "likes", "comments", "total_interactions")
    out = {}
    try:
        for x in ig.api("GET", f"{mid}/insights", {"metric": ",".join(base)}).get("data", []):
            out[x["name"]] = (x.get("values") or [{}])[0].get("value", x.get("total_value", {}).get("value", 0))
    except SystemExit:
        for m in base:  # alguma métrica recusada: pede uma a uma
            try:
                d = ig.api("GET", f"{mid}/insights", {"metric": m}).get("data", [])
                if d:
                    out[m] = (d[0].get("values") or [{}])[0].get("value", d[0].get("total_value", {}).get("value", 0))
            except SystemExit:
                pass
    for extra in ("reels_skip_rate",):  # métrica nova; nem toda versão da API devolve
        try:
            d = ig.api("GET", f"{mid}/insights", {"metric": extra}).get("data", [])
            if d:
                out[extra] = (d[0].get("values") or [{}])[0].get("value", d[0].get("total_value", {}).get("value"))
        except SystemExit:
            pass
    return out


def indicadores(ins, dur):
    alc = ins.get("reach", 0) or 0
    ret = (ins.get("ig_reels_avg_watch_time", 0) or 0) / 1000
    return {
        "alcance": alc, "views": ins.get("views", 0),
        "retencao_s": round(ret, 1), "retencao": round(ret / dur, 3) if dur else None,
        "envios": round((ins.get("shares", 0) or 0) / alc, 4) if alc else 0,
        "interacoes": round(((ins.get("likes", 0) or 0) + (ins.get("saved", 0) or 0) * 2 + (ins.get("comments", 0) or 0) * 2) / alc, 4) if alc else 0,
        "pulos": ins.get("reels_skip_rate"), "bruto": ins,
    }


def pontuar(vs):
    """Nota 0–100 relativa dentro do grupo: cada indicador dividido pelo melhor do grupo, com os PESOS."""
    for k in PESOS:
        chave = "retencao_s" if k == "retencao" else k
        top = max((v[chave] or 0) for v in vs) or 1
        for v in vs:
            v.setdefault("_n", {})[k] = (v[chave] or 0) / top
    for v in vs:
        v["nota"] = round(100 * sum(PESOS[k] * v["_n"][k] for k in PESOS), 1)
        del v["_n"]
    return sorted(vs, key=lambda v: -v["nota"])


def cmd_testes(a):
    cal = {e["id"]: e for e in ig.cal_load()}
    regs = ler("testes.json", [])
    if not regs:
        print("Nenhum teste de gancho registrado. Comece com: ig.py teste-criar <pasta> B --fala ... --tela ...")
    agora = datetime.now(ig.TZ)
    mudou = False
    for t in regs:
        es = [cal.get(pid) for pid in t["variantes"]]
        if t["status"] == "concluido":
            print(f"✓ {t['grupo']}: vencedora {t['vencedora']} ({t['confianca']}).")
            continue
        if not all(e and e.get("status") == "publicado" and e.get("media_id") for e in es):
            print(f"… {t['grupo']}: aguardando publicação ({', '.join((e or {}).get('status', '?') for e in es)}).")
            continue
        quando = min(datetime.strptime(e["publicado_em"], "%Y-%m-%d %H:%M").replace(tzinfo=ig.TZ) for e in es)
        horas = (agora - quando).total_seconds() / 3600
        vs = []
        for e in es:
            ind = indicadores(insights_reel(e["media_id"]), (e.get("teste") or {}).get("duracao_s"))
            vs.append({"id": e["id"], "variante": e["teste"]["variante"], "gancho": e["teste"]["gancho"],
                       "tipo": e["teste"]["tipo_gancho"], "link": e.get("link", ""), **ind})
        vs = pontuar(vs)
        print(f"\n{t['grupo']} · {horas:.0f} h no ar")
        print(f"{'var':<4}{'nota':>6}{'alcance':>9}{'ret(s)':>8}{'envios%':>9}{'inter%':>8}  tipo · gancho")
        for v in vs:
            print(f"{v['variante']:<4}{v['nota']:>6}{v['alcance']:>9}{v['retencao_s']:>8}{v['envios'] * 100:>8.1f}%{v['interacoes'] * 100:>7.1f}%  "
                  f"{nome_tipo(v['tipo'])} · {v['gancho'][:60]}")
        if horas < HORAS_MIN:
            print(f"   Parcial: espere {HORAS_MIN - horas:.0f} h para fechar.")
            continue
        a1, a2 = vs[0], vs[1]
        dif = (a1["nota"] - a2["nota"]) / (a2["nota"] or 1)
        pouco = min(v["alcance"] for v in vs) < ALCANCE_MIN
        conf = "empate" if dif < 0.08 else "tendência" if pouco or dif < 0.2 else "forte"
        t.update(status="concluido", medido_em=agora.strftime("%Y-%m-%d %H:%M"), vencedora=a1["id"], confianca=conf,
                 resultado=[{k: v[k] for k in v if k != "bruto"} | {"bruto": v["bruto"]} for v in vs])
        mudou = True
        if conf == "empate":
            print("   Empate: nenhum gancho se destacou. Os dois podem ir ao perfil; o placar registra empate.")
        else:
            print(f"   Vencedora: {a1['variante']} ({conf}).")
            if t.get("graduacao", "MANUAL") == "MANUAL":
                print(f"   Para levar ao perfil: no app, abra o Reel {a1['variante']} ({a1['link'] or 'link no calendário'}) → "
                      "'Compartilhar com seguidores'. As outras variantes ficam só como teste.")
    if mudou:
        gravar("testes.json", regs)
    atualizar_placar()
    if "--placar" in a or mudou:
        imprimir_placar()


# ---------- 4. aprender com todos os Reels ----------

def cmd_aprender(a):
    """Pontua os Reels da conta (lidos da API, não só do calendário) contra a mediana e grava em perfil.json.
    Gancho: 1ª fala do roteiro quando o Reel saiu do calendário; senão, a 1ª linha da legenda."""
    n = int(dict(zip(a[::2], a[1::2])).get("--n", 30))
    por_mid = {e["media_id"]: e for e in ig.cal_load() if e.get("media_id")}
    media = ig.api("GET", f"{ig.user_id()}/media", {"fields": "id,caption,media_product_type,timestamp",
                                                    "limit": str(min(n * 2, 50))}).get("data", [])
    reels = [m for m in media if m.get("media_product_type") == "REELS"][:n]
    agora = datetime.now(ig.TZ)
    linhas = []
    for m in reels:
        pub = datetime.strptime(m["timestamp"], "%Y-%m-%dT%H:%M:%S%z").astimezone(ig.TZ)
        if agora - pub < timedelta(hours=HORAS_MIN):
            continue
        e = por_mid.get(m["id"])
        r = (roteiro(e["id"]) if e else None) or {}
        g = gancho_do_post(e["id"], e) if e else ((m.get("caption") or "").strip().split("\n") or [""])[0][:160]
        ind = indicadores(insights_reel(m["id"]), r.get("fim"))
        linhas.append({"id": e["id"] if e else m["id"], "publicado_em": pub.strftime("%Y-%m-%d %H:%M"), "gancho": g,
                       "tipo": classificar(g), "teste": bool(e and e.get("teste")),
                       **{k: v for k, v in ind.items() if k != "bruto"}})
    if not linhas:
        print("Nenhum Reel publicado há mais de 48 h com media_id no calendário.")
        return
    alcs = sorted(x["alcance"] for x in linhas)
    rets = sorted(x["retencao_s"] for x in linhas)
    med_a, med_r = alcs[len(alcs) // 2] or 1, rets[len(rets) // 2] or 1
    for x in linhas:
        x["x_alcance"] = round(x["alcance"] / med_a, 2)
        x["x_retencao"] = round(x["retencao_s"] / med_r, 2)
    gravar("perfil.json", {"atualizado": agora.strftime("%Y-%m-%d %H:%M"), "mediana_alcance": med_a,
                           "mediana_retencao_s": med_r, "reels": linhas})
    print(f"{len(linhas)} Reels pontuados. Mediana: alcance {med_a}, retenção {med_r}s.")
    for x in sorted(linhas, key=lambda x: -(x["x_alcance"] + x["x_retencao"]))[:8]:
        print(f"  {x['x_alcance']:>4}x alc · {x['x_retencao']:>4}x ret · {nome_tipo(x['tipo'])} · {x['gancho'][:60]}")
    atualizar_placar()
    imprimir_placar()


# ---------- placar ----------

def atualizar_placar():
    regs = ler("testes.json", [])
    perfil = ler("perfil.json", {}).get("reels", [])
    p = {}
    def slot(t):
        return p.setdefault(t, {"tipo": t, "nome": nome_tipo(t), "testes": 0, "vitorias": 0, "derrotas": 0, "empates": 0,
                                "reels": 0, "x_alcance": [], "x_retencao": [], "ganchos_vencedores": []})
    for t in regs:
        if t.get("status") != "concluido":
            continue
        res = t["resultado"]
        for i, v in enumerate(res):
            s = slot(v["tipo"]); s["testes"] += 1
            if t["confianca"] == "empate":
                s["empates"] += 1
            elif i == 0:
                s["vitorias"] += 1
                s["ganchos_vencedores"].append({"gancho": v["gancho"], "grupo": t["grupo"], "confianca": t["confianca"]})
            else:
                s["derrotas"] += 1
    for r in perfil:
        s = slot(r["tipo"]); s["reels"] += 1
        s["x_alcance"].append(r["x_alcance"]); s["x_retencao"].append(r["x_retencao"])
    out = []
    for s in p.values():
        xa = sum(s["x_alcance"]) / len(s["x_alcance"]) if s["x_alcance"] else None
        xr = sum(s["x_retencao"]) / len(s["x_retencao"]) if s["x_retencao"] else None
        # Força: vitória em teste vale mais que média de perfil (teste é comparação limpa, mesmo dia e público).
        forca = (s["vitorias"] - s["derrotas"]) * 1.0 + ((xa or 1) - 1) * 0.6 + ((xr or 1) - 1) * 0.6
        out.append({**{k: v for k, v in s.items() if k not in ("x_alcance", "x_retencao")},
                    "x_alcance": round(xa, 2) if xa else None, "x_retencao": round(xr, 2) if xr else None, "forca": round(forca, 2)})
    out.sort(key=lambda s: -s["forca"])
    gravar("placar-ganchos.json", {"atualizado": datetime.now(ig.TZ).strftime("%Y-%m-%d %H:%M"), "tipos": out})
    escrever_resumo(out, regs)
    return out


def escrever_resumo(placar, regs):
    conta = "@" + ig.CTX["slug"] if ig.CTX.get("slug") else "@projectatech"
    L = [f"# Ganchos que funcionam · {conta}", "",
         f"Gerado por `ig.py testes` / `ig.py aprender` em {datetime.now(ig.TZ).strftime('%d/%m/%Y %H:%M')}. Não edite à mão.",
         "Leia antes de escrever qualquer gancho: prefira os tipos do topo e teste sempre um tipo de baixo ou novo.", ""]
    if not placar:
        L += ["Ainda sem dados. Rode o primeiro teste A/B (skill ig-reel, seção Testes de gancho)."]
    else:
        L += ["| Tipo | Testes (V/D/E) | Alcance x mediana | Retenção x mediana | Força |", "|---|---|---|---|---|"]
        for s in placar:
            L.append(f"| {s['nome']} | {s['testes']} ({s['vitorias']}/{s['derrotas']}/{s['empates']}) | "
                     f"{s['x_alcance'] or '-'} | {s['x_retencao'] or '-'} | {s['forca']} |")
        venc = [(s["nome"], g) for s in placar for g in s["ganchos_vencedores"]]
        if venc:
            L += ["", "## Ganchos vencedores (use como molde, não copie)"]
            L += [f"- [{n}] {g['gancho']} ({g['confianca']})" for n, g in venc[-15:]]
        pend = [t["grupo"] for t in regs if t.get("status") != "concluido"]
        if pend:
            L += ["", "## Testes em andamento", *[f"- {g}" for g in pend]]
    open(os.path.join(pasta_aprend(), "ganchos-que-funcionam.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")


def imprimir_placar():
    pl = ler("placar-ganchos.json", {}).get("tipos", [])
    if not pl:
        return
    print("\nPlacar de ganchos (força = vitórias em teste + desempenho no perfil):")
    for s in pl:
        print(f"  {s['forca']:>5}  {s['nome']:<34} testes {s['testes']} ({s['vitorias']}V/{s['derrotas']}D/{s['empates']}E)"
              f" · reels {s['reels']} · alcance {s['x_alcance'] or '-'}x · retenção {s['x_retencao'] or '-'}x")
    print(f"Resumo para as skills: {os.path.relpath(os.path.join(pasta_aprend(), 'ganchos-que-funcionam.md'), ig.ROOT)}")
