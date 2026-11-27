#!/usr/bin/env python3
"""
Process voiceover or talking-head video for Remotion:
1. Clean & normalize audio (-14 LUFS broadcast standard for YouTube/TikTok).
2. Optional smart silence trimming (jump-cut pacing) preserving natural pauses.
3. Transcribe with Faster-Whisper at word-level timestamps.
4. Export voice_clean.mp3, transcript.json (with frame indices + caption chunks), and subtitles.srt.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
from typing import Any


def run_cmd(cmd: list[str], capture: bool = False) -> subprocess.CompletedProcess[str]:
    result = subprocess.run(
        cmd,
        check=True,
        text=True,
        stdout=subprocess.PIPE if capture else None,
        stderr=subprocess.PIPE if capture else None,
    )
    return result


def get_duration(media_path: Path) -> float:
    res = run_cmd(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(media_path),
        ],
        capture=True,
    )
    return float(res.stdout.strip())


def has_video_stream(media_path: Path) -> bool:
    res = run_cmd(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v",
            "-show_entries",
            "stream=codec_type",
            "-of",
            "csv=p=0",
            str(media_path),
        ],
        capture=True,
    )
    return bool(res.stdout.strip())


def detect_speech_segments(
    audio_path: Path,
    silence_db: float = -35.0,
    min_silence: float = 0.45,
    pad: float = 0.10,
) -> list[tuple[float, float]]:
    duration = get_duration(audio_path)
    res = subprocess.run(
        [
            "ffmpeg",
            "-i",
            str(audio_path),
            "-af",
            f"silencedetect=noise={silence_db}dB:d={min_silence}",
            "-f",
            "null",
            "-",
        ],
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=False,
    )
    silences: list[tuple[float, float]] = []
    start: float | None = None
    for line in res.stderr.splitlines():
        m_start = re.search(r"silence_start:\s*([0-9.]+)", line)
        if m_start:
            start = float(m_start.group(1))
        m_end = re.search(r"silence_end:\s*([0-9.]+)", line)
        if m_end and start is not None:
            silences.append((start, float(m_end.group(1))))
            start = None
    if start is not None:
        silences.append((start, duration))

    if not silences:
        return [(0.0, duration)]

    keep: list[tuple[float, float]] = []
    cursor = 0.0
    for s_start, s_end in silences:
        seg_start = max(0.0, cursor - pad)
        seg_end = min(duration, s_start + pad)
        if seg_end - seg_start > 0.08:
            keep.append((seg_start, seg_end))
        cursor = s_end

    if cursor < duration:
        seg_start = max(0.0, cursor - pad)
        if duration - seg_start > 0.08:
            keep.append((seg_start, duration))

    # Merge overlapping or very close segments
    merged: list[tuple[float, float]] = []
    for seg_s, seg_e in keep:
        if merged and seg_s <= merged[-1][1] + 0.05:
            merged[-1] = (merged[-1][0], max(merged[-1][1], seg_e))
        else:
            merged.append((seg_s, seg_e))
    return merged or [(0.0, duration)]


def clean_and_trim(
    input_path: Path,
    out_dir: Path,
    cut_silence: bool,
    silence_db: float,
    min_silence: float,
    pad: float,
) -> tuple[Path, Path | None]:
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_clean_wav = out_dir / "_voice_stage1.wav"
    final_mp3 = out_dir / "voice_clean.mp3"
    final_video: Path | None = None

    # Stage 1: Clean voice (HPF 80Hz, gentle denoise, warm compression, -14 LUFS loudnorm)
    audio_filter = (
        "highpass=f=80,"
        "lowpass=f=16000,"
        "afftdn=nf=-25,"
        "acompressor=threshold=-20dB:ratio=3:attack=5:release=60:makeup=2,"
        "loudnorm=I=-14:TP=-1.5:LRA=11"
    )
    run_cmd(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(input_path),
            "-vn",
            "-af",
            audio_filter,
            "-ar",
            "48000",
            "-ac",
            "1",
            str(raw_clean_wav),
        ]
    )

    is_video = has_video_stream(input_path)

    if cut_silence:
        segments = detect_speech_segments(raw_clean_wav, silence_db, min_silence, pad)
        print(f"[process_voice] Keeping {len(segments)} speech segments after silence trim.")
        aselect = "+".join([f"between(t,{s:.3f},{e:.3f})" for s, e in segments])
        run_cmd(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(raw_clean_wav),
                "-af",
                f"aselect='{aselect}',asetpts=N/SR/TB",
                "-b:a",
                "192k",
                str(final_mp3),
            ]
        )
        if is_video:
            final_video = out_dir / "talking_head_clean.mp4"
            vselect = "+".join([f"between(t,{s:.3f},{e:.3f})" for s, e in segments])
            run_cmd(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    str(input_path),
                    "-i",
                    str(raw_clean_wav),
                    "-filter_complex",
                    f"[0:v]select='{vselect}',setpts=N/FRAME_RATE/TB[v];"
                    f"[1:a]aselect='{aselect}',asetpts=N/SR/TB[a]",
                    "-map",
                    "[v]",
                    "-map",
                    "[a]",
                    "-c:v",
                    "libx264",
                    "-crf",
                    "18",
                    "-preset",
                    "fast",
                    "-c:a",
                    "aac",
                    "-b:a",
                    "192k",
                    str(final_video),
                ]
            )
    else:
        run_cmd(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(raw_clean_wav),
                "-b:a",
                "192k",
                str(final_mp3),
            ]
        )
        if is_video:
            final_video = out_dir / "talking_head_clean.mp4"
            run_cmd(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    str(input_path),
                    "-i",
                    str(raw_clean_wav),
                    "-map",
                    "0:v:0",
                    "-map",
                    "1:a:0",
                    "-c:v",
                    "copy",
                    "-c:a",
                    "aac",
                    "-b:a",
                    "192k",
                    str(final_video),
                ]
            )

    if raw_clean_wav.exists():
        raw_clean_wav.unlink()

    return final_mp3, final_video


def format_srt_time(seconds: float) -> str:
    ms = int(round(seconds * 1000))
    hours, rem = divmod(ms, 3_600_000)
    minutes, rem = divmod(rem, 60_000)
    secs, millis = divmod(rem, 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"


def build_caption_chunks(
    words: list[dict[str, Any]], max_words: int = 3, max_chars: int = 24
) -> list[dict[str, Any]]:
    chunks: list[dict[str, Any]] = []
    buf: list[dict[str, Any]] = []

    def flush() -> None:
        if not buf:
            return
        chunks.append(
            {
                "text": " ".join(w["word"] for w in buf),
                "start": buf[0]["start"],
                "end": buf[-1]["end"],
                "startFrame": buf[0]["startFrame"],
                "endFrame": buf[-1]["endFrame"],
                "words": list(buf),
            }
        )
        buf.clear()

    for w in words:
        gap = (w["start"] - buf[-1]["end"]) if buf else 0.0
        next_len = sum(len(x["word"]) + 1 for x in buf) + len(w["word"])
        if buf and (len(buf) >= max_words or next_len > max_chars or gap > 0.35):
            flush()
        buf.append(w)
        if w["word"].endswith((".", "!", "?", ":")):
            flush()
    flush()
    return chunks


def decode_audio_ffmpeg(audio_path: Path, sr: int = 16000):
    import numpy as np

    proc = subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-threads",
            "0",
            "-i",
            str(audio_path),
            "-f",
            "s16le",
            "-ac",
            "1",
            "-acodec",
            "pcm_s16le",
            "-ar",
            str(sr),
            "-",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=True,
    )
    return np.frombuffer(proc.stdout, np.int16).flatten().astype(np.float32) / 32768.0


def transcribe_audio(
    audio_path: Path,
    model_size: str,
    language: str,
    fps: int,
    device: str,
) -> dict[str, Any]:
    from faster_whisper import WhisperModel

    audio_array = decode_audio_ffmpeg(audio_path, sr=16000)

    def run_on(dev: str):
        compute_type = "float16" if dev == "cuda" else "int8"
        print(f"[process_voice] Transcribing with Faster-Whisper ({model_size}) on {dev}...")
        model = WhisperModel(model_size, device=dev, compute_type=compute_type)
        segs_iter, info_obj = model.transcribe(
            audio_array,
            language=language if language != "auto" else None,
            word_timestamps=True,
            vad_filter=True,
        )
        return list(segs_iter), info_obj

    if device == "auto":
        try:
            segments_list, info = run_on("cuda")
        except Exception as e:
            print(f"[process_voice] CUDA unavailable ({e}), falling back to CPU int8...")
            segments_list, info = run_on("cpu")
    else:
        segments_list, info = run_on(device)

    segments_out: list[dict[str, Any]] = []
    words_out: list[dict[str, Any]] = []

    for seg in segments_list:
        seg_words: list[dict[str, Any]] = []
        if seg.words:
            for w in seg.words:
                clean_word = w.word.strip()
                if not clean_word:
                    continue
                item = {
                    "word": clean_word,
                    "start": round(float(w.start), 3),
                    "end": round(float(w.end), 3),
                    "startFrame": int(round(float(w.start) * fps)),
                    "endFrame": max(int(round(float(w.end) * fps)), int(round(float(w.start) * fps)) + 1),
                }
                seg_words.append(item)
                words_out.append(item)
        segments_out.append(
            {
                "id": seg.id,
                "text": seg.text.strip(),
                "start": round(float(seg.start), 3),
                "end": round(float(seg.end), 3),
                "startFrame": int(round(float(seg.start) * fps)),
                "endFrame": int(round(float(seg.end) * fps)),
                "words": seg_words,
            }
        )

    duration = get_duration(audio_path)
    return {
        "language": info.language,
        "duration": round(duration, 3),
        "fps": fps,
        "durationInFrames": int(round(duration * fps)),
        "fullText": " ".join(s["text"] for s in segments_out),
        "segments": segments_out,
        "words": words_out,
        "captions": build_caption_chunks(words_out),
    }


def write_srt(captions: list[dict[str, Any]], srt_path: Path) -> None:
    lines: list[str] = []
    for idx, c in enumerate(captions, start=1):
        lines.append(str(idx))
        lines.append(f"{format_srt_time(c['start'])} --> {format_srt_time(c['end'])}")
        lines.append(c["text"])
        lines.append("")
    srt_path.write_text("\n".join(lines), encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Clean voice, trim silences, and transcribe with Faster-Whisper.")
    parser.add_argument("--input", "-i", required=True, type=Path, help="Input audio/video file")
    parser.add_argument("--out-dir", "-o", required=True, type=Path, help="Output directory (e.g. public/projects/ep01)")
    parser.add_argument("--cut-silence", action="store_true", help="Automatically trim long dead silences")
    parser.add_argument("--silence-db", type=float, default=-35.0, help="Silence threshold in dB (default: -35)")
    parser.add_argument("--min-silence", type=float, default=0.45, help="Minimum silence duration to cut in seconds")
    parser.add_argument("--pad", type=float, default=0.10, help="Padding kept around cuts in seconds")
    parser.add_argument("--model", default="small", help="Faster-Whisper model (tiny, base, small, medium, large-v3-turbo)")
    parser.add_argument("--lang", default="pt", help="Language code (default: pt, or 'auto')")
    parser.add_argument("--fps", type=int, default=60, help="Target Remotion FPS (default: 60)")
    parser.add_argument("--device", default="auto", choices=["auto", "cuda", "cpu"], help="Inference device")
    args = parser.parse_args()

    if not args.input.exists():
        print(f"Error: Input file not found: {args.input}", file=sys.stderr)
        return 1

    audio_mp3, video_mp4 = clean_and_trim(
        args.input,
        args.out_dir,
        args.cut_silence,
        args.silence_db,
        args.min_silence,
        args.pad,
    )

    transcript = transcribe_audio(audio_mp3, args.model, args.lang, args.fps, args.device)
    transcript["audioFile"] = audio_mp3.name
    if video_mp4:
        transcript["videoFile"] = video_mp4.name

    transcript_path = args.out_dir / "transcript.json"
    transcript_path.write_text(json.dumps(transcript, ensure_ascii=False, indent=2), encoding="utf-8")

    srt_path = args.out_dir / "subtitles.srt"
    write_srt(transcript["captions"], srt_path)

    print(f"[process_voice] Done!")
    print(f"  Audio:      {audio_mp3}")
    if video_mp4:
        print(f"  Video:      {video_mp4}")
    print(f"  Transcript: {transcript_path} ({len(transcript['words'])} words, {transcript['duration']}s)")
    print(f"  Subtitles:  {srt_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
