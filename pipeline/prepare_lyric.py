# -*- coding: utf-8 -*-
"""Prepara uma música para o clipe de blocos (composição VoxelLyric).

Entrada: qualquer áudio ou vídeo com a música.
Saída em public/projects/<pasta>/:
  - song.mp3     a música (inteira ou só o trecho pedido)
  - lyric.json   palavras com o tempo, versos, BPM e tema

Uso:
  uv run --project pipeline python pipeline/prepare_lyric.py -i musica.mp3 --pasta minha_musica
  ... --letra letra.txt       usa a SUA letra (o Whisper só dá o tempo)
  ... --inicio 42 --fim 78    recorta um trecho
  ... --na-batida             não ouve a voz: solta as palavras da letra no ritmo
"""
from __future__ import annotations

import argparse
import difflib
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path
from typing import Any

RAIZ = Path(__file__).resolve().parent.parent
TEMAS = ["romantico", "sertanejo", "festa", "gospel", "rock", "lofi"]


def rodar(cmd: list[str]) -> None:
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr.decode("utf-8", "replace")[-2000:])
        raise SystemExit(f"[prepare_lyric] falhou: {' '.join(cmd[:3])} ...")


def duracao_de(caminho: Path) -> float:
    proc = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(caminho)],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=True,
    )
    return float(proc.stdout.decode().strip())


