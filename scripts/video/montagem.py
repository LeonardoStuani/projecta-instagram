"""Reel de MONTAGEM: corta vídeos/fotos reais do cliente, põe os textos da marca por cima, cartela final
e trilha original (batida sintetizada do trilha.py, sem música de terceiros) mixada com o som original dos vídeos.

Uso: python scripts/video/montagem.py clientes/<slug>/posts/<pasta>
Lê  <pasta>/fonte/montagem.json:
  {"nome": "reel-voltei", "trilha": "piano", "look": "suave", "som_original": 0.7, "musica": 0.5,
   "clipes": [{"arq": "acervo/x.mp4", "ini": 1.2, "dur": 2.4, "texto": "Sumi por *2 anos*…", "sub": "...", "pos": "topo"},
              {"arq": "acervo/foto.jpg", "dur": 2.0, "texto": "..."}],          # foto = zoom lento
   "fim": {"titulo": "Me segue pra mais rotina de *Spitz*!", "sub": "...", "dur": 2.6}}
Caminhos de "arq" são relativos a clientes/<slug>/media/. Textos: marca/rotulo.html do cliente (via rotulos.mjs).

"trilha" (12/12/2026): lofi | ambiente | piano | marimba | clean (trilha.py). Diferente dos reels vizinhos.
"look" (12/12/2026): muda a cara inteira do reel. Nunca 2 reels seguidos com o mesmo look.
  classico  cartão da marca, corte seco, whoosh nos cortes, ding no fim (o jeito antigo)
  suave     texto limpo sem caixa, fusão entre cenas, zoom lento em tudo, sem efeito nos cortes
  dinamico  faixa de cor de ponta a ponta, deslize lateral, "punch" no começo de cada cena, subida no fim
  bloco     bloco de cor chapada, flash branco no corte, texto entra seco, clique nos cortes
  Dá para trocar só uma parte: "transicao" (corte|fade|lateral|zoom|flash), "rotulo" (cartao|limpo|faixa|bloco),
  "entrada" (fade|sobe|seco), "punch" (true/false), "kenburns" (true/false), "efeitos" (whoosh|clique|impacto|nenhum),
  "final" (ding|subida|nenhum).
Gera <pasta>/<nome>.mp4 (1080x1920, 30 fps). Depois: ig.py --cliente <slug> preparar <pasta> [--manter]
"""
import json, os, shutil, subprocess, sys
import numpy as np
import soundfile as sf
import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
AQUI = os.path.dirname(os.path.abspath(__file__))
pasta = os.path.abspath(sys.argv[1])
fonte = os.path.join(pasta, "fonte")
media = os.path.abspath(os.path.join(pasta, "..", "..", "media"))
M = json.load(open(os.path.join(fonte, "montagem.json"), encoding="utf-8"))
tmp = os.path.join(fonte, "seg")
shutil.rmtree(tmp, ignore_errors=True)
os.makedirs(tmp)

LOOKS = {
    "classico": {"rotulo": "cartao", "transicao": "corte", "entrada": "fade", "punch": False, "kenburns": False,
                 "efeitos": "whoosh", "final": "ding"},
    "suave":    {"rotulo": "limpo", "transicao": "fade", "entrada": "sobe", "punch": False, "kenburns": True,
                 "efeitos": "nenhum", "final": "nenhum"},
    "dinamico": {"rotulo": "faixa", "transicao": "lateral", "entrada": "sobe", "punch": True, "kenburns": False,
                 "efeitos": "whoosh", "final": "subida"},
    "bloco":    {"rotulo": "bloco", "transicao": "flash", "entrada": "seco", "punch": True, "kenburns": False,
                 "efeitos": "clique", "final": "nenhum"},
}
look = M.get("look") or "classico"
if look not in LOOKS:
    sys.exit(f'look "{look}" não existe. Use: {", ".join(LOOKS)}')
L = {**LOOKS[look], **{k: M[k] for k in LOOKS["classico"] if k in M}}
XFADE = {"fade": ("fade", 0.35), "lateral": ("smoothleft", 0.28), "zoom": ("zoomin", 0.3), "flash": ("fadewhite", 0.2)}
if L["transicao"] != "corte" and L["transicao"] not in XFADE:
    sys.exit(f'transicao "{L["transicao"]}" não existe. Use: corte, {", ".join(XFADE)}')
TR, TD = XFADE.get(L["transicao"], (None, 0.0))


def run(args):
    r = subprocess.run([FF, "-y", "-loglevel", "error", *args], capture_output=True, text=True, errors="ignore")
    if r.returncode:
        sys.exit("ffmpeg falhou: " + r.stderr[-800:])


def tem_audio(f):
    o = subprocess.run([FF, "-i", f], capture_output=True, text=True, errors="ignore").stderr
    return "Audio:" in o


# 1) rótulos (PNG transparentes) com a identidade do cliente, no estilo do look
node = shutil.which("node") or "node"
r = subprocess.run([node, os.path.join(AQUI, "rotulos.mjs"), pasta, L["rotulo"]], capture_output=True, text=True, errors="ignore")
if r.returncode:
    sys.exit("rotulos.mjs falhou: " + r.stderr[-800:])
