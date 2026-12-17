/* =========================================================================
   Relación oficial del CRAI · Formación de usuarios julio–diciembre 2026
   Transcrita del cuadro consolidado que reporta el CRAI (tablas «Formación de
   usuarios», «Solicitudes de formación de usuarios» y «CRAI en Movimiento
   (personalizadas)»). Es una fuente agregada: no tiene registros individuales.
   Para un nuevo semestre, reemplace los valores (meses 7…12 → los del periodo).
   El dashboard verifica que cada fila sume su total y que cada columna sume el
   total del mes; si no cuadran, lo informa en la pestaña de Metodología.
   ========================================================================= */
window.RELACION_OFICIAL = {
  fuente: 'Relación consolidada de formación de usuarios reportada por el CRAI (julio–diciembre 2026)',
  meses: [7, 8, 9, 10, 11, 12],

  // Asistencias de formación de usuarios por tipo de usuario y mes
  formacion: {
    filas: [
      ['Estudiantes primer semestre',  [3, 483, 554, 45, 0, 0], 1085],
      ['Estudiantes otros semestres',  [64, 104, 160, 148, 108, 5], 589],
      ['Estudiantes de especializaciones', [0, 0, 13, 0, 0, 0], 13],
      ['Estudiantes de maestría',      [0, 0, 0, 0, 0, 0], 0],
      ['Estudiantes de doctorado',     [0, 0, 0, 0, 0, 0], 0],
      ['Estudiantes de intercambio',   [65, 0, 0, 0, 0, 0], 65],
      ['Profesores',                   [14, 7, 5, 21, 7, 0], 54],
      ['Administrativos',              [15, 2, 6, 6, 1, 1], 31],
      ['Egresados',                    [2, 5, 2, 0, 0, 0], 9],
      ['Invitados/PIB',                [0, 1, 44, 1, 1, 0], 47],
    ],
    totalMes: [163, 602, 784, 221, 117, 6],
    total: 1893,
  },

  // Solicitudes de formación (sesiones solicitadas) por tipo de solicitante y mes
  solicitudes: {
    filas: [
      ['Estudiantes de primer semestre', [0, 25, 28, 5, 0, 0], 58],
      ['Estudiantes de otros semestres', [0, 2, 7, 7, 4, 0], 20],
      ['Estudiantes de especializaciones', [0, 1, 1, 0, 0, 0], 2],
      ['Estudiantes de maestría y doctorado', [0, 0, 0, 0, 0, 0], 0],
      ['Estudiantes de intercambio',     [1, 0, 0, 0, 0, 0], 1],
      ['Semilleros de investigación',    [0, 0, 1, 0, 0, 0], 1],
      ['Empleados',                      [0, 0, 0, 0, 0, 0], 0],
      ['Docentes',                       [0, 0, 0, 0, 0, 0], 0],
      ['Visitantes',                     [0, 0, 3, 0, 0, 0], 3],
      ['Programas por el CRAI',          [0, 0, 0, 0, 0, 0], 0],
    ],
    totalMes: [1, 28, 40, 12, 4, 0],
    total: 85,
  },

  // CRAI en Movimiento: usuarios atendidos por canal de atención y mes
  movimiento: {
    filas: [
      ['Presencial',                       [89, 25, 75, 48, 36, 7], 280],
      ['Correo electrónico',               [0, 38, 10, 3, 4, 0], 55],
      ['Llamada telefónica',               [2, 0, 0, 5, 4, 2], 13],
      ['Videollamadas',                    [0, 2, 1, 0, 2, 0], 5],
      ['WhatsApp',                         [5, 15, 12, 25, 13, 0], 70],
      ['Hangout - Mensajería instantánea', [2, 3, 4, 3, 1, 0], 13],
      ['Redes sociales',                   [0, 0, 0, 0, 0, 0], 0],
    ],
    totalMes: [98, 83, 102, 84, 60, 9],
    total: 436,
  },
};
