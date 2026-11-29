#!/usr/bin/env python3
"""Bande-son 100 % synthétisée (numpy/scipy) pour le film LKDV.

Lit cues.json, exporté par la composition elle-même (window.CUES) : chaque
événement visuel déclare son SFX, la musique suit la grille BPM. Rien n'est
échantillonné : kick, hats, clap, basse sidechainée, pad, arpèges, et tous les
bruitages UI (ticks, pops, whips, clavier, cœurs, pings...) sont calculés.
Usage : python3 audio.py cues.json sortie.wav
"""
import json
import sys
import wave

import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
data = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
DUR = data["duration"]
BEAT = 60.0 / data["bpm"]
BARS = BEAT * 4
N = int(SR * DUR)
rng = np.random.default_rng(2026)
music = np.zeros((2, N))
sfx = np.zeros((2, N))


# ------------------------------------------------------------------ outils
def tt(d):
    return np.arange(max(1, int(d * SR))) / SR


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x)


def noise(d):
    return rng.uniform(-1, 1, max(1, int(d * SR)))


def sweep(f0, f1, d):
    t = tt(d)
    return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR)


def fade(sig, a=0.002, r=0.01):
    s = sig.copy()
    na, nr = min(len(s), int(a * SR)), min(len(s), int(r * SR))
    if na:
        s[:na] *= np.linspace(0, 1, na)
    if nr:
        s[-nr:] *= np.linspace(1, 0, nr)
    return s


def pad_to(x, n):
    return np.pad(x, (0, max(0, n - len(x))))[:n]


def add(bus, sig, t, gain=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= N or len(sig) == 0:
        return
    if i < 0:
        sig, i = sig[-i:], 0
    n = min(len(sig), N - i)
    a = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    bus[0, i:i + n] += sig[:n] * gain * np.cos(a) * 1.4142
    bus[1, i:i + n] += sig[:n] * gain * np.sin(a) * 1.4142


# ------------------------------------------------------------------ SFX
def s_tick(p=1.0):
    t = tt(0.07)
    body = np.sin(2 * np.pi * 2300 * p * t) * np.exp(-t / 0.007)
    low = np.sin(2 * np.pi * 1100 * p * t) * np.exp(-t / 0.016) * 0.35
    air = filt(noise(0.07), "high", 5000) * np.exp(-t / 0.0018) * 0.7
    return fade(body + low + air, 0.0003, 0.01) * 0.55


def s_key(p=1.0):  # frappe clavier douce
    t = tt(0.05)
    c = filt(noise(0.05), "band", [1800 * p, 6000]) * np.exp(-t / 0.004)
    b = np.sin(2 * np.pi * 420 * p * t) * np.exp(-t / 0.01) * 0.4
    return fade(c * 0.6 + b, 0.0002, 0.01) * 0.5


def s_pop(p=1.0):
    t = tt(0.16)
    f = 420 * p * (1 + 1.6 * (1 - np.exp(-t / 0.018)))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05)
    return fade(s, 0.0015, 0.02) * 0.5 + pad_to(s_tick(p * 1.3), len(t)) * 0.45


def s_slam(p=1.0):
    t = tt(0.5)
    thump = sweep(140, 42, 0.5) * np.exp(-t / 0.13)
    crack = filt(noise(0.5), "low", 3500) * np.exp(-t / 0.035)
    snap = filt(noise(0.5), "band", [1800, 7000]) * np.exp(-t / 0.012)
    return fade(thump * 0.9 + crack * 0.45 + snap * 0.35 + pad_to(s_tick(p), len(t)) * 0.9, 0.0005, 0.05)


def s_whoosh(p=1.0, d=0.55):
    t = tt(d)
    n = noise(d)
    lo = filt(n, "band", [250 * p, 1200 * p])
    hi = filt(n, "band", [min(1500 * p, 9000), min(7000 * p, 16000)])
    x = np.clip(t / (d * 0.33), 0, 1)
    env = np.where(t < d * 0.3, (t / (d * 0.3)) ** 2.2, np.exp(-(t - d * 0.3) / (d * 0.17)))
    return fade((lo * (1 - x) + hi * x) * env, 0.002, 0.05) * 0.85


