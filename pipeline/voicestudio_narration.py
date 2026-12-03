#!/usr/bin/env python3
"""
Narração com o VoiceStudio local (OmniVoice) + timestamps por palavra.

Para cada ato do roteiro: gera a fala com algumas seeds no VoiceStudio, transcreve
cada tentativa com Faster-Whisper e fica com a mais fiel ao texto (menor WER).
Depois alinha as palavras do ROTEIRO aos tempos do Whisper (as legendas mostram o
texto certo, não o que o Whisper achou que ouviu), junta os atos com pausas e
masteriza em -14 LUFS. Um ato pode ter "speak" (grafia fonética só para a voz, ex. IMEI -> ai-mêi).
A saída tem o mesmo formato de generate_neural_voice.py
(transcript_neural.json + voice_neural.mp3 + subtitles_neural.srt).

Uso:
  uv run --project pipeline python pipeline/voicestudio_narration.py \
    --script public/projects/phonecenter_leads/acts.json \
    --voice "PhoneCenter Locutor" --out-dir public/projects/phonecenter_leads/voicestudio
"""
from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from generate_neural_voice import format_srt_time, make_silence_wav, master_audio, probe_duration  # noqa: E402

VS_DEFAULT = Path(os.environ.get("LOCALAPPDATA", "")) / "Programs/VoiceStudio/resources/cli/voicestudio.exe"


def norm(w: str) -> str:
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)


def tokens(text: str) -> list[str]:
    return [t for t in re.findall(r"\S+", text) if norm(t)]


def wer(ref: list[str], hyp: list[str]) -> float:
    r = [norm(x) for x in ref]
    h = [norm(x) for x in hyp]
    sm = difflib.SequenceMatcher(a=r, b=h, autojunk=False)
    matched = sum(b.size for b in sm.get_matching_blocks())
    return 1 - matched / max(1, len(r))


