# -*- coding: utf-8 -*-
"""
Genera data/referencia_2026_1.json con los indicadores AGREGADOS del semestre enero-junio 2026,
calculados con la misma metodología a partir de los datos publicados en los dashboards de referencia:

  · https://mivallejo-netizen.github.io/formacion2026-1/     (asistencia)
  · https://darosero-ops.github.io/Informe-usuarios/          (encuesta de satisfacción)

Uso (con los repositorios clonados):
    python etl/build_reference_2026_1.py --asistencia ruta/formacion2026-1/index.html \
                                         --encuesta ruta/Informe-usuarios/index.html
Solo se usa en la sección secundaria «Comparativo semestral». No se mezcla con 2026-2.
"""
import argparse, json, os
from collections import Counter


def extract(html, marker):
    s = open(html, encoding="utf-8").read()
    i = s.index(marker) + len(marker)
    data, _ = json.JSONDecoder().raw_decode(s[i:])
    return data


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--asistencia", required=True)
    ap.add_argument("--encuesta", required=True)
    ap.add_argument("--salida", default=os.path.join(os.path.dirname(__file__), "..", "data", "referencia_2026_1.json"))
    a = ap.parse_args()

    att = extract(a.asistencia, "const RAW_DATA = ")
    enc = extract(a.encuesta, "const RAW = ")

    # Encuesta: índices 6 Material, 7 Recursos, 8 Capacitador, 9 Atención, 10 Rec. digitales, 11 Espacios, 12 Resultado
    items = {"material": 6, "contenido": 7, "capacitador": 8, "atencion": 9, "digitales": 10, "espacios": 11}
    cats = ["Excelente", "Bueno", "Regular", "Deficiente"]
    por_item, tot, sat, exc = {}, 0, 0, 0
    for k, i in items.items():
        c = Counter(r[i] for r in enc if r[i] in cats)
        n = sum(c.values())
        por_item[k] = {"n": n, **{x: c[x] for x in cats}}
        tot += n
        sat += c["Excelente"] + c["Bueno"]
        exc += c["Excelente"]
    pos = sum(1 for r in enc if r[12] in ("Aprendió algo nuevo", "Le resultó útil", "Aprendió y se divirtió"))

    ref = {
        "periodo": "Enero a junio 2026",
        "fuente": "Datos publicados en los dashboards de referencia 2026-1 (recalculados con la misma fórmula)",
        "asistencia": {
            "total": len(att),
            "por_fuente": dict(Counter(d["Fuente"] for d in att)),
            "por_tipo_usuario": dict(Counter(d["Tipo_Usuario"] for d in att)),
            "por_actividad": dict(Counter(d["Nivel_Capacitacion"] for d in att)),
            "actividades_distintas": len({d["Nivel_Capacitacion"] for d in att}),
            "por_mes": dict(Counter(d["Mes"] for d in att)),
        },
        "encuesta": {
            "respuestas": len(enc),
            "por_item": por_item,
            "satisfaccion_global": round(100 * sat / tot, 2),
            "excelente": round(100 * exc / tot, 2),
            "impacto_positivo": round(100 * pos / len(enc), 2),
            "resultado": dict(Counter(r[12] for r in enc)),
        },
        "nota": "En 2026-1 no se publicó el documento del asistente; por eso no hay conteo comparable de usuarios únicos.",
    }
    with open(a.salida, "w", encoding="utf-8") as fh:
        json.dump(ref, fh, ensure_ascii=False, indent=2)
    print("OK", a.salida, ref["asistencia"]["total"], ref["encuesta"]["respuestas"], ref["encuesta"]["satisfaccion_global"])


if __name__ == "__main__":
    main()
