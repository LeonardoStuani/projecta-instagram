"""Usa uma narração pronta (ex.: gerada no Muse, que não tem API) no lugar da voz do Antonio.

Uso: python scripts/video/voz_externa.py posts/<pasta> <narracao.mp3> [--folga 0.3] [--manter-tempos]
(--manter-tempos: para Reel do molde antigo, sem fonte/cenas.json; a voz entra nos tempos que já existem)
Lê  posts/<pasta>/fonte/roteiro.json: as "falas" precisam ter o MESMO texto que a narração diz, na mesma ordem.
Corta o áudio entre as falas pelo tempo real das palavras (faster-whisper, alinhar.py); sem o modelo, pelas pausas.
Grava fonte/voz/palavras.json (legendas sincronizadas no trilha.py).
grava fonte/voz/l1..lN.wav e reescreve no roteiro o "t" de cada fala, o "fim", a batida e os efeitos,
para as cenas acompanharem a voz. Depois: node scripts/video/reel-cenas.mjs posts/<pasta> --sem-voz
"""
import json, os, subprocess, sys
import numpy as np
import soundfile as sf
import imageio_ffmpeg

SR = 48000
pasta, arq = sys.argv[1], sys.argv[2]
folga = float(sys.argv[sys.argv.index("--folga") + 1]) if "--folga" in sys.argv else 0.3
fonte = os.path.join(pasta, "fonte")
rp = os.path.join(fonte, "roteiro.json")
rot = json.load(open(rp, encoding="utf-8"))
falas = rot["falas"]
n = len(falas)

# 1) decodifica para 48 kHz mono
os.makedirs(os.path.join(fonte, "voz"), exist_ok=True)
tmp = os.path.join(fonte, "voz", "externa.wav")
r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", arq, "-ac", "1", "-ar", str(SR), tmp],
                   capture_output=True, text=True, errors="ignore")
if r.returncode:
    sys.exit("ffmpeg falhou: " + r.stderr[-500:])
x, _ = sf.read(tmp, dtype="float32")

