"""Extrae del plan en Markdown los datos que usa la webapp (ejercicios por mes,
rutinas de noche y notas de técnica) y los escribe en data.json."""
import json, re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent
md = (root.parent / "plan-anual-espalda-gimnasio.md").read_text(encoding="utf-8")

# --- notas de técnica: "**Nombre.** texto" en el apartado 4
tech_part = md.split("## 4. Cómo hacer cada ejercicio")[1].split("## 5.")[0]
tech = {}
for m in re.finditer(r"^\*\*(.+?)\.\*\* (.+)$", tech_part, re.M):
    tech[m.group(1)] = m.group(2).replace("*", "")

def rows(table_text):
    out = []
    for line in table_text.strip().splitlines():
        if not line.startswith("|") or set(line) <= set("|-: "):
            continue
        out.append([c.strip() for c in line.strip("|").split("|")])
    return out[1:]  # sin cabecera

# --- bloques de gimnasio (el 4 no tiene tabla: repite el 3)
def clean(t):
    return t.replace("*", "").strip()

months = {}
block4 = []
for m in re.finditer(r"#### Bloque (\d+) · ([^\n]+)\n(.*?)(?=\n####|\n## |\Z)", md, re.S):
    n = int(m.group(1))
    body = m.group(3)
    if "| #" not in body:
        block4 = [clean(l[2:]) for l in body.strip().splitlines() if l.startswith("- ")]
        continue
    table = body[body.index("| #"):]
    table = table[: table.index("\n\n")] if "\n\n" in table else table
    intro = " ".join(clean(l[2:]) for l in body[: body.index("| #")].strip().splitlines() if l.startswith("- "))
    days = {"A": [], "B": [], "C": []}
    for r in rows(table):
        slot = int(r[0]) - 1
        for key, cell in zip("ABC", r[1:4]):
            for part in re.split(r" \+ (?=[A-ZÁÉÍÓÚ])", cell):
                name, _, rx = part.rpartition(" · ")
                days[key].append({"name": clean(name), "rx": rx.strip(), "slot": slot})
    months[n] = {"title": m.group(2).split(" (")[0], "head": clean(m.group(2)), "intro": intro, "days": days}

base = re.search(r"### Base diaria – ([^(\n]+)\(([^)]+)\)\n\n(.+?)\n", md)
base = {"name": base.group(1).strip(), "when": base.group(2), "text": clean(base.group(3))}

# --- rutinas de noche
nights = {}
for m in re.finditer(r"### Noche ([ABCD]) – ([^(\n]+)\(([^)]+)\)\n\n(.*?)(?=\n### |\n> |\n---)", md, re.S):
    items = []
    for r in rows(m.group(4)):
        items.append({"name": clean(r[1]), "lv": [r[2], r[3], r[4]], "t": r[5]})
    nights[m.group(1)] = {"title": m.group(2).strip(), "items": items}

