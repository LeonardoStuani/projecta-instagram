"""Trilha original do showreel (sintetizada aqui, sem música de terceiros: licença própria da Projecta).
120 BPM: todo corte do roteiro (1,5 · 4,0 · 5,5 · 8,0 ...) cai exatamente numa batida.
Uso: python trilha_showreel.py <saida.wav>
"""
import sys
import numpy as np
import soundfile as sf

SR = 48000
DUR = 32.6
N = int(DUR * SR)
BEAT = 0.5
rng = np.random.default_rng(11)
L = np.zeros(N); R = np.zeros(N)


def put(sig, t, gl=1.0, gr=None):
    i = int(t * SR)
    if i >= N: return
    s = sig[: N - i]
    L[i:i + len(s)] += s * gl
    R[i:i + len(s)] += s * (gl if gr is None else gr)


def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(t / a, 1) * np.exp(-t / d)


def lp(x, k):  # passa-baixa simples por média móvel exponencial (via cumsum em blocos curtos)
    k = max(1, int(k))
    c = np.cumsum(np.concatenate([np.zeros(k), x]))
    return (c[k:] - c[:-k]) / k


def kick():
    n = int(.35 * SR); t = np.arange(n) / SR
    f = 48 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .16) * 1.0


def clap():
    n = int(.25 * SR); x = rng.standard_normal(n)
    x = x - lp(x, 6)
    e = env(n, .001, .07)
    for o in (.0, .012, .024):
        e[int(o * SR):] += env(n - int(o * SR), .0005, .01) * .6
    return x * e * .32


def hat(open_=False):
    n = int((.18 if open_ else .05) * SR); x = rng.standard_normal(n)
    x = x - lp(x, 3)
    return x * env(n, .0005, .06 if open_ else .012) * (.16 if open_ else .11)


def saw(f, n):
    t = np.arange(n) / SR
    s = np.zeros(n)
    for h in range(1, 9):
        s += np.sin(2 * np.pi * f * h * t) / h
    return s


def bass(f, dur):
    n = int(dur * SR)
    return lp(saw(f, n), 10) * env(n, .004, dur * .6) * .32


def pluck(f, dur=.22):
    n = int(dur * SR)
    return lp(saw(f, n), 4) * env(n, .002, .09) * .09


def impact():
    n = int(1.4 * SR); t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(40 + 80 * np.exp(-t * 10)) / SR) * env(n, .001, .5)
    nz = rng.standard_normal(n); nz = lp(nz, 3) * env(n, .001, .25)
    return boom * .8 + nz * .25


def riser(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n); nz = nz - lp(nz, 2 + int(20 * 1))
    sw = np.sin(2 * np.pi * np.cumsum(200 + 1400 * (t / dur) ** 2) / SR)
    e = (t / dur) ** 2.2
    return (nz * .10 + sw * .05) * e


def whoosh(dur=.4):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n); nz = nz - lp(nz, 4)
    return nz * np.sin(np.pi * t / dur) ** 2 * .16


# acordes em lá menor: Am F C G (1 compasso = 2 s)
ROOTS = [55.0, 43.65, 65.41, 49.0]
ARP = [[220, 261.6, 329.6, 440], [174.6, 220, 261.6, 349.2], [261.6, 329.6, 392, 523.3], [196, 246.9, 293.7, 392]]

# 0–1,5: quarto escuro (zumbido grave) + subida até o primeiro corte
n0 = int(1.6 * SR); t0 = np.arange(n0) / SR
put(np.sin(2 * np.pi * 55 * t0) * .12 * np.minimum(t0 / .4, 1) * np.exp(-np.maximum(t0 - 1.3, 0) * 12), 0)
put(riser(1.5), 0)

# 1,5–4,0: carregador — bumbo seco + chimbal, filtro abrindo, subida até o 99%
for b in np.arange(1.5, 4.0, BEAT):
    put(kick() * .7, b)
for s in np.arange(1.5, 4.0, BEAT / 4):
    put(hat() * (.5 + .5 * (s - 1.5) / 2.5), s, .8, 1.0)
for i, s in enumerate(np.arange(1.5, 4.0, BEAT / 2)):
    put(pluck(ARP[0][i % 4] * 2) * .6, s, 1.0, .7)
put(riser(2.5) * 1.3, 1.5)

# seções cheias (drop) e respiros
full = [(4.0, 24.5), (27.0, 30.0)]
light = [(24.5, 27.0), (30.0, 32.4)]


def groove(a, b, lightness=1.0, kicks=True):
    for b0 in np.arange(a, b - 1e-6, BEAT):
        bar = int(b0 // 2) % 4; beat_in_bar = int(round((b0 % 2) / BEAT))
        if kicks: put(kick() * lightness, b0)
        if beat_in_bar in (1, 3): put(clap() * lightness, b0, .95, 1.0)
        put(hat(True) * lightness, b0 + BEAT / 2, .85, 1.0)
        put(bass(ROOTS[bar], BEAT / 2 * .9) * lightness, b0 + BEAT / 2)
        put(bass(ROOTS[bar] * 2, BEAT / 4 * .9) * .5 * lightness, b0 + BEAT * .75)
    for i, s in enumerate(np.arange(a, b - 1e-6, BEAT / 4)):
        put(hat() * (1.0 if i % 2 else .55) * lightness, s, 1.0, .8)
        bar = int(s // 2) % 4
        put(pluck(ARP[bar][(i * 3) % 4] * (2 if (i // 8) % 2 else 1)) * lightness, s, .7 if i % 2 else 1.0, 1.0 if i % 2 else .7)


for a, b in full: groove(a, b)
# 24,5–27: respiro com caixa acelerando até a marca
groove(24.5, 26.0, .55, kicks=False)
for k, s in enumerate(np.arange(26.0, 27.0, BEAT / 4)):
    put(clap() * (.35 + .65 * k / 8), s)
put(riser(2.5) * 1.2, 24.5)
# 30–32,6: CTA, batida mais leve e cauda
groove(30.0, 32.0, .6)
put(impact() * .6, 32.0)

# impactos nos cortes de capítulo e marca; whoosh antes das interfaces
for t in (4.0, 27.0): put(impact() * 1.1, t)
for t in (5.5, 11.0, 16.5, 22.0, 24.5, 30.0): put(impact() * .6, t)
for t in (8.0, 13.0, 18.5): put(whoosh(), t - .3, 1.0, .8)

mix = np.stack([L, R], 1)
mix = np.tanh(mix * 1.2) / 1.2
fade = np.ones(N); fn = int(.5 * SR); fade[-fn:] = np.linspace(1, 0, fn) ** 2
mix *= fade[:, None]
mix /= np.abs(mix).max() * 1.12
sf.write(sys.argv[1], mix.astype('float32'), SR)
print('trilha ok', DUR, 's')
