#!/usr/bin/env python3
"""
Generic FFmpeg Gaussian-blur privacy redactor for real UI screenshots.
Use before placing captured app screenshots inside 3D Liquid Glass video compositions.

Example:
    uv run python pipeline/sanitize_screens.py \
      --input raw_screen.png \
      --output clean_screen.png \
      --region 220,10,180,44 \
      --region 830,10,160,44 \
      --sigma 12
"""

from __future__ import annotations

import argparse
import subprocess
from pathlib import Path


def parse_region(spec: str) -> tuple[int, int, int, int]:
    parts = [int(v.strip()) for v in spec.split(",")]
    if len(parts) != 4:
        raise argparse.ArgumentTypeError(
            f"Region must be 'x,y,w,h' (got: {spec!r})"
        )
    return parts[0], parts[1], parts[2], parts[3]


def blur_image(
    src: Path,
    dst: Path,
    regions: list[tuple[int, int, int, int]],
    sigma: float = 12.0,
) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if not regions:
        dst.write_bytes(src.read_bytes())
        return

    filters: list[str] = []
    cur = "0:v"
    for idx, (x, y, w, h) in enumerate(regions):
        crop_lbl = f"b{idx}"
        out_lbl = f"v{idx}"
        filters.append(f"[0:v]crop={w}:{h}:{x}:{y},gblur=sigma={sigma}[{crop_lbl}]")
        filters.append(f"[{cur}][{crop_lbl}]overlay={x}:{y}[{out_lbl}]")
        cur = out_lbl

    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(src),
        "-filter_complex",
        ";".join(filters),
        "-map",
        f"[{cur}]",
        "-frames:v",
        "1",
        str(dst),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Blur sensitive regions in screenshots using FFmpeg gblur."
    )
    parser.add_argument("--input", required=True, type=Path, help="Input image path")
    parser.add_argument("--output", required=True, type=Path, help="Output image path")
    parser.add_argument(
        "--region",
        action="append",
        type=parse_region,
        default=[],
        help="Blur region formatted as x,y,w,h (repeatable)",
    )
    parser.add_argument(
        "--sigma",
        type=float,
        default=12.0,
        help="Gaussian blur sigma (default: 12.0)",
    )
    args = parser.parse_args()
    blur_image(args.input, args.output, args.region, args.sigma)
    print(f"Sanitized screenshot written to {args.output}")


if __name__ == "__main__":
    main()
