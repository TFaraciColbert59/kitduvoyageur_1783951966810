#!/usr/bin/env python3
"""Bande-son 100 % synthétisée (numpy/scipy) pour la pub LKDV.

Lit le même timeline.json que la composition visuelle : chaque cue déclenche
son SFX à l'échantillon près, et la musique suit la grille BPM du timeline.
Usage : python3 audio.py timeline.json sortie.wav
"""
import json
import sys
import wave

import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
tl = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
DUR = tl["duration"]
BEAT = 60.0 / tl["bpm"]
N = int(SR * DUR)
rng = np.random.default_rng(2026)

music = np.zeros((2, N))
sfx = np.zeros((2, N))


# ------------------------------------------------------------------ outils
def tt(d):
    return np.arange(int(d * SR)) / SR


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x)


def noise(d):
    return rng.uniform(-1, 1, int(d * SR))


def sweep(f0, f1, d, curve="exp"):
    t = tt(d)
    if curve == "exp":
        f = f0 * (f1 / f0) ** (t / d)
    else:
        f = f0 + (f1 - f0) * (t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def add(bus, sig, t, gain=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= N:
        return
    if i < 0:
        sig = sig[-i:]
        i = 0
    n = min(len(sig), N - i)
    a = (pan + 1) * np.pi / 4
    bus[0, i:i + n] += sig[:n] * gain * np.cos(a) * 1.4142
    bus[1, i:i + n] += sig[:n] * gain * np.sin(a) * 1.4142


def fade(sig, a=0.002, r=0.01):
    s = sig.copy()
    na, nr = int(a * SR), int(r * SR)
    if na:
        s[:na] *= np.linspace(0, 1, na)
    if nr:
        s[-nr:] *= np.linspace(1, 0, nr)
    return s


# ------------------------------------------------------------------ SFX
def s_tick(p=1.0):
    t = tt(0.07)
    body = np.sin(2 * np.pi * 2400 * p * t) * np.exp(-t / 0.007)
    low = np.sin(2 * np.pi * 1150 * p * t) * np.exp(-t / 0.016) * 0.35
    air = filt(noise(0.07), "high", 5000) * np.exp(-t / 0.0018) * 0.7
    return fade(body + low + air, 0.0003, 0.01) * 0.55


def s_pop(p=1.0):
    d = 0.16
    t = tt(d)
    f = 420 * p * (1 + 1.6 * (1 - np.exp(-t / 0.018)))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05)
    return fade(s, 0.0015, 0.02) * 0.5 + np.pad(s_tick(p * 1.3), (0, len(t)))[: len(t)] * 0.45


def s_slam(p=1.0):
    d = 0.5
    t = tt(d)
    thump = sweep(140, 42, d) * np.exp(-t / 0.13)
    crack = filt(noise(d), "low", 3500) * np.exp(-t / 0.035)
    snap = filt(noise(d), "band", [1800, 7000]) * np.exp(-t / 0.012)
    tk = np.pad(s_tick(p), (0, len(t)))[: len(t)]
    return fade(thump * 0.9 + crack * 0.45 + snap * 0.35 + tk * 0.9, 0.0005, 0.05)


def s_whoosh(p=1.0):
    d = 0.55
    t = tt(d)
    n = noise(d)
    lo = filt(n, "band", [250 * p, 1200 * p])
    hi = filt(n, "band", [1500 * p, 7000 * min(p, 1.3)])
    x = np.clip(t / 0.18, 0, 1)
    sw = lo * (1 - x) + hi * x
    env = np.where(t < 0.16, (t / 0.16) ** 2.2, np.exp(-(t - 0.16) / 0.09))
    return fade(sw * env, 0.002, 0.05) * 0.85


def s_thud(p=1.0):
    d = 0.4
    t = tt(d)
    s = sweep(110, 38, d) * np.exp(-t / 0.1)
    return fade(s + filt(noise(d), "low", 900) * np.exp(-t / 0.02) * 0.5, 0.0005, 0.05) * 0.9


def s_tap(p=1.0):
    d = 0.12
    t = tt(d)
    c = np.sin(2 * np.pi * 1300 * t) * np.exp(-t / 0.006)
    b = np.sin(2 * np.pi * 170 * t) * np.exp(-t / 0.03)
    return fade(c * 0.6 + b * 0.8 + filt(noise(d), "high", 3000) * np.exp(-t / 0.002) * 0.4, 0.0003, 0.02) * 0.7


def s_zip(p=1.0):
    d = 1.0
    t = tt(d)
    s = sweep(380, 1700, d) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * t))
    env = np.minimum(t / 0.05, 1) * np.exp(-np.maximum(t - 0.85, 0) / 0.04)
    return fade(s * env, 0.005, 0.03) * 0.16


