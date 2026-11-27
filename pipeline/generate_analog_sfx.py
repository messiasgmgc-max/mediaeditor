#!/usr/bin/env python3
"""
Generate a bespoke, organic, analog/foley signature SFX pack (zero generic AI beeps!).
Saved to public/sfx_analog/*.wav:
  - paper_slap.wav   : Tactile cardstock/sticker slap on surface
  - shutter_click.wav: 35mm mechanical camera shutter double-click
  - wood_tock.wav    : Warm organic woodblock / marimba tap
  - kalimba_warm.wav : Cozy wooden kalimba harmonic chord
  - tape_stop.wav    : Analog cassette/vinyl brake pitch-down (for plot twists)
  - felt_marker.wav  : Dry felt-tip marker stroke on textured paper
  - sub_pulse.wav    : Deep warm low-passed analog sub-bass pulse
  - retro_chime.wav  : 16-bit FM-synth 90s OS dialog chord (comedy gag)
  - velvet_air.wav   : Ultra-soft velvety low-pass air sweep
"""

from __future__ import annotations

import wave
from pathlib import Path
import numpy as np

SR = 44100


def save_wav(path: Path, samples: np.ndarray, target_peak: float = 0.82) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    peak = float(np.max(np.abs(samples))) if samples.size else 1.0
    if peak > 1e-6:
        samples = samples / peak * target_peak
    pcm = np.clip(samples * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def lowpass(x: np.ndarray, win: int) -> np.ndarray:
    if win <= 1:
        return x
    k = np.hanning(win)
    k /= np.sum(k)
    return np.convolve(x, k, mode="same")


def bandpass(x: np.ndarray, low_win: int, high_win: int) -> np.ndarray:
    return lowpass(x, low_win) - lowpass(x, high_win)


def gen_paper_slap() -> np.ndarray:
    """Organic cardstock sticker slap: crisp papery crinkle + warm desk thump."""
    rng = np.random.default_rng(101)
    dur = 0.14
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.standard_normal(n)
    # Paper crispness (mid-high texture)
    crinkle = bandpass(noise, 4, 22) * np.exp(-t * 42.0) * (1 - np.exp(-t * 600))
    # Subtle second flutter (sticker edge settling)
    t2 = np.maximum(0.0, t - 0.022)
    flutter = bandpass(rng.standard_normal(n), 5, 18) * np.exp(-t2 * 55.0) * (t >= 0.022) * 0.45
    # Warm damped thump (table resonance)
    thump_f = 95 + 110 * np.exp(-t * 50.0)
    thump = np.sin(2 * np.pi * np.cumsum(thump_f) / SR) * np.exp(-t * 34.0) * 0.55
    return crinkle * 1.4 + flutter + thump


def gen_shutter_click() -> np.ndarray:
    """35mm Leica/SLR mechanical shutter: sharp first curtain + soft mirror return."""
    rng = np.random.default_rng(202)
    dur = 0.12
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)

    def mech_hit(offset: float, brightness: int, amp: float) -> np.ndarray:
        dt = np.maximum(0.0, t - offset)
        mask = (t >= offset).astype(np.float64)
        burst = bandpass(rng.standard_normal(n), brightness, brightness * 4) * np.exp(-dt * 240.0)
        metal = (
            np.sin(2 * np.pi * 1850 * dt) * 0.4
            + np.sin(2 * np.pi * 3120 * dt) * 0.25
        ) * np.exp(-dt * 190.0)
        return (burst * 1.6 + metal) * mask * amp

    return mech_hit(0.002, 3, 1.0) + mech_hit(0.048, 5, 0.55)


def gen_wood_tock() -> np.ndarray:
    """Warm organic hollow woodblock / muted marimba tap."""
    rng = np.random.default_rng(303)
    dur = 0.13
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    attack = 1 - np.exp(-t * 700.0)
    # Inharmonic wooden resonance modes (1 : 2.76 : 5.4)
    f0 = 392.0  # G4 warm woody pitch
    m1 = np.sin(2 * np.pi * f0 * t) * np.exp(-t * 32.0)
    m2 = np.sin(2 * np.pi * (f0 * 2.74) * t) * np.exp(-t * 72.0) * 0.35
    m3 = np.sin(2 * np.pi * (f0 * 5.1) * t) * np.exp(-t * 140.0) * 0.12
    mallet = bandpass(rng.standard_normal(n), 4, 16) * np.exp(-t * 220.0) * 0.35
    return (m1 + m2 + m3 + mallet) * attack


