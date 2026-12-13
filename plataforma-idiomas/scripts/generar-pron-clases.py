#!/usr/bin/env python3
"""
Genera la pronunciación (AFI) de cada línea de diálogo y de cada ejercicio de las clases de inglés,
francés y español, con espeak-ng, y la deja en src/lib/course/lessons/pron/{en,fr,es}.ts.
El chino no la necesita: sus clases ya llevan pinyin escrito a mano.

Uso:  python3 scripts/generar-pron-clases.py        (requiere espeak-ng: apt-get install espeak-ng)

La salida se ajusta a la notación del vocabulario de la academia:
  · inglés: AFI de EE. UU. sin marcas de longitud y con la r escrita (bɜrd, ˈbɛɾər, kɑr);
  · francés: sin acentos de intensidad (el francés no los marca), con las liaisons unidas;
  · español: castellano peninsular, con el acento de intensidad.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LESSONS = ROOT / "src/lib/course/lessons"
VOICE = {"en": "en-us", "fr": "fr", "es": "es"}


def espeak(text: str, lang: str) -> str:
    out = subprocess.run(["espeak-ng", "-q", "--ipa", "-v", VOICE[lang], text],
                         capture_output=True, text=True, check=True).stdout
    parts = [re.sub(r"\s+", " ", p).strip() for p in out.split("\n")]
    return " | ".join(p for p in parts if p)


# espeak lee a la inglesa los anglicismos del francés y lo marca con «(en)…(fr)»: se sustituyen por su
# pronunciación francesa habitual. Si aparece uno nuevo, el script se detiene para añadirlo aquí.
FR_ANGLICISMS = {
    "alɡəɹɪθmz": "alɡɔʁitm", "dʒʊəɹi": "ʒyʁi", "fʊt": "fut", "neɪθən": "natɑ̃",
    "steɪk": "stɛk", "stɹɛs": "stʁɛs", "wiːkɛnd": "wikɛnd", "maθs": "mat", "diːdʒeɪ": "didʒi", "kəʊtʃ": "kotʃ", "dəhab": "dab", "sʌp": "syp", "planɪŋ": "planiŋ", "buːmə": "bumœʁ", "meɪlz": "mɛl", "dɛdlaɪn": "dɛdlajn",
    # Vocabulario coloquial (y algunas palabras francesas que espeak toma por inglesas).
    "θjuːn": "tyn", "kuːl": "kul", "bjuːək": "bœʁk", "dɒs": "do", "waɪfaɪ": "wifi", "bʌɡə": "bœɡe",
    "laɪkə": "lajke", "kaftə": "kafte", "blɛd": "blɛd", "hazbiːn": "ɛzbin", "blɪŋblɪŋ": "bliŋbliŋ",
    "lʊk": "luk", "wɛʃ": "wɛʃ", "tɛs": "tɛs", "luːs": "luz", "ɡiːk": "ɡik", "bluːz": "bluz",
}


MISSING: set[str] = set()


def switch(m: re.Match) -> str:
    word = m.group(1).replace("ˈ", "").replace("ˌ", "")
    if word not in FR_ANGLICISMS:
        MISSING.add(word)  # se informa de todos al final
        return word
    return FR_ANGLICISMS[word]


def tidy(ipa: str, lang: str) -> str:
    s = re.sub(r"\(en\)(.*?)\(fr\)", switch, ipa) if lang == "fr" else ipa
    if re.search(r"\([a-z-]+\)", s):
        sys.exit(f"Cambio de idioma de espeak sin resolver: {s}")
    if lang == "en":
        for a, b in [("oːɹ", "ɔr"), ("ɑːɹ", "ɑr"), ("ɜː", "ɜr"), ("ɚ", "ər"), ("ɹ", "r"), ("ɐ", "ə"), ("ᵻ", "ɪ"),
                     ("ː", ""), ("ɜrr", "ɜr"), ("ərr", "ər"), ("rr", "r")]:
            s = s.replace(a, b)
    elif lang == "fr":
        s = s.replace("ˈ", "").replace("ˌ", "")
        s = s.replace("-", "")
    elif lang == "es":
        s = s.replace("ˌ", "")
    return re.sub(r"\s+", " ", s).strip()


def clean_text(text: str) -> str:
    # Los nombres con guion bajo se leen con espacio; las comillas y rayas no se pronuncian.
    return text.replace("_", " ").replace("«", "").replace("»", "").replace("—", ", ")


def generate(lang: str) -> int:
    src = (LESSONS / f"{lang}.ts").read_text(encoding="utf-8")
    body = src[src.index("String.raw`") + len("String.raw`"): src.rindex("`")]
    counts: dict[str, int] = {}
    lesson = None
    n = e = x = 0
    rows: list[str] = []
    for raw in body.split("\n"):
        line = raw.strip()
        if not line or line.startswith("#!"):
            continue
        if line.startswith("## "):
            mod = line[3:].split("·")[0].strip()
            counts[mod] = counts.get(mod, 0) + 1
            lesson, n, e, x = f"{mod}.{counts[mod]}", 0, 0, 0
            continue
        if line.startswith("@") or line.startswith(">"):
            continue
        if line.startswith("!"):
            x += 1
            text = line[1:].split("|")[0].strip()
            rows.append(f"{lesson}:x{x}|{tidy(espeak(clean_text(text), lang), lang)}")
            continue
        if line.startswith("?"):
            e += 1
            text = line[1:].split("|")[0].strip()
            rows.append(f"{lesson}:e{e}|{tidy(espeak(clean_text(text), lang), lang)}")
            continue
        colon = line.index(":")
        n += 1
        text = line[colon + 1:].split("|")[0].strip()
        rows.append(f"{lesson}:{n}|{tidy(espeak(clean_text(text), lang), lang)}")
    if MISSING:
        sys.exit(f"Anglicismos sin pronunciación francesa (añádelos a FR_ANGLICISMS): {sorted(MISSING)}")
    for r in rows:
        if "`" in r or "${" in r:
            sys.exit(f"Carácter no permitido en {r}")
    head = ("/**\n * Pronunciación (AFI) de las clases: una fila por línea de diálogo («A1-1.1:3»), expresión\n"
            " * («A1-1.1:x1») o ejercicio («A1-1.1:e2»). ARCHIVO GENERADO por scripts/generar-pron-clases.py (espeak-ng): no editar a mano.\n */\n")
    (LESSONS / "pron" / f"{lang}.ts").write_text(head + "export default String.raw`\n" + "\n".join(rows) + "\n`;\n", encoding="utf-8")
    return len(rows)


if __name__ == "__main__":
    for lang in sys.argv[1:] or ["en", "fr", "es"]:
        print(lang, generate(lang), "filas")