def s_whip():  # passage de slate : souffle court + claquement
    t = tt(0.35)
    n = filt(noise(0.35), "band", [900, 9000]) * np.where(t < 0.08, (t / 0.08) ** 2, np.exp(-(t - 0.08) / 0.05))
    return fade(n * 0.9 + pad_to(s_tick(0.8), len(t)) * 0.5, 0.001, 0.04)


def s_thud():
    t = tt(0.4)
    return fade(sweep(110, 38, 0.4) * np.exp(-t / 0.1) + filt(noise(0.4), "low", 900) * np.exp(-t / 0.02) * 0.5, 0.0005, 0.05) * 0.9


def s_tap():
    t = tt(0.12)
    c = np.sin(2 * np.pi * 1300 * t) * np.exp(-t / 0.006)
    b = np.sin(2 * np.pi * 170 * t) * np.exp(-t / 0.03)
    return fade(c * 0.6 + b * 0.8 + filt(noise(0.12), "high", 3000) * np.exp(-t / 0.002) * 0.4, 0.0003, 0.02) * 0.75


def s_chime(p=1.0):
    t = tt(1.3)
    s = sum(np.sin(2 * np.pi * f * p * t) * a * np.exp(-t / tau) for f, a, tau in [(880, 0.5, 0.5), (1318.5, 0.45, 0.6), (1975.5, 0.3, 0.45), (2637, 0.15, 0.25)])
    return fade(s, 0.002, 0.1) * 0.42 + pad_to(s_pop(1.5), len(t)) * 0.6


def s_check():
    t = tt(0.3)
    a = np.sin(2 * np.pi * 1046.5 * t) * np.exp(-t / 0.08) * (t < 0.1)
    b = np.sin(2 * np.pi * 1568 * t) * np.exp(-np.maximum(t - 0.08, 0) / 0.12) * (t >= 0.08)
    return fade((a + b) * 0.5, 0.001, 0.03) + pad_to(s_tick(1.4), len(t)) * 0.4


def s_heart(p=1.0):
    t = tt(0.22)
    s = np.sin(2 * np.pi * np.cumsum(600 * p * (1 + 0.8 * t / 0.22)) / SR) * np.exp(-t / 0.06)
    return fade(s * 0.5, 0.002, 0.03) + pad_to(s_pop(p * 1.4), len(t)) * 0.5


def s_notif():
    t = tt(0.6)
    a = np.sin(2 * np.pi * 1318.5 * t) * np.exp(-t / 0.15)
    b = np.sin(2 * np.pi * 1760 * t) * np.exp(-np.maximum(t - 0.11, 0) / 0.2) * (t > 0.11)
    return fade((a + b) * 0.45, 0.002, 0.05)


def s_ping(p=1.0):  # sonar (suivi en direct)
    t = tt(1.0)
    s = np.sin(2 * np.pi * 1760 * p * t) * np.exp(-t / 0.25) + np.sin(2 * np.pi * 2640 * p * t) * np.exp(-t / 0.12) * 0.3
    return fade(s * 0.4, 0.002, 0.1)


def s_ring(d=0.8):  # anneau qui se remplit : glissando doux
    t = tt(d)
    s = sweep(500, 1500, d) * np.minimum(t / 0.05, 1) * np.exp(-np.maximum(t - d * 0.8, 0) / 0.05)
    return fade(s * 0.16, 0.005, 0.03)


def s_counter(d=0.4, n=8):
    out = np.zeros(int((d + 0.1) * SR))
    for i in range(n):
        u = i / max(n - 1, 1)
        ti = d * (1 - (1 - u) ** 2)
        tk = s_tick(1.0 + 0.6 * u)
        j = int(ti * SR)
        out[j:j + len(tk)] += tk[: len(out) - j] * 0.55
    return out


