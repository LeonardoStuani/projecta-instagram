#!/usr/bin/env python3
"""
ig.py — linha de comando do Instagram da Projecta Tech (API oficial da Meta).

Comandos (para um cliente da agência, comece com --cliente <slug>, ex.: ig.py --cliente eixosul plano):
  python3 scripts/ig.py conta                      mostra a conta ligada ao token
  python3 scripts/ig.py preparar <pasta> [--data AAAA-MM-DD --hora HH:MM --pilar dica]
                                                   converte os slides PNG em JPEG, põe o post no calendário (pendente)
                                                   e mostra o checklist antes de aprovar
  python3 scripts/ig.py plano                      lista o calendário
  python3 scripts/ig.py aprovar <id>               marca um post como aprovado (a automação publica na data)
  python3 scripts/ig.py publicar <id> [--sim]      publica agora (pede confirmação, exceto com --sim)
  python3 scripts/ig.py agendados                  publica os aprovados cuja data/hora já passou (usado pelo GitHub Actions)
  python3 scripts/ig.py stories-agendar [stories-AAAA-MM-DD]   põe os dias de Stories no calendário (aprovados):
                                                   publica sozinho vídeo e telas; enquete/caixinha/link/menção ficam p/ o celular
  python3 scripts/ig.py comentarios [--n 5]      comentários recentes nos últimos N posts
  python3 scripts/ig.py responder <comment_id> "texto"   responde um comentário (sempre pede confirmação)
  python3 scripts/ig.py desempenho [--n 15]         validação semanal: alcance, envios/alcance, retenção por post
  python3 scripts/ig.py teste-criar <pasta> B --fala "..." --tela "..."   variante do Reel trocando só o gancho
  python3 scripts/ig.py teste-agendar <pasta-A> <pasta-B> --data AAAA-MM-DD --hora HH:MM   A e B como Reels de teste
  python3 scripts/ig.py testes [--placar]         mede os testes (48 h), escolhe a vencedora, atualiza o placar de ganchos
  python3 scripts/ig.py aprender [--n 30]         pontua todos os Reels publicados e soma ao placar de ganchos
  python3 scripts/ig.py renovar-token              não é necessário: o token de usuário do sistema não expira

Variáveis de ambiente (arquivo .env na raiz ou secrets do GitHub):
  IG_ACCESS_TOKEN   token de usuário do sistema (Login unificado da Meta, começa com EAA, não expira)
  IG_USER_ID        ID da conta profissional do Instagram (@projectatech: 17841478285323581)
  IG_MEDIA_BASE_URL URL pública da pasta media/, ex.: https://raw.githubusercontent.com/USUARIO/REPO/main/media
  IG_API_HOST       opcional (padrão https://graph.facebook.com)
  IG_API_VERSION    opcional (padrão v23.0)

Só usa a biblioteca padrão do Python, exceto `preparar`, que usa Pillow (pip install pillow).
"""
import contextlib, json, os, re, sys, time, uuid, urllib.request, urllib.parse, urllib.error
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAL = os.path.join(ROOT, "calendario.json")
MEDIA = os.path.join(ROOT, "media")
TZ = timezone(timedelta(hours=-3))  # America/Sao_Paulo (sem horário de verão)
CONTA = "projectatech"

# Contexto do cliente atual. Vazio = @projectatech (raiz do repositório e .env), exatamente como antes.
# Para um cliente da agência: {"root": clientes/<slug>, "IG_ACCESS_TOKEN": ..., "IG_USER_ID": ..., ...}.
CTX = {}


@contextlib.contextmanager
def usar(ctx):
    """Troca o contexto (pasta + credenciais) durante um bloco e restaura depois."""
    global CTX
    antigo, CTX = CTX, dict(ctx or {})
    try:
        yield
    finally:
        CTX = antigo


def _root():
    return CTX.get("root") or ROOT


def _cal():
    return os.path.join(_root(), "calendario.json")


def _media():
    return os.path.join(_root(), "media")


def load_env():
    p = os.path.join(ROOT, ".env")
    if os.path.exists(p):
        for line in open(p, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


def env(k, default=None, required=True):
    v = CTX.get(k) if k in CTX else os.environ.get(k, default)
    v = v or default
    if required and not v:
        sys.exit(f"Falta a variável {k}. Veja o LEIA-ME (seção Token).")
    return v


def ver():
    return CTX.get("IG_API_VERSION") or os.environ.get("IG_API_VERSION", "v23.0")


def host():
    """Token do Login do Instagram (começa com IG) usa graph.instagram.com; o do Login unificado (EAA), graph.facebook.com."""
    h = CTX.get("IG_API_HOST") or os.environ.get("IG_API_HOST")
    if not h:
        tok = env("IG_ACCESS_TOKEN", required=False) or ""
        h = "https://graph.instagram.com" if tok.startswith("IG") else "https://graph.facebook.com"
    return h.rstrip("/")


def api(method, path, params=None, headers=None, data=None):
    params = dict(params or {})
    url = f"{host()}/{ver()}/{path.lstrip('/')}"
    hdrs = {"Authorization": f"Bearer {env('IG_ACCESS_TOKEN')}"}
    hdrs.update(headers or {})
    body = None
    if method == "GET":
        if params:
            url += "?" + urllib.parse.urlencode(params)
    elif data is not None:
        body = data
    else:
        body = urllib.parse.urlencode(params).encode()
        hdrs["Content-Type"] = "application/x-www-form-urlencoded"
    req = urllib.request.Request(url, data=body, method=method, headers=hdrs)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors="replace")
        raise SystemExit(f"Erro da API ({e.code}) em {path}: {msg}")


def user_id():
    return env("IG_USER_ID")


def conta():
    """Dados da conta ligada ao IG_USER_ID. Serve como teste do token."""
    return api("GET", user_id(), {"fields": "username,name,media_count,followers_count"})


# ---------------- calendário ----------------
def cal_load():
    return json.load(open(_cal(), encoding="utf-8")) if os.path.exists(_cal()) else []


