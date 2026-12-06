#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Builds app/src/main/assets/data.js from the Hisn al-Muslim dataset
(app-data.json, extracted from the user's own hisn-almuslim-app repo).

Texts and repeat counts come from the dataset unchanged (tashkeel preserved).
The `fadl` (virtue) strings are curated from well-known authentic narrations
and are shown in the details sheet. `ref` keeps the dataset's hadith reference
for the repo only; it is never rendered in the UI.
"""
import json, re, os, sys

SRC = "/tmp/app-data.json"
OUT = os.path.join(os.path.dirname(__file__), "..", "app/src/main/assets/data.js")

# (section, 1-based index) -> virtue text
FADL = {
 ("morning", 2): "من قرأها حين يصبح أُجير من الجن حتى يمسي.",
 ("morning", 3): "من قالها ثلاثاً حين يصبح وحين يمسي كفته من كل شيء.",
 ("morning", 6): "من قالها موقناً بها حين يصبح فمات من يومه دخل الجنة.",
 ("morning", 7): "من قالها حين يصبح وحين يمسي أعتقه الله من النار.",
 ("morning", 8): "من قالها حين يصبح فقد أدّى شكر يومه.",
 ("morning", 10): "من قالها سبعاً كفاه الله ما أهمّه من أمر الدنيا والآخرة.",
 ("morning", 13): "من قالها ثلاثاً لم يضره شيء.",
 ("morning", 14): "من قالها ثلاثاً كان حقاً على الله أن يرضيه يوم القيامة.",
 ("morning", 18): "من قالها مائة مرة حُطّت خطاياه وإن كانت مثل زبد البحر.",
 ("morning", 19): "من قالها عشراً كانت له عدل عشر رقاب، وكُتبت له مائة حسنة، ومُحيت عنه مائة سيئة، وكان في حرز من الشيطان يومه ذلك.",
 ("morning", 20): "من قالها مائة مرة لم يأت أحد يوم القيامة بأفضل مما جاء به إلا أحد قال مثل ما قال أو زاد.",
 ("morning", 23): "كان النبي ﷺ يستغفر في اليوم مائة مرة.",
 ("morning", 24): "من صلّى عليّ حين يصبح عشراً أدركته شفاعتي يوم القيامة.",
 ("evening", 2): "من قرأها حين يمسي أُجير من الجن حتى يصبح.",
 ("evening", 3): "من قالها ثلاثاً حين يمسي وحين يصبح كفته من كل شيء.",
 ("evening", 6): "من قالها موقناً بها حين يمسي فمات من ليلته دخل الجنة.",
 ("evening", 7): "من قالها حين يمسي وحين يصبح أعتقه الله من النار.",
 ("evening", 8): "من قالها حين يمسي فقد أدّى شكر ليلته.",
 ("evening", 10): "من قالها سبعاً كفاه الله ما أهمّه من أمر الدنيا والآخرة.",
 ("evening", 13): "من قالها ثلاثاً لم يضره شيء.",
 ("evening", 14): "من قالها ثلاثاً كان حقاً على الله أن يرضيه يوم القيامة.",
 ("evening", 18): "من قالها مائة مرة حُطّت خطاياه وإن كانت مثل زبد البحر.",
 ("evening", 19): "من قالها عشراً كانت له عدل عشر رقاب، وكُتبت له مائة حسنة، ومُحيت عنه مائة سيئة، وكان في حرز من الشيطان ليلته تلك.",
 ("evening", 20): "من قالها ثلاثاً حين يمسي لم تضره حُمَة تلك الليلة.",
 ("evening", 21): "كان النبي ﷺ يستغفر في اليوم مائة مرة.",
 ("evening", 22): "من صلّى عليّ حين يمسي عشراً أدركته شفاعتي يوم القيامة.",
}

TYPES = [
    ("quran",   ("سورة", "قل هو الله أحد", "الرحمن الرحيم", "الله لا إله إلا هو الحي القيوم")),
    ("istighfar", ("أستغفر",)),
    ("salawat", ("اللهم صل",)),
    ("tasbih",  ("سبحان", "لا إله إلا الله", "حسبي", "لا حول")),
]

DIAC = re.compile("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")


def bare(t):
    return DIAC.sub("", t).replace("\uFD3F", "").replace("\uFD3E", "")


TYPE_BY_N = {
    1: "hamd", 2: "quran", 3: "quran", 4: "dawn", 5: "dawn", 6: "istighfar",
    7: "dawn", 8: "heart", 9: "shield", 10: "tasbih", 11: "shield", 12: "dua",
    13: "shield", 14: "heart", 15: "dua", 16: "dawn", 17: "dawn", 18: "tasbih",
    19: "tasbih", 20: "tasbih", 21: "tasbih", 22: "dua", 23: "istighfar", 24: "salawat",
}


def classify(text, n):
    return TYPE_BY_N.get(n, "dua")

def beautify(t):
    t = t.replace("{", "\uFD3F").replace("}", "\uFD3E")
    t = re.sub(r"\s*\*\s*", " \u06DE ", t)
    return t


def clean(text):
    t = text.strip()
    note = ""
    # pull trailing "(مائة مرة إذا أصبح)" style instructions out of the body
    m = re.search(r"[.،]?\s*\((?:[^)]*مرة[^)]*)\)\s*$", t)
    if m:
        note = m.group(0).strip(" .،()")
        t = t[:m.start()].rstrip()
    return beautify(t), note

def build(section, items, prefix):
    global TYPE_BY_N
    if section == "evening":
        TYPE_BY_N = dict(TYPE_BY_N)
        TYPE_BY_N[20] = "shield"
        TYPE_BY_N[21] = "istighfar"
        TYPE_BY_N[22] = "salawat"
    out = []
    for i, it in enumerate(items, 1):
        text, extra_note = clean(it["t"])
        note = (it.get("note") or "").strip() or extra_note
        if "تُقرأ كل سورة" in note:
            note = "تُقرأ كل سورة ثلاث مرات"
        out.append({
            "id": f"{prefix}{i}",
            "n": i,
            "text": text,
            "repeat": int(it.get("r") or 1),
            "type": classify(text, i),
            "fadl": FADL.get((section, i), ""),
            "note": note,
            "ref": (it.get("s") or "").strip(),
        })
    return out

data = json.load(open(SRC, encoding="utf-8"))
payload = {
    "meta": {
        "book": "حصن المسلم",
        "morning": len(data["morning"]),
        "evening": len(data["evening"]),
    },
    "morning": build("morning", data["morning"], "m"),
    "evening": build("evening", data["evening"], "e"),
}

with open(OUT, "w", encoding="utf-8") as f:
    f.write("/* أذكار الصباح والمساء — النصوص من حصن المسلم */\n")
    f.write("window.ADHKAR = ")
    json.dump(payload, f, ensure_ascii=False, indent=1)
    f.write(";\n")

print("morning", len(payload["morning"]), "evening", len(payload["evening"]))
print("with fadl:", sum(1 for s in ("morning", "evening") for x in payload[s] if x["fadl"]))
for x in payload["morning"][:3] + payload["evening"][:2]:
    print(x["id"], x["type"], x["repeat"], "|", x["text"][:60], "|", x["fadl"][:40], "|", x["note"][:40])
print("max text len:", max(len(x["text"]) for s in ("morning", "evening") for x in payload[s]))
