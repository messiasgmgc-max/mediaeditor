#!/usr/bin/env python3
"""
Generate a crisp, royalty-free procedural SFX pack for explainer / commentary videos
(Fey / Goularte / TikTok style): pop, pop_soft, whoosh, whoosh_fast, click, ding, thud, riser, type, marker.
"""

from __future__ import annotations

import wave
from pathlib import Path
import numpy as np

SR = 44100


def save_wav(path: Path, samples: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    peak = float(np.max(np.abs(samples))) if samples.size else 1.0
    if peak > 0.95:
        samples = samples / peak * 0.92
    pcm = np.clip(samples * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def moving_average(x: np.ndarray, window: int) -> np.ndarray:
    if window <= 1:
        return x
    kernel = np.ones(window, dtype=np.float64) / window
    return np.convolve(x, kernel, mode="same")


def gen_pop(pitch_start: float = 240.0, pitch_end: float = 680.0, dur: float = 0.09, gain: float = 0.75) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = pitch_start + (pitch_end - pitch_start) * (1 - np.exp(-t * 45.0))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 36.0) * (1 - np.exp(-t * 500.0))
    return (np.sin(phase) * env * gain).astype(np.float64)


def gen_whoosh(dur: float = 0.34, gain: float = 0.65) -> np.ndarray:
    rng = np.random.default_rng(42)
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.standard_normal(n)
    # Time-varying smoothing to simulate a sweeping low-pass filter
    low = moving_average(noise, 45)
    mid = moving_average(noise, 12) - low
    sweep = np.sin(np.pi * t / dur) ** 1.6
    # Subtle tonal air pitch sweep
    air_freq = 160 + 420 * np.sin(np.pi * t / dur)
    air = np.sin(2 * np.pi * np.cumsum(air_freq) / SR) * 0.14
    sig = (low * 1.4 + mid * 1.8 * sweep + air) * sweep * gain
    return sig


def gen_click(dur: float = 0.035, gain: float = 0.8) -> np.ndarray:
    rng = np.random.default_rng(7)
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    transient = np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 220)
    body = np.sin(2 * np.pi * 900 * t) * np.exp(-t * 140)
    snap = rng.standard_normal(n) * np.exp(-t * 320) * 0.35
    return (transient * 0.6 + body * 0.5 + snap) * gain


def gen_ding(dur: float = 0.55, gain: float = 0.65) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    attack = 1 - np.exp(-t * 300)
    f1 = np.sin(2 * np.pi * 880 * t) * np.exp(-t * 7.5)
    f2 = np.sin(2 * np.pi * 1318.5 * t) * np.exp(-t * 9.5) * 0.55
    f3 = np.sin(2 * np.pi * 1760 * t) * np.exp(-t * 13.0) * 0.28
    return (f1 + f2 + f3) * attack * gain


def gen_thud(dur: float = 0.28, gain: float = 0.9) -> np.ndarray:
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 45 + 115 * np.exp(-t * 26.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 11.0) * (1 - np.exp(-t * 400.0))
    punch = np.sin(2 * np.pi * 180 * t) * np.exp(-t * 45.0) * 0.35
    return (np.sin(phase) * env + punch) * gain


def gen_riser(dur: float = 0.85, gain: float = 0.55) -> np.ndarray:
    rng = np.random.default_rng(99)
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    p = t / dur
    freq = 140 * (4.5 ** p)
    tone = np.sin(2 * np.pi * np.cumsum(freq) / SR) * 0.35
    noise = moving_average(rng.standard_normal(n), 10) * 0.55
    env = (p ** 2.2) * (1 - np.exp(-(dur - t) * 40.0))
    return (tone + noise) * env * gain


def gen_type(dur: float = 0.025, gain: float = 0.5) -> np.ndarray:
    rng = np.random.default_rng(13)
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    sig = (np.sin(2 * np.pi * 3200 * t) * 0.4 + rng.standard_normal(n) * 0.6) * np.exp(-t * 260)
    return sig * gain


def gen_marker(dur: float = 0.22, gain: float = 0.45) -> np.ndarray:
    rng = np.random.default_rng(21)
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.standard_normal(n)
    band = moving_average(noise, 6) - moving_average(noise, 24)
    env = np.sin(np.pi * t / dur) ** 0.8
    return band * env * gain * 2.2


def main() -> None:
    out_dir = Path(__file__).resolve().parent.parent / "public" / "sfx"
    sounds = {
        "pop.wav": gen_pop(240, 720, 0.095, 0.78),
        "pop_soft.wav": gen_pop(320, 580, 0.075, 0.48),
        "whoosh.wav": gen_whoosh(0.34, 0.62),
        "whoosh_fast.wav": gen_whoosh(0.19, 0.58),
        "click.wav": gen_click(0.035, 0.75),
        "ding.wav": gen_ding(0.55, 0.60),
        "thud.wav": gen_thud(0.28, 0.88),
        "riser.wav": gen_riser(0.85, 0.50),
        "type.wav": gen_type(0.025, 0.45),
        "marker.wav": gen_marker(0.22, 0.48),
    }
    for name, data in sounds.items():
        save_wav(out_dir / name, data)
        print(f"Generated {out_dir / name}")


if __name__ == "__main__":
    main()