def s_chime(p=1.0):
    d = 1.3
    t = tt(d)
    s = np.zeros_like(t)
    for f, a, tau in [(880, 0.5, 0.5), (1318.5, 0.45, 0.6), (1975.5, 0.3, 0.45), (2637, 0.15, 0.25)]:
        s += np.sin(2 * np.pi * f * p * t) * a * np.exp(-t / tau)
    return fade(s, 0.002, 0.1) * 0.42 + np.pad(s_pop(1.5), (0, len(t)))[: len(t)] * 0.6


def s_cut(p=1.0):
    d = 0.15
    t = tt(d)
    snare = filt(noise(d), "band", [1200, 6500]) * np.exp(-t / 0.035)
    tone = np.sin(2 * np.pi * 210 * p * t) * np.exp(-t / 0.03)
    tk = np.pad(s_tick(p * 1.1), (0, len(t)))[: len(t)]
    return fade(snare * 0.45 + tone * 0.35 + tk * 0.9, 0.0003, 0.02)


def s_riser(d):
    t = tt(d)
    x = t / d
    n = filt(noise(d), "high", 1500) * x ** 2.5
    s = sweep(180, 2200, d) * x ** 2 * 0.35
    return fade(n * 0.55 + s, 0.01, 0.004)


def s_impact():
    d = 2.6
    t = tt(d)
    boom = sweep(62, 30, d) * np.exp(-t / 0.55)
    body = filt(noise(d), "low", 2500) * np.exp(-t / 0.16)
    crash = filt(noise(d), "high", 5500) * np.exp(-t / 0.9) * 0.22
    # accord stab La mineur add9 (scie filtrée)
    stab = np.zeros_like(t)
    for f in (110, 220, 261.63, 329.63, 493.88):
        ph = 2 * np.pi * f * t
        stab += (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) / 1.75
    stab = filt(stab, "low", 1800) * np.exp(-t / 0.8) * 0.16
    return fade(boom * 1.1 + body * 0.7 + crash + stab, 0.0005, 0.2)


def s_swell():
    d = 1.5
    t = tt(d)
    x = t / d
    n = filt(noise(d), "band", [300, 2500]) * x ** 2 * 0.25
    sub = np.sin(2 * np.pi * 55 * t) * np.minimum(t / 0.3, 1) * 0.35
    return fade(n + sub, 0.05, 0.05)


def cue_sfx(c):
    k, p, g = c["sfx"], c.get("pitch", 1.0), c.get("gain", 1.0)
    pan = float(np.clip((p - 1.25) * 0.9, -0.5, 0.5))
    if k == "tick":
        add(sfx, s_tick(p), c["t"], 1.1 * g, pan)
    elif k == "pop":
        add(sfx, s_pop(p), c["t"], 0.85 * g, pan)
    elif k == "slam":
        add(sfx, s_slam(p), c["t"], 1.0 * g)
    elif k == "whoosh":
        add(sfx, s_whoosh(p), c["t"] - 0.04, 0.75 * g, -0.2)
    elif k == "thud":
        add(sfx, s_thud(p), c["t"], 0.9 * g)
    elif k == "tap":
        add(sfx, s_tap(p), c["t"], 0.95 * g)
    elif k == "zip":
        add(sfx, s_zip(p), c["t"], g, 0.15)
    elif k == "chime":
        add(sfx, s_chime(p), c["t"], 0.8 * g)
    elif k == "cut":
        add(sfx, s_cut(p), c["t"], 0.85 * g, 0.25 if p > 1.2 else -0.25)
    elif k == "counter":
        n, d = c.get("n", 8), c.get("dur", 0.3)
        for i in range(n):
            # ticks qui ralentissent comme le compteur (easing out-cubic)
            u = i / max(n - 1, 1)
            ti = c["t"] + d * (1 - (1 - u) ** 1.0) * (0.35 + 0.65 * u)
            add(sfx, s_tick(1.0 + 0.6 * u), ti, 0.45 * g, -0.3 + 0.6 * u)
    elif k == "riser":
        add(sfx, s_riser(c.get("dur", 1.0)), c["t"], 0.8 * g)
    elif k == "impact":
        add(sfx, s_impact(), c["t"], 1.0 * g)
    elif k == "swell":
        add(sfx, s_swell(), c["t"], 0.8 * g)
    else:
        raise SystemExit("sfx inconnu: " + k)


# ------------------------------------------------------------------ musique
def kick():
    d = 0.42
    t = tt(d)
    f = 48 + 110 * np.exp(-t / 0.035)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.22)
    s += filt(noise(d), "high", 2500) * np.exp(-t / 0.003) * 0.25
    return fade(s, 0.0003, 0.03)


def hat(open_=False):
    d = 0.2 if open_ else 0.06
    t = tt(d)
    return fade(filt(noise(d), "high", 7500) * np.exp(-t / (0.06 if open_ else 0.014)), 0.0003, 0.01)


def clap():
    d = 0.25
    t = tt(d)
    n = filt(noise(d), "band", [900, 5000])
    env = np.exp(-t / 0.09)
    for o in (0.0, 0.011, 0.022):  # triple attaque façon clap
        env += np.where(t >= o, np.exp(-(t - o) / 0.006), 0) * 0.6
    return fade(n * env * 0.5 + np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.04) * 0.3, 0.0003, 0.03)


