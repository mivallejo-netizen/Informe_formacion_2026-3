# -*- coding: utf-8 -*-
"""
Análisis cualitativo de comentarios abiertos (reglas transparentes y reproducibles).

Cada comentario sustantivo recibe:
  · uno o varios TEMAS (diccionario de expresiones regulares, abajo);
  · una CATEGORÍA principal (Atención, Recursos, Infraestructura, Capacitación, Plataforma,
    Material, Tecnología, Personal, Comunicación, Horarios, Otros), derivada del primer tema;
  · un SENTIMIENTO: positivo, neutro o negativo (negativo = propone una mejora o reporta
    una dificultad).
El texto completo NO se publica: solo conteos y un conjunto pequeño de ejemplos
anonimizados (sin nombres, documentos ni correos).
Para ajustar la clasificación en otro semestre, edite TEMAS y las listas de palabras.
"""
import re
from collections import Counter, defaultdict

# (clave, etiqueta, categoría, regex sobre texto normalizado)
TEMAS = [
    ("practica", "Más práctica, ejemplos y dinamismo", "Capacitación",
     r"\bpractic|\bdinamic|interactiv|ejemplo|ejercicio|monoton|aburrid|ludic|\bjuego|didactic|entreten|participativ|caso(s)? real"),
    ("videos", "Videos y recursos del curso virtual", "Material",
     r"\bvideo|\bh5p\b|grabacion(es)? del curso|actualiz\w* (los )?(video|contenido)"),
    ("material", "Material de apoyo y guías", "Material",
     r"\bmaterial|\bguia|tutorial|diapositiva|presentacion(es)?\b|plantilla|documento de apoyo|infografi"),
    ("contenido", "Profundidad y claridad del contenido", "Capacitación",
     r"contenido|tematic|\btema(s)?\b|profundi|explicacion(es)?|explicar|confus|clar(o|a|idad)|entend|detallad|complej"),
    ("capacitador", "Desempeño del capacitador(a)", "Personal",
     r"capacitador|\bprofe\b|profesor|maestro|el senor|tutor|\bjoven\b|instructor|orientador|explica (muy )?bien|domina|dominio"),
    ("atencion", "Atención y trato recibido", "Atención",
     r"\bamable|atent[oa]|\batencion|\btrato\b|disposicion|paciencia|respetuos|servicial|cordial"),
    ("duracion", "Duración y ritmo de la sesión", "Horarios",
     r"\btiempo|\blarg[oa]|\bcort[oa]\b|extens|duracion|\brapid|despacio|\bpausa|ritmo|fluid"),
    ("horarios", "Horarios y programación", "Horarios",
     r"horario|\bhora(s)?\b|puntual|programacion|\bfecha|\bjornada|madrug|fin de semana|sabado"),
    ("plataforma", "Plataforma, buscador y bases de datos", "Plataforma",
     r"busqueda total|\bpagina|interfaz|plataforma|base(s)? de datos|uao virtual|campus|navega|catalogo|buscador|\bweb\b|\bapp\b|aplicacion|progreso|progresion|guard(e|ar) (el )?(progreso|avance)"),
    ("tecnologia", "Conectividad y equipos", "Tecnología",
     r"internet|\bwifi\b|wi fi|conexion|conectividad|computador|\bequipo(s)?\b|\bpc\b|sonido|audio|microfono|proyector|\bcarga(n|r)?\b|se caia|falla|\blent[oa]"),
    ("espacios", "Espacios físicos e instalaciones", "Infraestructura",
     r"espacio|\bsala(s)?\b|salon|instalacion|silla|aire acondicionado|\bruido|comodidad|comod[oa]|\bpuesto|ilumin|\bbano"),
    ("recursos", "Colección y acceso a recursos", "Recursos",
     r"\blibro|coleccion|acceso a|recursos|ejemplar|suscripcion|\bde pago\b|revista|articulo|e libro|elibro|prestamo"),
    ("difusion", "Difusión y comunicación de la oferta", "Comunicación",
     r"difusion|divulg|promocion|promocionar|publicid|dar a conocer|conocer (mas )?(los|el|sus) servicio|informar|comunicar|redes sociales|dar(se|lo|la)? a con|incentiv|llam(e|ar|ativ)\w* (mas )?(la )?atencion|visibil|correo"),
    ("modalidad", "Modalidad (virtual / presencial) y grabación", "Capacitación",
     r"\bvirtual|presencial|hibrid|\bgrab(ar|en|acion)|en linea|remot"),
    ("articulacion", "Articulación con las asignaturas (COYE)", "Capacitación",
     r"conectad\w* con|articul|\bcoye\b|relacion\w* con (la|las|lo)|materias fundamentales|asignatura"),
    ("carga", "Actividades y evaluación del curso", "Capacitación",
     r"actividad(es)?|\btarea|trabajos|cuestionario|\bpregunta|evaluacion|\bquiz|\bnota(s)?\b|calificacion|homolog"),
    ("necesidad", "Nuevas necesidades de formación", "Capacitación",
     r"mas cursos|otros cursos|nuevos cursos|mas capacitacion|mas talleres|ensen(ar|en)\w* (mas|sobre|a)|me gustaria aprender|\bexcel\b|inteligencia artificial|\bia\b|chat ?gpt|investigacion avanzada|escritura|redaccion"),
    ("apa", "Aprendizaje: citación, APA y plagio", "Capacitación",
     r"\bapa\b|\bcit(a|ar|as|acion|aciones)\b|referencia|plagio|bibliograf|gestor"),
    ("busqueda", "Aprendizaje: búsqueda y fuentes confiables", "Capacitación",
     r"buscar|busqueda(s)?|fuente(s)?|confiable|veraz|verac|fake|noticias falsas|investig|filtro|informacion (segura|valida|confiable)"),
    ("utilidad", "Utilidad y aplicación en la carrera", "Capacitación",
     r"util|sirv(e|io|en)|ayud(a|o|ado)|aplic(ar|o|ado)|me ha servido|carrera|otras (materias|areas|asignaturas)|futuro"),
    ("felicita", "Felicitaciones y satisfacción general", "Otros",
     r"felicit|gracias|agradec|excelente|todo (esta |estuvo |muy |)?(bien|perfecto|excelente|claro)|muy buen[oa]|me gusto|super bien|genial|perfect|nada que mejorar|no (hay|tengo) (nada )?que mejorar|esta (muy )?bien|satisfech|buen trabajo|buena clase|buena capacitacion|adecuad|fenomenal|(estan?|esta todo|todo esta) (muy |bastante )?bien|bastante bien|me agrad|interesante|complet[oa]|bien (logrado|estructurad|dirigid)"),
]
TEMA_IDX = {k: i for i, (k, _, _, _) in enumerate(TEMAS)}
CATEGORIAS = ["Atención", "Recursos", "Infraestructura", "Capacitación", "Plataforma", "Material",
              "Tecnología", "Personal", "Comunicación", "Horarios", "Otros"]