# --- emparejar cada nombre con su nota de técnica
ALIAS = [
    (r"^Coherencia", "Coherencia cardíaca + convergencia ocular"),
    (r"^Descarga de masetero", "Descarga de masetero y apertura mandibular"),
    (r"^Tracción muy suave del ECM", "Tracción suave del ECM"),
    (r"^Deslizamiento de masetero", "Deslizamiento de masetero y descarga suboccipital"),
    (r"^Elevaciones laterales", "Elevaciones laterales en máquina o polea"),
    (r"^Curl de bíceps", "Curl de bíceps (máquina, predicador, banco inclinado o martillo)"),
    (r"^Extensión de tríceps", "Extensión de tríceps en polea"),
    (r"^Respiración diafragmática", "Respiración diafragmática en supino"),
    (r"^Chin tuck", "Chin tuck (retracción cervical)"),
    (r"^Extensión torácica", "Extensión torácica sobre toalla o foam roller"),
    (r"^W y Y en prono", "W y Y en prono"),
    (r"^Wall angels", "Wall angels / wall slides"),
    (r"^Isométrico cervical", "Isométrico cervical frontal"),
    (r"^Rodillas al pecho", "Rodillas al pecho y balanceo lateral"),
    (r"^Descompresión", "Descompresión en prono (esfinge)"),
    (r"^Disociación", "Disociación lumbopélvica en cuadrupedia"),
    (r"^Dead bug", "Dead bug"),
    (r"^Puente de glúteo", "Puente de glúteo en retroversión"),
    (r"^Plancha lateral", "Plancha lateral"),
    (r"^Estiramiento de piramidal", "Estiramiento de piramidal/glúteo tumbado"),
    (r"^Liberación del pectoral", "Liberación del pectoral menor con pelota"),
    (r"^Protracción", "Protracción en cuadrupedia (serrato)"),
    (r"^Retracción interescapular", "Retracción interescapular de pie"),
    (r"^Liberación de cápsula", "Liberación de cápsula posterior (sleeper suave)"),
    (r"^Deslizamiento neural", "Deslizamiento neural de brazo"),
    (r"^Pectoral en marco", "Pectoral en marco de puerta"),
    (r"^«Mejor estiramiento", "«Mejor estiramiento del mundo»"),
    (r"^Rotación de cadera", "Rotación de cadera sentado (90/90)"),
    (r"^Zancada semiarrodillada", "Zancada semiarrodillada con retroversión (psoas activo)"),
    (r"^Sentadilla profunda", "Sentadilla profunda mantenida con apoyo"),
    (r"^Liberación de isquiotibiales", "Liberación de isquiotibiales con pelota"),
    (r"^Jalón a un brazo", "Jalón a un brazo en polea alta (de pie, sentado o de rodillas)"),
    (r"^Jalón al pecho", "Jalón al pecho (agarre neutro, prono o supino)"),
    (r"^Dominadas asistidas", "Dominadas asistidas en máquina"),
    (r"^Negativas", "Negativas de dominada"),
    (r"^Dominadas", "Dominadas (con banda / sin ayuda / con lastre)"),
    (r"^Remo en máquina con apoyo", "Remo en máquina con apoyo de pecho"),
    (r"^Remo en polea baja a una mano", "Remo en polea baja a una mano"),
    (r"^Remo en polea baja", "Remo en polea baja (agarre neutro; agarre ancho con codos abiertos)"),
    (r"^Remo con mancuernas en banco inclinado", "Remo con mancuernas en banco inclinado (pecho apoyado)"),
    (r"^Remo con mancuerna", "Remo con mancuerna a una mano en banco"),
    (r"^Remo en T", "Remo en T con apoyo de pecho"),
    (r"^Remo invertido", "Remo invertido en multipower (barra alta / pies elevados)"),
    (r"^Remo en plancha", "Remo en plancha (renegade row)"),
    (r"^Face pull", "Face pull en polea con cuerda"),
    (r"^Pullover", "Pullover en polea alta (brazos rectos)"),
    (r"^Rotación externa", "Rotación externa en polea"),
    (r"^Pallof", "Pallof press"),
    (r"^Leñador", "Leñador en polea (alto a bajo)"),
    (r"^Y en polea", "Y en polea baja"),
    (r"^Pájaros", "Pájaros en máquina (contractora inversa) / en polea cruzada"),
    (r"^Y(-T(-W)?)? en banco|^Y en banco", "Y, Y-T e Y-T-W en banco inclinado"),
    (r"^Press de pecho", "Press de pecho en máquina"),
    (r"^Press de hombro", "Press de hombro en máquina (agarre neutro)"),
    (r"^Push-up plus", "Push-up plus en pared / de rodillas"),
    (r"^Prensa", "Prensa de piernas (y a una pierna)"),
    (r"^Gemelos", "Gemelos en prensa / de pie"),
    (r"^Curl femoral", "Curl femoral sentado / tumbado (y a una pierna)"),
    (r"^Curl nórdico", "Curl nórdico asistido"),
    (r"^Extensión de cuádriceps", "Extensión de cuádriceps"),
    (r"^Abductores", "Abductores en máquina"),
    (r"^Hip thrust", "Hip thrust en máquina / con barra"),
    (r"^Hiperextensión", "Hiperextensión a 45° (banco romano)"),
    (r"^Bisagra", "Bisagra de cadera con pica"),
    (r"^Peso muerto rumano", "Peso muerto rumano con mancuernas (y a una pierna)"),
    (r"^Peso muerto con barra hexagonal", "Peso muerto con barra hexagonal (trap bar)"),
    (r"^Sentadilla a cajón|^Goblet", "Goblet squat (a cajón, pesada, con pausa)"),
    (r"^Sentadilla en multipower", "Sentadilla en multipower"),
    (r"^Sentadilla búlgara", "Sentadilla búlgara"),
    (r"^Step-up", "Step-up a cajón (bajo / alto)"),
    (r"^Zancada caminando", "Zancada caminando con mancuernas"),
    (r"^Zancada", "Zancada atrás (con apoyo, con mancuernas, en déficit)"),
    (r"^Copenhagen", "Copenhagen corto"),
    (r"^Press con mancuernas|^Press inclinado|^Press de banca con mancuernas", "Press con mancuernas en banco plano / inclinado"),
    (r"^Press de banca", "Press de banca con barra (opcional)"),
    (r"^Landmine", "Landmine press (de rodillas / de pie)"),
    (r"^Press militar", "Press militar sentado con mancuernas y respaldo"),
    (r"^Paseo de granjero", "Paseo de granjero"),
    (r"^Suitcase", "Suitcase carry"),
    (r"^Paseo overhead", "Paseo overhead unilateral"),
    (r"^Turkish", "Turkish get-up (hasta media altura / completo)"),
    (r"^Plancha frontal", "Plancha frontal"),
    (r"^Plancha con toque", "Plancha con toque de hombro"),
    (r"^Bird dog", "Bird dog"),
    (r"^Rueda abdominal", "Rueda abdominal de rodillas"),
]

