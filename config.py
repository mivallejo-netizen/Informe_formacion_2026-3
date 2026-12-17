# -*- coding: utf-8 -*-
"""
Configuración del ETL — Asistencia y Encuesta de Formación de Usuarios (CRAI-UAO).

Aquí se definen los nombres de archivo esperados, las tablas de homologación
(programas, facultades, actividades, tipos de usuario) y las reglas de calidad.
Para un nuevo semestre normalmente solo hay que:
  1. Cambiar PERIODO y MESES.
  2. Ajustar los patrones de archivo en ARCHIVOS si cambian los nombres.
  3. Añadir a los diccionarios de homologación los valores nuevos que el
     script reporte como "sin homologar" en data/calidad_datos.json.
"""

PERIODO = {
    "codigo": "2026-2",
    "nombre": "Julio a diciembre 2026",
    "titulo": "Asistencia y Encuesta de Formación de Usuarios – Julio a Diciembre 2026",
    "inicio": "2026-07-01",
    "fin": "2026-12-31",
}

MESES = {7: "Julio", 8: "Agosto", 9: "Septiembre", 10: "Octubre", 11: "Noviembre", 12: "Diciembre"}

# Patrones (glob) de los archivos fuente dentro de la carpeta de entrada.
ARCHIVOS = {
    "asist_capacitaciones": "*Asistencia_a_Capacitaciones*.xlsx",
    "asist_piloso": "*Asistencia_Curso_PILOSO*.xlsx",
    "asist_movimiento": "*CRAI_en_Movimiento*.xlsx",
    "control_piloso": "*Cuadro_control*Piloso*.xlsx",
    "enc_formacion": "*Encuesta_Curso_de_Formaci*.xlsx",
    "enc_piloso": "*Encuesta*evaluaci*Piloso*.xlsx",
    "enc_entrada_herr": "*Cu*ntanos_sobre_ti*.xlsx",
    "enc_legiscomex": "*Herramientas*Legiscomex*.xlsx",
    "enc_euromonitor": "*Herramientas*Euromonitor*.xlsx",
    # Opcionales: reportes de certificados del curso Herramientas (Campus Virtual)
    "cert_legiscomex": "*Certificado*LegisComex*.xlsx",
    "cert_euromonitor": "*Certificado*Euromonitor*.xlsx",
    # Opcional: si existe, las sesiones se toman de aquí (fuente oficial de sesiones realizadas)
    "plantilla_solicitudes": "*PLANTILLA*CONTROL*FORMACI*.xlsx",
}

FUENTES = ["Capacitaciones, Talleres y Cursos Virtuales", "Curso Piloso", "CRAI en Movimiento",
           "Curso Herramientas para estudios de mercados y exportaciones"]
TIPO_FORMACION = {
    "Capacitaciones, Talleres y Cursos Virtuales": "Capacitación Especializada",
    "Curso Piloso": "Curso Piloso",
    "CRAI en Movimiento": "Asesoría CRAI en Movimiento",
    "Curso Herramientas para estudios de mercados y exportaciones": "Curso virtual Herramientas",
}

# ---------------------------------------------------------------- Facultades
FAC_ING = "Facultad de Ingeniería y Ciencias Básicas"
FAC_EMP = "Facultad de Ciencias Empresariales y Jurídicas"
FAC_COM = "Facultad de Comunicación Social, Humanidades y Artes"
FAC_ARQ = "Facultad de Arquitectura, Urbanismo y Diseño"

# Variantes de nombre de facultad que representan la misma unidad.
FACULTAD_ALIAS = {
    "facultad de ciencias administrativas y juridicas": FAC_EMP,
    "facultad de ciencias empresariales y juridicas": FAC_EMP,
    "facultad de ingenieria y ciencias basicas": FAC_ING,
    "facultad de comunicacion social, humanidades y artes": FAC_COM,
    "facultad de arquitectura, urbanismo y diseno": FAC_ARQ,
    "facultad de arquitectura y diseno": FAC_ARQ,
}

