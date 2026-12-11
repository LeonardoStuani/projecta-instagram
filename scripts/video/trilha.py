"""Monta a trilha de um Reel narrado: voz (falas do Kokoro em fonte/voz/l1..lN.wav), batida original
sintetizada (sem música de terceiros, 5 trilhas calmas que se revezam), efeitos (whoosh, clique, impacto, subida) e legendas palavra a palavra.

Uso: python scripts/video/trilha.py posts/<pasta>
Lê  posts/<pasta>/fonte/roteiro.json  {"bpm", "fim", "falas":[{"t":inicio,"texto"}], "sfx":[{"t","tipo"}], "drop"}
Gera posts/<pasta>/fonte/audio/mix.wav e posts/<pasta>/fonte/legendas.json (palavras com início e fim).
"""
import json, os, sys
import numpy as np
import soundfile as sf

SR = 48000
rng = np.random.default_rng(7)
pasta = sys.argv[1]
fonte = os.path.join(pasta, "fonte")
rot = json.load(open(os.path.join(fonte, "roteiro.json"), encoding="utf-8"))
N = int(rot["fim"] * SR)


def carregar(caminho):
    x, sr = sf.read(caminho, dtype="float32")
    if x.ndim > 1:
        x = x.mean(axis=1)
    if sr != SR:  # reamostragem linear (suficiente para voz)
        t = np.arange(int(len(x) * SR / sr)) / SR
        x = np.interp(t, np.arange(len(x)) / sr, x).astype("float32")
    return x


def ffmpeg_filtro(x, filtro):
    """Passa o áudio por um filtro do ffmpeg (mesma taxa e duração; os filtros usados não deslocam o tempo)."""
    import subprocess, tempfile
    import imageio_ffmpeg
    d = tempfile.mkdtemp()
    a, b = os.path.join(d, "a.wav"), os.path.join(d, "b.wav")
    sf.write(a, x, SR, subtype="FLOAT")
    r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", a, "-af", filtro,
                        "-ar", str(SR), "-ac", "1", "-c:a", "pcm_f32le", b], capture_output=True)
    if r.returncode != 0:
        print("aviso: filtro de estúdio falhou, sigo sem ele:", r.stderr.decode(errors="ignore")[-200:])
        return x
    y, _ = sf.read(b, dtype="float32")
    y = y[:len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))
    return y.astype("float32")


# Cadeia de estúdio da voz: corta ronco (high-pass), deixa o volume uniforme (compressor), dá presença
# (realce em 3 kHz), suaviza o "s" chiado (de-esser) e segura picos (limitador).
VOZ_ESTUDIO = ("highpass=f=85,lowpass=f=15000,acompressor=threshold=-21dB:ratio=3.5:attack=4:release=90:makeup=2.5,"
               "equalizer=f=220:t=q:w=1.0:g=-1.5,equalizer=f=3200:t=q:w=1.4:g=2.5,equalizer=f=10000:t=h:w=0.7:g=1.5,"
               "deesser=i=0.5:m=0.5:f=0.5,alimiter=limit=0.89:level=disabled")
# Volume final no padrão das redes (-14 LUFS integrado, pico -1,5 dB). Só música: mais baixo (-19 LUFS).
MASTER_VOZ = "loudnorm=I=-14:TP=-1.5:LRA=9"
MASTER_MUSICA = "loudnorm=I=-19:TP=-2:LRA=9"


def por(buf, x, t, g=1.0):
    i = int(t * SR)
    if i >= len(buf):
        return
    x = x[: len(buf) - i]
    buf[i : i + len(x)] += x * g


# ---------- voz + legendas ----------
voz = np.zeros(N, "float32")
legendas = []
# tempo real de cada palavra (voz_externa.py + alinhar.py); sem ele, estimado pelo tamanho da palavra
_pp = os.path.join(fonte, "voz", "palavras.json")
PAL = json.load(open(_pp, encoding="utf-8")) if os.path.exists(_pp) else None
if PAL and (len(PAL) != len(rot["falas"]) or any(len(p) != len(f["texto"].split()) for p, f in zip(PAL, rot["falas"]))):
    PAL = None  # o texto do roteiro mudou depois da sincronia