def cal_save(c):
    json.dump(c, open(_cal(), "w", encoding="utf-8"), ensure_ascii=False, indent=2)


def find(c, pid):
    for e in c:
        if e["id"] == pid:
            return e
    sys.exit(f"Post '{pid}' não está no calendário. Rode: ig.py plano")


def legenda(e):
    if not e.get("legenda"):  # Story não tem legenda
        return ""
    return open(os.path.join(_root(), e["legenda"]), encoding="utf-8").read().strip()


# ---------------- publicação ----------------
def wait_ready(cid, tries=40):
    for _ in range(tries):
        s = api("GET", cid, {"fields": "status_code,status"})
        code = s.get("status_code")
        if code == "FINISHED":
            return
        if code in ("ERROR", "EXPIRED"):
            raise SystemExit(f"Container {cid} falhou: {s}")
        time.sleep(6)
    raise SystemExit(f"Container {cid} não ficou pronto a tempo.")


def media_url(rel):
    base = env("IG_MEDIA_BASE_URL").rstrip("/")
    return f"{base}/{urllib.parse.quote(rel)}"


def _limpo(s):
    return re.sub(r"\s+", " ", re.sub(r"[*_#]", "", str(s or ""))).strip()


def alt_de(e, i, n):
    """Texto alternativo da imagem i (acessibilidade e busca do Instagram, que lê o alt_text).
    Ordem: e["alt"][i] no calendário → texto do slide i em posts/<id>/slides.json → 1ª linha da legenda."""
    alts = e.get("alt")
    if isinstance(alts, list) and i < len(alts) and alts[i]:
        return _limpo(alts[i])[:900]
    sj = os.path.join(_root(), "posts", e["id"], "slides.json")
    if os.path.exists(sj):
        try:
            sl = json.load(open(sj, encoding="utf-8")).get("slides", [])
        except (OSError, ValueError):
            sl = []
        if i < len(sl):
            s = sl[i]
            itens = [x if isinstance(x, str) else " ".join(str(v) for v in x.values()) for x in (s.get("lista") or s.get("itens") or [])]
            nums = [f"{x.get('n', '')} {x.get('r', '')}" for x in (s.get("numeros") or []) if isinstance(x, dict)]
            partes = [s.get(k) for k in ("kick", "palavra", "titulo", "gancho", "texto")] + itens + nums + [s.get("nota")]
            txt = ". ".join(_limpo(p).rstrip(".:") for p in partes if _limpo(p))
            if txt:
                return (f"Slide {i + 1} de {n}: " if n > 1 else "") + txt[:850]
    try:
        return _limpo(legenda(e).split("\n")[0])[:300]
    except OSError:
        return ""


def location_id():
    """ID de uma Página do Facebook com endereço (location_id da API). Cliente: "location_id" no cliente.json;
    @projectatech: IG_LOCATION_ID no .env. Sem isso, a localização continua sendo posta pelo app."""
    cj = os.path.join(_root(), "cliente.json")
    if CTX.get("slug") and os.path.exists(cj):
        return str(json.load(open(cj, encoding="utf-8")).get("location_id") or "")
    return env("IG_LOCATION_ID", required=False) or ""


def criar(uid, par):
    """Cria o container. Se a Meta recusar alt_text ou location_id, tenta de novo sem eles: nunca trava a publicação."""
    try:
        return api("POST", f"{uid}/media", par)["id"]
    except SystemExit as err:
        extra = [k for k in ("alt_text", "location_id") if k in par]
        if not extra:
            raise
        print(f"Aviso: a Meta recusou {', '.join(extra)}; publicando sem. ({str(err)[:200]})")
        return api("POST", f"{uid}/media", {k: v for k, v in par.items() if k not in extra})["id"]


def publish_entry(e):
    uid = user_id()
    cap = legenda(e)
    files = e["arquivos"]
    loc = location_id()
    local = {"location_id": loc} if loc else {}
    if e["tipo"] == "story":  # um Story por quadro, na ordem; o link fica o do último
        mid = None
        for f in files[:10]:
            fonte = {"video_url": media_url(f)} if f.lower().endswith((".mp4", ".mov")) else {"image_url": media_url(f)}
            cid = api("POST", f"{uid}/media", {"media_type": "STORIES", **fonte})["id"]
            wait_ready(cid)
            mid = api("POST", f"{uid}/media_publish", {"creation_id": cid})["id"]
        e.update(status="publicado", media_id=mid, link="",
                 publicado_em=datetime.now(TZ).strftime("%Y-%m-%d %H:%M"))
        return ""
    if e["tipo"] == "reel":
        par = {"media_type": "REELS", "upload_type": "resumable", "caption": cap, "share_to_feed": "true", **local}
        if e.get("trial"):  # Reel de teste (A/B de gancho): vai primeiro só para quem não segue. Sem fallback:
            # se a Meta recusar, falha em vez de publicar para os seguidores (o que estragaria o teste).
            par["trial_params"] = json.dumps({"graduation_strategy": e["trial"] if e["trial"] in ("MANUAL", "SS_PERFORMANCE") else "MANUAL"})
        if e.get("colaboradores"):  # Collab: a conta convidada aceita pelo app e o Reel aparece nos dois perfis
            par["collaborators"] = json.dumps([u.lstrip("@") for u in e["colaboradores"]][:3])
        if e.get("capa_s"):  # segundo do vídeo usado como capa (quando o quadro 0 é escuro ou vazio)
            par["thumb_offset"] = str(int(float(e["capa_s"]) * 1000))
        cid = criar(uid, par)
        path = os.path.join(_media(), files[0])
        blob = open(path, "rb").read()
        req = urllib.request.Request(
            f"https://rupload.facebook.com/ig-api-upload/{ver()}/{cid}", data=blob, method="POST",
            headers={"Authorization": f"OAuth {env('IG_ACCESS_TOKEN')}", "offset": "0",
                     "file_size": str(len(blob))})
        try:
            urllib.request.urlopen(req, timeout=600).read()
        except urllib.error.HTTPError as err:
            # Upload direto recusado (ex.: ProcessingFailedError): a Meta baixa o vídeo pela URL pública do GitHub.
            erro_upload = err.read().decode(errors="replace")
            par2 = {k: v for k, v in par.items() if k != "upload_type"}
            par2["video_url"] = media_url(files[0])
            try:
                cid = api("POST", f"{uid}/media", par2)["id"]
            except SystemExit as e2:
                raise SystemExit(f"Falha no upload do vídeo: {erro_upload} | e pela URL: {e2}")
        wait_ready(cid)
    elif len(files) == 1:
        cid = criar(uid, {"image_url": media_url(files[0]), "caption": cap, "alt_text": alt_de(e, 0, 1), **local})
        wait_ready(cid)
    else:
        kids = []
        imgs = files[:10]
        for i, f in enumerate(imgs):
            if f.lower().endswith((".mp4", ".mov")):  # carrossel animado: o item de vídeo vai como VIDEO + video_url
                par = {"media_type": "VIDEO", "video_url": media_url(f), "is_carousel_item": "true"}
            else:
                par = {"image_url": media_url(f), "is_carousel_item": "true", "alt_text": alt_de(e, i, len(imgs))}
            k = criar(uid, par)
            wait_ready(k)
            kids.append(k)
        cid = criar(uid, {"media_type": "CAROUSEL", "children": ",".join(kids), "caption": cap, **local})
        wait_ready(cid)
    mid = api("POST", f"{uid}/media_publish", {"creation_id": cid})["id"]
    link = api("GET", mid, {"fields": "permalink"}).get("permalink", "")
    e.update(status="publicado", media_id=mid, link=link,
             publicado_em=datetime.now(TZ).strftime("%Y-%m-%d %H:%M"))
    return link