# ---------------------------------------------------------------- Programas
# clave = nombre normalizado (minúsculas, sin tildes ni signos); valor = (nombre canónico, facultad)
PROGRAMAS = {
    "administracion": ("Administración (virtual)", FAC_EMP),
    "administracion ambiental": ("Administración Ambiental", FAC_ING),
    "administracion de empresas": ("Administración de Empresas", FAC_EMP),
    "administracion de empresas modelo dual aleman": ("Administración de Empresas", FAC_EMP),
    "arquitectura": ("Arquitectura", FAC_ARQ),
    "cine": ("Cine", FAC_COM),
    "cine y comunicacion digital": ("Cine", FAC_COM),
    "comunicacion publicitaria": ("Comunicación Publicitaria", FAC_COM),
    "comunicacion social periodismo": ("Comunicación Social - Periodismo", FAC_COM),
    "contaduria publica": ("Contaduría Pública", FAC_EMP),
    "derecho": ("Derecho", FAC_EMP),
    "diseno": ("Diseño", FAC_ARQ),
    "diseno industrial": ("Diseño Industrial", FAC_ARQ),
    "diseno de la comunicacion grafica": ("Diseño de la Comunicación Gráfica", FAC_ARQ),
    "ingenieria ambiental": ("Ingeniería Ambiental", FAC_ING),
    "ingenieria biomedica": ("Ingeniería Biomédica", FAC_ING),
    "ingenieria electronica y telecomunicaciones": ("Ingeniería Electrónica y Telecomunicaciones", FAC_ING),
    "ingenieria electrica": ("Ingeniería Eléctrica", FAC_ING),
    "ingenieria industrial": ("Ingeniería Industrial", FAC_ING),
    "ingenieria informatica": ("Ingeniería Informática", FAC_ING),
    "ingenieria mecatronica": ("Ingeniería Mecatrónica", FAC_ING),
    "ingenieria mecanica": ("Ingeniería Mecánica", FAC_ING),
    "ingenieria multimedia": ("Ingeniería Multimedia", FAC_ING),
    "ingenieria de datos e inteligencia artificial": ("Ingeniería de Datos e Inteligencia Artificial", FAC_ING),
    "ingenieria de manufactura": ("Ingeniería de Manufactura", FAC_ING),
    "mercadeo global": ("Mercadeo Global", FAC_EMP),
    "mercadeo y negocios internacionales": ("Mercadeo y Negocios Internacionales", FAC_EMP),
    "narrativas y entretenimiento digital": ("Narrativas y Entretenimiento Digital", FAC_COM),
    "psicologia": ("Psicología", FAC_COM),
    "publicidad en medios digitales": ("Publicidad en Medios Digitales", FAC_EMP),
    # Posgrados
    "doctorado en regiones sostenibles": ("Doctorado en Regiones Sostenibles", FAC_ING),
    "especializacion en analitica de big data": ("Especialización en Analítica de Big Data", FAC_ING),
    "especializacion en comercio exterior": ("Especialización en Comercio Exterior", FAC_EMP),
    "especializacion en eficiencia energetica": ("Especialización en Eficiencia Energética", FAC_ING),
    "especializacion en gerencia de negocios digitales": ("Especialización en Gerencia de Negocios Digitales", FAC_EMP),
    "especializacion en gerencia de proyectos": ("Especialización en Gerencia de Proyectos", FAC_ING),
    "especializacion en gerencia del talento humano": ("Especialización en Gerencia del Talento Humano", FAC_EMP),
    "especializacion en higiene y seguridad industrial": ("Especialización en Higiene y Seguridad Industrial", FAC_ING),
    "especializacion en inteligencia de negocios con enfasis en big data": ("Especialización en Inteligencia de Negocios con Énfasis en Big Data", FAC_ING),
    "especializacion en logistica": ("Especialización en Logística", FAC_ING),
    "maestria en administracion de empresas": ("Maestría en Administración de Empresas - MBA", FAC_EMP),
    "maestria en administracion de empresas mba": ("Maestría en Administración de Empresas - MBA", FAC_EMP),
    "maestria en gerencia de ingenieria": ("Maestría en Gerencia de Ingeniería", FAC_ING),
    "maestria en inteligencia artificial y ciencia de datos": ("Maestría en Inteligencia Artificial y Ciencia de Datos", FAC_ING),
    "maestria en sistemas energeticos": ("Maestría en Sistemas Energéticos", FAC_ING),
    # Variantes escritas a mano (encuesta de entrada «Cuéntanos sobre ti» y otros campos abiertos)
    "administracion de empresas modalidad dual": ("Administración de Empresas", FAC_EMP),
    "administracion de empresas modalidad dual aleman": ("Administración de Empresas", FAC_EMP),
    "ingeneria industrial": ("Ingeniería Industrial", FAC_ING),
    "ingeneria mecanica": ("Ingeniería Mecánica", FAC_ING),
    "ing mecatronica": ("Ingeniería Mecatrónica", FAC_ING),
    "ing en datos e ia": ("Ingeniería de Datos e Inteligencia Artificial", FAC_ING),
    "mercadeo negocios internaxionales": ("Mercadeo y Negocios Internacionales", FAC_EMP),
    "marketing y negocios internacionales": ("Mercadeo y Negocios Internacionales", FAC_EMP),
    "mercadeo y motivos internacionales": ("Mercadeo y Negocios Internacionales", FAC_EMP),
    "mercadeo amp negocios internacionales": ("Mercadeo y Negocios Internacionales", FAC_EMP),
    "mni": ("Mercadeo y Negocios Internacionales", FAC_EMP),
    "negocios internacionales": ("Mercadeo y Negocios Internacionales", FAC_EMP),
    "negocios internacionales y mercadeo": ("Mercadeo y Negocios Internacionales", FAC_EMP),
    "comunicacion social": ("Comunicación Social - Periodismo", FAC_COM),
    "especializacion en mercadeo": ("Especialización en Mercadeo", FAC_EMP),
    "esp en mercadeo": ("Especialización en Mercadeo", FAC_EMP),
    "gerencia de negocios digitales": ("Especialización en Gerencia de Negocios Digitales", FAC_EMP),
    "mba": ("Maestría en Administración de Empresas - MBA", FAC_EMP),
    "contaduria publica y finanzas": ("Contaduría Pública", FAC_EMP),
}
# Valores de "programa" que en realidad son dependencias o no son programas
NO_PROGRAMA = {"oficina de relaciones internacionales", "espb programas especiales", "eeaq", "programa"}

