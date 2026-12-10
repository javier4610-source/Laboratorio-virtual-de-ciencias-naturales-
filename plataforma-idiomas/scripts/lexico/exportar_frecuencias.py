#!/usr/bin/env python3
"""
Etapa 1 · Candidatos por frecuencia (inglés, francés, español).

wordfreq da la frecuencia de FORMAS («went», «yeux»); el banco léxico guarda LEMAS
(«go», «œil»). Este script toma las N formas más frecuentes, las lematiza con
simplemma, suma las frecuencias por lema y escribe un JSONL ordenado:

  {"lemma": "aller", "zipf": 6.41, "rank": 12, "forms": ["va", "vais", "allé", ...]}

Uso:
  python scripts/lexico/exportar_frecuencias.py --idioma fr --salida datos/lexico/fr/frecuencias.jsonl

Licencia de los datos: CC BY-SA 4.0 (wordfreq). El JSONL es un fichero de trabajo
interno: no se redistribuye. Ver docs/04-poblacion-lexico.md (licencias y créditos).
"""
import argparse
import json
import math
import re
import sys
from collections import defaultdict
from pathlib import Path

try:
    import simplemma
    from wordfreq import top_n_list, word_frequency
except ImportError:  # pragma: no cover
    sys.exit("Faltan dependencias: python -m pip install -r scripts/lexico/requirements.txt")

LETTERS = {
    "en": r"[a-z]+(?:[-'][a-z]+)*",
    "fr": r"[a-zàâæçéèêëîïôœùûüÿ]+(?:[-'][a-zàâæçéèêëîïôœùûüÿ]+)*",
    "es": r"[a-záéíóúüñ]+(?:-[a-záéíóúüñ]+)*",
}
# Palabras de una letra que sí son palabras del idioma.
SINGLE_LETTER = {"en": {"a", "i"}, "fr": {"a", "à", "y"}, "es": {"a", "y", "o", "e", "u"}}
# Formas elididas que wordfreq separa del apóstrofo y simplemma no resuelve.
ELISIONS = {
    "fr": {"l": "le", "j": "je", "qu": "que", "n": "ne", "s": "se", "c": "ce", "m": "me", "t": "te", "d": "de", "jusqu": "jusque", "lorsqu": "lorsque", "puisqu": "puisque"},
    "en": {"n't": "not", "'s": None, "'re": "be", "'ll": "will", "'ve": "have", "'m": "be", "'d": None},
}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--idioma", required=True, choices=["en", "fr", "es"])
    ap.add_argument("--formas", type=int, default=80_000, help="formas más frecuentes a considerar")
    ap.add_argument("--lemas", type=int, default=12_000, help="lemas a escribir (los más frecuentes)")
    ap.add_argument("--salida", required=True, type=Path)
    a = ap.parse_args()

    lang = a.idioma
    valid = re.compile(LETTERS[lang] + r"\Z")
    freq: dict[str, float] = defaultdict(float)
    forms: dict[str, list[tuple[float, str]]] = defaultdict(list)
    skipped = 0

    for form in top_n_list(lang, a.formas):
        f = word_frequency(form, lang)
        lemma: str | None
        if form in ELISIONS.get(lang, {}):
            lemma = ELISIONS[lang][form]
        elif not valid.match(form) or (len(form) == 1 and form not in SINGLE_LETTER[lang]):
            lemma = None  # cifras, siglas sueltas, letras, restos de tokenización
        else:
            lemma = simplemma.lemmatize(form, lang=lang).lower()
        if not lemma:
            skipped += 1
            continue
        freq[lemma] += f
        forms[lemma].append((f, form))

    ranked = sorted(freq.items(), key=lambda kv: -kv[1])[: a.lemas]
    a.salida.parent.mkdir(parents=True, exist_ok=True)
    with a.salida.open("w", encoding="utf-8") as out:
        for rank, (lemma, f) in enumerate(ranked, start=1):
            top_forms = [w for _, w in sorted(forms[lemma], reverse=True)[:8]]
            out.write(json.dumps({"lemma": lemma, "zipf": round(math.log10(f * 1e9), 2), "rank": rank, "forms": top_forms}, ensure_ascii=False) + "\n")
    print(f"{lang}: {len(ranked)} lemas escritos en {a.salida} ({skipped} formas descartadas)", file=sys.stderr)


if __name__ == "__main__":
    main()
