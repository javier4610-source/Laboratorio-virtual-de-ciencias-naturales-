#!/usr/bin/env python3
"""
Audio natural de las clases: sintetiza cada línea de diálogo y cada expresión nueva con voces neuronales
(Kokoro 82M, modelo abierto con licencia Apache 2.0, que se ejecuta sin conexión) y escribe:

  public/audio/{idioma}/{clase}-{n}-{huella}.mp3      (líneas: «A1-1.1-3-…»; expresiones: «A1-1.1-x1-…»)
  src/lib/course/lessons/audio/{idioma}.ts            (índice «A1-1.1:3|huella» que lee la aplicación)

La huella (FNV-1a de «f|texto» o «m|texto») es la misma que calcula audioHash() en lessons/index.ts:
si el texto cambia y no se regenera, la aplicación usa la voz del sistema en esa línea.
Solo se sintetiza lo que falta (se puede relanzar), y se borran los archivos que ya no se usan.

Requisitos (fuera del repositorio):
  python3 -m venv venv && venv/bin/pip install kokoro-onnx soundfile "misaki[zh]"
  y los archivos del modelo kokoro-v1.0.int8.onnx y voices-v1.0.bin
  (https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) en $KOKORO_DIR.
  También ffmpeg. Uso: KOKORO_DIR=… venv/bin/python scripts/generar-audio-clases.py [fr en es zh]
"""
from __future__ import annotations

import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
LESSONS = ROOT / "src" / "lib" / "course" / "lessons"
PUBLIC = ROOT / "public" / "audio"
KOKORO_DIR = Path(os.environ.get("KOKORO_DIR", "."))

# Voces por idioma y género, en el orden en que se reparten entre los personajes de un diálogo.
# Las cadenas «a*0.3+b*0.7» mezclan estilos (el francés solo tiene una voz nativa, femenina: las
# masculinas mezclan su estilo con voces masculinas de lenguas románicas para conservar la entonación).
VOICES: dict[str, dict[str, list[str]]] = {
    "en": {"f": ["af_heart", "bf_emma", "af_bella", "bf_isabella"], "m": ["am_michael", "bm_george", "am_fenrir", "bm_lewis"]},
    "fr": {"f": ["ff_siwis", "ff_siwis*0.75+af_bella*0.25"], "m": ["ff_siwis*0.3+em_alex*0.7", "ff_siwis*0.3+im_nicola*0.7"]},
    "es": {"f": ["ef_dora", "ef_dora*0.6+pf_dora*0.4"], "m": ["em_alex", "em_alex*0.5+pm_alex*0.5"]},
    "zh": {"f": ["zf_xiaoxiao", "zf_xiaoyi", "zf_xiaobei", "zf_xiaoni"], "m": ["zm_yunxi", "zm_yunjian", "zm_yunxia", "zm_yunyang"]},
}
# Código de idioma de espeak para la fonetización (el chino usa misaki).
ESPEAK = {"en": "en-us", "fr": "fr-fr", "es": "es"}
# Un poco más despacio en los niveles iniciales.
SPEED = {"A1": 0.92, "A2": 0.95, "B1": 0.97, "B2": 1.0, "C1": 1.0, "C2": 1.0}


def fnv(s: str) -> str:
    h = 0x811C9DC5
    for b in s.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def parse(lang: str):
    """Devuelve (clave, género, nivel, texto, [personajes del reparto]) de cada línea y expresión."""
    src = (LESSONS / f"{lang}.ts").read_text(encoding="utf-8")
    body = src[src.index("String.raw`") + len("String.raw`"): src.rindex("`")]
    counts: dict[str, int] = {}
    out = []
    lesson = level = None
    cast: dict[str, str] = {}
    n = x = 0
    for raw in body.split("\n"):
        line = raw.strip()
        if not line or line.startswith("#!"):
            continue
        if line.startswith("## "):
            mod = line[3:].split("·")[0].strip()
            counts[mod] = counts.get(mod, 0) + 1
            lesson, level, cast, n, x = f"{mod}.{counts[mod]}", mod[:2], {}, 0, 0
            continue
        if line.startswith("@"):
            for part in line[1:].split():
                name, g = part.rsplit("=", 1)
                cast[name] = g
            continue
        if line.startswith(">") or line.startswith("?"):
            continue
        if line.startswith("!"):
            x += 1
            out.append((f"{lesson}:x{x}", "f", level, line[1:].split("|")[0].strip(), None, None))
            continue
        colon = line.index(":")
        speaker = line[:colon].strip()
        n += 1
        g = cast[speaker]
        # Voz por orden de aparición en el reparto dentro de su género.
        same = [c for c in cast if cast[c] == g]
        out.append((f"{lesson}:{n}", g, level, line[colon + 1:].split("|")[0].strip(), same.index(speaker), lesson))
    return out


