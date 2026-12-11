"""Gera a narração de um Reel com a voz padrão da Projecta: Antonio 2.0 (pt-BR-AntonioNeural via edge-tts, humanizado).

Uso: python scripts/video/voz.py posts/<pasta>
Lê  posts/<pasta>/fonte/roteiro.json  {"fim", "falas":[{"t":inicio,"texto"}], "voz"?: "pt-BR-AntonioNeural",
                                       "voz_estilo"?: "2.0" | "classico"}
Gera posts/<pasta>/fonte/voz/l1..lN.wav (48 kHz, mono, sem silêncio nas pontas).

Antonio 2.0 (padrão desde 02/12/2026, aprovado pelo Leo): cada frase da fala é gerada separada, com ritmo e tom
variando um pouco (frase curta mais rápida, fecho mais grave), pausas de gente entre as frases e um tratamento
de áudio (corpo no grave, menos metálico, de-esser, compressão leve, sala sutil). "voz_estilo": "classico" volta
ao Antonio de antes (uma chamada por fala, sem tratamento).

Cada fala precisa terminar antes da próxima (o "t" da seguinte, ou "fim"). Se não couber, a fala é regerada
mais rápida (até +40%). Se ainda assim não couber, aumente o intervalo no roteiro.
Depois rode scripts/video/trilha.py, que mixa voz, batida, efeitos e gera as legendas.

Dica de roteiro: escreva como se fala ("pra", "tá"), frases curtas, vírgula onde você respiraria.
Precisa de internet (o texto vai para o serviço de voz da Microsoft) e de: pip install edge-tts soundfile numpy imageio-ffmpeg
"""
import json, os, random, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
import imageio_ffmpeg

VOZ_PADRAO = "pt-BR-AntonioNeural"
RATE_BASE = 8  # % acima do normal: soa natural em Reel (clássico)
RATE_BASE_2 = 6  # no 2.0 a variação por frase soma em cima disso
RATE_MAX = 40
FOLGA = 0.15  # segundos livres antes da próxima fala
SR = 48000
NIVEL_RMS = 10 ** (-19 / 20)  # mesmo volume em todas as falas

pasta = sys.argv[1]
fonte = os.path.join(pasta, "fonte")
rot = json.load(open(os.path.join(fonte, "roteiro.json"), encoding="utf-8"))
voz = rot.get("voz", VOZ_PADRAO)
estilo = rot.get("voz_estilo", "2.0")
falas = rot["falas"]
ff = imageio_ffmpeg.get_ffmpeg_exe()
os.makedirs(os.path.join(fonte, "voz"), exist_ok=True)

# @projectatech: a voz final é a narração do Muse (voz Helio, encaixada pelo voz_externa.py / trocar-voz.mjs).
# Sem ela o vídeo sai só com legenda e música: grava silêncio do tamanho estimado de cada fala
# (15,5 caracteres por segundo + 0,35 s de respiro), para as cenas e as legendas terem tempo. --muda força isso.
if not str(voz).startswith("pt-BR-") or "--muda" in sys.argv:
    if str(voz).startswith(("Muse", "externa")) and "--muda" not in sys.argv:  # voz do Muse já encaixada
        print("Voz: a narração do Muse já está encaixada (fonte/voz); nada a gerar.")
        sys.exit(0)
    CPS, PAUSA = 15.5, 0.35
    for k, f in enumerate(falas, 1):
        t = f["texto"] if isinstance(f, dict) else f
        sf.write(os.path.join(fonte, "voz", f"l{k}.wav"), np.zeros(int((len(t) / CPS + PAUSA) * SR), "float32"), SR)
    pj = os.path.join(fonte, "voz", "palavras.json")
    if os.path.exists(pj):
        os.remove(pj)  # tempos por palavra eram de outra voz
    print(f"Voz: ainda sem narração ({voz}); {len(falas)} falas em silêncio do tamanho estimado. "
          "Grave no Muse (ficha em instagram/narracoes-muse.md) e rode scripts/video/trocar-voz.mjs.")
    sys.exit(0)
tmp = tempfile.mkdtemp()


def aparar(a, ini=0.03, fim=0.06):
    on = np.abs(a) > 0.01
    if not on.any():
        return a
    i, j = np.argmax(on), len(a) - np.argmax(on[::-1])
    return a[max(0, i - int(ini * SR)) : j + int(fim * SR)]


