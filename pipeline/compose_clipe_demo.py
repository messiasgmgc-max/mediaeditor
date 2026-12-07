# -*- coding: utf-8 -*-
"""Gera a musiquinha de demonstração do clipe de blocos (chiptune, sem direitos).

Uso: uv run --project pipeline python pipeline/compose_clipe_demo.py --out out/clipe_demo.wav
"""
from __future__ import annotations

import argparse
import wave
from pathlib import Path

import numpy as np

SR = 44100
BPM = 112
BATIDA = 60.0 / BPM

NOTAS = {"C": -9, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}


def freq(nome: str) -> float:
    semitons = NOTAS[nome[0]] + (1 if "#" in nome else 0) + 12 * (int(nome[-1]) - 4)
    return 440.0 * 2 ** (semitons / 12)


def tom(f: float, dur: float, forma: str, vol: float) -> np.ndarray:
    t = np.arange(int(dur * SR)) / SR
    fase = (t * f) % 1.0
    if forma == "quadrada":
        onda = np.where(fase < 0.5, 1.0, -1.0)
    elif forma == "pulso":
        onda = np.where(fase < 0.25, 1.0, -1.0)
    else:
        onda = 4 * np.abs(fase - 0.5) - 1
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * (2.2 if forma != "triangulo" else 1.2))
    return (onda * env * vol).astype(np.float32)


def bumbo() -> np.ndarray:
    t = np.arange(int(0.22 * SR)) / SR
    return (np.sin(2 * np.pi * (48 * t + 60 * (1 - np.exp(-t * 26)) / 26)) * np.exp(-t * 15) * 0.9).astype(np.float32)


def chimbal(rng: np.random.Generator) -> np.ndarray:
    t = np.arange(int(0.05 * SR)) / SR
    ruido = rng.standard_normal(len(t)).astype(np.float32)
    return (np.diff(ruido, prepend=0) * np.exp(-t * 80) * 0.14).astype(np.float32)


def caixa(rng: np.random.Generator) -> np.ndarray:
    t = np.arange(int(0.16 * SR)) / SR
    return ((rng.standard_normal(len(t)) * 0.3 + np.sin(2 * np.pi * 190 * t) * 0.4) * np.exp(-t * 24)).astype(np.float32)


def por(mix: np.ndarray, som: np.ndarray, quando: float) -> None:
    i = int(quando * SR)
    fim = min(len(mix), i + len(som))
    if i < len(mix):
        mix[i:fim] += som[: fim - i]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, default=Path("out/clipe_demo.wav"))
    ap.add_argument("--compassos", type=int, default=12)
    args = ap.parse_args()

    rng = np.random.default_rng(7)
    acordes = [("C3", ["C4", "E4", "G4"]), ("G2", ["B3", "D4", "G4"]), ("A2", ["A3", "C4", "E4"]), ("F2", ["A3", "C4", "F4"])]
    melodia = [
        ["E5", "G5", "E5", "D5", "C5", "D5", "E5", "G5"],
        ["D5", "G5", "B5", "A5", "G5", "D5", "B4", "D5"],
        ["C5", "E5", "A5", "G5", "E5", "C5", "E5", "A5"],
        ["F5", "A5", "C6", "A5", "G5", "F5", "E5", "D5"],
    ]
    total = args.compassos * 4 * BATIDA + 1.5
    mix = np.zeros(int(total * SR), dtype=np.float32)

    for c in range(args.compassos):
        baixo, triade = acordes[c % 4]
        inicio = c * 4 * BATIDA
        cheio = c >= 2  # os dois primeiros compassos são a introdução
        for b in range(4):
            t = inicio + b * BATIDA
            por(mix, tom(freq(baixo), BATIDA * 0.9, "triangulo", 0.5), t)
            if cheio:
                por(mix, bumbo(), t)
                if b in (1, 3):
                    por(mix, caixa(rng), t)
            for meio in range(2):
                por(mix, chimbal(rng), t + meio * BATIDA / 2)
                por(mix, tom(freq(triade[(b * 2 + meio) % 3]), BATIDA * 0.45, "pulso", 0.1), t + meio * BATIDA / 2)
        if cheio:
            for i, nota in enumerate(melodia[c % 4]):
                por(mix, tom(freq(nota), BATIDA * 0.48, "quadrada", 0.16), inicio + i * BATIDA / 2)

    # acorde final
    fim = args.compassos * 4 * BATIDA
    for nota in ("C3", "C4", "E4", "G4", "C5"):
        por(mix, tom(freq(nota), 1.4, "triangulo", 0.3), fim)

    mix = np.tanh(mix * 1.1)
    mix /= max(1e-6, float(np.abs(mix).max())) / 0.89
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(args.out), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    print(f"[compose_clipe_demo] {total:.1f}s a {BPM} BPM -> {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