for k, f in enumerate(rot["falas"], 1):
    x = carregar(os.path.join(fonte, "voz", f"l{k}.wav"))
    x = x / (np.abs(x).max() + 1e-9) * 0.9
    por(voz, x, f["t"])
    if PAL:
        for w, s0, e0 in PAL[k - 1]:
            legendas.append({"w": w, "s": round(f["t"] + s0, 3), "e": round(f["t"] + e0, 3), "fala": k})
        continue
    # tempo de cada palavra proporcional ao tamanho, com pausa extra depois de pontuação
    ws = f["texto"].split()
    pesos = [len(w.strip(",.?!:")) + 2 + (3 if w[-1] in ",.?!:" else 0) for w in ws]
    dur = len(x) / SR
    # tira o silêncio do começo e do fim da fala
    env = np.abs(x) > 0.02
    ini = np.argmax(env) / SR
    fim = (len(env) - np.argmax(env[::-1])) / SR
    tot = sum(pesos)
    acc = ini
    for w, p in zip(ws, pesos):
        d = (fim - ini) * p / tot
        legendas.append({"w": w, "s": round(f["t"] + acc, 3), "e": round(f["t"] + acc + d, 3), "fala": k})
        acc += d

# ---------- música de fundo (original, sintetizada) ----------
# Trilhas calmas e limpas que se revezam entre os Reels. Escolha em roteiro.json: "trilha": "lofi" | "ambiente" |
# "piano" | "marimba" | "clean". Sem o campo, a trilha sai do nome da pasta (cada Reel fica com uma).
# Antes do "drop" só o fundo suave; no "corte_batida" a percussão para e entra o final próprio de cada trilha.
ESTILOS = {
    # bpm, acordes (baixo, notas), percussão, instrumento, final
    "lofi":     {"bpm": 84, "perc": "lofi", "inst": "rhodes",
                 "acordes": [(87.31, [174.6, 220.0, 261.6, 329.6]), (82.41, [164.8, 196.0, 246.9, 293.7]),
                             (73.42, [146.8, 174.6, 220.0, 261.6]), (65.41, [130.8, 164.8, 196.0, 246.9])]},  # Fmaj7 Em7 Dm7 Cmaj7
    "ambiente": {"bpm": 72, "perc": None, "inst": "sino",
                 "acordes": [(73.42, [293.7, 370.0, 440.0, 659.3]), (61.74, [246.9, 293.7, 370.0, 554.4]),
                             (49.0, [196.0, 246.9, 293.7, 440.0]), (55.0, [220.0, 277.2, 329.6, 493.9])]},   # D Bm G A
    "piano":    {"bpm": 90, "perc": "leve", "inst": "piano",
                 "acordes": [(49.0, [196.0, 246.9, 293.7, 392.0]), (46.25, [185.0, 220.0, 293.7, 370.0]),
                             (41.2, [164.8, 196.0, 246.9, 329.6]), (65.41, [130.8, 164.8, 196.0, 261.6])]},  # G D/F# Em C
    "marimba":  {"bpm": 96, "perc": "shaker", "inst": "marimba",
                 "acordes": [(82.41, [329.6, 415.3, 493.9, 659.3]), (69.3, [277.2, 329.6, 415.3, 554.4]),
                             (55.0, [220.0, 277.2, 329.6, 440.0]), (61.74, [246.9, 311.1, 370.0, 493.9])]},  # E C#m A B
    "clean":    {"bpm": 100, "perc": "clean", "inst": "pulso",
                 "acordes": [(58.27, [233.1, 293.7, 349.2, 440.0]), (49.0, [196.0, 233.1, 293.7, 349.2]),
                             (77.78, [155.6, 196.0, 233.1, 293.7]), (87.31, [174.6, 220.0, 261.6, 349.2])]},  # Bbmaj7 Gm7 Ebmaj7 F
}
ORDEM = list(ESTILOS)
nome_estilo = rot.get("trilha") or ORDEM[sum(map(ord, os.path.basename(os.path.normpath(pasta)))) % len(ORDEM)]
E = ESTILOS[nome_estilo]
bpm = E["bpm"]
beat = 60 / bpm
drop = rot["drop"]
corte = rot.get("corte_batida") or rot["fim"]
rng_m = np.random.default_rng(sum(map(ord, nome_estilo)))


def passa_baixa(x, a=0.15):
    """Filtro de 1 polo: deixa o som mais redondo (menos agudo)."""
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc); y[i] = acc
    return y


def tt_(d):
    return np.arange(int(SR * d)) / SR


def kick_suave():
    t = tt_(0.35)
    f = 95 * np.exp(-t * 30) + 48
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 12)).astype("float32")


def shaker(d=0.05):
    n = rng_m.standard_normal(int(SR * d)).astype("float32")
    n = n - passa_baixa(n, 0.3)  # só o agudo, bem leve
    return n * np.exp(-tt_(d) * 60) * 0.25


def palma_suave():
    n = rng_m.standard_normal(int(SR * 0.12)).astype("float32")
    return passa_baixa(np.diff(n, prepend=0), 0.35) * np.exp(-tt_(0.12) * 30) * 0.6


def rhodes(f, d):
    t = tt_(d)
    s = np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6)
    return (s * np.minimum(1, t * 60) * np.exp(-t * 1.6) * (1 + 0.12 * np.sin(2 * np.pi * 4.5 * t))).astype("float32")


