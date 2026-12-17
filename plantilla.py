# -*- coding: utf-8 -*-
"""
Sesiones de formación desde la PLANTILLA DE CONTROL de solicitudes del CRAI.

La plantilla es la fuente oficial de las sesiones realizadas: fecha, hora, modalidad, nivel,
capacitador, solicitante, facultad, programa, asignatura y duración.
Por indicación del CRAI NO se usa su columna «Asistentes» (se diligencia con un valor
estimado, por ejemplo 20 o 25). Los asistentes de cada sesión se reconstruyen a partir de
los formularios de asistencia: mismo día y mismo tipo de oferta (Curso Piloso o capacitaciones);
si ese día hubo varias sesiones, el registro se asigna a la sesión cuya hora de inicio es la más
cercana anterior a la hora en que la persona diligenció el formulario (el capacitador que marca el
estudiante en el formulario no siempre es fiable; el capacitador oficial es el de la plantilla).
Los registros diligenciados hasta 3 días después de la última sesión del mismo tipo se asignan a
esa sesión (registro tardío).
"""
import re, datetime as dt
from collections import Counter, defaultdict

MESES_TXT = {"enero": 1, "febrero": 2, "marzo": 3, "abril": 4, "mayo": 5, "junio": 6, "julio": 7, "agosto": 8,
             "septiembre": 9, "setiembre": 9, "octubre": 10, "noviembre": 11, "diciembre": 12}
DIAS = {"lunes": 0, "martes": 1, "miercoles": 2, "jueves": 3, "viernes": 4, "sabado": 5, "domingo": 6}


def _hora(txt):
    """'8:30 a.m. a 10:00 a.m.' → (8, 30) de inicio."""
    m = re.search(r"(\d{1,2})[:.](\d{2})\s*([ap])", txt or "", re.I)
    if not m:
        return None
    h, mi, ap = int(m.group(1)), int(m.group(2)), m.group(3).lower()
    if ap == "p" and h != 12:
        h += 12
    return h, mi


def _horas(v):
    s = str(v or "").strip().replace(",", ".")
    if s in ("1.3", "1.30"):
        return 1.5  # notación de la plantilla: 1.3 = 1 h 30 min
    try:
        return float(s)
    except ValueError:
        return None


def nivel(txt, norm):
    n = norm(txt)
    if "piloso" in n:
        ab, dhi = ("a b" in n or "a b" in n.replace("+", " ")), "dhi" in n
        if ab and dhi:
            return "Piloso A+B + DHI (jornada combinada)"
        return "Piloso Nivel DHI" if dhi else "Piloso Nivel A+B"
    if re.search(r"\bapa\b", n):
        return "Formación Nivel DHI - Norma APA + Gestores Bibliográficos"
    if "visita" in n:
        return "Formación Nivel A - Visita guiada"
    plats = [p for p, k in (("EMIS", "emis"), ("Euromonitor", "euromonitor"), ("LegisComex", "legi")) if k in n]
    if len(plats) > 1:
        return "Bases especializadas: " + " + ".join(plats)
    if plats == ["Euromonitor"]:
        return "Capacitación de Euromonitor"
    if plats == ["LegisComex"]:
        return "Capacitación LegisComex"
    if plats == ["EMIS"]:
        return "Capacitación EMIS"
    return "Formación Nivel B - Bases de Datos"