# 2) energia em janelas de 20 ms -> trechos de silêncio (>= 0,25 s)
J = int(SR * 0.02)
env = np.sqrt(np.convolve(x ** 2, np.ones(J) / J, mode="same"))
lim = max(env.max() * 0.03, 1e-4)
fala = env > lim
ini = int(np.argmax(fala)); fim_ = len(fala) - int(np.argmax(fala[::-1]))
def achar_pausas(minimo):
    out, k = [], ini
    while k < fim_:
        if not fala[k]:
            j = k
            while j < fim_ and not fala[j]:
                j += 1
            if (j - k) / SR >= minimo:
                out.append(((k + j) // 2, (j - k) / SR))
            k = j
        else:
            k += 1
    return out


# 2b) sincronia palavra a palavra (faster-whisper). Se der certo, os cortes caem entre a última palavra
#     de uma fala e a primeira da seguinte, e as legendas usam o tempo real de cada palavra.
import alinhar
_rec = None if "--sem-whisper" in sys.argv else alinhar.reconhecer(x, SR)
palavras = alinhar.casar([f["texto"] for f in falas], _rec) if _rec else None
pausas = []
for minimo in (0.25, 0.18, 0.12, 0.08):  # frases curtas emendadas: aceita pausas menores
    pausas = achar_pausas(minimo)
    if len(pausas) >= n - 1:
        break
if palavras is None and len(pausas) < n - 1:
    sys.exit(f"A narração tem {len(pausas) + 1} trechos e o roteiro {n} falas. Confira se o texto é o mesmo.")

# 3) escolhe n-1 pausas: perto da proporção de texto de cada fala, em ordem, preferindo pausas longas
chars = np.cumsum([len(f["texto"]) for f in falas])[:-1] / sum(len(f["texto"]) for f in falas)
alvos = ini + chars * (fim_ - ini)
cortes, usadas = [], -1
for i, a in enumerate([] if palavras else alvos):
    restantes = n - 1 - i - 1
    cand = [(abs(p - a) / SR - 0.4 * d, idx) for idx, (p, d) in enumerate(pausas)
            if idx > usadas and idx < len(pausas) - restantes]
    _, idx = min(cand)
    cortes.append(pausas[idx][0]); usadas = idx
if palavras:
    cortes = [int((palavras[i][-1][2] + palavras[i + 1][0][1]) / 2 * SR) for i in range(n - 1)]
lim_ = [ini] + cortes + [fim_]
print("cortes por", "palavra (whisper)" if palavras else "pausa")


def salvar_palavras(inicios, escalas):
    """Grava fonte/voz/palavras.json: por fala, [palavra, início, fim] em segundos a partir do começo do clipe."""
    if not palavras:
        p = os.path.join(fonte, "voz", "palavras.json")
        if os.path.exists(p): os.remove(p)
        return
    out = [[[w, round(max(0, (s - i0) / k), 3), round(max(0, (e - i0) / k), 3)] for w, s, e in pal]
           for pal, i0, k in zip(palavras, inicios, escalas)]
    json.dump(out, open(os.path.join(fonte, "voz", "palavras.json"), "w", encoding="utf-8"), ensure_ascii=False)

# 4a) --manter-tempos (Reel do molde antigo, com animação presa aos tempos): cada fala entra no "t" que já existe;
#     se não couber até a próxima, acelera um pouco (até 25%) sem mudar o tom.
if "--manter-tempos" in sys.argv:
    FF = imageio_ffmpeg.get_ffmpeg_exe()
    inicios, escalas = [], []
    for i in range(n):
        seg = x[lim_[i]:lim_[i + 1]]
        e = np.abs(seg) > lim
        a, b = int(np.argmax(e)), len(e) - int(np.argmax(e[::-1]))
        a0 = max(0, a - int(SR * 0.03))
        seg = seg[a0:min(len(seg), b + int(SR * 0.08))]
        inicios.append((lim_[i] + a0) / SR); escalas.append(1.0)
        vaga = (falas[i + 1]["t"] if i + 1 < n else rot["fim"]) - falas[i]["t"] - 0.15
        out = os.path.join(fonte, "voz", f"l{i + 1}.wav")
        sf.write(out, seg, SR)
        dur = len(seg) / SR
        if dur > vaga:
            f = dur / vaga
            if f > 1.25:
                print(f"AVISO l{i + 1}: a fala tem {dur:.1f}s e a vaga {vaga:.1f}s; acelerei só 25% (vai encostar na próxima).")
                f = 1.25
            tmp2 = out + ".tmp.wav"
            subprocess.run([FF, "-y", "-loglevel", "error", "-i", out, "-filter:a", f"atempo={f:.3f}", tmp2], check=True)
            os.replace(tmp2, out)
            escalas[-1] = f
        print(f"l{i + 1} em {falas[i]['t']:5.2f}s  {dur:4.1f}s de {vaga:4.1f}s" + (f"  (acelerada {min(dur / vaga, 1.25):.2f}x)" if dur > vaga else ""))
    rot["voz"] = "externa: " + os.path.basename(arq)
    json.dump(rot, open(rp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    salvar_palavras(inicios, escalas)
    os.remove(tmp)
    sys.exit(0)

# 4) grava cada fala e o novo tempo
ts, inicios = [], []
for i in range(n):
    seg = x[lim_[i]:lim_[i + 1]]
    e = np.abs(seg) > lim
    a, b = int(np.argmax(e)), len(e) - int(np.argmax(e[::-1]))
    a, b = max(0, a - int(SR * 0.03)), min(len(seg), b + int(SR * 0.08))
    sf.write(os.path.join(fonte, "voz", f"l{i + 1}.wav"), seg[a:b], SR)
    inicios.append((lim_[i] + a) / SR)
    ts.append(round(folga + (lim_[i] + a - ini) / SR, 2))
    falas[i]["t"] = ts[-1]
fim_voz = folga + (fim_ - ini) / SR
rot["fim"] = round(max(fim_voz + 1.6, ts[-1] + 4.0), 2)
rot["drop"] = ts[1] if n > 1 else ts[0]
rot["corte_batida"] = ts[-1]
rot["sfx"] = [{"t": max(0.05, ts[0] - 0.05), "tipo": "clique", "g": 0.5}] + \
             [{"t": round(t - 0.1, 2), "tipo": "whoosh", "g": 0.4} for t in ts[1:-1]] + \
             ([{"t": round(ts[-1] - 0.1, 2), "tipo": "impacto", "g": 0.5}] if n > 1 else [])
rot["voz"] = "externa: " + os.path.basename(arq)
json.dump(rot, open(rp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
salvar_palavras(inicios, [1.0] * n)
os.remove(tmp)
for i, f in enumerate(falas, 1):
    print(f"l{i} em {f['t']:5.2f}s  {f['texto'][:60]}")
print(f"fim {rot['fim']}s · {len(pausas)} pausas achadas, {n - 1} usadas")