def gen_kalimba_warm() -> np.ndarray:
    """Cozy lo-fi thumb piano / warm Rhodes two-note pluck (D5 -> A5)."""
    dur = 0.52
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)

    def tine(freq: float, offset: float, amp: float) -> np.ndarray:
        dt = np.maximum(0.0, t - offset)
        mask = (t >= offset).astype(np.float64)
        env = (1 - np.exp(-dt * 380.0)) * np.exp(-dt * 8.5)
        # Warm tine: strong fundamental + gentle 2nd harmonic + tiny metallic click
        s = (
            np.sin(2 * np.pi * freq * dt)
            + 0.22 * np.sin(2 * np.pi * freq * 2.0 * dt) * np.exp(-dt * 14.0)
            + 0.08 * np.sin(2 * np.pi * freq * 6.2 * dt) * np.exp(-dt * 95.0)
        )
        return s * env * mask * amp

    return tine(587.33, 0.0, 0.75) + tine(880.0, 0.055, 0.55)


def gen_tape_stop() -> np.ndarray:
    """Analog cassette / vinyl deck motor stop pitch-down (signature plot-twist sound!)."""
    rng = np.random.default_rng(404)
    dur = 0.36
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    p = t / dur
    # Pitch drops quadratically like a real turntable/tape motor braking
    speed = np.maximum(0.08, 1.0 - (p ** 1.65) * 0.92)
    base_chord = (
        np.sin(2 * np.pi * np.cumsum(330.0 * speed) / SR) * 0.55
        + np.sin(2 * np.pi * np.cumsum(495.0 * speed) / SR) * 0.35
        + np.sin(2 * np.pi * np.cumsum(659.0 * speed) / SR) * 0.20
    )
    # Analog tape hiss & motor brake thud at the end
    hiss = lowpass(rng.standard_normal(n), 14) * 0.14 * speed
    env = (1 - np.exp(-t * 160.0)) * (1.0 - p ** 4.0)
    return (base_chord + hiss) * env


def gen_felt_marker() -> np.ndarray:
    """Dry felt-tip marker drawing smoothly across textured matte paper."""
    rng = np.random.default_rng(505)
    dur = 0.24
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    p = t / dur
    raw = rng.standard_normal(n)
    # Paper fiber friction band
    grain = bandpass(raw, 7, 26)
    squeak = np.sin(2 * np.pi * (1450 + 280 * np.sin(np.pi * p)) * t) * 0.06
    env = (np.sin(np.pi * p) ** 0.75) * (0.8 + 0.2 * np.sin(2 * np.pi * 14 * t))
    return (grain * 1.8 + squeak) * env


def gen_sub_pulse() -> np.ndarray:
    """Deep warm analog 808/cinema sub-bass pulse (felt more than heard)."""
    dur = 0.30
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    freq = 42.0 + 78.0 * np.exp(-t * 24.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = (1 - np.exp(-t * 220.0)) * np.exp(-t * 9.5)
    # Slight warm saturation (tanh)
    return np.tanh(np.sin(phase) * 1.4) * env


def gen_retro_chime() -> np.ndarray:
    """16-bit 90s FM-synth OS dialog chord (classic retro Windows comedy vibe)."""
    dur = 0.42
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    env = (1 - np.exp(-t * 300.0)) * np.exp(-t * 7.0)
    # Warm FM chord (C5 + E5 + G5 + B5) with subtle bell modulation
    mod = np.sin(2 * np.pi * 523.25 * 2.0 * t) * 1.2 * np.exp(-t * 14.0)
    sig = (
        np.sin(2 * np.pi * 523.25 * t + mod) * 0.45
        + np.sin(2 * np.pi * 659.25 * t + mod * 0.7) * 0.35
        + np.sin(2 * np.pi * 783.99 * t) * 0.30
        + np.sin(2 * np.pi * 987.77 * t) * 0.20
    )
    return lowpass(sig * env, 5)


def gen_velvet_air() -> np.ndarray:
    """Ultra-soft velvety low-pass air brush (zero harsh hiss)."""
    rng = np.random.default_rng(707)
    dur = 0.28
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    p = t / dur
    noise = rng.standard_normal(n)
    warm_air = lowpass(noise, 55)
    mid_air = bandpass(noise, 18, 55) * (np.sin(np.pi * p) ** 2)
    env = np.sin(np.pi * p) ** 1.8
    return (warm_air * 1.5 + mid_air * 0.9) * env


def main() -> None:
    out_dir = Path(__file__).resolve().parent.parent / "public" / "sfx_analog"
    pack = {
        "paper_slap.wav": gen_paper_slap(),
        "shutter_click.wav": gen_shutter_click(),
        "wood_tock.wav": gen_wood_tock(),
        "kalimba_warm.wav": gen_kalimba_warm(),
        "tape_stop.wav": gen_tape_stop(),
        "felt_marker.wav": gen_felt_marker(),
        "sub_pulse.wav": gen_sub_pulse(),
        "retro_chime.wav": gen_retro_chime(),
        "velvet_air.wav": gen_velvet_air(),
    }
    for name, wav in pack.items():
        save_wav(out_dir / name, wav)
        print(f"Generated {out_dir / name}")


if __name__ == "__main__":
    main()