def confirm(msg):
    return input(f"{msg} [s/N] ").strip().lower() in ("s", "sim", "y", "yes")


# ---------------- comandos ----------------
def cmd_conta(a):
    c = conta()
    print(json.dumps(c, ensure_ascii=False, indent=2))
    if c.get("username") == CONTA:
        print(f"Conexão OK: @{CONTA}.")
    else:
        sys.exit(f"Atenção: o token responde pela conta @{c.get('username')}, não @{CONTA}.")


# Checklist antes de aprovar (instagram/referencias/benchmark-leventech.md).
# Cada item: (texto, função(legenda) -> True/False, ou None quando precisa olhar a arte).
RODAPE = "projectatech.com.br · WhatsApp · Lages-SC"


def _antes_do_cta(leg):
    low = leg.lower()
    for marca in ("peça sua análise gratuita", "\ncomenta ", "\nmanda "):
        if marca in low:
            return low.split(marca)[0]
    return low


# CTA (voice.md, 11/12/2026): "Comenta PALAVRA" é o padrão; "Manda PALAVRA no WhatsApp" e "link na bio" também valem.
_CTA_RX = r"(?i:\bcomenta)\s+[A-ZÇÃÁÉÍÓÚÂÊÔ]{3,}\b|(?i:\b(manda|chama)\b[^\n]*\bwhatsapp\b)|(?i:link na bio)"


CHECKLIST = [
    ("Capa com pessoa ou palavra-conceito grande", None),
    (f"Rodapé padrão em todos os slides ({RODAPE})", None),
    ("Gancho com até 9 palavras no 1º slide", None),
    ("Legenda: pergunta → sinal → custo → verificação → solução → prova → pergunta",
     lambda t: len(t) >= 700 and t.strip().split("\n")[0].rstrip().endswith("?") and "?" in _antes_do_cta(t)[-400:]),
    ("CTA no fim (Comenta PALAVRA, Manda PALAVRA no WhatsApp ou link na bio)", lambda t: bool(re.search(_CTA_RX, t))),
    ("Localização Lages-SC (no app ou no agendamento) + até 5 hashtags",
     lambda t: 0 < len([w for w in t.split() if w.startswith("#")]) <= 5),
    ("Nada inventado: nenhum [colchete] sobrando", lambda t: "[" not in t),
]


def checklist(leg):
    out = []
    for item, f in CHECKLIST:
        out.append((item, None if f is None else bool(f(leg))))
    return out


def imprimir_checklist(leg):
    print("\nChecklist antes de aprovar (benchmark):")
    for item, ok in checklist(leg):
        print(f"  [{'ok' if ok else 'olhe' if ok is None else 'X '}] {item}")
    print("  'olhe' = confira na arte. 'X' = corrija antes de aprovar.\n")