def trim(src: Path, dst: Path) -> float:
    af = (
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,"
        "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse"
    )
    subprocess.run(["ffmpeg", "-y", "-i", str(src), "-af", af, "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(dst)],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    return probe_duration(dst)


WARM_MASTER = (
    "highpass=f=70,equalizer=f=160:t=q:w=1.0:g=1.5,equalizer=f=3000:t=q:w=1.4:g=-1.0,"
    "equalizer=f=6500:t=q:w=2:g=-2,acompressor=threshold=-20dB:ratio=1.8:attack=20:release=200,"
    "loudnorm=I=-18:TP=-2:LRA=9"
)


def master_warm(src: Path, out_mp3: Path) -> float:
    """Masterização quente e macia (voz aveludada, sem brilho exagerado), -18 LUFS."""
    subprocess.run(["ffmpeg", "-y", "-i", str(src), "-af", WARM_MASTER, "-ar", "48000", "-ac", "2", "-b:a", "192k", str(out_mp3)],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    return probe_duration(out_mp3)


def load16k(path: Path):
    """Áudio mono 16 kHz em float32 via ffmpeg (evita o decoder do PyAV)."""
    import numpy as np

    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def align(script_words: list[str], asr: list[dict], dur: float) -> list[dict]:
    """Tempos para cada palavra do roteiro a partir das palavras do Whisper."""
    r = [norm(x) for x in script_words]
    h = [norm(x["word"]) for x in asr]
    sm = difflib.SequenceMatcher(a=r, b=h, autojunk=False)
    times: list[tuple[float, float] | None] = [None] * len(r)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            for k in range(i2 - i1):
                times[i1 + k] = (asr[j1 + k]["start"], asr[j1 + k]["end"])
        elif op == "replace" and j2 > j1:
            s, e = asr[j1]["start"], asr[j2 - 1]["end"]
            n = i2 - i1
            for k in range(n):
                times[i1 + k] = (s + (e - s) * k / n, s + (e - s) * (k + 1) / n)
    # palavras sem par: interpolar entre vizinhos
    for i in range(len(times)):
        if times[i] is None:
            prev_e = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
            nxt = next((j for j in range(i + 1, len(times)) if times[j]), None)
            next_s = times[nxt][0] if nxt is not None else dur
            gap_n = (nxt if nxt is not None else len(times)) - i
            step = max(0.08, (next_s - prev_e) / max(1, gap_n))
            times[i] = (prev_e, min(dur, prev_e + step))
    return [{"word": w, "start": t[0], "end": t[1]} for w, t in zip(script_words, times)]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--script", type=Path, required=True)
    ap.add_argument("--voice", required=True)
    ap.add_argument("--language", default="portuguese (brazil)")
    ap.add_argument("--seeds", default="7,42,123,2026")
    ap.add_argument("--speed", default="0.95")
    ap.add_argument("--good-wer", type=float, default=0.06, help="Para de tentar seeds abaixo deste WER")
    ap.add_argument("--whisper-model", default="small")
    ap.add_argument("--lead-in", type=float, default=0.35)
    ap.add_argument("--fps", type=int, default=60)
    ap.add_argument("--vs", type=Path, default=VS_DEFAULT)
    ap.add_argument("--out-dir", type=Path, required=True)
    ap.add_argument("--master", choices=["warm", "bright"], default="warm", help="warm = aveludada -18 LUFS; bright = antiga -14 LUFS")
    a = ap.parse_args()

    from faster_whisper import WhisperModel

    model = WhisperModel(a.whisper_model, device="cpu", compute_type="int8")
    acts = json.loads(a.script.read_text(encoding="utf-8"))
    a.out_dir.mkdir(parents=True, exist_ok=True)
    seeds = [int(s) for s in a.seeds.split(",")]

    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        entries: list[Path] = []
        act_out, all_words = [], []
        cursor = 0.0
        if a.lead_in > 0:
            p = tmp / "lead.wav"
            make_silence_wav(a.lead_in, p)
            entries.append(p)
            cursor += a.lead_in

        for idx, act in enumerate(acts):
            text = act["text"].strip()
            ref = tokens(text)
            best = None
            for seed in seeds:
                raw = tmp / f"a{idx}_s{seed}.wav"
                clean = tmp / f"a{idx}_s{seed}_t.wav"
                subprocess.run([str(a.vs), "speak", "--voice", a.voice, "--language", a.language,
                                "--seed", str(seed), "--speed", a.speed, "-o", str(raw), "--overwrite", act.get("speak", text)],
                               check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
                dur = trim(raw, clean)
                segs, _ = model.transcribe(load16k(clean), language="pt", word_timestamps=True, beam_size=5)
                asr = [{"word": w.word.strip(), "start": w.start, "end": w.end} for s in segs for w in (s.words or [])]
                score = wer(ref, [x["word"] for x in asr])
                print(f"  [{act['id']}] seed {seed}: WER {score:.2f} · {' '.join(x['word'] for x in asr)}", flush=True)
                if best is None or score < best["wer"]:
                    best = {"wer": score, "path": clean, "dur": dur, "asr": asr, "seed": seed}
                if score <= a.good_wer:
                    break

            words = align(ref, best["asr"], best["dur"])
            start = cursor
            wobj = []
            for w in words:
                ws, we = start + w["start"], start + max(w["end"], w["start"] + 0.08)
                o = {"word": w["word"], "startSec": round(ws, 3), "endSec": round(we, 3),
                     "startFrame": int(round(ws * a.fps)), "endFrame": int(round(we * a.fps))}
                wobj.append(o)
                all_words.append(o)
            end = start + best["dur"]
            act_out.append({"id": act["id"], "text": text, "seed": best["seed"], "wer": round(best["wer"], 3),
                            "startSec": round(start, 3), "endSec": round(end, 3),
                            "startFrame": int(round(start * a.fps)), "endFrame": int(round(end * a.fps)),
                            "words": wobj})
            entries.append(best["path"])
            cursor = end
            pause = float(act.get("pauseAfter", 0.5))
            if pause > 0:
                g = tmp / f"gap{idx}.wav"
                make_silence_wav(pause, g)
                entries.append(g)
                cursor += pause

        lst = tmp / "concat.txt"
        lst.write_text("\n".join(f"file '{p.as_posix()}'" for p in entries), encoding="utf-8")
        comb = tmp / "comb.wav"
        subprocess.run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
                        "-ar", "48000", "-ac", "2", str(comb)],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        final = (master_warm if a.master == "warm" else master_audio)(comb, a.out_dir / "voice_neural.mp3")

    payload = {"voice": f"VoiceStudio:{a.voice}", "fps": a.fps, "durationSec": round(final, 3),
               "durationInFrames": int(round(final * a.fps)), "acts": act_out, "words": all_words}
    (a.out_dir / "transcript_neural.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    srt = []
    for i, x in enumerate(act_out, 1):
        srt += [str(i), f"{format_srt_time(x['startSec'])} --> {format_srt_time(x['endSec'])}", x["text"], ""]
    (a.out_dir / "subtitles_neural.srt").write_text("\n".join(srt), encoding="utf-8")
    print(f"OK {final:.2f}s -> {a.out_dir}")


if __name__ == "__main__":
    main()