CH = {
    "Am": ([220.0, 261.63, 329.63, 493.88], 110.0),
    "F": ([174.61, 220.0, 261.63, 329.63], 87.31),
    "C": ([196.0, 261.63, 329.63, 392.0], 130.81),
    "G": ([196.0, 246.94, 293.66, 392.0], 98.0),
}
BARS = [(0.0, 1.5, "Am"), (1.5, 3.5, "Am"), (3.5, 5.5, "F"), (5.5, 7.5, "C"), (7.5, 9.5, "G"), (9.5, 11.5, "Am"),
        (11.5, 13.5, "F"), (13.5, 15.5, "C"), (15.5, 16.5, "G"), (16.5, 20.0, "Am")]


def pad(chord, d, gain):
    t = tt(d)
    s = np.zeros_like(t)
    for f in CH[chord][0]:
        for det in (-0.12, 0.0, 0.13):
            ph = 2 * np.pi * f * (1 + det / 100) * t + rng.uniform(0, 6.28)
            s += np.sin(ph) + 0.3 * np.sin(2 * ph)
    s = filt(s / 12, "low", 1400)
    return fade(s, 0.15, 0.25) * gain


def bass_note(f, d):
    t = tt(d)
    ph = 2 * np.pi * f * t
    s = np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)
    s = filt(s, "low", 520) * np.exp(-t / 0.18)
    return fade(s, 0.003, 0.02)


def pluck(f, d=0.22):
    t = tt(d)
    ph = 2 * np.pi * f * t
    return fade((np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * np.exp(-t / 0.075), 0.001, 0.02)


K, HC, HO, CL = kick(), hat(), hat(True), clap()
beats = np.arange(1.5, 16.0 - 1e-6, BEAT)
for b in beats:
    add(music, K, b, 0.78)
    add(music, HC, b + BEAT / 2, 0.22, 0.3)
    if b >= 3.5 and int(round((b - 1.5) / BEAT)) % 2 == 1:
        add(music, CL, b, 0.42, -0.1)
# 16e de hats dans le dernier tiers + montage pour monter la tension
for x in np.arange(11.0, 16.0 - 1e-6, BEAT / 4):
    add(music, HC, x, 0.1 if (x * 4) % 2 else 0.06, -0.35)
add(music, HO, 15.75, 0.25)
# kicks lents sur la fin (respiration après l'impact)
for b in (17.5, 18.5):
    add(music, K, b, 0.45)

# sidechain : courbe de ducking calée sur les kicks
duck = np.ones(N)
for b in list(beats) + [17.5, 18.5]:
    i = int(b * SR)
    n = min(int(0.32 * SR), N - i)
    duck[i:i + n] = np.minimum(duck[i:i + n], 1 - 0.75 * np.exp(-np.arange(n) / (0.07 * SR)))

harm = np.zeros((2, N))
for a, b, ch in BARS:
    g = 0.05 if a < 1.5 else 0.08 if a < 16.5 else 0.11
    add(harm, pad(ch, b - a + 0.25, g), a, 1.0)
    if 1.5 <= a < 16.5:
        root = CH[ch][1]
        for x in np.arange(a, b - 1e-6, BEAT / 2):
            octave = 2 if int(round((x - a) / (BEAT / 2))) % 4 == 3 else 1
            add(harm, bass_note(root * octave, BEAT / 2), x, 0.38)
    if 11.0 <= a < 16.5 or (a <= 11.0 < b):
        notes = [f * 2 for f in CH[ch][0]]
        start = max(a, 11.0)
        for j, x in enumerate(np.arange(start, b - 1e-6, BEAT / 4)):
            add(harm, pluck(notes[j % 4]), x, 0.07, 0.4 if j % 2 else -0.4)
# arpège calme final
for j, x in enumerate(np.arange(17.0, 19.6, BEAT / 2)):
    add(harm, pluck(CH["Am"][0][j % 4] * 2, 0.4), x, 0.06 * (1 - (x - 17) / 3.2), 0.4 if j % 2 else -0.4)
harm *= duck
# coupe la musique sous le riser → l'impact frappe dans le vide
gate = np.ones(N)
i0, i1 = int(16.0 * SR), int(16.5 * SR)
gate[i0:i1] = np.linspace(1, 0.15, i1 - i0)
music = (music + harm) * gate

for c in tl["cues"]:
    cue_sfx(c)

# ------------------------------------------------------------------ master
mix = music * 0.72 + sfx * 1.0
mix = filt(mix, "high", 28)
mix = np.tanh(mix * 1.35) / np.tanh(1.35)
mix *= 10 ** (-1 / 20) / np.max(np.abs(mix))
tail = int(0.35 * SR)
mix[:, -tail:] *= np.linspace(1, 0, tail)

pcm = (mix.T * 32767).astype(np.int16)
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"{OUT}: {DUR}s, {len(tl['cues'])} cues, peak -1 dBFS")
