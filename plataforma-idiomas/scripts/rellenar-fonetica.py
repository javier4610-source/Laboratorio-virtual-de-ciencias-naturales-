#!/usr/bin/env python3
"""
Rellena la fonética pendiente («*») de las ampliaciones del vocabulario (src/lib/srs/decks/mil/*.ts):
AFI con espeak-ng para inglés, francés y español (misma notación que las clases, ver
generar-pron-clases.py) y pinyin numérico (tono 5 = neutro) con pypinyin para el chino.
Uso: python3 scripts/rellenar-fonetica.py [archivo…]   (por defecto, todos los archivos g-j)
"""
import importlib.util
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DECKS = ROOT / "src/lib/srs/decks/mil"
spec = importlib.util.spec_from_file_location("pron", ROOT / "scripts/generar-pron-clases.py")
pron = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pron)


def pinyin(text: str) -> str:
    from pypinyin import Style, lazy_pinyin
    sy = lazy_pinyin(re.sub(r"[^一-鿿]", "", text), style=Style.TONE3, neutral_tone_with_five=True)
    return " ".join(sy)


def fill(path: Path) -> int:
    lang = path.name[:2]
    out, n = [], 0
    for line in path.read_text(encoding="utf-8").split("\n"):
        f = line.split("|")
        if len(f) >= 5 and f[2].strip() == "*":
            lemma = f[0].strip()
            f[2] = pinyin(lemma) if lang == "zh" else pron.tidy(pron.espeak(pron.clean_text(lemma), lang), lang).replace(" | ", " ")
            n += 1
            line = "|".join(f)
        out.append(line)
    path.write_text("\n".join(out), encoding="utf-8")
    return n


if __name__ == "__main__":
    files = [Path(a) for a in sys.argv[1:]] or sorted(DECKS.glob("??-[g-j].ts"))
    for p in files:
        print(p.name, fill(p), "rellenadas")