missing = []
def tkey(name):
    for pat, key in ALIAS:
        if re.search(pat, name):
            if key not in tech:
                missing.append(f"clave sin nota: {key}")
            return key
    missing.append(f"sin alias: {name}")
    return None

for mo in months.values():
    for d in mo["days"].values():
        for e in d:
            e["tk"] = tkey(e["name"])
for n in nights.values():
    for e in n["items"]:
        e["tk"] = tkey(e["name"])
base["tk"] = tkey(base["name"])

if len(months) != 3 or len(nights) != 4:
    missing.append(f"meses={len(months)} noches={len(nights)}")
if missing:
    print("\n".join(sorted(set(missing))))
    sys.exit(1)

weeks = []
cal = md.split("### Visión general")[1].split("### Ejercicios de gimnasio")[0]
for r in rows(cal):
    cl = [c.replace("**", "") for c in r]
    weeks.append({"w": int(cl[0]), "ph": cl[1], "dur": cl[2], "rir": cl[3], "lv": cl[4], "note": cl[5]})
if len(weeks) != 52:
    print("semanas:", len(weeks)); sys.exit(1)

used = {e["tk"] for mo in months.values() for d in mo["days"].values() for e in d}
used |= {e["tk"] for n in nights.values() for e in n["items"]} | {base["tk"]}
unused = [k for k in tech if k not in used]
print("notas sin usar:", unused)
data = {"months": months, "nights": nights, "weeks": weeks, "base": base, "block4": block4, "tech": {k: v for k, v in tech.items() if k in used}}
(root / "data.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
print("ok", len(data["tech"]), "notas,", sum(len(d) for mo in months.values() for d in mo["days"].values()), "ejercicios de gimnasio")