def s_fly(d):  # survol : souffle grave qui s'ouvre en descendant vers le relief
    t = tt(d)
    x = t / d
    n = noise(d)
    lo = filt(n, "band", [120, 700]) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.6 * t))
    hi = filt(n, "band", [1500, 6000]) * x ** 2
    env = np.minimum(t / 0.4, 1) * (1 - np.clip((t - d + 0.4) / 0.4, 0, 1)) + 0.0
    sub = np.sin(2 * np.pi * np.cumsum(70 - 25 * x) / SR) * 0.3
    return fade((lo * 0.5 + hi * 0.35 + sub) * env, 0.05, 0.1) * 0.7


def s_spin(d):  # rotation du sac : cliquetis de crans réguliers
    out = np.zeros(int(d * SR) + 4000)
    k = 0
    for ti in np.arange(0, d, 0.11):
        tk = s_tick(0.75 + 0.03 * (k % 5)) * 0.35
        j = int(ti * SR)
        out[j:j + len(tk)] += tk
        k += 1
    return out


def s_riser(d):
    t = tt(d)
    x = t / d
    return fade(filt(noise(d), "high", 1500) * x ** 2.5 * 0.55 + sweep(180, 2200, d) * x ** 2 * 0.35, 0.01, 0.004)


def s_swell(d):
    t = tt(d)
    x = t / d
    return fade(filt(noise(d), "band", [300, 2500]) * x ** 2 * 0.25 + np.sin(2 * np.pi * 55 * t) * np.minimum(t / 0.3, 1) * 0.35, 0.05, 0.05)


def s_impact():
    t = tt(2.6)
    boom = sweep(62, 30, 2.6) * np.exp(-t / 0.55)
    body = filt(noise(2.6), "low", 2500) * np.exp(-t / 0.16)
    crash = filt(noise(2.6), "high", 5500) * np.exp(-t / 0.9) * 0.22
    stab = np.zeros_like(t)
    for f in (110, 220, 261.63, 329.63, 493.88):
        ph = 2 * np.pi * f * t
        stab += (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) / 1.75
    return fade(boom * 1.1 + body * 0.7 + crash + filt(stab, "low", 1800) * np.exp(-t / 0.8) * 0.16, 0.0005, 0.2)


def s_cut(p=1.0):
    t = tt(0.15)
    snare = filt(noise(0.15), "band", [1200, 6500]) * np.exp(-t / 0.035)
    tone = np.sin(2 * np.pi * 210 * p * t) * np.exp(-t / 0.03)
    return fade(snare * 0.45 + tone * 0.35 + pad_to(s_tick(p * 1.1), len(t)) * 0.9, 0.0003, 0.02)


def s_shimmer():
    t = tt(1.4)
    s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.5) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t + i)) for i, f in enumerate([2093, 2637, 3136, 3951]))
    return fade(s * 0.08, 0.05, 0.3)


def render_cue(c):
    k, p, g, t0 = c["sfx"], c.get("pitch", 1.0), c.get("gain", 1.0), c["t"]
    pan = float(np.clip((p - 1.2) * 0.8, -0.45, 0.45))
    table = {
        "tick": (lambda: s_tick(p), 0.95), "key": (lambda: s_key(p), 0.7), "pop": (lambda: s_pop(p), 0.85),
        "slam": (lambda: s_slam(p), 0.9), "whoosh": (lambda: s_whoosh(p), 0.7), "whip": (s_whip, 0.85),
        "thud": (s_thud, 0.9), "tap": (s_tap, 0.95), "chime": (lambda: s_chime(p), 0.75), "check": (s_check, 0.9),
        "heart": (lambda: s_heart(p), 0.7), "notif": (s_notif, 0.8), "ping": (lambda: s_ping(p), 0.7),
        "ring": (lambda: s_ring(c.get("dur", 0.8)), 1.0), "counter": (lambda: s_counter(c.get("dur", 0.4), c.get("n", 8)), 0.8),
        "fly": (lambda: s_fly(c.get("dur", 3.0)), 0.9), "spin": (lambda: s_spin(c.get("dur", 2.0)), 0.8),
        "riser": (lambda: s_riser(c.get("dur", 1.0)), 0.8), "swell": (lambda: s_swell(c.get("dur", 2.0)), 0.8),
        "impact": (s_impact, 1.0), "cut": (lambda: s_cut(p), 0.85), "shimmer": (s_shimmer, 0.9),
    }
    if k not in table:
        raise SystemExit("sfx inconnu : " + k)
    fn, base = table[k]
    if k == "whoosh":
        t0 -= 0.08
    add(sfx, fn(), t0, base * g, pan)