POS = r"productiv|efectiv|optim|acertad|correct|pertinente|felicit|gracias|agradec|excelente|\bbien\b|perfect|muy buen|buen[oa]s?\b|me gusto|me encanto|genial|util|clar[oa]|amable|atent|complet[oa]|satisfech|aprendi|ayud|sirv|facil|interesante|chever|super|encant|recomend|valios"
NEG = r"\bmejor(ar|e|en|aria|ia|as)\b|deberi|\bmas\b|\bmenos\b|falt|\bno (me )?(gusto|funcion|carg|sirv|entend|qued)|problema|dificil|dificultad|confus|\blent[oa]s?\b|aburr|monoton|larg[oa]|tedios|desactualiz|actualiz|que sea(n)?|podria(n)?|seria bueno|incluir|agregar|implement|ampliar|cambiar|revisar|falla|error|demor|incomod|pesad|repetitiv|tarde|no hay|poco[s]?\b|quizas|tal vez"
NEG_STRONG = r"\bno (me )?gusto|\bmal[oa]?\b|pesim|terrible|horrible|perdida de tiempo|innecesari|no sirv|no funcion|no carg|\bqueja"
# Expresiones de conformidad en campos de mejora («no tengo quejas», «no hay nada que mejorar»)
SATISF = (r"^(nada|ninguno|ninguna|ningun|no|en nada|por ahora nada|por mi parte nada|hasta (ahora|el momento))\b"
          r"|no (tengo|hay|tiene) (ninguna |mayores )?(queja|observacion|objecion)"
          r"|(no|nada) (hay|encuentro|veo|tengo|considero que haya)?\s?(nada|cosas?|aspectos?|algo|mucho)? ?(por|que|q|para|a) (mejorar|cambiar|objetar|agregar|anadir)"
          r"|ningun aspecto|no hace falta|no creo que necesit|no (encuentro|veo) (cosas|nada)|bien (logrado|como esta)|asi esta bien")

