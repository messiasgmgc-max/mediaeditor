#!/usr/bin/env python3
"""
MediaEditor — Free Neural Narrator Pipeline (Microsoft Edge Neural TTS + FFmpeg Mastering).
100% free, zero API keys, studio-grade PT-BR & EN neural voices with calm pacing,
clean breathing pauses between acts, -14 LUFS mastering, and exact 60fps timing JSON.

Usage examples:
  # List available voices
  uv run --project pipeline python pipeline/generate_neural_voice.py --list-voices

  # Generate from plain text
  uv run --project pipeline python pipeline/generate_neural_voice.py \
    --text "Conheça o MediaEditor. Vídeos em 3D e Liquid Glass com qualidade de estúdio." \
    --voice antonio --rate -6% --out-dir public/projects/demo_neural

  # Generate multi-act script with breathing pauses between scenes
  uv run --project pipeline python pipeline/generate_neural_voice.py \
    --script script_acts.json --voice antonio --rate -6% --out-dir public/projects/meu_video
"""

from __future__ import annotations

import argparse
import asyncio
import json
import subprocess
import tempfile
from pathlib import Path

import edge_tts

VOICE_PRESETS: dict[str, str] = {
    "antonio": "pt-BR-AntonioNeural",
    "thalita": "pt-BR-ThalitaMultilingualNeural",
    "francisca": "pt-BR-FranciscaNeural",
    "andrew": "en-US-AndrewMultilingualNeural",
    "ava": "en-US-AvaMultilingualNeural",
}


def resolve_voice(name: str) -> str:
    return VOICE_PRESETS.get(name.strip().lower(), name)


def probe_duration(path: Path) -> float:
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


async def synthesize_clip(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    out_mp3: Path,
) -> list[dict]:
    """Synthesize text with Edge Neural TTS and capture sentence/word boundary events."""
    communicate = edge_tts.Communicate(
        text=text,
        voice=voice,
        rate=rate,
        pitch=pitch,
        boundary="WordBoundary",
    )
    boundaries: list[dict] = []
    with out_mp3.open("wb") as f:
        async for chunk in communicate.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                f.write(chunk["data"])
            elif ctype in ("WordBoundary", "SentenceBoundary"):
                boundaries.append(
                    {
                        "type": ctype,
                        "text": chunk.get("text", ""),
                        "offsetSec": round(chunk["offset"] / 10_000_000, 4),
                        "durationSec": round(chunk["duration"] / 10_000_000, 4),
                    }
                )
    return boundaries


def trim_and_clean_wav(src_mp3: Path, dst_wav: Path) -> float:
    """Decode to 48kHz stereo WAV and trim excess leading/trailing dead air."""
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(src_mp3),
            "-af",
            "silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.05,"
            "areverse,silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.08,areverse",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(dst_wav),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )
    return probe_duration(dst_wav)


def make_silence_wav(duration: float, dst_wav: Path) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=48000:cl=stereo",
            "-t",
            f"{duration:.4f}",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(dst_wav),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )


def master_audio(concat_wav: Path, out_mp3: Path) -> float:
    """Broadcast-grade warm & crisp Keynote vocal mastering (-14 LUFS)."""
    af = (
        "highpass=f=85,"
        "equalizer=f=220:t=q:w=1.1:g=-1.5,"
        "equalizer=f=3400:t=q:w=1.2:g=1.8,"
        "treble=g=1.8:f=7500,"
        "acompressor=threshold=-18dB:ratio=2.2:attack=12:release=140,"
        "loudnorm=I=-14:TP=-1.5:LRA=7"
    )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(concat_wav),
            "-af",
            af,
            "-ar",
            "48000",
            "-ac",
            "2",
            "-b:a",
            "192k",
            str(out_mp3),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )
    return probe_duration(out_mp3)


def format_srt_time(seconds: float) -> str:
    ms = int(round(max(0.0, seconds) * 1000))
    h = ms // 3_600_000
    m = (ms % 3_600_000) // 60_000
    s = (ms % 60_000) // 1000
    rem = ms % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{rem:03d}"


