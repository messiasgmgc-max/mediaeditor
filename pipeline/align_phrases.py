# -*- coding: utf-8 -*-
"""Tempo real de cada frase de uma música: Faster-Whisper ouve a voz e a SUA letra recebe os tempos.

Entrada: o áudio e um .txt com uma frase por linha (a ordem em que são cantadas).
  Uma linha "TEXTO NA TELA | palavras cantadas" mostra um texto e pega o tempo de outras
  palavras (ex.: "YOU CAN | BUT YOU" quando a voz canta "but you can't").
Saída: JSON com startSec/endSec e startFrame/endFrame de cada frase e de cada palavra.

Como acha o tempo (padrão: duas passadas):
  1. Whisper ouvindo o áudio inteiro: pega todas as palavras, mas costuma "esticar" o começo
     da primeira palavra de cada frase até o fim da frase anterior.
  2. Whisper com filtro de voz (VAD): o começo de cada trecho cantado sai preciso, mas às vezes
     perde uma palavra curta ("there's", "and").
  Para cada palavra fica o começo mais tardio entre as duas passadas (o esticado é sempre cedo
  demais). Se a primeira palavra de uma frase ainda dura mais que o dobro da mediana das outras
  palavras da frase, o começo é procurado no áudio: a subida mais forte de energia na faixa da
  voz (250–4000 Hz) dentro da palavra.

Uso:
  uv run --project pipeline python pipeline/align_phrases.py \
      -i public/music/clip_edit.mp3 --frases frases.txt --out src/data/tempos.json --fps 30

  --model medium.en      modelo do Whisper (medium/large-v3-turbo ouvem melhor o canto)
  --uma-passada          só a passada 1 (mais rápido)
  --ouvidas arquivo.json grava o que o Whisper ouviu nas duas passadas (para conferir)
  --reusar arquivo.json  usa um --ouvidas já gravado em vez de ouvir de novo (só refaz o alinhamento)
"""
from __future__ import annotations

import argparse
import difflib
import json
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_lyric import chave, decodificar, duracao_de, limpar  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
SR = 16000


def ouvir(modelo, audio, lingua: str, vad: bool) -> list[dict[str, Any]]:
    segs, _ = modelo.transcribe(
        audio,
        language=None if lingua == "auto" else lingua,
        word_timestamps=True,
        vad_filter=vad,
        vad_parameters={"min_silence_duration_ms": 160, "speech_pad_ms": 60, "threshold": 0.35} if vad else None,
        beam_size=5,
        condition_on_previous_text=False,
    )
    palavras: list[dict[str, Any]] = []
    for seg in segs:
        for w in seg.words or []:
            texto = limpar(w.word)
            if texto:
                palavras.append({"t": texto, "s": round(float(w.start), 3), "e": round(float(w.end), 3), "p": round(float(w.probability), 3)})
    return palavras


def casar(plano: list[str], ouvidas: list[dict[str, Any]], duracao: float) -> list[tuple[float, float] | None]:
    """Tempo de cada palavra da letra na palavra ouvida que casa com ela (None = não casou)."""
    a = [chave(p) for p in plano]
    b = [chave(w["t"]) for w in ouvidas]
    tempos: list[tuple[float, float] | None] = [None] * len(plano)
    for bloco in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(bloco.size):
            w = ouvidas[bloco.b + k]
            tempos[bloco.a + k] = (w["s"], w["e"])
    # segunda chance: palavra parecida ("dancin" x "dancing") ou partida em duas ("can" + "t")
    for i, t in enumerate(tempos):
        if t is not None:
            continue
        antes = max((tempos[j][1] for j in range(i) if tempos[j] is not None), default=-1.0)
        depois = min((tempos[j][0] for j in range(i + 1, len(tempos)) if tempos[j] is not None), default=duracao + 1)
        melhor, nota = None, 0.0
        for k, w in enumerate(ouvidas):
            if w["s"] < antes - 0.01 or w["e"] > depois + 0.01:
                continue
            for n in (1, 2):
                if k + n > len(ouvidas) or ouvidas[k + n - 1]["e"] > depois + 0.01:
                    continue
                junto = "".join(chave(ouvidas[x]["t"]) for x in range(k, k + n))
                r = difflib.SequenceMatcher(None, a[i], junto).ratio()
                if r > nota:
                    melhor, nota = (ouvidas[k]["s"], ouvidas[k + n - 1]["e"]), r
        if melhor and nota >= 0.75:
            tempos[i] = melhor
    return tempos