STOP = set("""a al algo algun alguna algunas algunos ante antes aqui asi aun aunque bajo bien cada casi como con contra cual cuales cuando de del desde donde dos el ella ellas ellos en entre era eran es esa esas ese eso esos esta estaba estado estan estar estas este esto estos estoy fue fueron gran ha haber habia han hasta hay hace hacer hacen la las le les lo los mas me mi mis mucho muy nada ni no nos nosotros o otra otras otro otros para pero poco por porque puede pueden pues que se ser si sido sin sobre son su sus tal tambien tan tanto te tener tengo tiene tienen todo todos toda todas tu un una uno unos unas ya yo creo considero podria podrian seria deberia gustaria parece siento cosas cosa forma manera sea sean hacia tipo sido ser solo hay estuvo esta estan curso crai biblioteca capacitacion capacitaciones piloso si sí q xq pq etc ok va van vez veces aspecto aspectos mejorar mejora general particular asi mismo cual ningun ninguna ninguno nada todo momento ahora verdad puedo bastante parecio buen buena bueno usar entender muchas mucha algunas algunos hacerlo""".split())


def _sent(t, campo):
    pos = len(re.findall(POS, t))
    neg = len(re.findall(NEG, t))
    strong = bool(re.search(NEG_STRONG, t))
    # «nada / ninguno, todo está bien» en un campo de mejora = satisfacción
    satisf = bool(re.search(SATISF, t))
    sugiere = bool(re.search(r"\bpero\b|sin embargo|aunque|tal vez|quizas|podria(n)?|deberi|seria bueno|me gustaria", t))
    if satisf and not sugiere:
        return "positivo" if pos or re.search(r"queja|mejorar|cambiar|bien|complet", t) else "neutro"
    if strong:
        return "negativo"
    if campo in ("Experiencias que ayudaron", "Transferencia a otras áreas"):
        if re.search(r"aspecto (a|por|de) mejorar|punto de mejora|deberi|podria(n)? mejorar|falt|\bno (me )?(sirv|ayud|gust)", t):
            return "negativo"
        return "positivo" if (pos or len(t) > 15) and not re.fullmatch(r"(un poco|poco|normal|regular)( si)?", t) else "neutro"
    if neg > pos:
        return "negativo"
    if pos > neg:
        return "positivo"
    if neg and pos:
        return "negativo" if campo in ("Aspecto a mejorar", "Punto de mejora") else "positivo"
    return "neutro"


def _scrub(text, names_norm):
    return text


def _enc(rows, fields):
    d = {f: {} for f in fields}
    out = []
    for r in rows:
        row = []
        for f in fields:
            v = r[f]
            if isinstance(v, list):
                row.append([d[f].setdefault(x, len(d[f])) for x in v])
            else:
                row.append(d[f].setdefault(v, len(d[f])))
        out.append(row)
    return {"f": fields, "d": {f: list(m.keys()) for f, m in d.items()}, "r": out}