# ---------------------------------------------------------------- Actividades
# Nombres alineados con el dashboard de asistencia 2026-1 para que sean comparables.
ACTIVIDADES = {
    "capacitacion euromonitor": "Capacitación de Euromonitor",
    "capacitacion legiscomex": "Capacitación LegisComex",
    "capacitacion emis": "Capacitación EMIS",
    "formacion nivel b bases de datos": "Formación Nivel B - Bases de Datos",
    "capacitacion norma apa gestores": "Formación Nivel DHI - Norma APA + Gestores Bibliográficos",
    "formacion nivel a servicios y recursos crai": "Formación Nivel A - Servicios y Recursos CRAI",
    "artefactos con claude ai": "Taller Artefactos con Claude AI",
    "power skills": "Taller Power Skills",
    "curso piloso nivel a nivel b acceder y evaluar la informacion": "Piloso Nivel A+B - Acceder y Evaluar Información",
    "curso piloso nivel dhi usando la informacion": "Piloso Nivel DHI - Usando la Información",
}
# CRAI en Movimiento: tipo de información / servicio
MOVIMIENTO_TIPOS = {
    "servicios riaa": "Servicios RIAA",
    "informacion institucional uao": "Información Institucional",
    "informacion institucional": "Información Institucional",
    "curso de herramientas de estudios de mercados y exportaciones": "Curso Herramientas para estudios de mercados",
}

# Cursos de la encuesta de Formación de Usuarios → etiqueta corta + actividad de asistencia equivalente
CURSOS_ENCUESTA = {
    "curso virtual piloso nivel a b acceder y evaluar la informacion": ("Piloso (A+B)", "Piloso Nivel A+B - Acceder y Evaluar Información"),
    "curso virtual piloso nivel dhi usando la informacion": ("Piloso (DHI)", "Piloso Nivel DHI - Usando la Información"),
    "certificacion euromonitor": ("Euromonitor (sesión)", "Capacitación de Euromonitor"),
    "formacion nivel dhi norma apa gestores bibliograficos": ("APA + Gestores", "Formación Nivel DHI - Norma APA + Gestores Bibliográficos"),
    "capacitacion de legiscomex": ("LegisComex (sesión)", "Capacitación LegisComex"),
    "formacion nivel a servicios y recursos crai": ("Nivel A · Servicios", "Formación Nivel A - Servicios y Recursos CRAI"),
    "capacitacion de emis": ("EMIS", "Capacitación EMIS"),
    "formacion nivel b bases de datos": ("Nivel B · BD", "Formación Nivel B - Bases de Datos"),
    "talleres crai taller ouriginal": ("Nivel B · BD", None),  # integrado a Nivel B por indicación del CRAI (sin registro de asistencia para vincular)
    "herramientas efectivas con el crai genially": ("Nivel B · BD", None),  # integrado a Nivel B por indicación del CRAI (sin registro de asistencia para vincular)
    "como gestionar la carga cognitiva de los estudiantes": ("Nivel B · BD", None),  # integrado a Nivel B por indicación del CRAI (sin registro de asistencia para vincular)
}

