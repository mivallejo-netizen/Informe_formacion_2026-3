/* =========================================================================
   narrativa.js — Textos del análisis ejecutivo (Resumen, Hallazgos, Plan).
   Las cifras se insertan desde los datos (objeto K = M.kpiSemestre()), de modo
   que se actualizan solas al regenerar data/dashboard-data.js.
   Las INTERPRETACIONES sí deben revisarse cada semestre: si los resultados
   cambian de dirección, ajuste el texto correspondiente.
   ========================================================================= */
window.NARRATIVA = function (K) {
  const f = (n, d = 0) => M.fmt(n, d), p = (n, d = 1) => M.fmtPct(n, d);
  const sg = (n, d = 1) => (n > 0 ? '+' : '') + M.fmt(n, d);
  const R = K.R || {};
  const euro = K.H.Euromonitor, legis = K.H.LegisComex;
  const O = K.OFI;
  const inter = O ? O.porMes.reduce((a, x) => a + x.intercambio, 0) : 0;

  return {
    // ---------------------------------------------------------------- Resumen
    hero: `En el segundo semestre de 2026 el CRAI registró <b>${f(K.asist)} asistencias</b> de <b>${f(K.uu)} usuarios únicos</b> en ${f(K.actividades)} actividades y ${f(K.sesiones)} sesiones con registro, incluidas ${f(K.her)} participaciones en el Curso Herramientas para estudios de mercados y exportaciones. La satisfacción global se mantiene en <b>${p(K.sat)}</b> (enero–junio: ${p(R.sat)}) y la valoración «Excelente» sube a <b>${p(K.exc)}</b>. El Curso Piloso aporta el ${p(100 * K.pil / K.asist)} de las asistencias y certificó al ${p(K.pilCertPct)} de sus inscritos. El principal reto es la <b>caída de las capacitaciones especializadas</b> (${sg(K.d ? K.d.cap : NaN)} % frente a enero–junio) y la demanda de una formación <b>más práctica</b>.${O ? ` La relación oficial del CRAI reporta <b>${f(O.OF.formacion.total)} asistencias</b> de formación de usuarios (registros sin depurar, incluidos CRAI en Movimiento y ${f(inter)} estudiantes de intercambio) y <b>${f(O.OF.solicitudes.total)} solicitudes de formación</b>.` : ''}`,

    resultados: [
      ['Asistencia y cobertura', `${f(K.asist)} asistencias y ${f(K.uu)} personas distintas: en promedio ${f(K.asist / K.uu, 2)} asistencias por persona. ${f(K.multi)} usuarios participaron en más de una oferta.`],
      ['Curso Piloso', `${f(K.pil)} asistencias de ${f(K.uuPil)} estudiantes. Cada estudiante asiste a dos capacitaciones (Nivel A+B y Nivel DHI), así que se cuenta una vez como usuario. ${f(K.pilCert)} de ${f(K.pilInsc)} inscritos obtuvieron el certificado (${p(K.pilCertPct)}).`],
      ['Satisfacción', `${p(K.sat)} de valoraciones Excelente o Bueno en ${f(K.encForm)} encuestas (IC 95 %: ${f(K.satCI[0], 1)}–${f(K.satCI[1], 1)} %). Índice global de ${f(K.idx, 1)}/100 e impacto positivo de ${p(K.impacto)}.`],
      ['Fortaleza más valorada', `El dominio del capacitador logra la mayor excelencia (${p(K.capacitador.exc)} «Excelente»). Las dimensiones más débiles son ${K.itemLow.n.toLowerCase()} (${p(K.itemLow.exc)}) y ${K.itemLow2.n.toLowerCase()} (${p(K.itemLow2.exc)}).`],
      ['Voz del usuario', `${f(K.coment)} comentarios sustantivos: ${p(K.posPct)} positivos y ${p(K.negPct)} con propuestas de mejora. El primer tema de mejora es «${K.temaNeg[0].n.toLowerCase()}» (${p(K.temaNeg[0].p)} de los comentarios de mejora).`],
      ['Concentración', `${K.topProg} reúne el ${p(K.topProgShare)} de las asistencias con programa identificado y el ${p(K.capMNIshare)} de las capacitaciones especializadas. Los tres primeros programas suman el ${p(K.top3Share)}.`],
    ],

    // ---------------------------------------------------------------- Hallazgos
    fortalezas: [
      `Satisfacción alta y estable: ${p(K.sat)}, prácticamente igual a enero–junio (${p(R.sat)}). La excelencia sube ${sg(K.d.exc)} puntos.`,
      `Desempeño del equipo capacitador: es la dimensión con mayor excelencia (${p(K.capacitador.exc)}), y los comentarios destacan su claridad y disposición.`,
      `Autonomía informacional: ${p(K.independencia)} dice que gana independencia para buscar fuentes confiables. En el Piloso, el ${p(K.pilNoticias)} se siente más capaz de detectar noticias falsas.`,
      `Transferencia real al uso de recursos: el ${p(K.pilBD)} de los estudiantes del Piloso consultó bases de datos del CRAI durante el periodo.`,
      `Curso Herramientas: índice de ${f(legis.idx, 1)}/100 en LegisComex y ${f(euro.idx, 1)}/100 en Euromonitor, con un ${p(K.entradaBasico)} de matriculados que llega con experiencia nula o básica.`,
    ],
    asistencia: `En las tres ofertas comparables con enero–junio, la asistencia baja ${sg(K.d.asist)} % (${f(R.asist)} → ${f(K.asistComp)}). El Curso Herramientas suma ${f(K.her)} participaciones más, que no se comparan porque el informe de enero–junio no las incluye. Por oferta: Curso Piloso ${sg(K.d.pil)} %, Capacitaciones y talleres ${sg(K.d.cap)} % y CRAI en Movimiento ${sg(K.d.mov)} %. Parte de la caída del Piloso se explica porque este semestre se eliminaron ${f(K.rawPil - K.pil)} registros duplicados (mismo estudiante y nivel), un criterio que el informe de enero–junio no documenta. La actividad se concentra en agosto y septiembre (${p(K.agoSep)} del total; ${p(K.pilAgoSep)} en el Piloso). El ${p(K.pilVirtual)} de las asistencias al Piloso fue virtual, y el ${p(K.capPresencial)} de las capacitaciones especializadas, presencial.`,
    satisfaccion: `${p(K.sat)} de satisfacción, ${p(K.exc)} de excelencia e índice de ${f(K.idx, 1)}/100. Por línea, la excelencia va de ${p(K.excCurso[0].exc)} en ${K.excCurso[0].c} a ${p(K.excCurso[K.excCurso.length - 1].exc)} en ${K.excCurso[K.excCurso.length - 1].c} (líneas con 30 o más respuestas). En el Piloso, el ${p(K.pilPert)} considera el curso pertinente, pero solo el ${p(K.pilRec)} lo recomendaría con 4 o 5. Es una brecha de unos ${f(K.pilPert - K.pilRec, 0)} puntos entre valorarlo y recomendarlo.`,
    mejoresLineas: K.excCurso.slice(0, 2).map(x => `${x.c}: ${p(x.exc)} de valoraciones «Excelente» (${f(x.n)} respuestas).`),
    fortalecer: [
      `${K.excCurso[K.excCurso.length - 1].c}: ${p(K.excCurso[K.excCurso.length - 1].exc)} de excelencia, la más baja entre las líneas con 30 o más respuestas.`,
      `Módulo virtual Euromonitor (curso Herramientas): ${p(euro.exc)} en la opción máxima, frente a ${p(legis.exc)} en LegisComex, una diferencia de más de 10 puntos. Su pertinencia para la asignatura es la pregunta peor valorada.`,
      `Capacitaciones especializadas: ${f(K.cap)} asistencias (${sg(K.d.cap)} %). EMIS pasa de ${f(R.porAct['Capacitación EMIS'])} a ${f((K.actCap.find(a => a[0] === 'Capacitación EMIS') || [0, 0])[1])} asistencias y Norma APA + Gestores, de ${f(R.porAct['Formación Nivel DHI - Norma APA + Gestores Bibliográficos'])} a ${f((K.actCap.find(a => /APA/.test(a[0])) || [0, 0])[1])}.`,
      `Grupos COYE con baja certificación en el Piloso: ${K.profLow.map(x => `${x.p} (${p(x.v, 0)})`).join(', ')}.`,
    ],
    programas: `Participan ${f(K.nProgs)} programas. Los de mayor asistencia son ${K.topProg} (${f(K.topProgN)}), seguidos por los de Ingeniería (Datos e IA, Mecatrónica e Informática). Hay ${f(K.lowProgs.length)} programas de pregrado con 10 asistencias o menos: ${K.lowProgs.join(', ')}. El posgrado suma solo ${f(K.posgrado)} asistencias y los profesores, ${f(K.profes)}.`,
    cobertura: [
      `Llevar las capacitaciones especializadas (EMIS, Euromonitor, bases de datos) más allá de Mercadeo y Negocios Internacionales, que hoy concentra el ${p(K.capMNIshare)} de esa oferta.`,
      `Diseñar una oferta para posgrado y profesores (${f(K.posgrado)} y ${f(K.profes)} asistencias): búsqueda avanzada, gestores bibliográficos y publicación.`,
      `Aprovechar el segundo pico del semestre (octubre y noviembre) para capacitaciones solicitadas por docentes. Hoy el ${p(K.agoSep)} de la actividad cae en agosto y septiembre.`,
      `Contactar a los programas con baja participación, empezando por los presenciales de pregrado.`,
    ],
    recomendaciones: [
      'Rediseñar las sesiones con más práctica: ejercicios con casos reales de cada carrera y retroalimentación individual.',
      'Actualizar y fragmentar los videos del curso virtual Piloso y de Herramientas en cápsulas de 5 a 7 minutos, y revisar los que tienen años de antigüedad.',
      'Mejorar la experiencia híbrida: audio para los participantes virtuales, moderador de chat y grabación de la sesión.',
      'Registrar la programación de sesiones y el seguimiento de solicitudes en un formato único, para medir lo programado frente a lo ejecutado.',
      'Definir una ruta para estudiantes de transferencia externa (homologación o versión abreviada del Piloso).',
    ],

    estrategicos: [
      { tipo: 'Riesgo', prio: 'alta', icon: 'alert', t: 'Retroceso de la formación especializada', p: `Las capacitaciones y talleres pasan de ${f(R.cap)} a ${f(K.cap)} asistencias (${sg(K.d.cap)} %), mientras el Piloso y CRAI en Movimiento se sostienen. La oferta especializada depende de la solicitud de los docentes: ${f(K.sesDoc)} de las ${f(K.sesCap)} sesiones de capacitación (fuera del Piloso) fueron solicitadas por profesores, concentradas en pocas asignaturas.` },
      { tipo: 'Relación entre variables', prio: 'alta', icon: 'link', t: 'La práctica es el eslabón débil en las cifras y en los comentarios', p: `Casos prácticos (${p(K.casos.exc)}) y contenido (${p((K.itemLow.k === 'casos' ? K.itemLow2 : K.itemLow).exc)}) tienen la menor excelencia. En los comentarios, «más práctica, ejemplos y dinamismo» encabeza el Pareto de mejora (${p(K.temaNeg[0].p)}). La encuesta y la voz del usuario apuntan a lo mismo.` },
      { tipo: 'Factor de éxito', prio: 'alta', icon: 'award', t: 'El equipo capacitador sostiene la calidad', p: `Dominio del capacitador: ${p(K.capacitador.exc)} de excelencia, la más alta de las 7 dimensiones. La satisfacción no cambia aunque el volumen sea menor.` },
      { tipo: 'Tendencia', prio: 'media', icon: 'trend', t: 'Estacionalidad muy marcada', p: `El ${p(K.agoSep)} de las asistencias ocurre en agosto y septiembre. El mes pico fue ${K.mesPico.toLowerCase()} (${f(K.mesPicoN)}). Entre octubre y diciembre hay capacidad disponible para otras ofertas.` },
      { tipo: 'Patrón', prio: 'media', icon: 'layers', t: 'Predominio de la virtualidad en el Piloso', p: `El ${p(K.pilVirtual)} de las asistencias al Piloso fue virtual y el ${p(K.sesVirtual)} de las sesiones de la plantilla fueron virtuales (la mayoría de las demás, híbridas). Los comentarios piden mejorar la interacción con los participantes remotos.` },
      { tipo: 'Hallazgo inesperado', prio: 'media', icon: 'bulb', t: 'Valoran el Piloso, pero lo recomiendan menos', p: `El ${p(K.pilPert)} considera el Piloso pertinente, pero solo el ${p(K.pilRec)} lo recomendaría con 4 o 5, y el ${p(K.pilRecLow)} no lo recomendaría. Entre los comentarios aparecen la carga de actividades, los videos desactualizados y la obligatoriedad para estudiantes de transferencia, que podrían explicar parte de esa brecha.` },
      { tipo: 'Riesgo', prio: 'media', icon: 'alert', t: 'Grupos COYE rezagados en certificación', p: `${f(K.profLow.length)} de ${f(K.nProf)} profesores tienen menos del 60 % de sus estudiantes certificados. ${f(K.profHigh)} superan el 85 %.` },
      { tipo: 'Oportunidad', prio: 'media', icon: 'target', t: 'Ampliar la cobertura por programa y por tipo de usuario', p: `${f(K.lowProgs.length)} programas de pregrado tienen 10 asistencias o menos. El posgrado (${f(K.posgrado)}) y los profesores (${f(K.profes)}) siguen subatendidos.` },
      { tipo: 'Riesgo de información', prio: 'media', icon: 'shield', t: 'Dos conteos de la misma actividad', p: O ? `La relación oficial (${f(O.OF.formacion.total)}) y las bases depuradas sin el Curso Herramientas (${f(K.asistComp)}) difieren porque la relación no elimina duplicados e incluye ${f(inter)} estudiantes de intercambio sin formulario de asistencia. Además, la relación no reporta el Curso Herramientas (${f(K.her)} participaciones), la plantilla de control registra asistentes estimados (no reales) y la encuesta del Piloso es anónima. Conviene unificar el criterio de conteo antes del próximo informe.` : 'Faltó el cuadro de programación de sesiones y los reportes de matrícula y certificación del curso Herramientas. La encuesta del Piloso no pide documento y no se puede vincular con la asistencia.' },
    ],

    plan: [
      { a: 'Rediseño práctico de las capacitaciones', obj: 'Subir la excelencia en «casos prácticos» y «contenido» al menos al 72 %.', just: `Son las dimensiones con menor excelencia (${p(K.casos.exc)}) y el primer tema de mejora en los comentarios.`, resp: 'Coordinación de Formación de Usuarios · capacitadores', prio: 'alta', imp: 'Alto', plazo: '2027-1', ind: '% Excelente en casos prácticos y contenido' },
      { a: 'Plan de reactivación de capacitaciones especializadas', obj: 'Recuperar el nivel de 2026-1 (≥ 530 asistencias) y diversificar programas.', just: `Caída de ${sg(K.d.cap)} %; el ${p(K.capMNIshare)} se concentra en un programa.`, resp: 'Dirección CRAI · enlaces con facultades', prio: 'alta', imp: 'Alto', plazo: '2027-1', ind: 'Asistencias especializadas y n.º de programas atendidos' },
      { a: 'Actualización de videos y recursos del curso virtual', obj: 'Renovar los videos con más de 3 años y fragmentarlos en cápsulas de 5 a 7 minutos.', just: 'Comentarios sobre videos desactualizados y extensos en el Piloso y en Euromonitor.', resp: 'Equipo de contenidos digitales CRAI', prio: 'alta', imp: 'Medio', plazo: '2027-1 (antes de agosto)', ind: '% de videos actualizados; índice de claridad del Piloso' },
      { a: 'Seguimiento de certificación Piloso por grupo', obj: 'Llevar todos los grupos COYE por encima del 70 % de certificación.', just: `${f(K.profLow.length)} grupos por debajo del 60 %; certificación global de ${p(K.pilCertPct)}.`, resp: 'Coordinación Piloso · profesores COYE', prio: 'media', imp: 'Alto', plazo: 'Cortes en semanas 6 y 10', ind: '% de certificación por grupo' },
      { a: 'Protocolo de sesiones híbridas', obj: 'Garantizar audio, interacción y grabación para los asistentes virtuales.', just: 'Predominio de la asistencia virtual y comentarios sobre audio e interacción.', resp: 'Capacitadores · soporte TIC', prio: 'media', imp: 'Medio', plazo: '2027-1', ind: '% Excelente en espacios y conectividad' },
      { a: 'Oferta para posgrado y profesores', obj: 'Duplicar la participación de posgrado y profesores.', just: `Solo ${f(K.posgrado)} asistencias de posgrado y ${f(K.profes)} de profesores en el semestre.`, resp: 'Dirección CRAI · facultades', prio: 'media', imp: 'Medio', plazo: '2027-1 / 2027-2', ind: 'Asistencias y usuarios únicos de posgrado y profesores' },
      { a: 'Asistencia real en la plantilla de control', obj: 'Registrar en la plantilla el número real de asistentes de cada sesión y vincular el formulario de asistencia a la sesión.', just: `La columna «Asistentes» de la plantilla se llena con un valor estimado (20 o 25). Los asistentes se tuvieron que reconstruir desde los formularios, y ${f(K.sesiones - K.sesConReg)} de ${f(K.sesiones)} sesiones quedaron sin registro de asistencia.`, resp: 'Coordinación de Formación de Usuarios · capacitadores', prio: 'alta', imp: 'Medio', plazo: 'Inmediato', ind: '% de sesiones con asistencia real registrada' },
      { a: 'Documento en la encuesta Piloso y seguimiento de la convocatoria de Herramientas', obj: 'Vincular la satisfacción con la asistencia y mejorar la conversión de la convocatoria a la matrícula.', just: `La encuesta del Piloso es anónima. ${K.hCert && M.HERR_CONV ? `En Herramientas, de ${f(M.HERR_CONV.alcance)} usuarios convocados se matricularon ${f(K.hCert.ini)} y ${f(K.hCert.any)} obtuvieron al menos un certificado.` : ''}`, resp: 'Coordinación Piloso · administrador del Campus Virtual', prio: 'media', imp: 'Medio', plazo: '2027-1', ind: '% de encuestas vinculadas; % de convocados que se matriculan' },
      { a: 'Ruta para estudiantes de transferencia externa', obj: 'Ofrecer homologación o una versión abreviada del Piloso.', just: 'Hay comentarios de estudiantes de transferencia en semestres avanzados que cuestionan la obligatoriedad.', resp: 'Coordinación Piloso · Registro Académico', prio: 'baja', imp: 'Bajo', plazo: '2027-1', ind: 'n.º de casos atendidos; % de recomendación del Piloso' },
    ],

    conclusiones: [
      `La formación de usuarios mantiene una calidad muy alta y estable: ${p(K.sat)} de satisfacción y ${p(K.exc)} de excelencia, con continuidad metodológica frente a enero–junio.`,
      `El volumen baja (${sg(K.d.asist)} %) sobre todo por la oferta especializada. Es el principal frente de gestión para 2027-1.`,
      `El Curso Piloso es el eje de la cobertura: ${f(K.uuPil)} estudiantes, ${p(K.pilCertPct)} de certificación y ${p(K.pilBD)} de uso de bases de datos. Necesita contenidos renovados y seguimiento por grupo.`,
      'La demanda de los usuarios es clara: más práctica, casos reales y recursos más ágiles. Atenderla es la palanca para pasar de «bueno» a «excelente».',
      O ? `Para el próximo informe conviene unificar el criterio de conteo entre la relación oficial (${f(O.OF.formacion.total)}) y las bases depuradas, incluir el Curso Herramientas en la relación oficial, registrar la asistencia real de cada sesión en la plantilla e incluir en los formularios a los grupos especiales (como los ${f(inter)} estudiantes de intercambio).` : 'Para el próximo informe es necesario completar las fuentes de gestión (programación de sesiones y certificación de Herramientas) y vincular todas las encuestas por documento.',
    ],
  };
};