def decodificar(caminho: Path, sr: int = 16000):
    import numpy as np

    proc = subprocess.run(
        ["ffmpeg", "-nostdin", "-i", str(caminho), "-f", "s16le", "-ac", "1", "-acodec", "pcm_s16le", "-ar", str(sr), "-"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=True,
    )
    return np.frombuffer(proc.stdout, np.int16).astype(np.float32) / 32768.0


def achar_batida(audio, sr: int = 16000) -> tuple[float, float]:
    """BPM e o segundo da primeira batida, por fluxo de energia + autocorrelação."""
    import numpy as np

    jan, salto = 1024, 256
    if len(audio) < jan * 8:
        return 100.0, 0.0
    n = 1 + (len(audio) - jan) // salto
    janela = np.hanning(jan).astype(np.float32)
    idx = np.arange(jan)[None, :] + salto * np.arange(n)[:, None]
    espectro = np.abs(np.fft.rfft(audio[idx] * janela, axis=1))
    fluxo = np.maximum(0.0, np.diff(np.log1p(espectro * 20), axis=0)).sum(axis=1)
    fluxo = fluxo - fluxo.mean()
    if fluxo.std() < 1e-6:
        return 100.0, 0.0
    fluxo = fluxo / fluxo.std()
    quadros_por_seg = sr / salto

    melhor_bpm, melhor_nota = 100.0, -1e9
    for bpm in np.arange(70.0, 180.5, 0.5):
        atraso = quadros_por_seg * 60.0 / bpm
        nota = 0.0
        for mult, peso in ((1, 1.0), (2, 0.5), (4, 0.25)):
            k = int(round(atraso * mult))
            if k < len(fluxo):
                nota += peso * float(np.dot(fluxo[:-k], fluxo[k:])) / (len(fluxo) - k)
        # leve preferência pelo meio da faixa (evita metade/dobro)
        nota *= 1.0 - 0.15 * abs(np.log2(bpm / 115.0))
        if nota > melhor_nota:
            melhor_bpm, melhor_nota = float(bpm), nota

    periodo = quadros_por_seg * 60.0 / melhor_bpm
    melhor_fase, melhor_soma = 0.0, -1e9
    for fase in np.linspace(0, periodo, 48, endpoint=False):
        pos = np.arange(fase, len(fluxo) - 1, periodo).astype(int)
        soma = float(fluxo[pos].sum())
        if soma > melhor_soma:
            melhor_fase, melhor_soma = float(fase), soma
    return round(melhor_bpm, 1), round(melhor_fase / quadros_por_seg, 3)


def transcrever(audio, modelo: str, lingua: str, dispositivo: str) -> list[dict[str, Any]]:
    from faster_whisper import WhisperModel

    def em(dev: str):
        tipo = "float16" if dev == "cuda" else "int8"
        print(f"[prepare_lyric] ouvindo a voz com Faster-Whisper ({modelo}) em {dev}...")
        m = WhisperModel(modelo, device=dev, compute_type=tipo)
        segs, _ = m.transcribe(
            audio,
            language=None if lingua == "auto" else lingua,
            word_timestamps=True,
            vad_filter=False,
            condition_on_previous_text=False,
        )
        return list(segs)

    if dispositivo == "auto":
        try:
            segs = em("cuda")
        except Exception as erro:  # noqa: BLE001
            print(f"[prepare_lyric] sem placa de vídeo ({erro}); usando o processador...")
            segs = em("cpu")
    else:
        segs = em(dispositivo)

    palavras: list[dict[str, Any]] = []
    for seg in segs:
        for w in seg.words or []:
            texto = limpar(w.word)
            if texto:
                palavras.append({"t": texto, "s": float(w.start), "e": float(w.end)})
    return palavras


def limpar(palavra: str) -> str:
    p = palavra.strip().replace("’", "'")
    p = re.sub(r"[\"“”«»()\[\]{}…;:,.*_~♪♫]", "", p)
    return p.strip("-' ")


def chave(palavra: str) -> str:
    p = unicodedata.normalize("NFD", palavra.lower())
    p = "".join(c for c in p if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", p)


def ler_letra(caminho: Path) -> list[list[str]]:
    versos: list[list[str]] = []
    for bruto in caminho.read_text(encoding="utf-8-sig").splitlines():
        palavras = [limpar(p) for p in bruto.split()]
        palavras = [p for p in palavras if p]
        if palavras:
            versos.append(palavras)
    return versos


def versos_do_whisper(palavras: list[dict[str, Any]]) -> list[list[dict[str, Any]]]:
    versos: list[list[dict[str, Any]]] = []
    atual: list[dict[str, Any]] = []
    for w in palavras:
        if atual:
            pausa = w["s"] - atual[-1]["e"]
            letras = sum(len(x["t"]) + 1 for x in atual)
            if pausa > 0.55 or len(atual) >= 5 or letras + len(w["t"]) > 24 or atual[-1]["t"].endswith(("!", "?")):
                versos.append(atual)
                atual = []
        atual.append(w)
    if atual:
        versos.append(atual)
    return versos


def alinhar(versos: list[list[str]], ouvidas: list[dict[str, Any]], duracao: float) -> list[list[dict[str, Any]]]:
    """Dá a cada palavra da SUA letra o tempo da palavra que o Whisper ouviu."""
    plano = [p for v in versos for p in v]
    a = [chave(p) for p in plano]
    b = [chave(w["t"]) for w in ouvidas]
    tempos: list[tuple[float, float] | None] = [None] * len(plano)
    for bloco in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(bloco.size):
            w = ouvidas[bloco.b + k]
            tempos[bloco.a + k] = (w["s"], w["e"])

    # o que não casou fica espalhado entre as âncoras vizinhas
    i = 0
    while i < len(tempos):
        if tempos[i] is not None:
            i += 1
            continue
        j = i
        while j < len(tempos) and tempos[j] is None:
            j += 1
        antes = tempos[i - 1][1] if i > 0 else (ouvidas[0]["s"] if ouvidas else 1.0)
        depois = tempos[j][0] if j < len(tempos) else min(duracao - 0.5, antes + 0.45 * (j - i))
        passo = max(0.12, (depois - antes) / (j - i))
        for k in range(i, j):
            ini = antes + passo * (k - i)
            tempos[k] = (ini, ini + passo * 0.9)
        i = j

    saida: list[list[dict[str, Any]]] = []
    n = 0
    for v in versos:
        linha = []
        for p in v:
            ini, fim = tempos[n]  # type: ignore[misc]
            linha.append({"t": p, "s": ini, "e": fim})
            n += 1
        saida.append(linha)
    return saida


def na_batida(versos: list[list[str]], bpm: float, batida0: float, duracao: float) -> list[list[dict[str, Any]]]:
    """Sem ouvir a voz: uma palavra por batida, uma batida de respiro entre versos."""
    batida = 60.0 / bpm
    total = sum(len(v) for v in versos) + len(versos)
    comeco = batida0 + 4 * batida
    while comeco > 3.0:
        comeco -= 4 * batida
    passo = min(batida, max(0.2, (duracao - 1.2 - comeco) / max(1, total)))
    t = comeco
    saida = []
    for v in versos:
        linha = []
        for p in v:
            linha.append({"t": p, "s": t, "e": t + passo * 0.9})
            t += passo
        t += passo
        saida.append(linha)
    return saida


def main() -> int:
    ap = argparse.ArgumentParser(description="Prepara uma música para o clipe de blocos (VoxelLyric).")
    ap.add_argument("--input", "-i", required=True, type=Path, help="Áudio ou vídeo com a música")
    ap.add_argument("--pasta", required=True, help="Nome da pasta em public/projects")
    ap.add_argument("--titulo", default="", help="Título que aparece na abertura")
    ap.add_argument("--artista", default="", help="Artista que aparece na abertura")
    ap.add_argument("--tema", default="romantico", choices=TEMAS)
    ap.add_argument("--letra", type=Path, help="Arquivo .txt com a letra (um verso por linha)")
    ap.add_argument("--na-batida", action="store_true", help="Não ouve a voz: solta a letra no ritmo (precisa de --letra)")
    ap.add_argument("--inicio", type=float, default=0.0, help="Segundo em que o trecho começa")
    ap.add_argument("--fim", type=float, default=0.0, help="Segundo em que o trecho termina (0 = até o fim)")
    ap.add_argument("--lang", default="auto", help="Idioma da música: pt, en, es... (auto = descobre)")
    ap.add_argument("--model", default="small", help="Modelo do Whisper: small, medium (melhor para canto), large-v3-turbo")
    ap.add_argument("--device", default="auto", choices=["auto", "cuda", "cpu"])
    args = ap.parse_args()

    if not args.input.exists():
        raise SystemExit(f"[prepare_lyric] não achei o arquivo: {args.input}")
    if args.na_batida and not args.letra:
        raise SystemExit("[prepare_lyric] --na-batida precisa de --letra")

    destino = RAIZ / "public" / "projects" / args.pasta
    destino.mkdir(parents=True, exist_ok=True)
    musica = destino / "song.mp3"

    corte = ["-ss", str(args.inicio)] if args.inicio > 0 else []
    if args.fim > args.inicio:
        corte += ["-t", str(args.fim - args.inicio)]
    rodar(["ffmpeg", "-nostdin", "-y", *corte, "-i", str(args.input), "-vn", "-ac", "2", "-ar", "48000", "-b:a", "192k", str(musica)])
    duracao = duracao_de(musica)
    print(f"[prepare_lyric] música: {duracao:.1f}s -> {musica}")

    audio = decodificar(musica)
    bpm, batida0 = achar_batida(audio)
    print(f"[prepare_lyric] ritmo: {bpm} BPM, primeira batida em {batida0}s")

    letra = ler_letra(args.letra) if args.letra else None
    if args.na_batida and letra:
        versos = na_batida(letra, bpm, batida0, duracao)
    else:
        ouvidas = transcrever(audio, args.model, args.lang, args.device)
        print(f"[prepare_lyric] palavras ouvidas: {len(ouvidas)}")
        if letra:
            versos = alinhar(letra, ouvidas, duracao)
        else:
            versos = versos_do_whisper(ouvidas)

    linhas = []
    anterior = 0.0
    for v in versos:
        palavras = []
        for w in v:
            ini = max(anterior, min(float(w["s"]), duracao - 0.2))
            fim = max(ini + 0.08, min(float(w["e"]), duracao))
            palavras.append({"t": w["t"], "s": round(ini, 3), "e": round(fim, 3)})
            anterior = ini + 0.02
        if palavras:
            linhas.append({"s": palavras[0]["s"], "e": palavras[-1]["e"], "palavras": palavras})

    dados = {
        "titulo": args.titulo,
        "artista": args.artista,
        "audio": musica.name,
        "duracao": round(duracao, 3),
        "bpm": bpm,
        "batida0": batida0,
        "tema": args.tema,
        "linhas": linhas,
    }
    saida = destino / "lyric.json"
    saida.write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[prepare_lyric] {len(linhas)} versos, {sum(len(l['palavras']) for l in linhas)} palavras -> {saida}")
    if not linhas:
        print("[prepare_lyric] AVISO: nenhuma palavra encontrada. Passe a letra com --letra (e --na-batida se for instrumental).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