# 1b) emoções animadas (corações, patinhas, balão...) dos clipes que pedirem "emocoes": quadros transparentes 30 fps
if any(c.get("emocoes") or c.get("emocao") for c in M["clipes"]):
    r = subprocess.run([node, os.path.join(AQUI, "emocoes.mjs"), pasta], capture_output=True, text=True, errors="ignore")
    if r.returncode:
        sys.exit("emocoes.mjs falhou: " + r.stderr[-800:])

COVER = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1"
segs, auds, cortes, t = [], [], [], 0.0
itens = list(enumerate(M["clipes"], 1))
if M.get("fim"):
    itens.append((0, {"arq": None, "dur": M["fim"].get("dur", 2.6)}))
for i, (k, c) in enumerate(itens):
    dur = float(c["dur"])
    nfr = round(dur * 30)
    ultimo = i == len(itens) - 1
    # com transição, cada trecho (menos o último) dura TD a mais: a fusão come esse pedaço e o tempo total não muda
    nfr_seg = nfr + (0 if ultimo else round(TD * 30))
    dseg = nfr_seg / 30
    out = os.path.join(tmp, f"s{len(segs):02d}.mp4")
    rot = os.path.join(fonte, "rotulos", f"c{k:02d}.png" if k else "fim.png")
    if not k:  # cartela final: imagem opaca com zoom leve
        src, foto = rot, True
    else:
        src = os.path.join(media, c["arq"])
        foto = src.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))
    # zoom: lento nas fotos (e em tudo no kenburns) + "punch" (entra 8% maior e assenta em 0,3 s)
    lento = 0.07 if foto else (0.05 if L["kenburns"] else 0)
    punch = 0.08 if (L["punch"] and k) else 0
    fator = f"(1+{lento}*t/{dseg:.3f}+{punch}*max(0,1-t/0.3))"
    zoom = f"scale=w='trunc(1080*{fator}/2)*2':h='trunc(1920*{fator}/2)*2':eval=frame,crop=1080:1920" if (lento or punch) else "null"
    if foto:
        entrada = ["-loop", "1", "-framerate", "30", "-t", f"{dseg}", "-i", src]
    else:
        entrada = ["-ss", f"{c.get('ini', 0)}", "-t", f"{dseg}", "-i", src]
    # tpad: se o vídeo de origem acabar antes, congela o último quadro (a fusão precisa do trecho inteiro)
    vf = f"[0:v]{COVER},fps=30,tpad=stop_mode=clone:stop_duration=2,{zoom},format=yuv420p[b]"
    emo = os.path.join(fonte, "emocoes", f"c{k:02d}") if k else None
    if emo and os.path.isdir(emo) and os.listdir(emo):
        # emoções entre o vídeo e o texto: [b] + quadros animados -> [b2]
        entrada += ["-framerate", "30", "-i", os.path.join(emo, "%04d.png")]
        vf += ";[1:v]format=rgba[e];[b][e]overlay=0:0:format=auto:eof_action=pass[b2]"
        ib, base_ = 2, "b2"
    else:
        ib, base_ = 1, "b"
    if k:
        entrada += ["-loop", "1", "-framerate", "30", "-t", f"{dseg}", "-i", rot]
        if L["entrada"] == "seco":
            ent, y = "null", "0"
        else:
            ent = "fade=in:st=0.12:d=0.22:alpha=1"
            y = "70*max(0,1-max(0,t-0.12)/0.3)" if L["entrada"] == "sobe" else "0"
        if TD and not ultimo:  # o texto some antes da fusão, para não sobrepor o texto da cena seguinte
            ent = ("" if ent == "null" else ent + ",") + f"fade=out:st={max(0.3, dur - 0.15):.3f}:d=0.2:alpha=1"
        vf += f";[{ib}:v]format=rgba,{ent}[r];[{base_}][r]overlay=x=0:y='{y}':format=auto,format=yuv420p[v]"
    else:
        vf += ";[b]null[v]"
    run([*entrada, "-filter_complex", vf, "-map", "[v]", "-frames:v", str(nfr_seg), "-an",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", out])
    segs.append(out)
    # som original do trecho (ou silêncio), só no tempo próprio do trecho
    n = int(nfr / 30 * SR)
    a = np.zeros((n, 2), "float32")
    if k and not foto and tem_audio(src):
        w = os.path.join(tmp, f"a{len(auds):02d}.wav")
        run(["-ss", f"{c.get('ini', 0)}", "-t", f"{dur}", "-i", src, "-vn", "-ac", "2", "-ar", str(SR), w])
        x, _ = sf.read(w, dtype="float32")
        x = x.reshape(-1, 2)[:n]
        a[: len(x)] = x
        f = int(SR * 0.06)
        a[:f] *= np.linspace(0, 1, f)[:, None]
        a[-f:] *= np.linspace(1, 0, f)[:, None]
    auds.append(a)
    cortes.append(t)
    t += nfr / 30

total = round(t, 3)
# 2) junta os vídeos (corte seco ou fusão do look)
mudo = os.path.join(fonte, "mudo.mp4")
enc = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-color_range", "tv"]
if TR and len(segs) > 1:
    entradas = sum((["-i", s] for s in segs), [])
    fc, ant = [], "0:v"
    for j in range(1, len(segs)):
        sai = f"x{j}"
        fc.append(f"[{ant}][{j}:v]xfade=transition={TR}:duration={TD}:offset={cortes[j]:.3f}[{sai}]")
        ant = sai
    fc.append(f"[{ant}]scale=in_range=auto:out_range=tv,format=yuv420p,fps=30[v]")
    run([*entradas, "-filter_complex", ";".join(fc), "-map", "[v]", "-t", f"{total}", *enc, mudo])
else:
    lista = os.path.join(tmp, "lista.txt")
    open(lista, "w", encoding="utf-8").write("".join(f"file '{s.replace(os.sep, '/')}'\n" for s in segs))
    run(["-f", "concat", "-safe", "0", "-i", lista, "-vf", "scale=in_range=auto:out_range=tv,format=yuv420p", "-r", "30",
         *enc, mudo])

# 3) trilha original (trilha.py sem falas) com os efeitos do look
EFEITO = {"whoosh": ("whoosh", 0.35), "clique": ("clique", 0.3), "impacto": ("impacto", 0.25)}
sfx = []
if L["efeitos"] in EFEITO:
    tipo, g = EFEITO[L["efeitos"]]
    sfx += [{"t": round(x, 2), "tipo": tipo, "g": g} for x in cortes[1:]]
if M.get("fim"):
    if L["final"] == "ding":
        sfx.append({"t": round(cortes[-1], 2), "tipo": "ding", "g": 0.5})
    elif L["final"] == "subida":
        sfx = [e for e in sfx if abs(e["t"] - cortes[-1]) > 0.05]
        sfx += [{"t": round(cortes[-1], 2), "tipo": "subida", "g": 0.3}, {"t": round(cortes[-1], 2), "tipo": "impacto", "g": 0.3}]
rot = {"bpm": M.get("bpm", 104), "fim": total, "drop": M.get("drop", 0.0), "falas": [], "sfx": sfx,
       "corte_batida": round(cortes[-1], 2) if M.get("fim") else None}
if M.get("trilha"):
    rot["trilha"] = M["trilha"]
# narração opcional (13/12/2026): "falas": [{"t": seg, "texto": "..."}] e "voz" (padrão Antonio). Sem falas = igual antes.
if M.get("falas"):
    rot["falas"] = M["falas"]
    rot["voz"] = M.get("voz", "pt-BR-AntonioNeural")
json.dump(rot, open(os.path.join(fonte, "roteiro.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
if M.get("falas"):
    rv = subprocess.run([sys.executable, os.path.join(AQUI, "voz.py"), pasta], capture_output=True, text=True, errors="ignore")
    if rv.returncode:
        sys.exit("voz.py falhou: " + rv.stderr[-800:])
r = subprocess.run([sys.executable, os.path.join(AQUI, "trilha.py"), pasta], capture_output=True, text=True, errors="ignore")
if r.returncode:
    sys.exit("trilha.py falhou: " + r.stderr[-800:])
mus, _ = sf.read(os.path.join(fonte, "audio", "mix.wav"), dtype="float32")
orig = np.concatenate(auds)
N = min(len(orig), len(mus))
o = orig[:N]
o = o / (np.abs(o).max() + 1e-9) if np.abs(o).max() > 0 else o
g_orig = M.get("som_original", 0.7)
if M.get("falas"):  # com narração: o som dos vídeos abaixa enquanto a voz fala (o mix.wav já traz voz + trilha)
    sv, _ = sf.read(os.path.join(fonte, "audio", "so-voz.wav"), dtype="float32")
    env = np.convolve(np.abs(sv[:N]), np.ones(2400, "float32") / 2400, "same")
    env = np.pad(env, (0, max(0, N - len(env))))[:N]
    g_orig = g_orig * (1 - 0.75 * np.clip(env / 0.05, 0, 1))[:, None]
mix = o * g_orig + mus[:N, None] * M.get("musica", 0.5)
mix = mix / (np.abs(mix).max() + 1e-9) * 0.95
final_wav = os.path.join(fonte, "audio", "final.wav")
sf.write(final_wav, mix, SR)

# 4) vídeo final
nome = M.get("nome") or "reel"
saida = os.path.join(pasta, nome + ".mp4")
for f in os.listdir(pasta):  # só um .mp4 na pasta (o preparar pega o primeiro)
    if f.endswith(".mp4"):
        os.remove(os.path.join(pasta, f))
run(["-i", mudo, "-i", final_wav, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", str(SR),
     "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-shortest", "-movflags", "+faststart", saida])
shutil.rmtree(tmp, ignore_errors=True)
trilha_usada = next((x.split(":", 1)[1].split("(")[0].strip() for x in r.stdout.splitlines() if x.startswith("trilha:")), "?")
print(f"{os.path.relpath(saida)} · {total}s · {len(M['clipes'])} trechos · look {look} · trilha {trilha_usada}")