def build(path_rows, norm, recs, cap_canon, facultad_fn, programa_fn, log_p, log_t, fuentes_piloso, fuente_cap):
    """path_rows: filas de la hoja (lista de tuplas). recs: asistencias depuradas (con x['fecha'] datetime)."""
    hdr_i = next(i for i, r in enumerate(path_rows) if r and norm(r[0]).startswith("numero de capacitaciones"))
    sesiones, seccion, fechas_corr, nums = [], None, 0, Counter()
    for r in path_rows[hdr_i + 1:]:
        r = list(r) + [None] * 20
        c0 = str(r[0] or "").strip()
        if not c0:
            continue
        if not c0.isdigit():
            seccion = MESES_TXT.get(norm(c0))
            continue
        nums[c0] += 1
        ftxt = norm(r[11])
        m = re.search(r"(\d{1,2}) de ([a-z]+) de (\d{4})", ftxt)
        if not m:
            log_p("Plantilla de solicitudes", f"Sesión {c0} sin fecha interpretable", 1, "Excluida")
            continue
        d, mes, a = int(m.group(1)), MESES_TXT.get(m.group(2)), int(m.group(3))
        fecha = dt.date(a, mes, d)
        dia = next((v for k, v in DIAS.items() if ftxt.startswith(k)), None)
        if seccion and mes != seccion:
            alt = dt.date(a, seccion, d)
            if dia is None or alt.weekday() == dia:
                fecha = alt
                fechas_corr += 1
        hi = _hora(str(r[12] or ""))
        cap = cap_canon(r[14])
        niv = nivel(r[16], norm)
        es_pil = niv.startswith("Piloso")
        sol = re.sub(r"\s+", " ", str(r[7] or "").strip())
        if es_pil:
            tipo = "Curso Piloso (COYE)"
        elif "intercambio" in norm(r[6]) or "intercambio" in norm(r[5]):
            tipo = "Estudiantes de intercambio"
        else:
            tipo = "Solicitada por docente"
        medio_raw = norm(r[17])
        medio = ("Correo electrónico" if "correo" in medio_raw else "Formulario" if "formulario" in medio_raw else
                 "Presencial" if medio_raw == "presencial" else "Programación del Curso Piloso" if es_pil else
                 "Convenio EMAVI" if "emavi" in medio_raw else "Sin dato")
        prog, fac_p = programa_fn(r[5])
        fac = facultad_fn(r[3]) or fac_p or re.sub(r"\s+", " ", str(r[3] or "").strip()) or "—"
        sesiones.append(dict(
            n=int(c0), fecha=fecha, hora=hi, mes=fecha.month, actividad=niv, capacitador=cap,
            solicitante="Curso Piloso · grupos COYE" if sol.lower().startswith("programada") else (sol.title() if sol.isupper() else sol),
            origen=tipo, medio=medio, modalidad=(str(r[10] or "").strip() or "Sin dato"),
            facultad=fac, programa=prog or ("Todos los programas (COYE)" if es_pil else re.sub(r"\s+", " ", str(r[5] or "").strip())),
            asignatura=re.sub(r"\s+", " ", str(r[6] or "").strip()), grupo=re.sub(r"\s+", "", str(r[8] or "")).replace("No.", ""),
            horas=_horas(r[13]), asistentes=0, _pil=es_pil, oferta="Curso Piloso" if es_pil else "Capacitaciones y talleres",
        ))
    if fechas_corr:
        log_p("Plantilla de solicitudes", "Fecha con mes que no corresponde a la sección del mes (p. ej. «01 de agosto» bajo SEPTIEMBRE)",
              fechas_corr, "Se corrige al mes de la sección cuando el día de la semana coincide")
    rep = sum(v - 1 for v in nums.values() if v > 1)
    if rep:
        log_p("Plantilla de solicitudes", "Número consecutivo repetido (61 y 62 aparecen dos veces)", rep,
              "Se conservan ambas filas: son sesiones distintas (otra fecha y otro grupo)")
    log_p("Plantilla de solicitudes", "Columna «Asistentes» con valores estimados (20 o 25)", len(sesiones),
          "No se usa, por indicación del CRAI; los asistentes se reconstruyen desde los formularios de asistencia")

    # ---- asignación de asistencias a sesiones
    idx = defaultdict(list)
    for s in sesiones:
        idx[(s["fecha"], s["_pil"])].append(s)
    by_ct = defaultdict(list)
    for s in sesiones:
        by_ct[s["_pil"]].append(s)
    asign, tardio, sin = 0, 0, []
    for x in recs:
        if x["fuente"] not in (fuentes_piloso, fuente_cap):
            continue
        pil = x["fuente"] == fuentes_piloso
        cands = idx.get((x["fecha"].date(), pil))
        if cands:
            t = x["fecha"].hour * 60 + x["fecha"].minute
            prev = [s for s in cands if s["hora"] and s["hora"][0] * 60 + s["hora"][1] <= t + 20]
            if prev:
                h = max(s["hora"] for s in prev)
                prev = [s for s in prev if s["hora"] == h]
            else:
                prev = [min(cands, key=lambda s: s["hora"] or (0, 0))]
            # dos sesiones a la misma hora: se prefiere la del capacitador marcado en el formulario
            s = next((s for s in prev if s["capacitador"] == x["cap"]), prev[0])
            s["asistentes"] += 1
            asign += 1
            continue
        prevs = [s for s in by_ct.get(pil, []) if 0 < (x["fecha"].date() - s["fecha"]).days <= 3]
        if prevs:
            last = max(s["fecha"] for s in prevs)
            prevs = [s for s in prevs if s["fecha"] == last]
            s = next((s for s in prevs if s["capacitador"] == x["cap"]), max(prevs, key=lambda s: s["hora"] or (0, 0)))
            s["asistentes"] += 1
            tardio += 1
            continue
        sin.append(x)
    tot = asign + tardio + len(sin)
    log_t(f"Plantilla de solicitudes: {len(sesiones)} sesiones. Asistencias asignadas a una sesión: {asign} el mismo día y {tardio} como registro tardío "
          f"(hasta 3 días); {len(sin)} de {tot} ({100 * len(sin) / max(1, tot):.1f} %) sin sesión correspondiente en la plantilla.")
    if sin:
        c = Counter((x["act"], x["cap"]) for x in sin)
        detalle = "; ".join(f"{a} · {k} ({n})" for (a, k), n in c.most_common(6))
        log_p("Plantilla de solicitudes", f"Asistencias sin sesión en la plantilla en esa fecha (ni en los 3 días previos). Principales: {detalle}", len(sin),
              "Se conservan en la asistencia; no suman a ninguna sesión")
    for s in sesiones:
        s["fecha"] = s["fecha"].isoformat()
        s["hora"] = f"{s['hora'][0]:02d}:{s['hora'][1]:02d}" if s["hora"] else "—"
        s.pop("_pil")
    return sesiones, {"asignadas": asign, "tardias": tardio, "sin_sesion": len(sin)}