def style(k: Kokoro, spec: str):
    if "+" not in spec and "*" not in spec:
        return k.get_voice_style(spec)
    total = None
    for part in spec.split("+"):
        name, w = part.split("*")
        v = k.get_voice_style(name) * float(w)
        total = v if total is None else total + v
    return total


def clean(text: str) -> str:
    # Guiones largos y comillas tipográficas que la fonetización lee mal.
    return re.sub(r"\s+", " ", text.replace("—", ", ").replace("–", ", ").replace("«", "").replace("»", "")).strip()


def main(langs: list[str]) -> None:
    k = Kokoro(str(KOKORO_DIR / "kokoro-v1.0.int8.onnx"), str(KOKORO_DIR / "voices-v1.0.bin"))
    g2p_zh = None
    for lang in langs:
        items = parse(lang)
        outdir = PUBLIC / lang
        outdir.mkdir(parents=True, exist_ok=True)
        rows, keep, made = [], set(), 0
        styles = {g: [style(k, s) for s in VOICES[lang][g]] for g in ("f", "m")}
        for key, g, level, text, idx, _ in items:
            h = fnv(f"{g}|{text}")
            name = f"{key.replace(':', '-')}-{h}.mp3"
            rows.append(f"{key}|{h}")
            keep.add(name)
            dest = outdir / name
            if dest.exists():
                continue
            voice = styles[g][(idx or 0) % len(styles[g])]
            if lang == "zh":
                if g2p_zh is None:
                    from misaki import zh
                    g2p_zh = zh.ZHG2P()
                r = g2p_zh(clean(text))
                ph = r[0] if isinstance(r, tuple) else r
                audio, sr = k.create(ph, voice=voice, speed=SPEED[level], is_phonemes=True)
            else:
                audio, sr = k.create(clean(text), voice=voice, speed=SPEED[level], lang=ESPEAK[lang])
            # Silencio breve al principio y al final, volumen homogéneo y MP3 mono de 32 kb/s.
            pad = np.zeros(int(sr * 0.08), dtype=np.float32)
            with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                sf.write(tmp.name, np.concatenate([pad, audio.astype(np.float32), pad]), sr)
                subprocess.run(
                    ["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-af", "loudnorm=I=-18:TP=-1.5:LRA=11",
                     "-ar", "24000", "-ac", "1", "-b:a", "32k", str(dest)],
                    check=True,
                )
            made += 1
            if made % 100 == 0:
                print(f"  {lang}: {made} nuevos…", flush=True)
        removed = 0
        for f in outdir.glob("*.mp3"):
            if f.name not in keep:
                f.unlink()
                removed += 1
        head = ("/**\n * Audio pregenerado de las clases con voces neuronales: «clase:línea|huella» («x1» = expresión 1).\n"
                " * ARCHIVO GENERADO por scripts/generar-audio-clases.py: no editar a mano.\n */\n")
        (LESSONS / "audio" / f"{lang}.ts").write_text(head + "export default String.raw`\n" + "\n".join(rows) + "\n`;\n", encoding="utf-8")
        print(f"{lang}: {len(rows)} audios ({made} nuevos, {removed} borrados)")


if __name__ == "__main__":
    main(sys.argv[1:] or ["fr", "en", "es", "zh"])