def story_1080(im):
    """Quadro de Story 1080x1920: a foto inteira (sem corte) sobre ela mesma ampliada, bem desfocada e escurecida."""
    from PIL import Image, ImageEnhance, ImageFilter
    W, H = 1080, 1920
    im = im.convert("RGB")
    if im.size == (W, H):
        return im
    cobre = max(W / im.width, H / im.height)
    fundo = im.resize((round(im.width * cobre / 8) + 1, round(im.height * cobre / 8) + 1), Image.BILINEAR)
    fundo = fundo.filter(ImageFilter.GaussianBlur(6)).resize((round(im.width * cobre), round(im.height * cobre)), Image.BICUBIC)
    l, t = (fundo.width - W) // 2, (fundo.height - H) // 2
    fundo = ImageEnhance.Brightness(fundo.crop((l, t, l + W, t + H)).filter(ImageFilter.GaussianBlur(30))).enhance(0.55)
    esc = min(W / im.width, H / im.height)
    fr = im.resize((round(im.width * esc), round(im.height * esc)), Image.LANCZOS)
    fundo.paste(fr, ((W - fr.width) // 2, (H - fr.height) // 2))
    return fundo


FOTO_EXT = (".png", ".jpg", ".jpeg", ".webp")


def _foto_rgb(caminho):
    """Abre a foto já girada pela orientação da câmera (EXIF), em RGB."""
    from PIL import Image, ImageOps
    return ImageOps.exif_transpose(Image.open(caminho)).convert("RGB")


def feed_foto(im, larg_max=1440):
    """Foto no feed: corta só o necessário para caber entre 4:5 (retrato) e 1,91:1 (paisagem), o que a API
    do Instagram aceita, e reduz para no máx. 1440 px de largura (foto de drone chega com 5000+ px)."""
    from PIL import Image
    w, h = im.size
    r = w / h
    if r < 0.8:      # alta demais: corta em cima e embaixo
        nh = round(w / 0.8); t = (h - nh) // 2; im = im.crop((0, t, w, t + nh))
    elif r > 1.91:   # larga demais: corta dos lados
        nw = round(h * 1.91); l = (w - nw) // 2; im = im.crop((l, 0, l + nw, h))
    if im.width > larg_max:
        im = im.resize((larg_max, round(im.height * larg_max / im.width)), Image.LANCZOS)
    return im


def sincronizar_clientes_agora():
    """Cliente, no PC: manda o que o preparar mudou para o GitHub na hora (autosync-clientes.bat, em segundo plano).
    A VPS puxa a cada 2 min e atualiza o portal. Sem isso, esperava até 10 min pela tarefa agendada.
    Na VPS (Linux) não faz nada: lá o ciclo.sh já sincroniza."""
    if os.environ.get("PAINEL_SYNC_GITHUB") == "0":
        return False
    if os.name != "nt" or not CTX.get("slug"):
        return False
    import subprocess
    bat = os.path.join(ROOT, "scripts", "autosync-clientes.bat")
    if not (os.path.exists(bat) and os.path.isdir(os.path.join(ROOT, "clientes", ".git"))):
        return False
    # sem janela + grupo próprio + fora do job de quem chamou (senão o terminal do Claude mata o envio ao terminar)
    for flags in (0x08000000 | 0x00000200 | 0x01000000, 0x08000000 | 0x00000200):
        try:
            subprocess.Popen(["cmd", "/c", bat], cwd=ROOT, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                             stderr=subprocess.DEVNULL, creationflags=flags)
            break
        except OSError:  # o job não deixa sair: tenta sem o 0x01000000
            continue
    else:
        return False
    print("Sincronizando com a VPS agora: aparece no portal em uns 2 a 3 minutos (log em autosync.log).")
    return True


def cmd_preparar(a):
    from PIL import Image  # pip install pillow
    manter = "--manter" in a
    a = [x for x in a if x != "--manter"]
    pasta = a[0].rstrip("/")
    opts = dict(zip(a[1::2], a[2::2]))
    src = os.path.join(_root(), pasta) if not os.path.isabs(pasta) else pasta
    if not os.path.isabs(pasta) and pasta.replace("\\", "/").startswith("clientes/") or \
            not os.path.isdir(src) and os.path.isdir(os.path.join(ROOT, pasta)):  # aceita clientes/<slug>/posts/<pasta>
        src = os.path.join(ROOT, pasta)
    pid = os.path.basename(src)
    # --foto / --story-foto: fotos do cliente (ex.: clientes/<slug>/pedidos/<id>/DJI_0003.JPG, várias separadas
    # por vírgula) copiadas para a pasta do post como foto-01.jpg... / story-01.jpg... (a pasta é criada aqui,
    # para a produção automática não precisar de mkdir/cp).
    for chave, prefixo in (("--foto", "foto"), ("--story-foto", "story")):
        if opts.get(chave):
            os.makedirs(src, exist_ok=True)
            for n, f in enumerate(x.strip() for x in opts[chave].split(",") if x.strip()):
                orig = f if os.path.isabs(f) else os.path.join(ROOT, f)
                if not os.path.exists(orig):
                    sys.exit(f"Foto não encontrada: {f}")
                _foto_rgb(orig).save(os.path.join(src, f"{prefixo}-{n + 1:02d}.jpg"), quality=95)
    out = os.path.join(_media(), pid)
    os.makedirs(out, exist_ok=True)
    pngs = sorted(f for f in os.listdir(src) if f.startswith("slide-") and f.endswith(".png"))
    fotos = sorted(f for f in os.listdir(src) if f.startswith("foto-") and f.lower().endswith(FOTO_EXT))
    mp4 = sorted(f for f in os.listdir(src) if f.endswith(".mp4") and not f.startswith("slide-"))  # slide-NN.mp4 = carrossel animado
    stories = sorted(f for f in os.listdir(src) if f.startswith("story-") and f.lower().endswith(FOTO_EXT))
    arquivos = []
    if stories:  # Story: cada quadro vira 1080x1920 (foto inteira sobre fundo desfocado), sem legenda
        for f in stories:
            jpg = os.path.splitext(f)[0] + ".jpg"
            story_1080(_foto_rgb(os.path.join(src, f))).save(os.path.join(out, jpg), quality=95)
            arquivos.append(f"{pid}/{jpg}")
        tipo = "story"
    elif fotos and not pngs:  # foto do cliente no feed, sem arte por cima
        for f in fotos:
            jpg = os.path.splitext(f)[0] + ".jpg"
            feed_foto(_foto_rgb(os.path.join(src, f))).save(os.path.join(out, jpg), quality=92)
            arquivos.append(f"{pid}/{jpg}")
        tipo = "carrossel" if len(arquivos) > 1 else "imagem"
    elif mp4:
        import shutil
        shutil.copy(os.path.join(src, mp4[0]), os.path.join(out, mp4[0]))
        arquivos = [f"{pid}/{mp4[0]}"]
        tipo = "reel"
    else:
        import shutil
        for f in pngs:
            vid = f.replace(".png", ".mp4")  # carrossel animado (scripts/carrossel/animar.mjs): o vídeo entra no lugar do PNG
            if os.path.exists(os.path.join(src, vid)) and len(pngs) > 1:
                shutil.copy(os.path.join(src, vid), os.path.join(out, vid))
                arquivos.append(f"{pid}/{vid}")
                continue
            jpg = f.replace(".png", ".jpg")
            Image.open(os.path.join(src, f)).convert("RGB").save(os.path.join(out, jpg), quality=95)
            arquivos.append(f"{pid}/{jpg}")
        tipo = "carrossel" if len(arquivos) > 1 else "imagem"
    leg_src = os.path.join(src, "legenda.md")
    leg = open(leg_src, encoding="utf-8").read() if os.path.exists(leg_src) else ""
    if "```" in leg:
        leg = leg.split("```")[1].strip()
    leg_rel = f"media/{pid}/legenda.txt"
    open(os.path.join(_root(), leg_rel), "w", encoding="utf-8").write(leg)
    antigo = next((e for e in cal_load() if e["id"] == pid), None)
    if manter:  # ajuste de post que já está no calendário: troca só mídia e legenda, mantém data/status/histórico
        if not antigo:
            sys.exit(f"{pid} não está no calendário: rode o preparar sem --manter.")
        for f in os.listdir(out):  # some o slide que saiu do carrossel
            if f != "legenda.txt" and f"{pid}/{f}" not in arquivos and f.rsplit(".", 1)[0][:6] in ("slide-", "foto-0", "story-"):
                os.remove(os.path.join(out, f))
        c = cal_load()
        e = next(x for x in c if x["id"] == pid)
        e.update(tipo=tipo, arquivos=arquivos, legenda=leg_rel, versao=datetime.now(TZ).strftime("%Y%m%d%H%M%S"))
        cal_save(c)
        print(f"OK: {pid} ({tipo}, {len(arquivos)} arquivo(s)) atualizado; data, status e histórico mantidos.")
        imprimir_checklist(leg)
        sincronizar_clientes_agora()
        return
    c = [e for e in cal_load() if e["id"] != pid]
    novo = {"id": pid, "tipo": tipo, "arquivos": arquivos, "legenda": leg_rel,
            "data": opts.get("--data", ""), "hora": opts.get("--hora", "18:00"), "status": "pendente"}
    if opts.get("--pilar"):
        novo["pilar"] = opts["--pilar"]
    rot = os.path.join(src, "fonte", "roteiro.json")
    if tipo == "reel" and os.path.exists(rot):  # Reel narrado: registra a voz (@projectatech: só a do Muse)
        padrao = "pt-BR-AntonioNeural" if CTX.get("slug") else "falta a narração do Muse"
        novo["voz"] = json.load(open(rot, encoding="utf-8")).get("voz", padrao)
    c.append(novo)
    cal_save(sorted(c, key=lambda e: (e["data"] or "9999", e["hora"])))
    print(f"OK: {pid} ({tipo}, {len(arquivos)} arquivo(s)) entrou no calendário como pendente.")
    imprimir_checklist(leg)
    if not sincronizar_clientes_agora():
        if os.environ.get("PAINEL_SYNC_GITHUB") == "0":
            print("Modo local: alterações gravadas neste PC; sincronização com o GitHub está desligada.")
        else:
            print("Faça commit e push para as imagens ficarem públicas antes de aprovar.")


def cmd_plano(a):
    for e in cal_load():
        print(f"{e['data'] or 'sem data':10} {e['hora']:5}  {e['status']:10} {e['tipo']:9} {e['id']}"
              + (f"  {e.get('link','')}" if e.get("link") else ""))


# ---------- Regra de 09/12/2026: aprovado = agendado, sem passo manual ----------
# Aprovou (cliente no portal ou Leo no painel) → o post vira "aprovado" (= agendado) na mesma hora.
# Hora planejada ainda não chegou: fica nela. Já passou: vai para o próximo horário livre do mesmo dia
# (horários que o perfil já usa no calendário); sem horário livre no dia, vai para o mesmo horário do dia seguinte.
# A mesma regra existe em dashboard-projecta/src/lib/portal-regras.mjs (agendarAprovado): mexeu aqui, mexa lá.
MARGEM_AGENDAR_MIN = 10   # horário livre precisa estar pelo menos 10 min à frente (o agendador roda a cada 5 min)
STATUS_OCUPA = ("pendente", "aguardando_cliente", "ajuste", "aprovado_cliente", "aprovado", "publicado", "erro")


def _dt(d, h):
    return datetime.strptime(f"{d} {h}", "%Y-%m-%d %H:%M").replace(tzinfo=TZ)


def proximo_horario_livre(cal, e, agora):
    """(data, hora) para um post aprovado depois do horário planejado. Story só disputa horário com story."""
    story = e.get("tipo") == "story"
    hora0 = e.get("hora") or "18:00"
    slots = sorted({x.get("hora") for x in cal if x.get("hora") and (x.get("tipo") == "story") == story} | {hora0})

    def livre(d, h):
        return not any(x is not e and x.get("data") == d and x.get("hora") == h
                       and (x.get("tipo") == "story") == story and x.get("status") in STATUS_OCUPA for x in cal)

    limite = agora + timedelta(minutes=MARGEM_AGENDAR_MIN)
    dia = max(datetime.strptime(e["data"], "%Y-%m-%d").date() if e.get("data") else agora.date(), agora.date())
    for h in slots:  # 1) mesmo dia, próximo horário livre
        d = dia.isoformat()
        if _dt(d, h) >= limite and livre(d, h):
            return d, h
    for n in range(1, 31):  # 2) mesmo horário do dia seguinte (ocupado: próximo horário livre daquele dia)
        d = (dia + timedelta(days=n)).isoformat()
        for h in [hora0] + [s for s in slots if s > hora0] + [s for s in slots if s < hora0]:
            if livre(d, h):
                return d, h
    return (dia + timedelta(days=1)).isoformat(), hora0


def agendar_aprovado(cal, e, quem="cliente", agora=None):
    """Põe o post aprovado direto na fila de publicação (status aprovado) e registra o rastro em
    e["agendamento_auto"]: quando foi aprovado, quando foi agendado, horário original e o novo."""
    agora = agora or datetime.now(TZ)
    ag = agora.strftime("%Y-%m-%d %H:%M")
    aprovs = [h for h in e.get("historico", []) if h.get("acao") == "aprovou"]
    aprovado_em = aprovs[-1]["quando"] if aprovs and quem == "cliente" else ag
    d0, h0 = e.get("data") or "", e.get("hora") or "18:00"
    if d0 and _dt(d0, h0) > agora:
        d, h = d0, h0
    else:
        d, h = proximo_horario_livre(cal, e, agora)
    remanejado = (d, h) != (d0, h0)
    e.update(status="aprovado", data=d, hora=h)
    e.pop("erro", None)
    e["agendamento_auto"] = {"aprovado_em": aprovado_em, "aprovado_por": quem, "agendado_em": ag,
                             "horario_original": f"{d0} {h0}".strip(), "agendado_para": f"{d} {h}", "remanejado": remanejado}
    texto = f"Agendado automaticamente para {d} {h}."
    if remanejado:
        texto += (f" Remanejado de {d0} {h0}: a aprovação chegou depois do horário planejado." if d0
                  else " O post não tinha data: entrou no próximo horário livre.")
    e.setdefault("historico", []).append({"quando": ag, "quem": "agência", "acao": "agendou", "texto": texto})
    return e["agendamento_auto"]


def agendar_aprovados_pendentes(cal, agora=None):
    """Rede de segurança: nenhum post fica parado em aprovado_cliente (ex.: aprovação que chegou pelo portal online
    antes desta regra). Não toca em pendente nem aguardando_cliente. Devolve os ids agendados."""
    feitos = []
    for e in cal:
        if e.get("status") == "aprovado_cliente":
            agendar_aprovado(cal, e, "cliente", agora)
            feitos.append(e["id"])
    return feitos


# ---------- Regra de 12/12/2026: cliente não aprovou até o horário → próximo dia livre ----------
# O portal avisa o cliente 5 h antes (portal/index.html, prazoHtml). Se a hora chegar e o post ainda estiver
# esperando o cliente (aguardando_cliente) ou em ajuste, ele vai para o próximo dia SEM NADA do mesmo tipo
# (feed disputa com feed, story com story), no mesmo horário. O status não muda: continua esperando o cliente.
STATUS_SEM_APROVACAO = ("aguardando_cliente", "ajuste")


def proximo_dia_livre(cal, e, agora):
    story = e.get("tipo") == "story"
    base = max(datetime.strptime(e["data"], "%Y-%m-%d").date(), agora.date())
    for n in range(1, 61):
        d = (base + timedelta(days=n)).isoformat()
        if not any(x is not e and x.get("data") == d and (x.get("tipo") == "story") == story
                   and x.get("status") in STATUS_OCUPA for x in cal):
            return d
    return (base + timedelta(days=1)).isoformat()


def remanejar_sem_aprovacao(cal, agora=None):
    """Move os posts de cliente cujo horário passou sem aprovação. Devolve [(id, de, para)]."""
    agora = agora or datetime.now(TZ)
    feitos = []
    for e in cal:
        if e.get("status") not in STATUS_SEM_APROVACAO or not e.get("data"):
            continue
        h = e.get("hora") or "18:00"
        if _dt(e["data"], h) > agora:
            continue
        de, d = f"{e['data']} {h}", proximo_dia_livre(cal, e, agora)
        e.update(data=d, hora=h)
        e.setdefault("remanejos", []).append({"quando": agora.strftime("%Y-%m-%d %H:%M"), "de": de, "para": f"{d} {h}",
                                              "motivo": "sem aprovação do cliente até o horário"})
        e.setdefault("historico", []).append({"quando": agora.strftime("%Y-%m-%d %H:%M"), "quem": "agência", "acao": "remanejou",
                                              "texto": f"Sem aprovação até {de}: passou para {d} {h}, o próximo dia livre."})
        feitos.append((e["id"], de, f"{d} {h}"))
    return feitos


def cmd_aprovar(a):
    c = cal_load(); e = find(c, a[0])
    if not e["data"]:
        sys.exit("Defina a data antes: edite calendario.json ou rode preparar com --data.")
    r = agendar_aprovado(c, e, "agência"); cal_save(c)
    extra = f" (remanejado de {r['horario_original']})" if r["remanejado"] else ""
    print(f"Aprovado: {e['id']} sai em {e['data']} às {e['hora']}{extra} (horário de Brasília). Faça commit e push.")


def cmd_publicar(a):
    c = cal_load(); e = find(c, a[0])
    print(f"\n{e['tipo'].upper()} · {e['id']} · {len(e['arquivos'])} arquivo(s)\n" + "-" * 60)
    print(legenda(e)); print("-" * 60)
    if "--sim" not in a and not confirm("Publicar agora no @projectatech?"):
        sys.exit("Cancelado.")
    print("Publicado:", publish_entry(e)); cal_save(c)


def ja_publicado(e, horas=72):
    """Trava contra post duplicado: se a legenda já está num post recente da conta (publicado pelo painel
    ou pelo GitHub Actions), marca como publicado e devolve True em vez de publicar de novo."""
    alvo = " ".join(legenda(e).split())[:120]
    if not alvo:
        return False
    try:
        recentes = api("GET", f"{user_id()}/media", {"fields": "id,caption,permalink,timestamp", "limit": 12}).get("data", [])
    except SystemExit:
        return False
    limite = datetime.now(TZ) - timedelta(hours=horas)
    for m in recentes:
        if " ".join((m.get("caption") or "").split())[:120] != alvo:
            continue
        try:
            quando = datetime.strptime(m.get("timestamp", ""), "%Y-%m-%dT%H:%M:%S%z").astimezone(TZ)
        except ValueError:
            quando = datetime.now(TZ)
        if quando >= limite:
            e.update(status="publicado", media_id=m["id"], link=m.get("permalink", ""),
                     publicado_em=quando.strftime("%Y-%m-%d %H:%M"))
            return True
    return False


def cmd_agendados(a):
    # --folga N: só publica posts vencidos há N minutos ou mais. O GitHub Actions usa --folga 25 porque o painel
    # aberto publica na hora certa (janela de 0 a 20 min); assim os dois nunca disputam o mesmo post.
    folga = timedelta(minutes=int(dict(zip(a[::2], a[1::2])).get("--folga", 0)))
    c = cal_load(); now = datetime.now(TZ); feitos = 0
    for e in c:
        if e["status"] != "aprovado" or not e["data"]:
            continue
        quando = datetime.strptime(f"{e['data']} {e['hora']}", "%Y-%m-%d %H:%M").replace(tzinfo=TZ)
        if quando + folga <= now:
            try:
                if ja_publicado(e):
                    print(f"{e['id']} já estava no ar ({e.get('link')}): só atualizei o calendário.")
                    cal_save(c)
                    continue
                print(f"Publicando {e['id']}…", publish_entry(e)); feitos += 1
            except SystemExit as err:
                e["status"] = "erro"; e["erro"] = str(err)[:500]; print(err)
            cal_save(c)
    print(f"{feitos} post(s) publicado(s).")


ADESIVO_INTERATIVO = re.compile(r"^\s*(enquete|caixinha|pergunta|quiz|teste|link|men[cç][aã]o|contagem|controle|emoji|"
                                r"rea[cç][aã]o|adicione|sorteio|doa[cç][aã]o|colabora)", re.I)


def stories_quadros(semana, dia):
    """Separa os quadros de um dia de Stories: os que a API publica sozinha (vídeo animado e telas sem adesivo
    interativo) e os que ficam para o Leo no celular (enquete, caixinha, link, menção: a API não põe adesivo)."""
    auto, celular = [], []
    for q in dia.get("quadros", []):
        ad = q.get("adesivo") or ""
        if ADESIVO_INTERATIVO.match(ad):
            celular.append(f"quadro {q.get('n')} ({ad})")
            continue
        if (q.get("tela") or {}).get("modelo"):  # fundo para colar resposta da caixinha: só no celular
            celular.append(f"quadro {q.get('n')} (modelo para responder a caixinha)")
            continue
        if q.get("img"):
            src = os.path.join("posts", semana, dia["pasta"], q["img"])
        elif q.get("video"):
            src = q["video"].replace("\\", "/")
        else:  # "gravar" sem vídeo animado: só o Leo pode fazer
            celular.append(f"quadro {q.get('n')} (gravar)")
            continue
        if os.path.isfile(os.path.join(_root(), src)):
            auto.append(src)
        else:
            celular.append(f"quadro {q.get('n')} (arquivo {src} não existe)")
    return auto, celular


def cmd_stories_agendar(a):
    """Põe os dias de Stories (posts/stories-*/stories.json) no calendário como itens "story" aprovados.
    O agendador publica os quadros automáticos na hora do dia; o resto vai na observação, para o celular.
    Copia a mídia para media/stories/<semana>/ (a Meta baixa pela URL pública da pasta media/)."""
    import shutil
    hora_padrao = a[a.index("--hora") + 1] if "--hora" in a[:-1] else "12:00"
    semanas = [x for x in a if x.startswith("stories-") or "/stories-" in x.replace("\\", "/")]
    base = os.path.join(_root(), "posts")
    if not semanas:
        semanas = sorted(d for d in os.listdir(base) if d.startswith("stories-") and os.path.isfile(os.path.join(base, d, "stories.json")))
    hoje = datetime.now(TZ).strftime("%Y-%m-%d")
    agora = datetime.now(TZ).strftime("%Y-%m-%d %H:%M")
    c = cal_load(); ids = {e["id"] for e in c}; novos = 0
    for s in semanas:
        s = os.path.basename(s.rstrip("/\\"))
        sj = json.load(open(os.path.join(base, s, "stories.json"), encoding="utf-8"))
        for dia in sj.get("dias", []):
            eid = f"story-{s[len('stories-'):]}-dia-{dia.get('n')}"
            if eid in ids or dia.get("postado") or dia.get("auto") is False or not dia.get("data") or dia["data"] < hoje:
                continue
            m = re.search(r"(\d{1,2})h(\d{2})?", dia.get("horario") or "")
            hora = f"{int(m.group(1)):02d}:{m.group(2) or '00'}" if m else hora_padrao
            if f"{dia['data']} {hora}" <= agora:
                continue
            auto, celular = stories_quadros(s, dia)
            if not auto:
                print(f"{eid}: nenhum quadro automático, fica todo para o celular.")
                continue
            arquivos = []
            for src in auto:
                rel = f"stories/{s}/{dia['pasta']}/{os.path.basename(src)}"
                os.makedirs(os.path.dirname(os.path.join(_media(), rel)), exist_ok=True)
                shutil.copyfile(os.path.join(_root(), src), os.path.join(_media(), rel))
                arquivos.append(rel)
            obs = f"Stories automáticos: {dia.get('titulo', '')}."
            if celular:
                obs += " Depois, no celular: " + "; ".join(celular) + "."
            c.append({"id": eid, "tipo": "story", "arquivos": arquivos, "data": dia["data"], "hora": hora,
                      "status": "aprovado", "pilar": "", "observacao": obs,
                      "story": {"semana": s, "dia": dia.get("n"), "celular": celular},
                      "historico": [{"quando": agora, "quem": "agência", "acao": "agendou",
                                     "texto": "Stories automáticos (regra do Leo, 06/12/2026)."}]})
            ids.add(eid); novos += 1
            print(f"{eid}: {dia['data']} {hora}, {len(arquivos)} quadro(s) automáticos" + (f", celular: {len(celular)}" if celular else ""))
    c.sort(key=lambda e: (e.get("data") or "9999", e.get("hora") or ""))
    cal_save(c)
    print(f"{novos} dia(s) de Stories no calendário. Envie ao GitHub para a VPS publicar.")


def cmd_comentarios(a):
    n = int(dict(zip(a[::2], a[1::2])).get("--n", 5))
    uid = user_id()
    media = api("GET", f"{uid}/media", {"fields": "id,caption,permalink", "limit": n}).get("data", [])
    for m in media:
        cs = api("GET", f"{m['id']}/comments", {"fields": "id,text,username,timestamp"}).get("data", [])
        if not cs:
            continue
        print(f"\n{m.get('permalink')}\n  {(m.get('caption') or '')[:70]}…")
        for x in cs:
            print(f"  [{x['id']}] @{x.get('username')}: {x.get('text')}")


def cmd_responder(a):
    cid, texto = a[0], a[1]
    print(f"Responder o comentário {cid} com:\n  {texto}")
    if not confirm("Enviar esta resposta?"):
        sys.exit("Cancelado.")
    print(api("POST", f"{cid}/replies", {"message": texto}))


def cmd_desempenho(a):
    """Validação semanal: alcance, envios, salvamentos e seguidores por post, com a mediana da conta.
    Mostra o que o algoritmo usa para decidir se leva o post a quem não segue (envios por alcance, retenção)."""
    n = int(dict(zip(a[::2], a[1::2])).get("--n", 15))
    uid = user_id()
    c = api("GET", uid, {"fields": "username,followers_count,media_count"})
    agora = int(time.time())
    tot = api("GET", f"{uid}/insights", {"metric": "reach,views,profile_views,accounts_engaged,website_clicks", "period": "day",
                                         "metric_type": "total_value", "since": str(agora - 28 * 86400), "until": str(agora)})
    t = {x["name"]: x.get("total_value", {}).get("value", 0) for x in tot.get("data", [])}
    print(f"@{c.get('username')} · {c.get('followers_count')} seguidores · {c.get('media_count')} posts")
    print(f"Últimos 28 dias: alcance {t.get('reach')} · visualizações {t.get('views')} · visitas ao perfil {t.get('profile_views')}"
          f" · contas que interagiram {t.get('accounts_engaged')} · cliques no site {t.get('website_clicks')}\n")
    media = api("GET", f"{uid}/media", {"fields": "id,caption,media_product_type,media_type,timestamp", "limit": n}).get("data", [])
    linhas = []
    for m in media:
        reel = m.get("media_product_type") == "REELS"
        met = "reach,views,saved,shares,likes,comments" + (",ig_reels_avg_watch_time" if reel else ",follows")
        try:
            ins = {x["name"]: (x.get("values") or [{}])[0].get("value", 0) for x in api("GET", f"{m['id']}/insights", {"metric": met}).get("data", [])}
        except SystemExit:
            continue
        linhas.append((m, ins, reel))
    alc = sorted(i.get("reach", 0) for _, i, _ in linhas) or [0]
    med = alc[len(alc) // 2] or 1
    print(f"{'data':<11}{'tipo':<6}{'alcance':>8}{'x med':>7}{'envios':>8}{'env/alc':>9}{'salv':>6}{'curt':>6}{'coment':>8}{'ret(s)':>8}  legenda")
    for m, i, reel in linhas:
        r = i.get("reach", 0)
        tipo = "reel" if reel else ("carr" if m.get("media_type") == "CAROUSEL_ALBUM" else "foto")
        ret = f"{i.get('ig_reels_avg_watch_time', 0) / 1000:.1f}" if reel else "-"
        cap = " ".join((m.get("caption") or "").split())[:42]
        print(f"{m['timestamp'][:10]:<11}{tipo:<6}{r:>8}{r / med:>6.1f}x{i.get('shares', 0):>8}{(i.get('shares', 0) / r * 100 if r else 0):>8.1f}%"
              f"{i.get('saved', 0):>6}{i.get('likes', 0):>6}{i.get('comments', 0):>8}{ret:>8}  {cap}")
    env = sum(i.get("shares", 0) for _, i, _ in linhas); ra = sum(i.get("reach", 0) for _, i, _ in linhas)
    print(f"\nMediana de alcance: {med} · envios por alcance no período: {env / ra * 100 if ra else 0:.1f}% (meta do plano: 1% ou mais)")
    print("Leitura: alcance perto do nº de seguidores = o post não saiu da base (falta envio/retenção, não é bloqueio).")


def cmd_renovar(a):
    print("Não é necessário: o token é de usuário do sistema (Login unificado) e não expira.")


CMDS = {"conta": cmd_conta, "preparar": cmd_preparar, "plano": cmd_plano, "aprovar": cmd_aprovar,
        "publicar": cmd_publicar, "agendados": cmd_agendados, "comentarios": cmd_comentarios,
        "responder": cmd_responder, "renovar-token": cmd_renovar, "desempenho": cmd_desempenho,
        "stories-agendar": cmd_stories_agendar,
        "teste-criar": lambda a: __import__("testes").cmd_criar(a), "teste-agendar": lambda a: __import__("testes").cmd_agendar(a),
        "testes": lambda a: __import__("testes").cmd_testes(a), "aprender": lambda a: __import__("testes").cmd_aprender(a)}

def _painel_antigo_reinicia():
    """Atualização do painel na VPS. O agendador recarrega o ig.py quando o git pull traz versão nova, mas um
    painel.py antigo não se recarrega. Se este ig.py está sendo RECARREGADO dentro de um painel da nuvem que ainda
    não sabe se reiniciar sozinho (sem REINICIA_SOZINHO), o processo sai entre duas publicações e o Docker
    (restart: unless-stopped) sobe o painel com o código novo, com as mesmas variáveis (agendador ligado)."""
    main = sys.modules.get("__main__")
    arq = (getattr(main, "__file__", "") or "").replace("\\", "/")
    if not (os.environ.get("PAINEL_URL_PUBLICA") and arq.endswith("scripts/painel.py")):
        return
    if getattr(main, "REINICIA_SOZINHO", False):
        return
    print("Painel: código novo no disco; reiniciando para carregar (o Docker sobe de novo).", flush=True)
    os._exit(3)


if "_IG_CARREGADO" in globals():  # só no importlib.reload: na primeira importação este nome ainda não existe
    _painel_antigo_reinicia()
_IG_CARREGADO = True


if __name__ == "__main__":
    load_env()
    args = sys.argv[1:]
    ctx = {}
    if len(args) >= 2 and args[0] == "--cliente":   # ig.py --cliente <slug> <comando> …
        import clientes
        ctx = clientes.contexto(args[1])
        args = args[2:]
    if not args or args[0] not in CMDS:
        print(__doc__); sys.exit(1)
    with usar(ctx):
        CMDS[args[0]](args[1:])
