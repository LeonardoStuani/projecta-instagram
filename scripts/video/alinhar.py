"""Sincronia palavra a palavra: reconhece a narração com o faster-whisper (local, modelo em ferramentas/modelos)
e casa cada palavra do roteiro com o tempo em que ela é dita. Usado por voz_externa.py (cortes das falas) e
trilha.py (legendas). Sem o modelo, devolve None e quem chamou usa o método antigo (pausas/proporção)."""
import difflib, os, re, unicodedata
import numpy as np

MODELOS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../ferramentas/modelos"))


def _norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)


def reconhecer(x, sr):
    """x: áudio mono float32. Devolve [(início, fim, palavra)] em segundos ou None."""
    try:
        os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
        from faster_whisper import WhisperModel
    except Exception:
        return None
    t = np.arange(int(len(x) * 16000 / sr)) / 16000
    x16 = np.interp(t, np.arange(len(x)) / sr, x).astype("float32")
    m = WhisperModel("small", device="cpu", compute_type="int8", download_root=MODELOS)
    segs, _ = m.transcribe(x16, language="pt", word_timestamps=True, vad_filter=False)
    return [(w.start, w.end, w.word.strip()) for s in segs for w in s.words]


def casar(falas_texto, reconhecidas):
    """falas_texto: lista de textos do roteiro. Devolve, por fala, [(palavra, início, fim)] no tempo do áudio."""
    roteiro = [(k, w) for k, txt in enumerate(falas_texto) for w in txt.split()]
    a = [_norm(w) for _, w in roteiro]
    b = [_norm(w) for _, _, w in reconhecidas]
    tempo = [None] * len(roteiro)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for j in range(blk.size):
            s, e, _ = reconhecidas[blk.b + j]
            tempo[blk.a + j] = (s, e)
    # palavras que o reconhecimento escreveu diferente (números, nomes): divide o buraco entre elas
    i = 0
    while i < len(tempo):
        if tempo[i] is None:
            j = i
            while j < len(tempo) and tempo[j] is None:
                j += 1
            ini = tempo[i - 1][1] if i > 0 else (reconhecidas[0][0] if reconhecidas else 0)
            fim = tempo[j][0] if j < len(tempo) else (reconhecidas[-1][1] if reconhecidas else ini + 0.4 * (j - i))
            if fim <= ini:
                fim = ini + 0.25 * (j - i)
            pesos = [len(roteiro[k][1]) + 1 for k in range(i, j)]
            acc = ini
            for k, p in zip(range(i, j), pesos):
                d = (fim - ini) * p / sum(pesos)
                tempo[k] = (acc, acc + d); acc += d
            i = j
        else:
            i += 1
    out = [[] for _ in falas_texto]
    for (k, w), (s, e) in zip(roteiro, tempo):
        out[k].append((w, float(s), float(e)))
    return out