def piano(f, d):
    t = tt_(d)
    s = sum(np.sin(2 * np.pi * f * m * t) * a * np.exp(-t * (2 + m)) for m, a in ((1, 1), (2, 0.35), (3, 0.12)))
    return (s * np.minimum(1, t * 200)).astype("float32")


def marimba(f, d):
    t = tt_(min(d, 0.6))
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 9) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 30)
    return (s * np.minimum(1, t * 300)).astype("float32")


def sino(f, d):
    t = tt_(max(d, 1.2))
    s = sum(np.sin(2 * np.pi * f * m * t) * a for m, a in ((1, 0.6), (2.0, 0.2), (3.01, 0.08)))
    return (s * np.minimum(1, t * 150) * np.exp(-t * 2.2)).astype("float32")


def pad(f, d):
    t = tt_(d)
    s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.004 * t + 1) + 0.25 * np.sin(2 * np.pi * f * 2 * t)
    return (s * np.minimum(1, t * 1.5) * np.minimum(1, (d - t) * 2)).astype("float32")


def baixo(f, d):
    t = tt_(d)
    return (np.sin(2 * np.pi * f * t) * np.minimum(1, t * 40) * np.minimum(1, (d - t) * 20)).astype("float32")


musica = np.zeros(N, "float32")
K, SH, PA = kick_suave(), shaker(), palma_suave()
compasso = beat * 4
n_comp = int(rot["fim"] / compasso) + 2
for c in range(n_comp):
    tc = c * compasso
    if tc >= rot["fim"]:
        break
    raiz, notas = E["acordes"][c % 4]
    ativo = tc + compasso > drop and tc < corte  # parte com ritmo
    # fundo: pad o tempo todo (antes do drop é só ele)
    for fr in notas[:3]:
        por(musica, pad(fr, compasso), tc, 0.035)
    if not ativo:
        continue
    for b in range(4):
        tb = tc + b * beat
        if tb < drop or tb >= corte:
            continue
        sw = beat * 0.06 if E["perc"] == "lofi" else 0  # leve balanço
        # percussão
        p = E["perc"]
        if p == "lofi":
            if b in (0, 2): por(musica, K, tb, 0.45)
            if b in (1, 3): por(musica, PA, tb, 0.25)
            por(musica, SH, tb + beat / 2 + sw, 0.5)
        elif p == "leve":
            if b == 0: por(musica, K, tb, 0.35)
            por(musica, SH, tb + beat / 2, 0.3)
        elif p == "shaker":
            for q in range(4): por(musica, SH, tb + q * beat / 4, 0.35 if q % 2 else 0.2)
            if b == 0: por(musica, K, tb, 0.3)
        elif p == "clean":
            por(musica, K, tb, 0.4)
            if b in (1, 3): por(musica, PA, tb, 0.2)
            por(musica, SH, tb + beat / 2, 0.35)
        # baixo
        if E["perc"] and b in (0, 2):
            por(musica, baixo(raiz, beat * 1.8), tb, 0.16)
        # instrumento
        i = E["inst"]
        if i == "rhodes" and b in (0, 2):
            for fr in notas: por(musica, rhodes(fr, beat * 2), tb + sw, 0.045)
        elif i == "piano":
            for q in range(2): por(musica, piano(notas[(b * 2 + q) % 4], beat), tb + q * beat / 2, 0.08)
        elif i == "marimba":
            padrao = (0, 2, 1, 3, 2, 0, 3, 1)
            for q in range(2):
                if (b * 2 + q) % 3 != 2: por(musica, marimba(notas[padrao[(b * 2 + q) % 8]], beat / 2), tb + q * beat / 2, 0.09)
        elif i == "sino":
            por(musica, sino(notas[(b + c) % 4] * 2, beat * 2), tb, 0.04)
        elif i == "pulso":
            for q in range(2):  # acorde pulsando em colcheias, abre depois do kick
                for fr in notas[:3]: por(musica, rhodes(fr * 2, beat / 2) * np.linspace(0.3, 1, int(SR * beat / 2)).astype("float32"), tb + q * beat / 2, 0.022)

# final próprio de cada trilha (no lugar do mesmo pad de antes)
if corte < rot["fim"]:
    i = int(corte * SR)
    musica[i:] *= np.linspace(1, 0, len(musica) - i) ** 2
    raiz, notas = E["acordes"][0]
    resto = max(1.5, rot["fim"] - corte)
    finais = {
        "lofi":     lambda: [por(musica, rhodes(fr, resto), corte + k * 0.06, 0.05) for k, fr in enumerate(notas)],
        "ambiente": lambda: [por(musica, sino(fr * 2, resto), corte + k * 0.35, 0.05) for k, fr in enumerate(notas[::-1])],
        "piano":    lambda: [por(musica, piano(fr, resto), corte + k * 0.12, 0.09) for k, fr in enumerate(notas + [notas[0] * 2])],
        "marimba":  lambda: [por(musica, marimba(fr, 0.6), corte + k * beat / 2, 0.1) for k, fr in enumerate([notas[0], notas[2], notas[3], notas[0] * 2])],
        "clean":    lambda: [por(musica, pad(fr, resto), corte, 0.045) for fr in (notas[0], notas[0] * 1.5, notas[0] * 2)],
    }
    finais[nome_estilo]()
    por(musica, baixo(raiz, min(resto, 2.5)), corte, 0.12)