def tts(texto, rate, pitch=0):
    mp3 = os.path.join(tmp, "f.mp3")
    wav = os.path.join(tmp, "f.wav")
    for _ in range(5):  # o serviço da Microsoft às vezes dá timeout
        r = subprocess.run([sys.executable, "-m", "edge_tts", "--voice", voz, f"--rate={rate:+d}%",
                            f"--pitch={pitch:+d}Hz", "--text", texto, "--write-media", mp3], capture_output=True)
        if r.returncode == 0 and os.path.getsize(mp3) > 0:
            break
    else:
        sys.exit(f"edge-tts falhou depois de 5 tentativas: {texto}\n{r.stderr.decode(errors='ignore')[-400:]}")
    subprocess.run([ff, "-y", "-loglevel", "error", "-i", mp3, "-ar", str(SR), "-ac", "1", wav], check=True)
    a, _ = sf.read(wav, dtype="float32")
    return a


def frases_de(texto):
    brutas = [f.strip() for f in re.split(r"(?<=[.!?])\s+", texto) if f.strip()]
    frases, buf = [], ""
    for f in brutas:  # frase de 1 palavra sozinha achata a entonação: cola na próxima
        buf = f"{buf} {f}".strip()
        if len(buf) >= 14:
            frases.append(buf)
            buf = ""
    if buf:
        if frases:
            frases[-1] += " " + buf
        else:
            frases.append(buf)
    return frases


def tratar(a):
    """Tira o brilho 'digital': corta grave sujo, aquece, menos metálico, de-esser, compressão leve, sala sutil."""
    bruto = os.path.join(tmp, "b.wav")
    saida = os.path.join(tmp, "t.wav")
    sf.write(bruto, a, SR)
    filtro = ("highpass=f=75,equalizer=f=180:t=q:w=1:g=2.5,equalizer=f=3200:t=q:w=1.2:g=-2,deesser=i=0.35,"
              "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,aecho=0.9:0.9:22|41:0.10|0.06")
    subprocess.run([ff, "-y", "-loglevel", "error", "-i", bruto, "-af", filtro, "-ar", str(SR), "-ac", "1", saida],
                   check=True)
    b, _ = sf.read(saida, dtype="float32")
    b = aparar(b)
    rms = np.sqrt(np.mean(b ** 2)) + 1e-9
    b = b * (NIVEL_RMS / rms)
    pico = np.abs(b).max()
    return b * (0.95 / pico) if pico > 0.95 else b


def gerar_2(texto, extra, seed):
    """Antonio 2.0: frase por frase, ritmo/tom variando, pausas de gente, ar de sala, tratamento."""
    rnd = random.Random(seed)
    frases = frases_de(texto)
    partes = []
    for k, f in enumerate(frases):
        curta = len(f) < 22
        rate = min(RATE_MAX, RATE_BASE_2 + extra + rnd.randint(-3, 5) + (4 if curta else 0))
        pitch = rnd.randint(-3, 2) - (2 if k == len(frases) - 1 else 0)
        partes.append(aparar(tts(f, rate, pitch), 0.02, 0.04))
        if k < len(frases) - 1:
            pausa = rnd.uniform(0.16, 0.30) if curta else rnd.uniform(0.24, 0.42)
            partes.append(np.zeros(int(pausa * SR), dtype="float32"))
    a = np.concatenate(partes)
    a += (np.random.default_rng(seed).standard_normal(len(a)) * 10 ** (-62 / 20)).astype("float32")
    return tratar(a)


def gerar_classico(texto, extra):
    return aparar(tts(texto, RATE_BASE + extra))


def gerar(texto, extra, seed, saida):
    a = gerar_2(texto, extra, seed) if estilo != "classico" else gerar_classico(texto, extra)
    sf.write(saida, a, SR)
    return len(a) / SR


for k, f in enumerate(falas, 1):
    vaga = (falas[k]["t"] if k < len(falas) else rot["fim"]) - f["t"] - FOLGA
    saida = os.path.join(fonte, "voz", f"l{k}.wav")
    extra = 0
    d = gerar(f["texto"], extra, k, saida)
    while d > vaga and extra < RATE_MAX:  # acelera aos poucos até caber
        extra = min(RATE_MAX, extra + max(4, int(np.ceil((d / vaga - 1) * 100))))
        d = gerar(f["texto"], extra, k, saida)
    aviso = "  << NÃO CABE: aumente o intervalo no roteiro" if d > vaga else ""
    print(f"l{k}: {d:.2f}s de {vaga:.2f}s (+{extra}% extra){aviso}")
print(f"Voz: {voz} ({'Antonio 2.0' if estilo != 'classico' else 'clássico'})")
