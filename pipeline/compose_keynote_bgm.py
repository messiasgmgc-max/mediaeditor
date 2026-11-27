#!/usr/bin/env python3
"""
Compose a custom, sleek, Apple/Samsung Keynote ambient-tech stereo underscore (48kHz WAV)
with warm analog pads, subtle Rhodes/glass plucks, and minimalist electronic pulse.
100% original & copyright-free!
"""

from __future__ import annotations

import argparse
import wave
from pathlib import Path
import numpy as np

SR = 48000


def lowpass_stereo(sig: np.ndarray, win: int) -> np.ndarray:
    if win <= 1:
        return sig
    k = np.hanning(win)
    k /= np.sum(k)
    out = np.empty_like(sig)
    out[:, 0] = np.convolve(sig[:, 0], k, mode="same")
    out[:, 1] = np.convolve(sig[:, 1], k, mode="same")
    return out


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def compose_keynote_bgm(duration: float, out_path: Path, bpm: float = 110.0) -> None:
    n = int(round(duration * SR))
    t = np.linspace(0, duration, n, endpoint=False)
    beat_dur = 60.0 / bpm
    bar_dur = beat_dur * 4.0

    # Modern flagship chord progression (Am9 -> Fmaj7 -> Cmaj9 -> G6)
    chords = [
        [45, 57, 60, 64, 67, 71],  # Am9
        [41, 53, 57, 60, 64, 69],  # Fmaj7
        [48, 60, 64, 67, 71, 74],  # Cmaj9
        [43, 55, 59, 62, 64, 67],  # G6
    ]

    stereo = np.zeros((n, 2), dtype=np.float64)

    # 1. Lush warm wide-stereo analog pad (soft detuned sine + filtered triangle harmonics)
    total_bars = int(np.ceil(duration / bar_dur)) + 1
    for bar in range(total_bars):
        chord = chords[bar % len(chords)]
        start_s = bar * bar_dur
        end_s = min(duration, (bar + 1) * bar_dur + 0.35)
        i0 = int(start_s * SR)
        i1 = int(end_s * SR)
        if i0 >= n or i1 <= i0:
            continue
        lt = np.linspace(0, (i1 - i0) / SR, i1 - i0, endpoint=False)
        env = np.minimum(1.0, lt / 0.45) * np.minimum(1.0, (lt[-1] - lt) / 0.55)
        env = np.clip(env, 0.0, 1.0) ** 1.3

        pad_l = np.zeros_like(lt)
        pad_r = np.zeros_like(lt)
        for j, note in enumerate(chord):
            hz = midi_to_hz(note)
            # Gentle stereo detune for silky Apple-commercial width
            det = 0.0022 if j % 2 == 0 else -0.0022
            amp = 0.22 if j == 0 else 0.11
            w_l = np.sin(2 * np.pi * hz * (1 + det) * lt) + 0.16 * np.sin(2 * np.pi * hz * 2 * (1 + det) * lt)
            w_r = np.sin(2 * np.pi * hz * (1 - det) * lt) + 0.16 * np.sin(2 * np.pi * hz * 2 * (1 - det) * lt)
            pad_l += w_l * amp
            pad_r += w_r * amp

        # Subtle slow sidechain-style breathing pulse synced to quarter notes
        breath = 0.86 + 0.14 * np.sin(2 * np.pi * (lt / beat_dur) - np.pi / 2)
        stereo[i0:i1, 0] += pad_l * env * breath * 0.42
        stereo[i0:i1, 1] += pad_r * env * breath * 0.42

    # 2. Discreet minimalist glass/marimba arpeggio (kicks in smoothly after 4.5s!)
    step_dur = beat_dur / 2.0  # eighth-note tech pulse
    total_steps = int(duration / step_dur)
    arp_pattern = [2, 3, 4, 5, 4, 3, 5, 2]

    for step in range(total_steps):
        st = step * step_dur
        if st < 4.2 or st > duration - 2.2:
            continue
        bar = int(st // bar_dur)
        chord = chords[bar % len(chords)]
        note = chord[arp_pattern[step % len(arp_pattern)] % len(chord)]
        hz = midi_to_hz(note + 12)  # crystalline upper octave

        pluck_len = min(0.55, duration - st)
        i0 = int(st * SR)
        i1 = min(n, i0 + int(pluck_len * SR))
        lt = np.linspace(0, (i1 - i0) / SR, i1 - i0, endpoint=False)
        env = (1 - np.exp(-lt * 420.0)) * np.exp(-lt * 7.5)
        tone = (
            np.sin(2 * np.pi * hz * lt)
            + 0.25 * np.sin(2 * np.pi * hz * 2 * lt) * np.exp(-lt * 16.0)
        ) * env

        # Gentle stereo ping-pong panning
        pan = 0.5 + 0.32 * np.sin(step * 0.9)
        vel = 0.16 if (step % 4 == 0) else 0.10
        # Energy ramp across acts
        energy = np.clip((st - 4.2) / 3.0, 0.0, 1.0)
        stereo[i0:i1, 0] += tone * vel * energy * (1.0 - pan) * 1.4
        stereo[i0:i1, 1] += tone * vel * energy * pan * 1.4

    # 3. Ultra-clean warm sub-kick pulse + brushed hi-hat tick (from 5.2s onward)
    rng = np.random.default_rng(2026)
    total_beats = int(duration / beat_dur)
    for b in range(total_beats):
        bt = b * beat_dur
        if bt < 5.0 or bt > duration - 2.4:
            continue
        # Soft deep pulse on beats 1 and 3 (half-time modern luxury feel)
        if b % 2 == 0:
            klen = min(0.26, duration - bt)
            i0 = int(bt * SR)
            i1 = min(n, i0 + int(klen * SR))
            lt = np.linspace(0, (i1 - i0) / SR, i1 - i0, endpoint=False)
            kf = 48.0 + 62.0 * np.exp(-lt * 32.0)
            kick = np.sin(2 * np.pi * np.cumsum(kf) / SR) * np.exp(-lt * 12.5) * (1 - np.exp(-lt * 320.0))
            stereo[i0:i1, 0] += kick * 0.24
            stereo[i0:i1, 1] += kick * 0.24

        # Subtle airy off-beat brush tick after 11s (Act 3 & 4 momentum lift)
        if bt >= 11.0:
            ht = bt + beat_dur * 0.5
            if ht < duration - 2.4:
                i0 = int(ht * SR)
                hlen = min(int(0.05 * SR), n - i0)
                if hlen > 10:
                    lt = np.linspace(0, hlen / SR, hlen, endpoint=False)
                    n_burst = rng.standard_normal(hlen) * np.exp(-lt * 90.0)
                    stereo[i0 : i0 + hlen, 0] += n_burst * 0.028
                    stereo[i0 : i0 + hlen, 1] += n_burst * 0.022

    # Warm analog glue low-pass + smooth master fade-in / fade-out
    stereo = lowpass_stereo(stereo, 7)
    fade_in = np.clip(t / 1.2, 0.0, 1.0)
    fade_out = np.clip((duration - t) / 2.2, 0.0, 1.0)
    master_env = (fade_in * fade_out)[:, None]
    stereo *= master_env

    peak = float(np.max(np.abs(stereo))) if stereo.size else 1.0
    if peak > 1e-6:
        stereo = stereo / peak * 0.78

    out_path.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Composed flagship Keynote BGM: {out_path} ({duration:.2f}s stereo 48kHz)")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--duration", type=float, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    compose_keynote_bgm(args.duration, args.out)


if __name__ == "__main__":
    main()