print(f"trilha: {nome_estilo} ({bpm} bpm)")

# ---------- efeitos ----------
sfx = np.zeros(N, "float32")


def whoosh(d=0.45):
    n = rng.standard_normal(int(SR * d)).astype("float32")
    tt = np.arange(len(n)) / SR
    # filtro móvel com janela que diminui = varredura de grave para agudo
    out = np.zeros_like(n)
    janelas = np.linspace(40, 3, len(n)).astype(int)
    cs = np.cumsum(np.concatenate([[0], n]))
    idx = np.arange(len(n))
    out = (cs[idx + 1] - cs[np.maximum(0, idx + 1 - janelas)]) / janelas
    env = np.sin(np.pi * tt / d) ** 2
    return out * env * 2.2


def clique():
    tt = np.arange(int(SR * 0.05)) / SR
    return (np.sin(2 * np.pi * 2200 * tt) * np.exp(-tt * 120) * 0.6).astype("float32")


def impacto():
    tt = np.arange(int(SR * 1.2)) / SR
    f = 90 * np.exp(-tt * 4) + 32
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 3.2)
    n = rng.standard_normal(len(tt)) * np.exp(-tt * 18) * 0.3
    return (s + n).astype("float32") * 0.9


def subida(d=1.3):
    tt = np.arange(int(SR * d)) / SR
    f = 200 + 1400 * (tt / d) ** 2
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15 + rng.standard_normal(len(tt)) * 0.12 * (tt / d)
    return (s * (tt / d) ** 1.5).astype("float32")


def ding():
    tt = np.arange(int(SR * 0.9)) / SR
    s = sum(np.sin(2 * np.pi * f * tt) * a for f, a in ((1318.5, 0.5), (1975.5, 0.3), (2637, 0.15)))
    return (s * np.exp(-tt * 5)).astype("float32")


SFX = {"whoosh": whoosh, "clique": clique, "impacto": impacto, "subida": subida, "ding": ding}
for e in rot["sfx"]:
    x = SFX[e["tipo"]]()
    t0 = e["t"] - (len(x) / SR if e["tipo"] == "subida" else (0.2 if e["tipo"] == "whoosh" else 0))
    por(sfx, x, max(0, t0), e.get("g", 0.5))

# ---------- mixagem: música abaixa quando a voz fala ----------
tem_voz = np.abs(voz).max() > 1e-3
if tem_voz:
    voz = ffmpeg_filtro(voz / (np.abs(voz).max() + 1e-9) * 0.7, VOZ_ESTUDIO)
env = np.abs(voz)
jan = int(SR * 0.12)
env = np.convolve(env, np.ones(jan) / jan, mode="same")
duck = 1 - 0.7 * np.clip(env / 0.08, 0, 1)
musica = musica / (np.abs(musica).max() + 1e-9) * 0.9
mix = voz * 1.0 + musica * 0.22 * duck + sfx * 0.55  # música bem abaixo da voz
# fade de entrada e saída
f = int(SR * 0.04)
mix[:f] *= np.linspace(0, 1, f)
f = int(SR * 0.8)
mix[-f:] *= np.linspace(1, 0, f)
# Post só com música (especiais, ou reel esperando a narração do Muse): volume mais baixo.
mix = mix / (np.abs(mix).max() + 1e-9) * (0.95 if tem_voz else 0.55)
mix = ffmpeg_filtro(mix, MASTER_VOZ if tem_voz else MASTER_MUSICA)
mix = np.clip(mix, -0.98, 0.98)
os.makedirs(os.path.join(fonte, "audio"), exist_ok=True)
sf.write(os.path.join(fonte, "audio", "mix.wav"), mix, SR)
sf.write(os.path.join(fonte, "audio", "so-voz.wav"), voz / (np.abs(voz).max() + 1e-9) * 0.95, SR)
json.dump(legendas, open(os.path.join(fonte, "legendas.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
open(os.path.join(fonte, "legendas.js"), "w", encoding="utf-8").write("window.LEG=" + json.dumps(legendas, ensure_ascii=False) + ";")
print(f"mix.wav {rot['fim']}s · {len(legendas)} palavras")