async def build_narration(
    acts: list[dict],
    voice: str,
    rate: str,
    pitch: str,
    lead_in: float,
    out_dir: Path,
    fps: int,
) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    voice_id = resolve_voice(voice)

    with tempfile.TemporaryDirectory() as tmp_str:
        tmp = Path(tmp_str)
        concat_entries: list[Path] = []
        act_timings: list[dict] = []
        all_words: list[dict] = []
        cursor = 0.0

        if lead_in > 0:
            lead_wav = tmp / "lead_in.wav"
            make_silence_wav(lead_in, lead_wav)
            concat_entries.append(lead_wav)
            cursor += lead_in

        for idx, act in enumerate(acts):
            act_id = act.get("id", f"act_{idx + 1}")
            text = act["text"].strip()
            pause_after = float(act.get("pauseAfter", 0.65))

            raw_mp3 = tmp / f"clip_{idx:02d}.mp3"
            clean_wav = tmp / f"clip_{idx:02d}.wav"

            boundaries = await synthesize_clip(text, voice_id, rate, pitch, raw_mp3)
            raw_dur = probe_duration(raw_mp3)
            clean_dur = trim_and_clean_wav(raw_mp3, clean_wav)
            trim_shift = max(0.0, (raw_dur - clean_dur) * 0.4)

            act_start = cursor
            act_end = cursor + clean_dur

            act_words: list[dict] = []
            for b in boundaries:
                if b["type"] == "WordBoundary" and b["text"].strip():
                    ws = max(act_start, act_start + b["offsetSec"] - trim_shift)
                    we = min(act_end, ws + max(0.08, b["durationSec"]))
                    w_obj = {
                        "word": b["text"].strip(),
                        "startSec": round(ws, 3),
                        "endSec": round(we, 3),
                        "startFrame": int(round(ws * fps)),
                        "endFrame": int(round(we * fps)),
                    }
                    act_words.append(w_obj)
                    all_words.append(w_obj)

            act_timings.append(
                {
                    "id": act_id,
                    "text": text,
                    "startSec": round(act_start, 3),
                    "endSec": round(act_end, 3),
                    "durationSec": round(clean_dur, 3),
                    "startFrame": int(round(act_start * fps)),
                    "endFrame": int(round(act_end * fps)),
                    "pauseAfterSec": pause_after,
                    "words": act_words,
                }
            )

            concat_entries.append(clean_wav)
            cursor = act_end

            if pause_after > 0:
                gap_wav = tmp / f"gap_{idx:02d}.wav"
                make_silence_wav(pause_after, gap_wav)
                concat_entries.append(gap_wav)
                cursor += pause_after

        list_file = tmp / "concat.txt"
        list_file.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in concat_entries),
            encoding="utf-8",
        )
        concat_wav = tmp / "combined.wav"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(list_file),
                "-c",
                "copy",
                str(concat_wav),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
        )

        out_mp3 = out_dir / "voice_neural.mp3"
        final_dur = master_audio(concat_wav, out_mp3)

    total_frames = int(round(final_dur * fps))
    payload = {
        "voice": voice_id,
        "rate": rate,
        "pitch": pitch,
        "fps": fps,
        "durationSec": round(final_dur, 3),
        "durationInFrames": total_frames,
        "acts": act_timings,
        "words": all_words,
    }
    (out_dir / "transcript_neural.json").write_text(
        json.dumps(payload, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    # Also write clean SRT subtitles grouped by act
    srt_lines: list[str] = []
    for idx, act in enumerate(act_timings, start=1):
        srt_lines.append(str(idx))
        srt_lines.append(
            f"{format_srt_time(act['startSec'])} --> {format_srt_time(act['endSec'])}"
        )
        srt_lines.append(act["text"])
        srt_lines.append("")
    (out_dir / "subtitles_neural.srt").write_text("\n".join(srt_lines), encoding="utf-8")

    return payload


async def list_voices(locale_filter: str) -> None:
    voices = await edge_tts.list_voices()
    for v in voices:
        if not locale_filter or locale_filter.lower() in v["ShortName"].lower():
            print(f"{v['ShortName']:36s} {v['Gender']:8s} {v.get('Locale', '')}")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Free Neural Voiceover Generator (Edge Neural TTS + FFmpeg -14 LUFS)"
    )
    parser.add_argument("--list-voices", action="store_true", help="List available neural voices")
    parser.add_argument("--locale", default="pt-BR", help="Filter for --list-voices (default: pt-BR)")
    parser.add_argument("--text", help="Single text block to narrate")
    parser.add_argument("--script", type=Path, help="JSON file containing list of acts [{id, text, pauseAfter}]")
    parser.add_argument("--voice", default="antonio", help="Voice preset (antonio, thalita, francisca) or full Edge TTS voice ID")
    parser.add_argument("--rate", default="-6%", help="Speech rate adjustment (e.g. -8%%, -4%%, +0%%)")
    parser.add_argument("--pitch", default="-1Hz", help="Pitch adjustment (e.g. -1Hz, +0Hz)")
    parser.add_argument("--lead-in", type=float, default=0.35, help="Opening silence in seconds (default: 0.35)")
    parser.add_argument("--fps", type=int, default=60, help="Target video FPS for frame timings (default: 60)")
    parser.add_argument("--out-dir", type=Path, default=Path("public/projects/neural_demo"), help="Output directory")
    args = parser.parse_args()

    if args.list_voices:
        asyncio.run(list_voices(args.locale))
        return

    if args.script:
        acts = json.loads(args.script.read_text(encoding="utf-8"))
    elif args.text:
        acts = [{"id": "main", "text": args.text, "pauseAfter": 0.6}]
    else:
        parser.error("Provide either --text, --script, or --list-voices")

    result = asyncio.run(
        build_narration(
            acts=acts,
            voice=args.voice,
            rate=args.rate,
            pitch=args.pitch,
            lead_in=args.lead_in,
            out_dir=args.out_dir,
            fps=args.fps,
        )
    )
    print(
        f"Neural voiceover ready: {args.out_dir / 'voice_neural.mp3'} "
        f"({result['durationSec']}s / {result['durationInFrames']} frames @ {args.fps}fps)"
    )
    for act in result["acts"]:
        print(
            f"  [{act['id']}] {act['startSec']:6.2f}s -> {act['endSec']:6.2f}s "
            f"(f{act['startFrame']} -> f{act['endFrame']}) | {act['text'][:60]}"
        )


if __name__ == "__main__":
    main()