# Capacitadores: variantes de escritura
CAPACITADORES = {
    "ulises e rebolledo sanchez": "Ulises Rebolledo Sánchez",
    "ulises rebolledo sanchez": "Ulises Rebolledo Sánchez",
    "diego mauricio pelaez galvis": "Diego Mauricio Peláez Galvis",
    "nathalia marroquin consultor de emis": "Nathalia Marroquín (EMIS)",
}

# Profesores solicitantes: variantes → nombre canónico
PROFESORES = {
    "ana maria del mar ariza": "Ana María del Mar Ariza Alfonso",
    "maria del mar ariza": "Ana María del Mar Ariza Alfonso",
    "ana maria del mar ariza alfonso": "Ana María del Mar Ariza Alfonso",
    "lizandro penagos": "Lizandro Penagos Cortés",
    "lizandro penagos cortez": "Lizandro Penagos Cortés",
    "lizandro penagos cortes": "Lizandro Penagos Cortés",
    "jairo norberto benavides": "Jairo Norberto Benavides Martínez",
    "jairo norberto benavidez": "Jairo Norberto Benavides Martínez",
    "jairo benavides": "Jairo Norberto Benavides Martínez",
    "jairo norberto benavides martinez": "Jairo Norberto Benavides Martínez",
    "roberto carlos barragan": "Roberto Carlos Barragán Rocha",
    "roberto carlos barragan rocha": "Roberto Carlos Barragán Rocha",
    "jorge alonso marulanda": "Jorge Alonso Marulanda Bohórquez",
    "jorge alonso marulanda bohorquez": "Jorge Alonso Marulanda Bohórquez",
    "hernan dario espana": "Hernán Darío España Cruz",
    "hernan dario espana cruz": "Hernán Darío España Cruz",
    "maria clara navia saavedra": "María Clara Navia Saavedra",
    "paula delgado mazuera": "Paula Delgado Mazuera",
    "beatriz elena calle": "Beatriz Elena Calle Cadavid",
    "beatriz elena calle cadavid": "Beatriz Elena Calle Cadavid",
    "victoria eugenia tobon tamayo": "Victoria Eugenia Tobón Tamayo",
    "andres felipe campo paredes": "Andrés Felipe Campo Paredes",
    "jorge ivan vargas vargas": "Jorge Iván Vargas Vargas",
    "maria juanita becerra joya": "María Juanita Becerra Joya",
    "maria cristina fernandez": "María Cristina Fernández López",
    "maria cristina fernandez lopez": "María Cristina Fernández López",
    "alvaro jose valencia": "Álvaro José Valencia",
    "carlos eduardo jimenez prado": "Carlos Eduardo Jiménez Prado",
    "programadas por el crai": "Programadas por el CRAI",
}

# Escalas de las encuestas (valor normalizado → puntaje)
ESCALA_CALIDAD = {"excelente": 4, "bueno": 3, "regular": 2, "deficiente": 1}

# Comentarios sin contenido sustantivo (se excluyen del análisis cualitativo)
NO_SUSTANTIVO = {
    "", ".", "..", "...", "-", "n/a", "na", "n.a", "no", "nada", "ninguna", "ninguno", "ninguna sugerencia",
    "ningun", "ninguno por el momento", "ninguna por el momento", "no tengo", "no tengo sugerencias",
    "sin sugerencias", "no sugerencias", "ningun comentario", "ninguna observacion", "x", "si", "sí", "ok",
    "todas", "ninguna queja", "nop", "nothing", "none", "no aplica", "no hay", "ningunaa", "niguna", "nunguna",
    "no se", "no sé", "nose", "no tengo ninguna", "ninguna sugerencia por el momento", "no tengo ninguna sugerencia",
}