# ------------------------------------------------------------------ musique
def kick():
    t = tt(0.42)
    s = np.sin(2 * np.pi * np.cumsum(48 + 110 * np.exp(-t / 0.035)) / SR) * np.exp(-t / 0.22)
    return fade(s + filt(noise(0.42), "high", 2500) * np.exp(-t / 0.003) * 0.25, 0.0003, 0.03)


def hat(open_=False):
    d = 0.2 if open_ else 0.06
    t = tt(d)
    return fade(filt(noise(d), "high", 7500) * np.exp(-t / (0.06 if open_ else 0.014)), 0.0003, 0.01)


def clap():
    t = tt(0.25)
    env = np.exp(-t / 0.09)
    for o in (0.0, 0.011, 0.022):
        env += np.where(t >= o, np.exp(-(t - o) / 0.006), 0) * 0.6
    return fade(filt(noise(0.25), "band", [900, 5000]) * env * 0.5 + np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.04) * 0.3, 0.0003, 0.03)


CH = {"Am": ([220.0, 261.63, 329.63, 493.88], 110.0), "F": ([174.61, 220.0, 261.63, 329.63], 87.31),
      "C": ([196.0, 261.63, 329.63, 392.0], 130.81), "G": ([196.0, 246.94, 293.66, 392.0], 98.0),
      "Dm": ([146.83, 220.0, 293.66, 349.23], 73.42), "E": ([164.81, 207.65, 246.94, 329.63], 82.41)}
PROG = ["Am", "F", "C", "G", "Am", "F", "Dm", "E"]


def pad(chord, d, gain):
    t = tt(d)
    s = np.zeros_like(t)
    for f in CH[chord][0]:
        for det in (-0.12, 0.0, 0.13):
            ph = 2 * np.pi * f * (1 + det / 100) * t + rng.uniform(0, 6.28)
            s += np.sin(ph) + 0.3 * np.sin(2 * ph)
    return fade(filt(s / 12, "low", 1400), 0.15, 0.25) * gain


def bass_note(f, d):
    t = tt(d)
    ph = 2 * np.pi * f * t
    return fade(filt(np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph), "low", 520) * np.exp(-t / 0.18), 0.003, 0.02)


