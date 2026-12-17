/* Pestaña 9 · Metodología y calidad de los datos */
(function () {
  'use strict';
  const { RAW, fmt, esc } = M;

  const DEF = [
    ['Asistencia', 'Registro válido de participación en una actividad (formulario de asistencia). En el Curso Herramientas para estudios de mercados y exportaciones, curso virtual sin formulario de asistencia, cuenta como participación haber respondido la encuesta de entrada «Cuéntanos sobre ti» (inicio del curso), una vez por persona.', 'Registros tras excluir duplicados y fechas fuera de julio–diciembre', '—'],
    ['Usuario único', 'Persona distinta, identificada por su documento de identidad (anonimizado).', 'Documentos válidos distintos', '—'],
    ['Duplicado (Piloso)', 'Mismo documento y mismo nivel del curso. Cada estudiante asiste a dos niveles: A+B y DHI.', 'Se conserva el primer registro', '—'],
    ['Duplicado (otras ofertas)', 'Mismo documento, misma actividad y mismo día.', 'Se conserva el primer registro', '—'],
    ['Actividades distintas', 'Niveles, cursos, talleres y tipos de asesoría diferentes (misma definición de 2026-1).', 'Valores distintos de «actividad»', '—'],
    ['Satisfacción global', '% de valoraciones Excelente + Bueno en 6 dimensiones: material, contenido, capacitador, atención, recursos digitales y espacios.', 'Valoraciones Excelente + Bueno', 'Total de valoraciones de las 6 dimensiones'],
    ['% Excelente / % Bueno', 'Peso de cada categoría sobre el total de valoraciones.', 'Valoraciones de la categoría', 'Total de valoraciones'],
    ['Impacto positivo', 'Respuestas que declaran haber aprendido algo nuevo, que les resultó útil o que aprendieron y se divirtieron.', 'Respuestas positivas', 'Respuestas de la encuesta'],
    ['Índice 0–100', 'Promedio de la escala transformado: (promedio − 1) ÷ (máximo − 1) × 100. Metodología del informe Herramientas.', 'Promedio de la escala', 'Rango de la escala'],
    ['Top-2', '% en las dos mejores opciones de la escala (evaluación Piloso y Herramientas).', 'Respuestas en las 2 mejores opciones', 'Respuestas válidas'],
    ['IC 95 %', 'Intervalo de confianza de Wilson para proporciones.', '—', '—'],
    ['Respuesta vinculada', 'Encuesta de Formación cuyo documento y actividad coinciden con un registro de asistencia.', 'Respuestas vinculadas', 'Respuestas de la encuesta'],
    ['Sesión realizada', 'Fila de la plantilla de control de solicitudes de formación (fecha, hora, nivel, capacitador, modalidad, solicitante, duración). Sus asistentes se calculan con los formularios de asistencia del mismo día y tipo de oferta, asignados por hora de diligenciamiento; la columna «Asistentes» de la plantilla no se usa (valor estimado).', 'Sesiones de la plantilla', '—'],
    ['Certificación Piloso', 'Estudiantes con «SI» en la columna de certificado del cuadro de control.', 'Certificados', 'Inscritos del periodo 2026-3'],
    ['Diferencia relevante', 'Diferencia de 10 puntos o más (porcentajes) o de 10 % o más (conteos) entre grupos o periodos. Se resalta automáticamente.', '—', '—'],
  ];

  const CONSERVADO = [
    ['Dashboard de asistencia 2026-1', 'Filtros (mes, oferta, tipo de usuario, programa, asignatura/facultad, modalidad); KPI (total, actividades distintas, promedio mensual, mes pico, mes más bajo, actividad líder); tendencia mensual con acumulado; evolución apilada por oferta; participación por oferta; modalidad; tipo de usuario; top 10 de actividades (el bottom 10 se retiró por solicitud del CRAI); mapa de calor mes × oferta; treemap por actividad; treemap CRAI en Movimiento; comparativo entre ofertas (radar); tipo de formación; hallazgos automáticos; búsqueda de programas y asignaturas.', 'Pestañas 2 y 3. Se añaden usuarios únicos, modalidad de asistencia, recurrencia entre ofertas, capacitador y búsqueda libre.'],
    ['Dashboard de satisfacción 2026-1', 'Filtros por facultad y capacitación; respuestas, satisfacción global, % Excelente, impacto positivo; distribución por indicador; satisfacción por indicador; resultado al terminar; excelencia por línea; satisfacción por programa; detalle de indicadores; voz del usuario por temas; oferta del semestre (sesiones por nivel, capacitador, modalidad, mes, origen) y tabla de seguimiento de solicitudes.', 'Pestañas 4, 6 y 7. Se añaden % Bueno, índice 0–100, IC 95 %, estadísticos, percepción de aprendizaje, filtros por capacitador, tipo de usuario y mes.'],
    ['Informe Herramientas (feb–nov 2026)', 'Índice 0–100, LegisComex frente a Euromonitor, estadísticos por pregunta, resultado percibido, sentimiento, Pareto, nube de palabras, voces anonimizadas, percepción por programa, hallazgos estratégicos, plan de acción y metodología.', 'Pestañas 4, 5, 7, 8 y 9. Certificación de julio–diciembre con los reportes de LegisComex y Euromonitor cruzados con la encuesta de entrada; el número de inscritos queda sin datos.'],
  ];

  function render(el) {
    const Q = RAW.calidad || { transformaciones: [], problemas: [], sin_homologar: {} };
    const sinH = Object.entries(Q.sin_homologar || {}).flatMap(([k, v]) => Object.entries(v).map(([val, n]) => ({ campo: k, val, n })));
    el.innerHTML = `
      <div class="panel-head"><h2>Metodología y calidad de los datos</h2>
        <p>Fuentes, transformaciones, definiciones de cada indicador y limitaciones. Sirve para auditar las cifras y para repetir el análisis en próximos semestres con la misma metodología de enero–junio 2026.</p></div>

      <div class="section-title">Fuentes integradas</div>
      <div class="card"><div class="tbl-scroll" id="mFuentes"></div>
        <div class="read">Las fuentes se integran en un modelo con <b>trazabilidad por origen</b>: cada asistencia conserva su oferta y cada respuesta su instrumento. Las personas se identifican con un número consecutivo que reemplaza al documento: el dashboard no contiene nombres, documentos, correos ni contraseñas. Personas distintas en todas las fuentes: <b>${fmt(RAW.meta.personas_unicas_total)}</b>.</div></div>

      <div class="section-title">Conciliación con la relación oficial del CRAI</div>
      <div class="card"><div class="desc">La relación oficial (archivo <code>data/relacion-oficial.js</code>) es una fuente agregada, sin registros individuales. Se compara con los registros brutos de las tres bases de asistencia y con las asistencias depuradas de este informe.</div>
        <div id="mOfiChk"></div>
        <div class="grid g2" style="margin-top:6px">
          <div><h3 style="font-size:14px;margin-bottom:6px">Por mes</h3><div class="tbl-scroll" id="mOfiMes"></div></div>
          <div><h3 style="font-size:14px;margin-bottom:6px">Por tipo de usuario</h3><div class="tbl-scroll" id="mOfiTU"></div></div>
        </div>
        <div class="read" id="mOfiRead"></div></div>

      <div class="section-title">Transformaciones realizadas</div>
      <div class="card"><ol style="margin:0;padding-left:20px;font-size:13.5px;color:#3A3134">${Q.transformaciones.map(t => `<li style="margin:4px 0">${esc(t)}</li>`).join('')}
        <li style="margin:4px 0">Homologación de nombres de programas (mayúsculas, tildes, variantes como «Comunicación Social- Periodismo»), facultades («Ciencias Administrativas y Jurídicas» = «Ciencias Empresariales y Jurídicas»), actividades (nombres alineados con 2026-1), capacitadores y profesores solicitantes.</li>
        <li style="margin:4px 0">Tipo de usuario recodificado a las categorías de 2026-1: primer semestre, otros semestres, maestría, especialización, doctorado, profesores, administrativos, egresados e invitados.</li>
        <li style="margin:4px 0">Facultad asignada a partir del programa académico (tabla de homologación), porque las bases de asistencia y la encuesta de Formación no siempre la registran.</li>
        <li style="margin:4px 0">Modalidad: se conserva la definición de 2026-1 (modalidad del programa del asistente; canal de asesoría en CRAI en Movimiento) y se añade la modalidad de asistencia a la sesión.</li>
      </ol></div>

      <div class="section-title">Problemas de calidad detectados</div>
      <div class="card"><div class="tbl-scroll" id="mProb"></div></div>
      ${sinH.length ? `<div class="card" style="margin-top:12px"><h3>Valores sin homologar</h3><div class="desc">Respuestas abiertas que no corresponden a un programa académico, por ejemplo dependencias administrativas. Se agrupan como «Otro / no identificado».</div><div class="tbl-scroll" id="mSinH" style="max-height:260px"></div></div>` : ''}

      <div class="section-title">Definiciones y fórmulas de los indicadores</div>
      <div class="card"><div class="tbl-scroll" id="mDef"></div></div>

      <div class="section-title">Análisis cualitativo</div>
      <div class="card" style="font-size:13.5px;color:#3A3134">
        <p>Se excluyen las respuestas sin contenido («ninguna», «N/A», «.», «nada»). Cada comentario sustantivo se clasifica con un diccionario de expresiones (archivo <code>etl/qualitative.py</code>) en <b>${RAW.cualitativo.temas.length} temas</b>, agrupados en las categorías Atención, Recursos, Infraestructura, Capacitación, Plataforma, Material, Tecnología, Personal, Comunicación, Horarios y Otros. El sentimiento es <b>positivo</b>, <b>neutro</b> o <b>negativo</b>; negativo significa que el comentario propone una mejora o reporta una dificultad. Expresiones como «no tengo quejas» o «nada que mejorar» se tratan como conformidad.</p>
        <p><b>Limitación:</b> la clasificación automática por reglas es transparente y reproducible, pero no reemplaza una lectura humana. Puede fallar con ironía, errores de ortografía o comentarios mixtos. Úsela para dimensionar temas, no para cifras exactas por comentario. Las citas publicadas se seleccionaron a mano y el sistema verifica que existan textualmente en las respuestas.</p>
      </div>

      <div class="section-title">Limitaciones y criterios de comparabilidad</div>
      <div class="card" style="font-size:13.5px;color:#3A3134"><ul style="margin:0;padding-left:20px">
        <li>Los indicadores principales usan solo datos de julio–diciembre 2026. Los de enero–junio aparecen únicamente en la sección secundaria del Resumen.</li>
        <li>La satisfacción global usa las mismas 6 dimensiones de 2026-1. «Casos prácticos» es nueva en 2026-2 y se informa aparte.</li>
        <li>Una asistencia no equivale a una persona, ni una encuesta a una sesión. Asistencias, sesiones y respuestas no se suman entre sí.</li>
        <li>La encuesta de evaluación del Piloso es anónima: sus resultados no se pueden relacionar con la asistencia individual.</li>
        <li>Las sesiones provienen de la plantilla de control del CRAI (85, igual que la relación oficial). Su columna «Asistentes» no se usa porque se diligencia con un valor estimado; los asistentes por sesión se reconstruyen con los formularios y son aproximados cuando hubo varias sesiones el mismo día. Las sesiones sin formularios aparecen como «Sin registro».</li>
        <li>Las cifras de la relación oficial y las de las bases depuradas no se suman entre sí. La relación es el reporte institucional de volumen; las bases depuradas son la base del análisis (usuarios únicos, cruces, filtros).</li>
        <li>El Curso Herramientas se suma al total de asistencias como cuarta oferta, pero no entra en la comparación con enero–junio ni en la conciliación con la relación oficial, porque ninguna de las dos lo incluye.</li>
        <li>Curso Herramientas: la matrícula corresponde a quienes respondieron la encuesta inicial «Cuéntanos sobre ti», primer momento del curso; la certificación se calcula sobre esa matrícula. Se excluyeron 3 respuestas y 3 certificados de febrero de personal y pruebas. La convocatoria (20 invitaciones a 1.952 usuarios y 221 correos de bienvenida) es un dato informado por el CRAI, sin registros individuales; se actualiza en <code>etl/config.py</code> (HERR_CONVOCATORIA).</li>
        <li>En el cuadro de control del Piloso, las columnas «Participó» y «Realizó actividades» están incompletas. El embudo usa las fechas de asistencia y la columna de certificado.</li>
      </ul></div>

      <div class="section-title">Estructura conservada de los informes de referencia</div>
      <div class="card"><div class="tbl-scroll" id="mRef"></div></div>`;

    const fuentesRows = RAW.meta.fuentes.slice();
    if (window.RELACION_OFICIAL) fuentesRows.push({ archivo: 'data/relacion-oficial.js', clave: 'relacion', registros_brutos: null, registros_validos: null });
    C.table('mFuentes', [
      { k: 'archivo', lbl: 'Archivo' }, { k: 'tipo', lbl: 'Uso en el informe' },
      { k: 'registros_brutos', lbl: 'Registros brutos', n: true, fmt: v => v == null ? 'agregada' : fmt(v) }, { k: 'registros_validos', lbl: 'Registros válidos', n: true, fmt: v => v == null ? '—' : fmt(v) },
    ], fuentesRows.map(f => ({ ...f, tipo: ({ relacion: 'Relación oficial del CRAI (cifras agregadas: formación, solicitudes, CRAI en Movimiento)', plantilla_solicitudes: 'Plantilla de control de solicitudes: sesiones realizadas (sin su columna de asistentes)', asist_capacitaciones: 'Asistencia · Capacitaciones y talleres', asist_piloso: 'Asistencia · Curso Piloso', asist_movimiento: 'Asistencia · CRAI en Movimiento', control_piloso: 'Inscripción, asistencia y certificación Piloso', enc_formacion: 'Encuesta de Formación de Usuarios', enc_piloso: 'Encuesta de evaluación Piloso', enc_legiscomex: 'Encuesta módulo LegisComex', enc_euromonitor: 'Encuesta módulo Euromonitor', enc_entrada_herr: 'Encuesta de entrada Herramientas' })[f.clave] || f.clave })));
    const O = M.oficial();
    if (O) {
      document.getElementById('mOfiChk').innerHTML = O.checks.length ? `<div class="note warn"><b>La relación oficial no cuadra internamente:</b><br>${O.checks.map(esc).join('<br>')}</div>` : '<div class="note">Validación interna de la relación oficial: <b>todas las filas y columnas suman sus totales</b> (formación, solicitudes y CRAI en Movimiento).</div>';
      const dcell = (a, b) => { const d = a - b; return d === 0 ? '<span class="flag-up">= 0</span>' : `<span class="${Math.abs(d) >= 10 ? 'diff-hl' : ''}">${d > 0 ? '+' : ''}${fmt(d)}</span>`; };
      const tot = k => O.porMes.reduce((a, x) => a + x[k], 0);
      C.table('mOfiMes', [{ k: 'mes', lbl: 'Mes' }, { k: 'oficial', lbl: 'Relación oficial', n: true, fmt: fmt }, { k: 'bruto', lbl: 'Bases brutas', n: true, fmt: fmt },
        { k: 'd', lbl: 'Oficial − brutas', n: true, html: r => dcell(r.oficial, r.bruto) }, { k: 'intercambio', lbl: 'Intercambio', n: true, fmt: v => v ? fmt(v) : '—' }, { k: 'depurado', lbl: 'Depuradas', n: true, fmt: fmt }],
        [...O.porMes, { mes: 'Total', oficial: tot('oficial'), bruto: tot('bruto'), intercambio: tot('intercambio'), depurado: tot('depurado') }], { sortK: null });
      C.table('mOfiTU', [{ k: 'n', lbl: 'Tipo de usuario' }, { k: 'oficial', lbl: 'Oficial', n: true, fmt: fmt }, { k: 'bruto', lbl: 'Bases brutas', n: true, fmt: fmt }, { k: 'd', lbl: 'Diferencia', n: true, html: r => dcell(r.oficial, r.bruto) }, { k: 'depurado', lbl: 'Depuradas', n: true, fmt: fmt }], O.porTU, { sortK: null });
      document.getElementById('mOfiRead').innerHTML = `<b>Lectura.</b> La relación oficial suma los registros de las tres ofertas, incluido CRAI en Movimiento (${fmt(O.OF.movimiento.total)}, igual a la base recibida), sin eliminar duplicados. Agrega ${fmt(tot('intercambio'))} estudiantes de intercambio atendidos en julio que no figuran en los formularios. Agosto y octubre coinciden registro por registro con las bases brutas. Las diferencias por tipo de usuario se deben sobre todo a la clasificación: la relación reporta 47 invitados/PIB (44 en septiembre) frente a 20 en los formularios, no reporta estudiantes de maestría ni de doctorado (los formularios registran 17 y 2) y cuenta menos profesores (54 frente a 65). Las ${fmt(O.OF.solicitudes.total)} solicitudes de formación coinciden con las ${fmt(M.sesiones.length)} sesiones de la plantilla de control.`;
    }
    C.table('mProb', [{ k: 'fuente', lbl: 'Fuente' }, { k: 'problema', lbl: 'Problema' }, { k: 'registros', lbl: 'Registros', n: true, fmt: fmt }, { k: 'accion', lbl: 'Tratamiento' }], Q.problemas);
    if (sinH.length) C.table('mSinH', [{ k: 'campo', lbl: 'Campo' }, { k: 'val', lbl: 'Valor original' }, { k: 'n', lbl: 'Registros', n: true }], sinH, { sortK: 'n' });
    C.table('mDef', [{ k: 0, lbl: 'Indicador' }, { k: 1, lbl: 'Definición' }, { k: 2, lbl: 'Numerador' }, { k: 3, lbl: 'Denominador' }], DEF.map(r => ({ 0: r[0], 1: r[1], 2: r[2], 3: r[3] })));
    C.table('mRef', [{ k: 0, lbl: 'Referencia' }, { k: 1, lbl: 'Elementos conservados' }, { k: 2, lbl: 'Ubicación y ampliaciones' }], CONSERVADO.map(r => ({ 0: r[0], 1: r[1], 2: r[2] })));
  }

  (window.VIEWS = window.VIEWS || []).push({ id: 'metodologia', title: 'Metodología y datos', order: 9, render });
})();