# ---------------------------------------------------------------- Voces del usuario
# Citas textuales seleccionadas manualmente de los comentarios del semestre (sin nombres de personas).
# El ETL verifica que cada cita exista en las respuestas originales; si no la encuentra, la descarta.
# (tema, sentimiento, cita)
# Convocatoria del Curso Herramientas (dato informado por el CRAI; no proviene de una base de registros).
# Actualizar cada semestre.
HERR_CONVOCATORIA = {
    "invitaciones": 20,        # envíos masivos de invitación
    "alcance": 1952,           # usuarios de la Comunidad Universitaria que recibieron las invitaciones
    "bienvenida": 221,         # correos de bienvenida enviados a usuarios individuales
    "fuente": "Reporte del CRAI (diciembre de 2026)",
}

VOCES = [
    ("practica", "negativo", "Incluir más ejemplos prácticos y retroalimentación individual sobre los ejercicios, especialmente en normas de citación."),
    ("practica", "negativo", "Considero que el curso debería incluir más casos prácticos y ejercicios aplicados a situaciones reales. Esto facilitaría conectar la teoría con el entorno laboral y reforzaría mejor el aprendizaje."),
    ("practica", "negativo", "Quiza podría hacerse mas dinamico para que los estudiantes participen más, algunos no participan por timidez o inseguridad"),
    ("videos", "negativo", "No hacer videos tan largos, es mejor varios videos de 5-7minutos a un video de 20 minutos"),
    ("videos", "positivo", "Puedo reseñar lo claros que son los h5p y lo mucho que ayudaron a entender ls normas y como buscar información"),
    ("plataforma", "negativo", "En la parte visual y de interfaz para que se deje de ver como anticuada o vieja, sino algo mas actual y bonito de ver"),
    ("plataforma", "negativo", "Que las bases de datos te den fuentes que si puedas leer, la mitad están bloqueadas."),
    ("plataforma", "negativo", "Que guardé la progresión."),
    ("modalidad", "negativo", "mejorar la interaccion entre los estudiantes que estan en virtual con el capacitador"),
    ("tecnologia", "negativo", "El sonido del profesor pudo ser mejor y no se escuchaban los participantes presenciales lo que no permitía resolver dudas en común"),
    ("duracion", "negativo", "Hacerlo un poco mas interactivo y menos extenso ya que se junta con las otras responsabilidades academicas"),
    ("horarios", "negativo", "Deberian considerar ampliar las fechas de entrega por la carga academica de las demas materias"),
    ("busqueda", "positivo", "Las actividades de búsqueda de información y reconocimiento de fuentes confiables me ayudaron a aplicar estos conocimientos en COYE, especialmente para hacer trabajos correctamente y evitar el plagio"),
    ("apa", "positivo", "Aprendí a ser mas consciente en los plagios y como lo aprendido en el curso se puede aplicar para mis futuros trabajos."),
    ("capacitador", "positivo", "Felicitaciones al capacitador, la alegría con la que maneja el tema e incita a participar hace amena la capacitación."),
    ("articulacion", "positivo", "Las actividades práctica, los trabajos y las reflexiones me ayudaron a relacionar lo aprendido con la asignatura COYE"),
    ("otros", "negativo", "No ser obligatorio para estudiantes admitidos por transferencia externa a semestres avanzados"),
    ("espacios", "negativo", "Me gustaría que los cubículos sean completamente cerrados insonorizados, porque se escucha todo el ruido de otros cubículos."),
    ("necesidad", "negativo", "Simplemente satisfecha, ojala pudieran hubieran mas cursos para enseñarnos diferentes conceptos que vamos a necesitar."),
    ("material", "positivo", "Buena estructura del módulo, los videos explicativos y las preguntas de práctica facilitan mucho la comprensión  de herramientas complejas como los Dashboards, etc."),
    ("tecnologia", "negativo", "Tuve problemas para que algunos videos me cargaran"),
    ("difusion", "negativo", "Enviar a los correos esa información de interés como los clubes de lectura de programación, de investigación etc"),
    ("felicita", "positivo", "La verdad felicitar porque no es tan fácil manejar a tantos estudiantes y siento que se abordaron exitosamente los temas"),
]