def pluck(f, d=0.22):
    t = tt(d)
    ph = 2 * np.pi * f * t
    return fade((np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * np.exp(-t / 0.075), 0.001, 0.02)


# Sections (en temps) — mêmes bornes que les chapitres de la composition
S_INTRO, S_GROOVE, S_BREAK0, S_BREAK1, S_VALUES, S_END = 0, 12, 112, 118, 136, 144
TOTAL_BEATS = int(DUR / BEAT)
K, HC, HO, CL = kick(), hat(), hat(True), clap()
duck = np.ones(N)
harm = np.zeros((2, N))
for b in range(TOTAL_BEATS):
    t = b * BEAT
    in_groove = S_GROOVE <= b < S_VALUES + 8 and not (S_BREAK0 <= b < S_BREAK1)
    if in_groove:
        add(music, K, t, 0.75)
        add(music, HC, t + BEAT / 2, 0.2, 0.3)
        if b % 2 == 1 and b >= S_GROOVE + 4:
            add(music, CL, t, 0.4, -0.1)
        i = int(t * SR)
        n = min(int(0.32 * SR), N - i)
        duck[i:i + n] = np.minimum(duck[i:i + n], 1 - 0.75 * np.exp(-np.arange(n) / (0.07 * SR)))
    if S_BREAK0 <= b < S_BREAK1:  # respiration sur « Messages » : batterie coupée, hats feutrés
        add(music, HC, t + BEAT / 2, 0.1, 0.3)
    if S_VALUES <= b < S_END:  # 16es de hats : la tension monte
        for q in range(4):
            add(music, HC, t + q * BEAT / 4, 0.09 if q % 2 else 0.06, -0.35)
    if b in (S_END + 4, S_END + 6, S_END + 8):
        add(music, K, t, 0.4)
# harmonie : progression de 8 mesures en boucle
for bar in range(int(np.ceil(TOTAL_BEATS / 4))):
    t0 = bar * BARS
    b0 = bar * 4
    ch = PROG[bar % len(PROG)] if b0 < S_END else "Am"
    g = 0.07 if b0 < S_GROOVE else 0.075 if b0 < S_END else 0.14
    add(harm, pad(ch, BARS + 0.25, g), t0, 1.0)
    if S_GROOVE <= b0 < S_END:
        root = CH[ch][1]
        for j in range(8):
            add(harm, bass_note(root * (2 if j % 4 == 3 else 1), BEAT / 2), t0 + j * BEAT / 2, 0.36)
        dense = 4 if b0 >= 80 else 2
        notes = [f * 2 for f in CH[ch][0]]
        for j in range(4 * dense):
            add(harm, pluck(notes[j % 4]), t0 + j * BEAT * 4 / (4 * dense), 0.055, 0.4 if j % 2 else -0.4)
for j, x in enumerate(np.arange(S_END * BEAT + 2 * BEAT, DUR - 0.8, BEAT / 2)):
    add(harm, pluck(CH["Am"][0][j % 4] * 2, 0.4), x, 0.06 * max(0, 1 - (x - S_END * BEAT) / 6), 0.4 if j % 2 else -0.4)
# arpège d'intro après l'impact du logo (temps 5 → 12) : pas de creux
for j, x in enumerate(np.arange(5 * BEAT, S_GROOVE * BEAT, BEAT / 2)):
    add(harm, pluck(CH["Am"][0][(j * 3) % 4] * 2, 0.35), x, 0.1 * min(1, (x - 5 * BEAT) / (3 * BEAT) + 0.4), 0.4 if j % 2 else -0.4)
    if x >= 8 * BEAT:
        add(music, HC, x + BEAT / 4, 0.12, 0.3)
for b in (8, 9, 10, 11):  # pulsation feutrée : élan vers la plongée
    add(music, K, b * BEAT, 0.35 + 0.08 * (b - 8))
# note grave tenue sur la fin
tf = tt(DUR - S_END * BEAT)
add(harm, fade(np.sin(2 * np.pi * 55 * tf) * np.minimum(tf / 0.8, 1) * 0.12, 0.3, 1.0), S_END * BEAT)
harm *= duck
# filtre qui « s'ouvre » au début de chaque chapitre (sensation de transition)
gate = np.ones(N)
i0, i1 = int((S_VALUES + 7) * BEAT * SR), int(S_END * BEAT * SR)
gate[i0:i1] = np.linspace(1, 0.2, i1 - i0)
music = (music + harm) * gate

for c in data["cues"]:
    render_cue(c)

mix = music * 0.7 + sfx
mix = filt(mix, "high", 28)
mix = np.tanh(mix * 1.3) / np.tanh(1.3)
mix *= 10 ** (-1 / 20) / np.max(np.abs(mix))
tail = int(0.6 * SR)
mix[:, -tail:] *= np.linspace(1, 0, tail)
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
print(f"{OUT}: {DUR}s, {len(data['cues'])} cues")