def analyze(comments, no_sust, norm, staff_names=(), voces=()):
    ns = {norm(x) for x in no_sust}
    staff = [norm(n) for n in staff_names if n]
    staff_tokens = set()
    for n in staff:
        parts = n.split()
        for p in parts:
            if len(p) > 3:
                staff_tokens.add(p)
    rows, words = [], Counter()
    words_by_sent = defaultdict(Counter)
    ejemplos = defaultdict(list)
    for c in comments:
        raw = str(c["texto"] or "").strip()
        t = norm(raw)
        if t in ns or len(t) < 3 or re.fullmatch(r"(n a|na|no|si|ok|x|\.|nada|ninguno|ninguna)+( (n a|na|no|si|ok|nada|ninguno|ninguna))*", t):
            continue
        temas = [k for k, _, _, rx in TEMAS if re.search(rx, t)]
        if not temas:
            temas = ["otros"]
        sent = _sent(t, c["campo"])
        cat = "Otros" if temas[0] == "otros" else TEMAS[TEMA_IDX[temas[0]]][2]
        # la categoría principal prioriza temas de gestión sobre «satisfacción general»
        if temas[0] == "felicita" and len(temas) > 1:
            cat = TEMAS[TEMA_IDX[temas[1]]][2]
        rows.append(dict(i=c["instrumento"], c=c["curso"], k=c["campo"], fa=c.get("fac") or "Sin dato",
                         pr=c.get("prog") or "Sin dato", t=temas, cat=cat, s=sent))
        for w in re.findall(r"[a-zñ]{4,}", t):
            if w not in STOP and w not in staff_tokens:
                words[w] += 1
                words_by_sent[sent][w] += 1
        # candidatos a ejemplo: sin nombres de personal, sin cifras largas ni correos, longitud razonable
        if 45 <= len(raw) <= 240 and "@" not in raw and not re.search(r"\d{6,}", raw) \
                and not any(tok in t.split() for tok in staff_tokens) and not re.search(r"\b(senor|senora|don|dona)\b", t):
            for k in temas[:2]:
                ejemplos[(k, sent)].append(raw)

    def tally(key, filt=None):
        cnt = Counter()
        for r in rows:
            if filt and not filt(r):
                continue
            vals = r[key] if isinstance(r[key], list) else [r[key]]
            for v in vals:
                cnt[v] += 1
        return cnt

    temas_meta = [dict(k=k, n=lab, cat=cat) for k, lab, cat, _ in TEMAS] + [dict(k="otros", n="Otros temas", cat="Otros")]
    ej = {}
    for (k, s), lst in ejemplos.items():
        # preferir textos de longitud media, deterministas
        lst = sorted(set(lst), key=lambda x: (abs(len(x) - 120), x))[:4]
        ej[f"{k}|{s}"] = [re.sub(r"\s+", " ", x) for x in lst]

    # Voces curadas: solo se publican si existen textualmente en las respuestas
    corpus = {}
    for c in comments:
        corpus.setdefault(norm(c["texto"]), c)
    voces_ok = []
    for tema, sent, cita in voces:
        nc = norm(cita)
        hit = next((c for k, c in corpus.items() if nc and nc in k), None)
        if hit:
            voces_ok.append(dict(tema=tema, s=sent, texto=re.sub(r"\s+", " ", cita), instrumento=hit["instrumento"], curso=hit["curso"]))

    return {
        "voces": voces_ok,
        "total_campos": len(comments),
        "sustantivos": len(rows),
        "temas": temas_meta,
        "categorias": CATEGORIAS,
        "comentarios": _enc(rows, ["i", "c", "k", "fa", "pr", "t", "cat", "s"]),
        "palabras": words.most_common(80),
        "palabras_negativas": words_by_sent["negativo"].most_common(40),
        "ejemplos_candidatos": {},  # solo para revisión local; no se publica
    }
