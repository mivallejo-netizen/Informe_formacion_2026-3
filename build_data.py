# -*- coding: utf-8 -*-
"""
ETL — Asistencia y Encuesta de Formación de Usuarios (CRAI-UAO)

Uso:
    python etl/build_data.py --entrada ruta/a/carpeta_con_excel [--salida data]

Lee los 9 archivos Excel del semestre, los integra en un único modelo,
homologa categorías, depura duplicados, anonimiza a las personas y escribe:
    data/dashboard-data.js   → datos que consume el dashboard (sin datos personales)
    data/calidad_datos.json  → reporte de calidad y transformaciones

Ninguna salida contiene nombres, documentos, correos ni contraseñas.
Las personas se identifican con un número consecutivo que cambia en cada ejecución.
"""
import argparse, glob, json, os, re, sys, unicodedata, statistics, datetime as dt
from collections import Counter, defaultdict

import openpyxl

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import config as C
import qualitative as Q
import plantilla as PL

# ------------------------------------------------------------------ utilidades

def norm(s):
    """minúsculas, sin tildes, sin signos, espacios simples."""
    if s is None:
        return ""
    s = unicodedata.normalize("NFKD", str(s).replace("\xa0", " ")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return " ".join(s.split())


def clean(s):
    if s is None:
        return None
    s = str(s).replace("\xa0", " ").strip()
    s = re.sub(r"\s+", " ", s)
    return s or None


def strip_num(s):
    """'1. Excelente' → 'Excelente'"""
    s = clean(s)
    if s is None:
        return None
    return re.sub(r"^\d+\.\s*", "", s)


MESES_ES = {m: i for i, m in enumerate(["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
                                        "septiembre", "octubre", "noviembre", "diciembre"], 1)}


def to_date(v):
    if v is None:
        return None
    if isinstance(v, dt.datetime):
        return v
    if isinstance(v, dt.date):
        return dt.datetime(v.year, v.month, v.day)
    s = str(v).strip()
    # Fechas en texto de Moodle: «jueves, 27 de agosto de 2026, 14:50»
    m = re.search(r"(\d{1,2}) de (\w+) de (\d{4})(?:,\s*(\d{1,2}):(\d{2}))?", s.lower())
    if m and m.group(2) in MESES_ES:
        return dt.datetime(int(m.group(3)), MESES_ES[m.group(2)], int(m.group(1)), int(m.group(4) or 0), int(m.group(5) or 0))
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d", "%d/%m/%Y %H:%M", "%d/%m/%Y"):
        try:
            return dt.datetime.strptime(s[:19], fmt)
        except ValueError:
            pass
    return None


def load(folder, key, header_row, sheet=0):
    pats = glob.glob(os.path.join(folder, C.ARCHIVOS[key]))
    if not pats:
        raise SystemExit(f"No se encontró el archivo para '{key}' con el patrón {C.ARCHIVOS[key]}")
    path = pats[0]
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb.worksheets[sheet] if isinstance(sheet, int) else wb[sheet]
    rows = list(ws.iter_rows(values_only=True))
    hdr = rows[header_row]
    data = [list(r) + [None] * (len(hdr) - len(r)) for r in rows[header_row + 1:] if any(c not in (None, "") for c in r)]
    return os.path.basename(path), hdr, data


CONCILIACION = {}
QUALITY = {"transformaciones": [], "problemas": [], "sin_homologar": defaultdict(Counter), "fuentes": []}


def log_t(msg):
    QUALITY["transformaciones"].append(msg)


def log_p(fuente, problema, n, accion):
    QUALITY["problemas"].append({"fuente": fuente, "problema": problema, "registros": n, "accion": accion})


# ------------------------------------------------------------------ personas (anonimización)
_PERSON = {}


def valid_doc(d):
    d = re.sub(r"\D", "", str(d or ""))
    if not (6 <= len(d) <= 11):
        return None
    if len(set(d)) == 1 or d in ("123456", "1234567", "12345678", "123456789", "1234567890"):
        return None
    return d


def person_id(doc):
    d = valid_doc(doc)
    if d is None:
        return -1
    if d not in _PERSON:
        _PERSON[d] = len(_PERSON) + 1
    return _PERSON[d]


# ------------------------------------------------------------------ homologación

def programa(raw, fuente=""):
    n = norm(raw)
    if not n:
        return None, None
    if n in C.NO_PROGRAMA:
        return None, None
    if n in C.PROGRAMAS:
        return C.PROGRAMAS[n]
    QUALITY["sin_homologar"]["programa"][clean(raw)] += 1
    return clean(raw).title() if clean(raw).isupper() else clean(raw), None


def facultad(raw):
    n = norm(raw)
    if not n:
        return None
    for k, v in C.FACULTAD_ALIAS.items():
        if norm(k) == n:
            return v
    return None


def actividad(raw):
    n = norm(raw)
    if n in C.ACTIVIDADES:
        return C.ACTIVIDADES[n]
    QUALITY["sin_homologar"]["actividad"][clean(raw)] += 1
    return clean(raw)


def capacitador(raw):
    n = norm(raw)
    return C.CAPACITADORES.get(n, clean(raw))


def profesor(raw):
    n = norm(raw)
    if not n:
        return None
    if n in C.PROFESORES:
        return C.PROFESORES[n]
    return clean(raw).title() if clean(raw).isupper() else clean(raw)


def tipo_usuario(tipo, nivel=None, prog=None):
    """Categorías del dashboard 2026-1."""
    t = norm(tipo)
    nv = norm(nivel)
    p = norm(prog)
    if "primer semestre" in t:
        return "Estudiantes Primer Semestre"
    if t.startswith("estudiante"):
        if nv == "posgrado" or p.startswith(("maestria", "especializacion", "doctorado")):
            if p.startswith("maestria"):
                return "Estudiantes de Maestría"
            if p.startswith("doctorado"):
                return "Estudiantes de Doctorado"
            if p.startswith("especializacion"):
                return "Estudiantes de Especializaciones"
            return "Estudiantes de Posgrado (sin programa)"
        return "Estudiantes Otros Semestres"
    if t in ("profesor", "docente"):
        return "Profesores"
    if t.startswith("administrativo"):
        return "Administrativos"
    if t.startswith("egresado"):
        return "Egresados"
    if t.startswith("invitado"):
        return "Invitados/PIB"
    return "Sin dato"


def modalidad_prog(raw):
    n = norm(raw)
    if n.startswith("hibrida"):
        return "Híbrida"
    if n == "presencial":
        return "Presencial"
    if n == "virtual":
        return "Virtual"
    if n == "dual":
        return "Dual"
    return None


# ------------------------------------------------------------------ ASISTENCIA

def build_asistencia(folder):
    recs = []

    # ---- Capacitaciones, talleres y cursos virtuales
    fname, hdr, rows = load(folder, "asist_capacitaciones", 0)
    QUALITY["fuentes"].append({"clave": "asist_capacitaciones", "archivo": fname, "registros_brutos": len(rows)})
    for r in rows:
        f = to_date(r[1])
        prog_raw = r[9] or r[10] or r[11] or r[12]
        p, fac = programa(prog_raw)
        prof = profesor(r[15])
        recs.append(dict(
            fuente=C.FUENTES[0], fecha=f, doc=r[3],
            tu=tipo_usuario(r[5], r[6] or r[7], prog_raw), prog=p, fac=fac,
            asig=fac or ("Externo / sin facultad" if norm(r[5]).startswith(("invitado", "administrativo")) else None),
            act=actividad(r[13]), cap=capacitador(r[14]), prof=prof,
            mod=modalidad_prog(r[8]) or ("No aplica (no estudiante)" if not norm(r[5]).startswith("estudiante") else None),
            masist=clean(r[16]), origen="CRAI" if prof == "Programadas por el CRAI" else "Docente",
        ))

    # ---- Curso Piloso
    fname, hdr, rows = load(folder, "asist_piloso", 0)
    QUALITY["fuentes"].append({"clave": "asist_piloso", "archivo": fname, "registros_brutos": len(rows)})
    for r in rows:
        prog_raw = r[9] or r[10] or r[11] or r[12]
        p, fac = programa(prog_raw)
        recs.append(dict(
            fuente=C.FUENTES[1], fecha=to_date(r[1]), doc=r[4],
            tu=tipo_usuario(r[6], r[7], prog_raw), prog=p, fac=fac,
            asig="Comunicación Oral y Escrita - COYE",
            act=actividad(r[13]), cap=capacitador(r[14]), prof=profesor(r[15]),
            mod=modalidad_prog(r[8]), masist=clean(r[16]), origen="Docente",
        ))

    # ---- CRAI en Movimiento
    fname, hdr, rows = load(folder, "asist_movimiento", 0)
    QUALITY["fuentes"].append({"clave": "asist_movimiento", "archivo": fname, "registros_brutos": len(rows)})
    for r in rows:
        prog_raw = r[7] or r[8]
        p, fac = programa(prog_raw)
        fac = fac or facultad(r[9])
        tipo = clean(r[16]) or "Sin dato"
        tipo = re.sub(r'^\["?|"?\]$', "", tipo)
        tipo = C.MOVIMIENTO_TIPOS.get(norm(tipo), tipo)
        t = norm(r[5])
        asig = fac
        if not asig:
            if t.startswith("administrativo") or t in ("profesor", "docente"):
                asig = "Dependencias administrativas" if t.startswith("administrativo") else "Profesores (sin facultad)"
            elif t.startswith("invitado"):
                asig = "Externo / sin facultad"
        recs.append(dict(
            fuente=C.FUENTES[2], fecha=to_date(r[1]), doc=r[3],
            tu=tipo_usuario(r[5], r[6], prog_raw), prog=p, fac=fac, asig=asig,
            act=tipo, cap=capacitador(r[15]), prof=None,
            mod=clean(r[14]), masist=None, origen="Asesoría",
        ))

    # ---- conteos brutos (antes de depurar) para conciliar con la relación oficial del CRAI
    CONCILIACION["brutos_mes"] = {f: dict(Counter(x["fecha"].month for x in recs if x["fuente"] == f and x["fecha"])) for f in C.FUENTES}
    CONCILIACION["brutos_tu"] = dict(Counter(x["tu"] for x in recs))

    # ---- Curso Herramientas para estudios de mercados y exportaciones (curso virtual del Campus Virtual)
    # La participación se toma de la encuesta de entrada «Cuéntanos sobre ti», primera actividad del curso:
    # una persona que la responde cuenta como una participación (inicio del curso). No entra en la conciliación
    # con la relación oficial, que no incluye este curso.
    if glob.glob(os.path.join(folder, C.ARCHIVOS["enc_entrada_herr"])):
        fname, hdr, rows = load(folder, "enc_entrada_herr", 0)
        H = [norm(h) for h in hdr]
        col = lambda *keys: next(i for i, h in enumerate(H) if all(k in h for k in keys))
        cid, cf, cvin, cprog = col("id"), col("fecha"), col("vinculo"), col("programa")
        cgr = next((i for i, h in enumerate(H) if h.startswith("grupo")), None)
        VIN = {"estudiante de pregrado": ("Estudiante", "Pregrado"), "estudiante de posgrado": ("Estudiante", "Posgrado"),
               "docente": ("Docente", None), "administrativo": ("Administrativo", None)}
        n_h = 0
        for r in rows:
            v = norm(r[cvin])
            tipo, nivel = VIN.get(v, ("Egresado" if v.startswith("egresado") else r[cvin], None))
            p, fac = programa(r[cprog])
            es_est = tipo == "Estudiante"
            recs.append(dict(
                fuente=C.FUENTES[3], fecha=to_date(r[cf]), doc=r[cid],
                tu=tipo_usuario(tipo, nivel, r[cprog]), prog=p, fac=fac,
                asig=fac or ("Profesores (sin facultad)" if tipo == "Docente" else "Dependencias administrativas" if tipo == "Administrativo" else None),
                act="Curso Herramientas para estudios de mercados y exportaciones", cap="Curso virtual (Campus Virtual)", prof=None,
                mod=modalidad_prog(r[cprog]) or ("No registrada en el curso" if es_est else "No aplica (no estudiante)"),
                masist="Virtual", origen="Curso virtual",
            ))
            n_h += 1
        log_t(f"Curso Herramientas: {n_h} respuestas brutas de la encuesta de entrada (inicio del curso) se suman como oferta de formación propia; "
              "no se incluyen en la conciliación con la relación oficial.")
    # ---- depuración
    n0 = len(recs)
    fuera = [x for x in recs if not x["fecha"] or not (7 <= x["fecha"].month <= 12 and x["fecha"].year == 2026)]
    if fuera:
        log_p("Asistencia", "Registros con fecha fuera de julio-diciembre 2026", len(fuera), "Excluidos")
    recs = [x for x in recs if x not in fuera]

    seen, dedup, dups = set(), [], Counter()
    for x in recs:
        d = valid_doc(x["doc"])
        # Piloso: cada estudiante toma cada nivel una sola vez → duplicado = mismo documento + mismo nivel.
        # Otras ofertas: una persona puede repetir actividad en otra sesión → duplicado = mismo día.
        if x["fuente"] in (C.FUENTES[1], C.FUENTES[3]):
            key = (x["fuente"], d, x["act"]) if d else None
        else:
            key = (x["fuente"], d, x["act"], x["fecha"].date()) if d else None
        if key and key in seen:
            dups[x["fuente"]] += 1
            continue
        if key:
            seen.add(key)
        dedup.append(x)
    for f, n in dups.items():
        log_p(f, "Registro duplicado: mismo documento y mismo nivel del curso" if f == C.FUENTES[1] else
              "Registro duplicado: mismo documento, misma actividad y mismo día", n, "Se conserva el primer registro")
    recs = dedup

    sin_doc = Counter(x["fuente"] for x in recs if not valid_doc(x["doc"]))
    for f, n in sin_doc.items():
        log_p(f, "Documento vacío o no válido (p. ej. 11111111)", n,
              "Se cuenta como asistencia, pero no entra en el conteo de usuarios únicos")
    sin_prog = Counter(x["fuente"] for x in recs if not x["prog"] and x["tu"].startswith("Estudiantes"))
    for f, n in sin_prog.items():
        log_p(f, "Estudiante sin programa académico registrado", n, "Se agrupa como 'Sin dato' en los gráficos por programa")

    for x in recs:
        x["uid"] = person_id(x["doc"])
        x["mes"] = x["fecha"].month
        x["tf"] = C.TIPO_FORMACION[x["fuente"]]
    log_t(f"Asistencia: {n0} registros brutos → {len(recs)} asistencias válidas tras excluir fechas fuera de periodo y duplicados.")
    return recs


# ------------------------------------------------------------------ SESIONES (inferidas)

def build_sesiones(recs, control):
    """Capacitaciones: una sesión = misma fecha + mismo profesor solicitante (o misma actividad si es
    programada por el CRAI) + mismo capacitador. Los grupos de 1-2 registros que están a 3 días o menos
    de un grupo mayor con el mismo profesor y capacitador se consideran registros tardíos de esa sesión.
    Curso Piloso: fechas de asistencia del cuadro de control (profesor + grupo + nivel + fecha)."""
    ses = []
    groups = defaultdict(list)
    for x in recs:
        if x["fuente"] != C.FUENTES[0]:
            continue
        k2 = x["act"] if x["prof"] == "Programadas por el CRAI" else x["prof"]
        groups[(x["fecha"].date(), x["cap"], k2)].append(x)
    keys = sorted(groups, key=lambda k: (k[0], k[1], str(k[2])))
    big = {k for k in keys if len(groups[k]) >= 3}
    merged = {}
    for k in keys:
        if k in big:
            continue
        cands = [b for b in big if b[1] == k[1] and b[2] == k[2] and abs((b[0] - k[0]).days) <= 3]
        if cands:
            merged[k] = min(cands, key=lambda b: abs((b[0] - k[0]).days))
    final = defaultdict(list)
    for k in keys:
        final[merged.get(k, k)].extend(groups[k])
    excl_crai, excl_crai_reg = 0, 0
    for i, (k, xs) in enumerate(sorted(final.items(), key=lambda kv: kv[0][0])):
        # Decisión del CRAI: los grupos registrados como «Programadas por el CRAI» no se cuentan como sesiones,
        # en coherencia con la relación oficial (0 solicitudes en «Programas por el CRAI»). Sus asistencias sí se conservan.
        if xs[0]["prof"] == "Programadas por el CRAI":
            excl_crai += 1
            excl_crai_reg += len(xs)
            continue
        acts = Counter(x["act"] for x in xs)
        mas = Counter(x["masist"] for x in xs if x["masist"])
        progs = Counter(x["prog"] for x in xs if x["prog"])
        ses.append(dict(
            oferta="Capacitaciones y talleres", fecha=k[0].isoformat(), mes=k[0].month,
            actividad=acts.most_common(1)[0][0], capacitador=k[1],
            solicitante=xs[0]["prof"] if xs[0]["prof"] else "—",
            origen="Solicitada por docente",
            modalidad=("Híbrida" if len(mas) > 1 and min(mas.values()) / sum(mas.values()) >= 0.2 else (mas.most_common(1)[0][0] if mas else "Sin dato")),
            programa=progs.most_common(1)[0][0] if progs else "—",
            asistentes=len(xs),
        ))
    log_t(f"Sesiones de capacitaciones inferidas desde la asistencia: {len(ses)} (se fusionaron {len(merged)} grupos pequeños como registros tardíos).")
    if excl_crai:
        log_p("Sesiones de capacitaciones", "Grupos registrados como «Programadas por el CRAI»: la relación oficial reporta 0 solicitudes en esa categoría",
              excl_crai, f"No se cuentan como sesiones, por indicación del CRAI; sus {excl_crai_reg} asistencias sí se conservan")

    # Piloso, desde el cuadro de control. Las sesiones del Piloso son jornadas abiertas por nivel a las que asisten
    # estudiantes de distintos grupos COYE: una sesión = fecha + nivel (con 3 o más asistentes registrados).
    pg = defaultdict(list)
    for s_ in control["estudiantes"]:
        for nivel, fk, mk in (("Piloso Nivel A+B", "fA", "mA"), ("Piloso Nivel DHI", "fD", "mD")):
            if s_[fk]:
                pg[(s_[fk], nivel)].append(s_)
    capmap = defaultdict(Counter)
    for x in recs:
        if x["fuente"] == C.FUENTES[1]:
            capmap[(x["fecha"].date().isoformat(), "Piloso Nivel DHI" if "DHI" in x["act"] else "Piloso Nivel A+B")][x["cap"]] += 1
    nP = 0
    for (f, nivel), studs in sorted(pg.items()):
        if len(studs) < 3:
            continue  # recuperaciones individuales: no se cuentan como sesión
        nP += 1
        mk = "mA" if nivel.endswith("A+B") else "mD"
        mods = Counter(x[mk] or "Sin dato" for x in studs)
        tot = len(studs)
        profs = {x["prof"] for x in studs}
        grupos = {x["grupo"] for x in studs}
        ses.append(dict(
            oferta="Curso Piloso", fecha=f, mes=dt.date.fromisoformat(f).month, actividad=nivel,
            capacitador=(capmap.get((f, nivel)) or Counter({"Sin dato": 1})).most_common(1)[0][0],
            solicitante=f"{len(profs)} profesor(es) COYE", origen="Curso transversal COYE",
            modalidad=("Híbrida" if len(mods) > 1 and min(mods.values()) / tot >= 0.2 else mods.most_common(1)[0][0]),
            programa=f"{len(grupos)} grupo(s) COYE", asistentes=tot,
        ))
    log_t(f"Sesiones del Curso Piloso tomadas del cuadro de control: {nP} (fecha + nivel, con 3 o más asistentes).")
    return ses


# ------------------------------------------------------------------ CUADRO DE CONTROL PILOSO

def build_control(folder):
    fname, hdr, rows = load(folder, "control_piloso", 1, "COYE ")
    QUALITY["fuentes"].append({"clave": "control_piloso", "archivo": fname, "registros_brutos": len(rows)})
    est, seen, dups = [], set(), 0
    otros_periodos = 0
    for r in rows:
        if not r[7]:
            continue
        if clean(r[1]) != "2026-3":
            otros_periodos += 1
            continue
        d = valid_doc(r[7])
        if d in seen:
            dups += 1
            continue
        seen.add(d)
        p, fac = programa(r[10])
        fac = fac or facultad(r[11])
        fA, fD = to_date(r[14]), to_date(r[16])
        cert = norm(r[20]) == "si"
        fc = to_date(r[22])
        est.append(dict(
            uid=person_id(r[7]), prof=profesor(r[6]), grupo=re.sub(r"\s+", "", clean(r[3]) or "").replace("No.", ""),
            asignatura=clean(r[2]), modprog=clean(r[4]), prog=p, fac=fac,
            fA=fA.date().isoformat() if fA else None, mA=clean(r[15]),
            fD=fD.date().isoformat() if fD else None, mD=clean(r[17]),
            participo=norm(r[18]) == "si", actividades=norm(r[19]) == "si", cert=cert,
            mesCert=fc.month if (cert and fc) else None,
            bd=bool(clean(r[24])), bdTotal=int(r[28] or 0) if str(r[28] or "0").replace(".", "").isdigit() else 0,
            prestamo=bool(clean(r[29])),
        ))
    n_part = sum(1 for e in est if e["participo"])
    if n_part < sum(1 for e in est if e["cert"]):
        log_p("Cuadro control Piloso", "Columnas «Participó» y «Realizó actividades» diligenciadas solo para una parte de los estudiantes "
              f"({n_part}), menos que los certificados", len(est) - n_part,
              "No se usan en el embudo; se usan las fechas de asistencia y la columna de certificado")
    if otros_periodos:
        log_p("Cuadro control Piloso", "Estudiantes de otro periodo en la hoja COYE", otros_periodos, "Excluidos")
    if dups:
        log_p("Cuadro control Piloso", "Estudiante repetido en la hoja COYE", dups, "Se conserva el primero")
    # Resumen por profesor (hoja oficial) para validar
    _, _, res = load(folder, "control_piloso", 3, "Resumen por profesor")
    resumen = [dict(prof=profesor(r[1]), total=r[2], cert=r[3], bd=r[6], usoBD=r[11], prest=r[12], totPrest=r[14])
               for r in res if r[0] not in (None, "") and isinstance(r[2], (int, float))]
    tot = [r for r in res if r[1] == "TOTAL"]
    # préstamos totales por estudiante (hoja Detalle Préstamos)
    log_t(f"Cuadro de control Piloso: {len(est)} estudiantes únicos del periodo 2026-3.")
    return {"estudiantes": est, "resumen_profesor": resumen,
            "total_oficial": dict(total=tot[0][2], cert=tot[0][3], bd=tot[0][6], usoBD=tot[0][11], prest=tot[0][12], totPrest=tot[0][14]) if tot else None}


# ------------------------------------------------------------------ ENCUESTAS

FORM_ITEMS = [  # (clave, nombre, columna, comparable con 2026-1)
    ("material", "Material", 10, True),
    ("contenido", "Recursos (contenido)", 11, True),
    ("capacitador", "Capacitador(a)", 12, True),
    ("casos", "Casos prácticos", 13, False),
    ("atencion", "Atención", 14, True),
    ("digitales", "Recursos digitales", 15, True),
    ("espacios", "Espacios", 16, True),
]


def build_enc_formacion(folder, att_index):
    fname, hdr, rows = load(folder, "enc_formacion", 2)
    QUALITY["fuentes"].append({"clave": "enc_formacion", "archivo": fname, "registros_brutos": len(rows)})
    out, seen, dups, sin_cur = [], set(), 0, Counter()
    comments = []
    for r in rows:
        cur_n = norm(r[5])
        lab, act = C.CURSOS_ENCUESTA.get(cur_n, (clean(r[5]), None))
        if cur_n not in C.CURSOS_ENCUESTA:
            sin_cur[clean(r[5])] += 1
        d = valid_doc(r[4])
        key = (d, cur_n)
        if d and key in seen:
            dups += 1
            continue
        if d:
            seen.add(key)
        p, fac = programa(r[9])
        uid = person_id(r[4])
        tu = tipo_usuario(r[7], r[8], r[9])
        f = to_date(r[1])
        item = {}
        for k, name, col, comp in FORM_ITEMS:
            v = strip_num(r[col])
            item[k] = v if v in ("Excelente", "Bueno", "Regular", "Deficiente") else None
        rec = dict(
            id=len(out), curso=lab, cap=capacitador(r[6]), tu=tu, prog=p, fac=fac or ("Externo / sin facultad" if tu in ("Invitados/PIB",) else ("Profesores (sin facultad)" if tu == "Profesores" else None)),
            mes=f.month if f else None, uid=uid, **item,
            independencia=strip_num(r[17]), motiva=strip_num(r[18]), resultado=strip_num(r[19]),
            conocimiento=strip_num(r[20]), confianza=strip_num(r[21]), uso=strip_num(r[22]),
            vinculada=bool(act and d and (d, act) in att_index),
        )
        out.append(rec)
        for campo, col in (("Aspecto a mejorar", 23), ("Sugerencia, queja o felicitación", 24)):
            comments.append(dict(instrumento="Formación de Usuarios", curso=lab, campo=campo, texto=r[col],
                                 prog=p, fac=rec["fac"], cap=rec["cap"]))
    if dups:
        log_p("Encuesta Formación de Usuarios", "Respuesta duplicada: mismo documento y misma capacitación", dups,
              "Se conserva la primera respuesta")
    for k, v in sin_cur.items():
        QUALITY["sin_homologar"]["curso_encuesta"][k] += v
    vinc = sum(1 for x in out if x["vinculada"])
    log_t(f"Encuesta Formación: {len(rows)} respuestas → {len(out)} válidas; {vinc} ({vinc/len(out)*100:.1f} %) se vinculan con un registro de asistencia por documento + actividad.")
    return out, comments


PIL_SCALES = {
    "metodologia": (6, "Satisfacción con la metodología combinada", ["Muy Satisfecho", "Satisfecho", "Algo satisfecho", "Nada satisfecho"]),
    "pertinencia": (7, "Pertinencia para la formación académica", ["Muy pertinente", "Algo pertinente", "Nada pertinente"]),
    "aprendizaje": (11, "Aprendizaje en búsqueda de información (1-4)", ["4", "3", "2", "1"]),
    "claridad": (13, "Claridad de las actividades de aprendizaje", ["Muy Claro", "Claro", "Algo Claro", "Nada Claro"]),
    "coherencia": (14, "Coherencia con la asignatura COYE (1-5)", ["5", "4", "3", "2", "1"]),
    "pertCOYE": (15, "Pertinencia para el desempeño en COYE", ["Muy pertinente", "Pertinente", "Algo Pertinente", "Nada pertinente"]),
    "taller": (16, "Pertinencia del taller teórico-práctico (Nivel B)", ["Muy Pertinente", "Pertinente", "Algo Pertinente", "Nada Pertinente"]),
    "recomienda": (17, "Recomendaría el curso (1-5)", ["5", "4", "3", "2", "1"]),
    "semestre": (18, "Apreciación de la formación en primer semestre", ["Muy Pertinente", "Pertinente", "Algo Pertinente", "Nada Pertinente"]),
}
PIL_SINO = {"noticias": (8, "Más capaz de verificar información y detectar noticias falsas"),
            "independencia": (9, "Independencia para buscar fuentes confiables"),
            "motiva": (10, "Motivación para investigar más allá de clase")}


def build_enc_piloso(folder):
    fname, hdr, rows = load(folder, "enc_piloso", 1)
    QUALITY["fuentes"].append({"clave": "enc_piloso", "archivo": fname, "registros_brutos": len(rows)})
    out, comments, seen, dups = [], [], set(), 0
    for r in rows:
        sig = tuple(clean(c) for c in r[3:])
        if sig in seen:
            dups += 1
            continue
        seen.add(sig)
        p, fac = programa(r[4])
        rec = dict(prog=p, fac=fac, prof=profesor(r[5]))
        for k, (col, name, scale) in PIL_SCALES.items():
            v = clean(r[col])
            m = {norm(s): i for i, s in enumerate(scale)}
            rec[k] = (len(scale) - m[norm(v)]) if norm(v) in m else None  # puntaje: mayor = mejor
        for k, (col, name) in PIL_SINO.items():
            rec[k] = 1 if norm(r[col]) == "si" else (0 if norm(r[col]) == "no" else None)
        recursos = [clean(x) for x in str(r[12] or "").split(";") if clean(x)]
        rec["recursos"] = [re.sub(r"\s+", " ", x).strip() for x in recursos]
        out.append(rec)
        for campo, col in (("Experiencias que ayudaron", 19), ("Punto de mejora", 20), ("Transferencia a otras áreas", 21)):
            comments.append(dict(instrumento="Evaluación Curso Piloso", curso="Curso Piloso", campo=campo, texto=r[col],
                                 prog=p, fac=fac, cap=None))
    if dups:
        log_p("Encuesta Piloso", "Fila idéntica repetida (la encuesta no pide documento)", dups, "Se conserva una")
    log_t(f"Encuesta de evaluación Piloso: {len(out)} respuestas válidas (anónima, sin documento: no se puede vincular con la asistencia).")
    return out, comments


def build_enc_herr(folder):
    res, comments = {}, []
    for key, plat, cols in (("enc_legiscomex", "LegisComex", dict(doc=3, tu=4, nv=5, prog=6, fac=7, mat=8, cont=9, pert=10, adap=11, res=12, c1=13, c2=14)),
                            ("enc_euromonitor", "Euromonitor", dict(doc=4, tu=5, nv=6, prog=7, fac=8, mat=9, cont=10, pert=11, adap=12, res=13, c1=14, c2=15))):
        fname, hdr, rows = load(folder, key, 1)
        QUALITY["fuentes"].append({"clave": key, "archivo": fname, "registros_brutos": len(rows)})
        out, seen, dups = [], set(), 0
        for r in rows:
            d = valid_doc(r[cols["doc"]])
            if d and d in seen:
                dups += 1
                continue
            if d:
                seen.add(d)
            p, fac = programa(r[cols["prog"]])
            out.append(dict(uid=person_id(r[cols["doc"]]), tu=tipo_usuario(r[cols["tu"]], r[cols["nv"]], r[cols["prog"]]),
                            prog=p, fac=fac or facultad(r[cols["fac"]]),
                            material=strip_num(r[cols["mat"]]), contenido=strip_num(r[cols["cont"]]),
                            pertinencia=strip_num(r[cols["pert"]]), adapta=strip_num(r[cols["adap"]]),
                            resultado=strip_num(r[cols["res"]])))
            comments.append(dict(instrumento=f"Herramientas · {plat}", curso=plat, campo="Aspecto a mejorar", texto=r[cols["c1"]], prog=p, fac=fac, cap=None))
            comments.append(dict(instrumento=f"Herramientas · {plat}", curso=plat, campo="Sugerencia, queja o felicitación", texto=r[cols["c2"]], prog=p, fac=fac, cap=None))
        if dups:
            log_p(f"Encuesta {plat}", "Respuesta duplicada del mismo documento", dups, "Se conserva la primera")
        res[plat] = out
    # Encuesta de entrada
    fname, hdr, rows = load(folder, "enc_entrada_herr", 0)
    QUALITY["fuentes"].append({"clave": "enc_entrada_herr", "archivo": fname, "registros_brutos": len(rows)})
    ent = []
    H = [norm(h) for h in hdr]
    col = lambda *keys: next(i for i, h in enumerate(H) if all(k in h for k in keys))
    cid, cvin, cprog, cexp, cmot, cdes = col("id"), col("vinculo"), col("programa"), col("experiencia"), col("motivo"), col("frase")
    cfe = col("fecha")
    seen_e, fuera_e = set(), 0
    for r in rows:
        fe = to_date(r[cfe])
        if not fe or not (fe.year == 2026 and 7 <= fe.month <= 12):
            fuera_e += 1
            continue
        d = valid_doc(r[cid])
        if d and d in seen_e:
            continue
        seen_e.add(d)
        p, fac = programa(r[cprog])
        ent.append(dict(uid=person_id(r[cid]), vinculo=clean(r[cvin]), prog=p or "Otro / no identificado",
                        experiencia=(clean(r[cexp]) or "").split(":")[0], motivo=(clean(r[cmot]) or "").rstrip("."), deseo=clean(r[cdes])))
    if fuera_e:
        log_p("Encuesta de entrada Herramientas", "Respuestas fuera de julio–diciembre (pruebas del equipo en febrero)", fuera_e, "Excluidas")
    log_t(f"Herramientas: {len(res['LegisComex'])} encuestas LegisComex, {len(res['Euromonitor'])} Euromonitor y {len(ent)} encuestas de entrada «Cuéntanos sobre ti».")
    return res, ent, comments


def build_cert_herr(folder, entrada, herr):
    """Certificados LegisComex y Euromonitor del Campus Virtual, cruzados por documento con la encuesta de entrada."""
    certs = {}
    for key, plat in (("cert_legiscomex", "LegisComex"), ("cert_euromonitor", "Euromonitor")):
        if not glob.glob(os.path.join(folder, C.ARCHIVOS[key])):
            return None
        fname, hdr, rows = load(folder, key, 0)
        QUALITY["fuentes"].append({"clave": key, "archivo": fname, "registros_brutos": len(rows)})
        H = [norm(h) for h in hdr]
        cid = next(i for i, h in enumerate(H) if "id" in h.split())
        cf = next(i for i, h in enumerate(H) if "fecha" in h)
        fuera, m = 0, {}
        for r in rows:
            f = to_date(r[cf])
            d = valid_doc(r[cid])
            if not f or not (f.year == 2026 and 7 <= f.month <= 12):
                fuera += 1
                continue
            if d and d not in m:
                m[d] = f.month
        if fuera:
            log_p(f"Certificados {plat}", "Certificados emitidos fuera de julio–diciembre (pruebas del equipo en febrero)", fuera, "Excluidos")
        certs[plat] = m
    ent_docs = {}
    for d, uid in _PERSON.items():
        ent_docs[uid] = d
    ent_uids = {e["uid"] for e in entrada if e["uid"] > 0}
    enc = {p: {x["uid"] for x in herr[p] if x["uid"] > 0} for p in herr}
    docs = set(certs["LegisComex"]) | set(certs["Euromonitor"])
    out = []
    for e in entrada:
        if e["uid"] <= 0:
            continue
        d = ent_docs[e["uid"]]
        out.append(dict(uid=e["uid"], inicio=True, L=d in certs["LegisComex"], E=d in certs["Euromonitor"],
                        mL=certs["LegisComex"].get(d), mE=certs["Euromonitor"].get(d),
                        encL=e["uid"] in enc["LegisComex"], encE=e["uid"] in enc["Euromonitor"],
                        exp=e["experiencia"], vin=e["vinculo"], mot=e["motivo"]))
    sin_ent = [d for d in docs if person_id(d) not in ent_uids]
    for d in sin_ent:
        out.append(dict(uid=person_id(d), inicio=False, L=d in certs["LegisComex"], E=d in certs["Euromonitor"],
                        mL=certs["LegisComex"].get(d), mE=certs["Euromonitor"].get(d), encL=False, encE=False, exp=None, vin=None, mot=None))
    nL, nE = len(certs["LegisComex"]), len(certs["Euromonitor"])
    ambos = len(set(certs["LegisComex"]) & set(certs["Euromonitor"]))
    log_t(f"Herramientas: certificados del periodo LegisComex {nL} y Euromonitor {nE} (personas únicas); {ambos} con ambas; "
          f"{len(docs) - len(sin_ent)} de {len(docs)} certificados coinciden por documento con la encuesta de entrada.")
    return out


# ------------------------------------------------------------------ codificación compacta

def encode(rows, fields):
    """Tabla columnar con diccionario para strings: {f:[campos], d:{campo:[valores]}, r:[[...]]}"""
    dicts = {}
    out = []
    for x in rows:
        row = []
        for f in fields:
            v = x.get(f)
            if isinstance(v, str):
                dd = dicts.setdefault(f, {})
                if v not in dd:
                    dd[v] = len(dd)
                row.append(dd[v])
            elif isinstance(v, bool):
                row.append(1 if v else 0)
            else:
                row.append(v)
        out.append(row)
    return {"f": fields, "d": {k: list(v.keys()) for k, v in dicts.items()}, "r": out}


# ------------------------------------------------------------------ main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--entrada", required=True)
    ap.add_argument("--salida", default=os.path.join(os.path.dirname(__file__), "..", "data"))
    ap.add_argument("--referencia", default=os.path.join(os.path.dirname(__file__), "..", "data", "referencia_2026_1.json"))
    a = ap.parse_args()

    att = build_asistencia(a.entrada)
    att_index = {(valid_doc(x["doc"]), x["act"]) for x in att if valid_doc(x["doc"])}
    control = build_control(a.entrada)
    ses_meta = None
    if glob.glob(os.path.join(a.entrada, C.ARCHIVOS["plantilla_solicitudes"])):
        fname, _, _ = load(a.entrada, "plantilla_solicitudes", 0)
        wb = openpyxl.load_workbook(glob.glob(os.path.join(a.entrada, C.ARCHIVOS["plantilla_solicitudes"]))[0], read_only=True, data_only=True)
        prow = [r for r in wb.worksheets[0].iter_rows(values_only=True) if any(c not in (None, "") for c in r)]
        canon = sorted({x["cap"] for x in att})
        def cap_canon(raw):
            n = norm(raw).split()[:2]
            hit = [c for c in canon if norm(c).split()[:2] == n]
            return hit[0] if hit else capacitador(raw)
        ses, ses_meta = PL.build(prow, norm, att, cap_canon, facultad, programa, log_p, log_t, C.FUENTES[1], C.FUENTES[0])
        QUALITY["fuentes"].append({"clave": "plantilla_solicitudes", "archivo": fname, "registros_brutos": len(ses)})
        ses_fields = ["n", "oferta", "fecha", "hora", "mes", "actividad", "capacitador", "solicitante", "origen", "medio", "modalidad",
                      "facultad", "programa", "asignatura", "grupo", "horas", "asistentes"]
    else:
        ses = build_sesiones(att, control)
        ses_fields = ["oferta", "fecha", "mes", "actividad", "capacitador", "solicitante", "origen", "modalidad", "programa", "asistentes"]
    form, c_form = build_enc_formacion(a.entrada, att_index)
    pil, c_pil = build_enc_piloso(a.entrada)
    herr, entrada, c_herr = build_enc_herr(a.entrada)
    cert_herr = build_cert_herr(a.entrada, entrada, herr)

    # análisis cualitativo
    staff = {x["cap"] for x in att} | {x["prof"] for x in att if x["prof"]} | set(C.PROFESORES.values()) \
        | {s["prof"] for s in control["estudiantes"]} | {"Augusto Jose Perez", "Maira Isabel Vallejo", "Irlendy Ruiz Potes",
                                                          "Jhon Edward Saa Mesa", "Adriana Cordoba", "Hugo Alberto Gallo"}
    qual = Q.analyze(c_form + c_pil + c_herr, C.NO_SUSTANTIVO, norm, staff_names=staff, voces=C.VOCES)
    if len(qual["voces"]) < len(C.VOCES):
        log_p("Comentarios", "Citas curadas no encontradas en las respuestas", len(C.VOCES) - len(qual["voces"]), "Descartadas")
    log_t(f"Comentarios: {qual['total_campos']} campos abiertos → {qual['sustantivos']} comentarios sustantivos clasificados.")

    # participación cruzada (usuarios únicos entre ofertas)
    por_persona = defaultdict(set)
    for x in att:
        if x["uid"] > 0:
            por_persona[x["uid"]].add(x["fuente"])
    multi = Counter(len(v) for v in por_persona.values())

    att_rows = [dict(fu=x["fuente"], fe=x["fecha"].strftime("%m-%d"), me=x["mes"], tu=x["tu"], pr=x["prog"] or "Sin dato",
                     fa=x["fac"] or "Sin dato", as_=x["asig"] or "Sin dato", ac=x["act"], ca=x["cap"],
                     mo=x["mod"] or "Sin dato", ma=x["masist"] or ("No aplica" if x["fuente"] == C.FUENTES[2] else "Sin dato"),
                     tf=x["tf"], so=x["prof"] or "—", og=x["origen"], u=x["uid"]) for x in att]
    for r in att_rows:
        r["as"] = r.pop("as_")

    data = {
        "meta": {
            "periodo": C.PERIODO, "meses": C.MESES,
            "generado": dt.datetime.now().strftime("%Y-%m-%d %H:%M"),
            "fuentes": QUALITY["fuentes"],
            "personas_unicas_total": len(_PERSON),
            "participacion_cruzada": {str(k): v for k, v in sorted(multi.items())},
        },
        "asistencia": encode(att_rows, ["fu", "fe", "me", "tu", "pr", "fa", "as", "ac", "ca", "mo", "ma", "tf", "so", "og", "u"]),
        "sesiones": encode(ses, ses_fields),
        "sesiones_meta": {"fuente": "plantilla" if ses_meta else "reconstruidas", **(ses_meta or {})},
        "encuesta": {
            "items": [dict(k=k, n=n, comparable=c) for k, n, _, c in FORM_ITEMS],
            "formacion": encode(form, ["curso", "cap", "tu", "prog", "fac", "mes", "uid", "material", "contenido", "capacitador", "casos",
                                        "atencion", "digitales", "espacios", "independencia", "motiva", "resultado", "conocimiento",
                                        "confianza", "uso", "vinculada"]),
            "piloso": {
                "escalas": {k: dict(n=v[1], max=len(v[2]), labels=v[2]) for k, v in PIL_SCALES.items()},
                "sino": {k: v[1] for k, v in PIL_SINO.items()},
                "rows": encode(pil, ["prog", "fac", "prof"] + list(PIL_SCALES) + list(PIL_SINO) + ["recursos"]),
            },
            "herramientas": {k: encode(v, ["uid", "tu", "prog", "fac", "material", "contenido", "pertinencia", "adapta", "resultado"]) for k, v in herr.items()},
            "entrada": encode(entrada, ["uid", "vinculo", "prog", "experiencia", "motivo"]),
            "herramientas_conv": getattr(C, "HERR_CONVOCATORIA", None),
            "herramientas_cert": encode(cert_herr, ["uid", "inicio", "L", "E", "mL", "mE", "encL", "encE", "exp", "vin", "mot"]) if cert_herr else None,
        },
        "piloso_control": {
            "estudiantes": encode(control["estudiantes"], ["uid", "prof", "grupo", "asignatura", "modprog", "prog", "fac", "fA", "mA", "fD", "mD",
                                                         "participo", "actividades", "cert", "mesCert", "bd", "bdTotal", "prestamo"]),
            "resumen_profesor": control["resumen_profesor"], "total_oficial": control["total_oficial"],
        },
        "cualitativo": qual,
    }
    validos = {"asist_herramientas": sum(1 for x in att if x["fuente"] == C.FUENTES[3]),
               "asist_capacitaciones": sum(1 for x in att if x["fuente"] == C.FUENTES[0]),
               "asist_piloso": sum(1 for x in att if x["fuente"] == C.FUENTES[1]),
               "asist_movimiento": sum(1 for x in att if x["fuente"] == C.FUENTES[2]),
               "control_piloso": len(control["estudiantes"]), "enc_formacion": len(form), "enc_piloso": len(pil),
               "plantilla_solicitudes": len(ses) if ses_meta else None,
               "cert_legiscomex": sum(1 for x in (cert_herr or []) if x["L"]) or None,
               "cert_euromonitor": sum(1 for x in (cert_herr or []) if x["E"]) or None,
               "enc_legiscomex": len(herr["LegisComex"]), "enc_euromonitor": len(herr["Euromonitor"]), "enc_entrada_herr": len(entrada)}
    for f in QUALITY["fuentes"]:
        f["registros_validos"] = validos.get(f["clave"])
        f["archivo"] = re.sub(r"^[0-9a-f]{8}-", "", f["archivo"])
    data["calidad"] = {"transformaciones": QUALITY["transformaciones"], "problemas": QUALITY["problemas"],
                       "sin_homologar": {k: dict(v) for k, v in QUALITY["sin_homologar"].items()}}
    data["conciliacion"] = CONCILIACION
    if os.path.exists(a.referencia):
        data["referencia_2026_1"] = json.load(open(a.referencia, encoding="utf-8"))

    # verificación de privacidad: ningún documento/correo en la salida
    blob = json.dumps(data, ensure_ascii=False)
    leaks = [d for d in list(_PERSON)[:5000] if d in blob]
    emails = re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", blob)
    if leaks or emails:
        raise SystemExit(f"ALERTA DE PRIVACIDAD: {len(leaks)} documentos y {len(emails)} correos en la salida. Revise.")

    os.makedirs(a.salida, exist_ok=True)
    with open(os.path.join(a.salida, "dashboard-data.js"), "w", encoding="utf-8") as fh:
        fh.write("/* Generado por etl/build_data.py — no editar a mano. Sin datos personales. */\n")
        fh.write("window.DASHBOARD_DATA = ")
        fh.write(json.dumps(data, ensure_ascii=False, separators=(",", ":"), default=str))
        fh.write(";\n")
    q = dict(QUALITY)
    q["sin_homologar"] = {k: dict(v) for k, v in QUALITY["sin_homologar"].items()}
    with open(os.path.join(a.salida, "calidad_datos.json"), "w", encoding="utf-8") as fh:
        json.dump(q, fh, ensure_ascii=False, indent=2)
    print(f"OK · {len(att)} asistencias · {len(_PERSON)} personas · {len(form)} encuestas formación · {len(pil)} Piloso · "
          f"{sum(len(v) for v in herr.values())} Herramientas · {qual['sustantivos']} comentarios")
    print("Sin homologar:", {k: dict(v) for k, v in QUALITY["sin_homologar"].items()})


if __name__ == "__main__":
    main()