def envelope_da_voz(audio):
    """Energia (log) na faixa da voz, a cada 10 ms."""
    import numpy as np

    jan, salto = 512, 160
    n = 1 + max(0, len(audio) - jan) // salto
    idx = np.arange(jan)[None, :] + salto * np.arange(n)[:, None]
    espectro = np.abs(np.fft.rfft(audio[idx] * np.hanning(jan).astype(np.float32), axis=1))
    freqs = np.fft.rfftfreq(jan, 1 / SR)
    faixa = (freqs >= 250) & (freqs <= 4000)
    energia = np.log1p((espectro[:, faixa] ** 2).sum(axis=1) * 50)
    # suaviza 30 ms
    k = np.ones(3) / 3
    return np.convolve(energia, k, mode="same"), salto / SR


def ataque(env, passo: float, de: float, ate: float) -> float | None:
    """Segundo da subida mais forte de energia entre `de` e `ate`."""
    import numpy as np

    i0, i1 = int(de / passo), int(ate / passo)
    if i1 - i0 < 4:
        return None
    subida = np.diff(env[i0:i1])
    return de + (int(np.argmax(subida)) + 1) * passo


def main() -> int:
    ap = argparse.ArgumentParser(description="Tempo real de cada frase de uma música.")
    ap.add_argument("--input", "-i", required=True, type=Path)
    ap.add_argument("--frases", required=True, type=Path, help=".txt com uma frase por linha")
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--model", default="medium.en")
    ap.add_argument("--lang", default="en")
    ap.add_argument("--uma-passada", action="store_true", help="só ouve uma vez, sem o filtro de voz")
    ap.add_argument("--ouvidas", type=Path, help="grava as palavras ouvidas neste JSON")
    ap.add_argument("--reusar", type=Path, help="lê as palavras ouvidas de um --ouvidas anterior")
    args = ap.parse_args()

    linhas = [l.strip() for l in args.frases.read_text(encoding="utf-8-sig").splitlines() if l.strip()]
    frases_txt = [l.split("|")[0].strip() for l in linhas]
    cantadas = [(l.split("|")[1] if "|" in l else l).strip() for l in linhas]
    frases = [[limpar(p) for p in l.split() if limpar(p)] for l in cantadas]
    plano = [p for f in frases for p in f]
    primeiras = {sum(len(f) for f in frases[:i]) for i in range(len(frases))}
    duracao = duracao_de(args.input)
    audio = decodificar(args.input, SR)

    if args.reusar:
        salvo = json.loads(args.reusar.read_text(encoding="utf-8"))
        passada1, passada2 = salvo["passada1"], salvo.get("passada2", [])
        print(f"[align] reusando o que o Whisper ouviu: {len(passada1)} + {len(passada2)} palavras ({args.reusar})")
    else:
        from faster_whisper import WhisperModel

        print(f"[align] ouvindo a voz com Faster-Whisper ({args.model}) no processador...")
        modelo = WhisperModel(args.model, device="cpu", compute_type="int8")
        passada1 = ouvir(modelo, audio, args.lang, vad=False)
        print(f"[align] passada 1 (áudio inteiro): {len(passada1)} palavras")
        passada2 = []
        if not args.uma_passada:
            passada2 = ouvir(modelo, audio, args.lang, vad=True)
            print(f"[align] passada 2 (filtro de voz): {len(passada2)} palavras")
    if args.ouvidas and not args.reusar:
        args.ouvidas.write_text(json.dumps({"passada1": passada1, "passada2": passada2}, ensure_ascii=False, indent=1), encoding="utf-8")

    t1 = casar(plano, passada1, duracao)
    t2 = casar(plano, passada2, duracao) if passada2 else [None] * len(plano)
    env, passo = envelope_da_voz(audio)

    # frase de cada palavra do plano
    frase_de: list[int] = [k for k, f in enumerate(frases) for _ in f]

    def esticada(i: int, dur: float) -> bool:
        """Começo esticado: a 1ª palavra dura mais que o dobro da mediana das outras da frase.
        (Nota sustentada de verdade, como um "can't" longo sozinho na frase, não conta.)"""
        if i not in primeiras or dur <= 0.6:
            return False
        outras = []
        for j in range(i + 1, len(plano)):
            if frase_de[j] != frase_de[i]:
                break
            w = t2[j] or t1[j]
            if w:
                outras.append(w[1] - w[0])
        if len(outras) < 2:
            return False
        outras.sort()
        return dur > 2 * outras[len(outras) // 2]

    tempos: list[tuple[float, float] | None] = []
    fonte: list[str] = []
    for i in range(len(plano)):
        a, b = t1[i], t2[i]
        if a and b:
            s = max(a[0], b[0])
            e = b[1] if b[1] > s + 0.05 else max(a[1], s + 0.1)
            origem = "whisper x2"
            if esticada(i, e - s):
                # as duas passadas esticaram o começo: procura o ataque da voz
                achado = ataque(env, passo, s, e - 0.15)
                if achado is not None:
                    s, origem = achado, "whisper x2 + ataque no áudio"
            tempos.append((s, e))
            fonte.append(origem)
        elif a or b:
            s, e = a or b  # type: ignore[misc]
            origem = "whisper"
            if esticada(i, e - s):
                # começo esticado: procura o ataque da voz antes do fim da palavra
                achado = ataque(env, passo, s, e - 0.15)
                if achado is not None:
                    s, origem = achado, "whisper + ataque no áudio"
            tempos.append((s, e))
            fonte.append(origem)
        else:
            tempos.append(None)
            fonte.append("interpolado")

    # o que nenhuma passada ouviu fica entre as âncoras vizinhas
    i = 0
    while i < len(tempos):
        if tempos[i] is not None:
            i += 1
            continue
        j = i
        while j < len(tempos) and tempos[j] is None:
            j += 1
        antes = tempos[i - 1][1] if i > 0 else 0.3  # type: ignore[index]
        depois = tempos[j][0] if j < len(tempos) else min(duracao - 0.3, antes + 0.4 * (j - i))  # type: ignore[index]
        passo_i = max(0.1, (depois - antes) / (j - i))
        for k in range(i, j):
            ini = antes + passo_i * (k - i)
            tempos[k] = (ini, ini + passo_i * 0.9)
        i = j
    # nada volta no tempo
    for k in range(1, len(tempos)):
        s, e = tempos[k]  # type: ignore[misc]
        s = max(s, tempos[k - 1][0] + 0.03)  # type: ignore[index]
        tempos[k] = (s, max(e, s + 0.08))

    fps = args.fps
    q = lambda s: int(round(s * fps))  # noqa: E731
    lista, n = [], 0
    for idx, texto in enumerate(frases_txt, start=1):
        palavras = []
        for p in frases[idx - 1]:
            s, e = tempos[n]  # type: ignore[misc]
            palavras.append({"word": p, "startSec": round(s, 3), "endSec": round(e, 3), "startFrame": q(s), "endFrame": q(e), "source": fonte[n]})
            n += 1
        s, e = palavras[0]["startSec"], palavras[-1]["endSec"]
        lista.append(
            {
                "id": idx,
                "text": texto,
                **({"sung": cantadas[idx - 1]} if cantadas[idx - 1] != texto else {}),
                "startSec": s,
                "endSec": e,
                "startFrame": q(s),
                "endFrame": q(e),
                "heardWords": sum(1 for p in palavras if p["source"] != "interpolado"),
                "words": palavras,
            }
        )

    publico = RAIZ / "public"
    entrada = args.input.resolve()
    dados = {
        "audio": str(entrada.relative_to(publico)) if publico in entrada.parents else str(args.input),
        "fps": fps,
        "durationSec": round(duracao, 3),
        "durationInFrames": q(duracao),
        "model": args.model,
        "method": "faster-whisper (2 passadas: áudio inteiro + filtro de voz) com tempo por palavra, "
        "alinhado à letra fornecida; ataque da voz no envelope 250-4000 Hz quando o começo veio esticado",
        "phrases": lista,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"\n{'#':>2}  {'início':>7}  {'fim':>7}  {'frames':>11}  ouvidas  frase")
    for f in lista:
        extra = f"   (cantado: {f['sung']})" if "sung" in f else ""
        print(
            f"{f['id']:>2}  {f['startSec']:7.2f}  {f['endSec']:7.2f}  {f['startFrame']:>5}-{f['endFrame']:<5}  "
            f"{f['heardWords']}/{len(f['words'])}      {f['text']}{extra}"
        )
    print(f"\n[align] -> {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
