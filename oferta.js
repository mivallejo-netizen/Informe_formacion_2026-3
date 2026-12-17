/* Pestaña 6 · Oferta y gestión de las capacitaciones */
(function () {
  'use strict';
  const { sesiones, pilosoControl, asistencia, entrada, RAW, MES_NUMS, MESES, MES_CORTO, fmt, fmtPct, pct, countBy, sortEntries, uniq, esc, uniqueUsers } = M;
  const sortEs = a => a.slice().sort((x, y) => String(x).localeCompare(String(y), 'es'));
  const DEFS = [
    { id: 'oferta', lbl: 'Oferta', all: 'Todas', options: uniq(sesiones.map(s => s.oferta)) },
    { id: 'actividad', lbl: 'Nivel / actividad', all: 'Todos', options: sortEntries(countBy(sesiones, 'actividad')).map(x => x[0]) },
    { id: 'modalidad', lbl: 'Modalidad', all: 'Todas', options: sortEs(uniq(sesiones.map(s => s.modalidad))) },
    { id: 'capacitador', lbl: 'Capacitador(a)', all: 'Todos', options: sortEntries(countBy(sesiones, 'capacitador')).map(x => x[0]) },
    { id: 'mes', lbl: 'Mes', all: 'Todos', options: MES_NUMS.filter(m => sesiones.some(s => s.mes === m)).map(m => [String(m), MESES[m]]) },
    { id: 'origen', lbl: 'Tipo de solicitud', all: 'Todos', options: uniq(sesiones.map(s => s.origen)) },
    { id: 'q', lbl: 'Buscar', type: 'search', ph: 'Solicitante, asignatura, nivel…' },
  ];
  const LABELS = { oferta: 'Oferta', actividad: 'Nivel', modalidad: 'Modalidad', capacitador: 'Capacitador', mes: 'Mes', origen: 'Tipo de solicitud', q: 'Búsqueda' };
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filt = f => sesiones.filter(s => (!f.oferta || s.oferta === f.oferta) && (!f.actividad || s.actividad === f.actividad) && (!f.modalidad || s.modalidad === f.modalidad) &&
    (!f.capacitador || s.capacitador === f.capacitador) && (!f.mes || s.mes === Number(f.mes)) && (!f.origen || s.origen === f.origen) &&
    (!f.q || norm(`${s.actividad} ${s.capacitador} ${s.solicitante} ${s.programa} ${s.asignatura || ''} ${s.facultad || ''}`).includes(norm(f.q))));
  const DESDE_PLANTILLA = (RAW.sesiones_meta || {}).fuente === 'plantilla';
  const OFI = () => window.RELACION_OFICIAL;
  const hrs = S => S.reduce((t, s) => t + (s.horas || 0), 0);

  function render(el) {
    const meta = RAW.sesiones_meta || {};
    el.innerHTML = `
      <div class="panel-head"><h2>Oferta y gestión de las capacitaciones</h2>
        <p>Sesiones de formación realizadas en el semestre: nivel, capacitador, modalidad, solicitante y duración, con la asistencia registrada en cada una. Incluye el seguimiento del Curso Piloso (inscripción, asistencia y certificación).</p></div>
      ${DESDE_PLANTILLA ? `<div class="note"><b>Fuente de las sesiones:</b> plantilla de control de solicitudes de formación del CRAI (${fmt(sesiones.length)} sesiones${OFI() ? `, igual a las ${fmt(OFI().solicitudes.total)} solicitudes de la relación oficial` : ''}). De ella se toman la fecha, la hora, el nivel, el capacitador, la modalidad, el solicitante y la duración. <b>Asistentes:</b> por indicación del CRAI no se usa la columna «Asistentes» de la plantilla, porque se diligencia con un valor estimado. Los asistentes de cada sesión se calculan con los formularios de asistencia del mismo día (${fmt(meta.asignadas + meta.tardias)} registros asignados; ${fmt(meta.sin_sesion)} quedaron sin sesión en la plantilla).</div>`
        : `<div class="note warn">No se encontró la plantilla de control: las sesiones se reconstruyen a partir de la asistencia.</div>`}
      ${C.filterBar('fs', DEFS)}
      ${C.hint('Haga clic en una barra, sector o punto de los gráficos para filtrar por ese valor. Un segundo clic quita el filtro.')}
      <div class="scope" id="fs-scope"></div>
      <div id="fs-kpis"></div>
      <div class="grid g2">
        ${C.card('sNivel', 'Sesiones por nivel de capacitación', 'Número de sesiones realizadas por nivel o actividad.')}
        ${C.card('sCap', 'Sesiones por capacitador(a)', 'Carga del semestre por integrante del equipo, según la plantilla. Pase el cursor para ver horas y asistentes.')}
      </div>
      <div class="grid g3">
        ${C.card('sMod', 'Modalidad de las sesiones', 'Presencial, híbrida o virtual, según la plantilla.', { size: 'sm' })}
        ${C.card('sMes', 'Distribución mensual de sesiones', 'Sesiones por mes y oferta.', { size: 'sm' })}
        ${C.card('sOri', 'Tipo de solicitud', 'Curso Piloso, capacitaciones solicitadas por docentes y otras.', { size: 'sm' })}
      </div>
      <div class="grid g2">
        ${C.card('sAsis', 'Asistentes promedio por sesión, según nivel', 'Promedio de asistentes registrados en los formularios, solo en sesiones con registro de asistencia.')}
        <div class="card" id="ofiTblCard"><h3>Solicitudes de formación por tipo de solicitante</h3><div class="desc">Relación oficial del CRAI. No cambia con los filtros.</div><div class="tbl-scroll" id="sOfTbl"></div></div>
      </div>
      <div class="section-title">Detalle de sesiones del semestre</div>
      <div class="card"><div class="desc">Campos de la plantilla de control. «Asistentes» es el número registrado en los formularios de asistencia; «Sin registro» significa que no hay formularios de esa sesión. Haga clic en un encabezado para ordenar.</div><div class="tbl-scroll" id="sTable"></div></div>

      <div class="section-title">Seguimiento del Curso Piloso · cuadro de control</div>
      <div id="pc-kpis"></div>
      <div class="grid g2">
        ${C.card('pcFun', 'Embudo del Curso Piloso', 'Estudiantes inscritos en los grupos COYE del periodo y avance hasta el certificado. Porcentajes sobre los inscritos.', { html: '<div id="pcFunBox"></div>' })}
        ${C.card('pcProf', 'Avance de certificación por profesor(a) COYE', '% de estudiantes con certificado sobre el total del grupo del profesor.', { size: 'tall' })}
      </div>
      <div class="grid g3">
        ${C.card('pcMes', 'Certificados emitidos por mes', 'Fecha de emisión registrada en el cuadro de control.', { size: 'sm' })}
        ${C.card('pcMod', 'Modalidad de asistencia por nivel', 'Cómo asistieron los estudiantes a cada nivel.', { size: 'sm' })}
        ${C.card('pcFac', 'Certificación por facultad', '% de inscritos con certificado.', { size: 'sm' })}
      </div>
      <div class="card" style="margin-top:16px"><h3>Resumen oficial por profesor</h3><div class="desc">Hoja «Resumen por profesor» del cuadro de control (corte 17/11/2026). Uso de bases de datos según reportes eLogim; préstamos según el historial del periodo.</div><div class="tbl-scroll" id="pcTable"></div></div>

      <div class="section-title">Curso Herramientas para estudios de mercados y exportaciones</div>
      <div id="he2-kpis"></div>`;
    const read = C.bindFilters('fs', DEFS, f => draw(f));
    draw(read());
    const OF = OFI();
    if (OF) {
      const rows = OF.solicitudes.filas.filter(f => f[2] > 0).map(([n, v, t]) => ({ n, t, ...Object.fromEntries(OF.meses.map((m, i) => ['m' + m, v[i]])) }));
      rows.push({ n: 'Total', t: OF.solicitudes.total, ...Object.fromEntries(OF.meses.map((m, i) => ['m' + m, OF.solicitudes.totalMes[i]])) });
      C.table('sOfTbl', [{ k: 'n', lbl: 'Solicitante', html: r => r.n === 'Total' ? '<b>Total</b>' : esc(r.n) }, ...OF.meses.map(m => ({ k: 'm' + m, lbl: MES_CORTO[m], n: true, fmt: v => v ? fmt(v) : '<span style="color:#B5ADAF">0</span>' })), { k: 't', lbl: 'Total', n: true, html: r => `<b>${fmt(r.t)}</b>` }], rows, { sortK: null });
    } else document.getElementById('ofiTblCard').remove();
    drawPiloso();
    drawHerr();
  }

  function draw(f) {
    const S = filt(f);
    document.getElementById('fs-scope').innerHTML = C.scopeText(f, LABELS) + ` · <b>${fmt(S.length)}</b> sesiones.`;
    const conReg = S.filter(s => s.asistentes > 0);
    const asis = S.reduce((t, s) => t + s.asistentes, 0);
    const pil = S.filter(s => s.oferta === 'Curso Piloso');
    document.getElementById('fs-kpis').innerHTML = C.kpis([
      { lbl: 'Sesiones realizadas', val: fmt(S.length), sub: DESDE_PLANTILLA ? 'según la plantilla de control' : 'reconstruidas desde la asistencia', icon: 'calendar' },
      { lbl: 'Sesiones del Curso Piloso', val: fmt(pil.length), sub: `${fmtPct(pct(pil.length, S.length))} de las sesiones`, icon: 'layers', accent: 3 },
      { lbl: 'Solicitadas por docentes', val: fmt(S.filter(s => s.origen === 'Solicitada por docente').length), sub: 'capacitaciones a la medida de una asignatura', icon: 'users', accent: 4 },
      { lbl: 'Asistentes registrados', val: fmt(asis), sub: `en ${fmt(conReg.length)} sesiones con formulario de asistencia`, icon: 'check' },
      { lbl: 'Asistentes por sesión', val: fmt(conReg.length ? asis / conReg.length : 0, 1), sub: `mediana ${fmt(M.stats(conReg.map(s => s.asistentes)).median || 0)} · solo sesiones con registro`, icon: 'trend', accent: 2 },
    ]);
    const niv = sortEntries(countBy(S, 'actividad'));
    C.bar('sNivel', niv.map(x => x[0]), [{ label: 'Sesiones', data: niv.map(x => x[1]) }], { horizontal: true, labels: true, trunc: 38, pick: lab => C.setFilter('fs', 'actividad', lab) });
    const caps = sortEntries(countBy(S, 'capacitador'));
    C.bar('sCap', caps.map(x => x[0]), [{ label: 'Sesiones', data: caps.map(x => x[1]), color: C.SERIES[0] }], { horizontal: true, labels: true, trunc: 28, pick: lab => C.setFilter('fs', 'capacitador', lab),
      afterLabel: ctx => { const ss = S.filter(s => s.capacitador === caps[ctx.dataIndex][0]); return `${fmt(hrs(ss), 1)} horas · ${fmt(ss.reduce((t, s) => t + s.asistentes, 0))} asistentes registrados`; } });
    const mod = sortEntries(countBy(S, 'modalidad'));
    const MC = { Virtual: C.SERIES[1], Presencial: C.SERIES[0], 'Híbrida': C.SERIES[2] };
    C.doughnut('sMod', mod.map(x => x[0]), mod.map(x => x[1]), mod.map(x => MC[x[0]] || '#B5ADAF'), { legendPos: 'bottom', pick: lab => C.setFilter('fs', 'modalidad', lab) });
    const ofs = uniq(sesiones.map(s => s.oferta));
    const OC = { 'Curso Piloso': C.SERIES[0], 'Capacitaciones y talleres': C.SERIES[1] };
    const ms = MES_NUMS.filter(m => sesiones.some(s => s.mes === m));
    C.bar('sMes', ms.map(m => MES_CORTO[m]), ofs.map(o => ({ label: o, color: OC[o], data: ms.map(m => S.filter(s => s.mes === m && s.oferta === o).length) })), { stacked: true, pick: (lab, i) => C.setFilter('fs', 'mes', ms[i]) });
    const ori = sortEntries(countBy(S, 'origen'));
    const ORC = { 'Curso Piloso (COYE)': C.SERIES[0], 'Solicitada por docente': C.SERIES[1], 'Estudiantes de intercambio': C.SERIES[2] };
    C.bar('sOri', ori.map(x => x[0]), [{ label: 'Sesiones', data: ori.map(x => x[1]), colors: ori.map(x => ORC[x[0]] || '#B5ADAF') }], { horizontal: true, labels: true, trunc: 24, pick: lab => C.setFilter('fs', 'origen', lab) });
    const nivA = sortEntries(countBy(conReg, 'actividad')).map(([n]) => { const ss = conReg.filter(s => s.actividad === n); return [n, ss.reduce((t, s) => t + s.asistentes, 0) / ss.length, ss.length]; }).sort((a, b) => b[1] - a[1]);
    C.bar('sAsis', nivA.map(x => x[0]), [{ label: 'Asistentes por sesión', data: nivA.map(x => +x[1].toFixed(1)), color: C.SERIES[1] }], { horizontal: true, labels: true, labelFormat: v => fmt(v, 1), trunc: 36, afterLabel: ctx => `${nivA[ctx.dataIndex][2]} sesiones con registro` });
    const cols = DESDE_PLANTILLA ? [
      { k: 'n', lbl: 'N.º', n: true }, { k: 'fecha', lbl: 'Fecha', html: r => `<span style="white-space:nowrap">${r.fecha}</span>` }, { k: 'hora', lbl: 'Hora' },
      { k: 'actividad', lbl: 'Nivel / actividad' },
      { k: 'modalidad', lbl: 'Modalidad', html: r => `<span class="pill ${r.modalidad === 'Virtual' ? 'info' : r.modalidad === 'Híbrida' ? 'warn' : 'neu'}">${esc(r.modalidad)}</span>` },
      { k: 'capacitador', lbl: 'Capacitador(a)' }, { k: 'solicitante', lbl: 'Solicitante' }, { k: 'asignatura', lbl: 'Asignatura' },
      { k: 'facultad', lbl: 'Facultad', fmt: v => esc(String(v || '—').replace('Facultad de ', '')) },
      { k: 'origen', lbl: 'Tipo', html: r => `<span class="pill ${r.origen === 'Solicitada por docente' ? 'info' : r.origen.startsWith('Curso') ? 'neu' : 'pos'}">${esc(r.origen)}</span>` },
      { k: 'medio', lbl: 'Medio de solicitud' }, { k: 'horas', lbl: 'Horas', n: true, fmt: v => fmt(v, 1) },
      { k: 'asistentes', lbl: 'Asistentes', n: true, html: r => r.asistentes ? fmt(r.asistentes) : '<span class="pill neu">Sin registro</span>' },
    ] : [
      { k: 'fecha', lbl: 'Fecha' }, { k: 'oferta', lbl: 'Oferta' }, { k: 'actividad', lbl: 'Nivel / actividad' }, { k: 'modalidad', lbl: 'Modalidad' },
      { k: 'capacitador', lbl: 'Capacitador(a)' }, { k: 'solicitante', lbl: 'Profesor solicitante' }, { k: 'programa', lbl: 'Programa / grupos' }, { k: 'origen', lbl: 'Origen' }, { k: 'asistentes', lbl: 'Asistentes', n: true },
    ];
    C.table('sTable', cols, S, { sortK: DESDE_PLANTILLA ? 'n' : 'fecha', sortDir: 1 });
  }

  function drawPiloso() {
    const P = pilosoControl, n = P.length;
    const asistio = P.filter(r => r.fA || r.fD).length, A = P.filter(r => r.fA).length, D = P.filter(r => r.fD).length, AD = P.filter(r => r.fA && r.fD).length;
    const cert = P.filter(r => r.cert).length, bd = P.filter(r => r.bd).length, pr = P.filter(r => r.prestamo).length;
    const off = RAW.piloso_control.total_oficial;
    const uuForm = uniqueUsers(asistencia.filter(a => a.fu === 'Curso Piloso'));
    document.getElementById('pc-kpis').innerHTML = C.kpis([
      { lbl: 'Estudiantes inscritos', val: fmt(n), sub: `${uniq(P.map(r => r.prof)).length} profesores · ${uniq(P.map(r => r.grupo)).length} grupos COYE`, icon: 'users' },
      { lbl: 'Asistieron a las dos capacitaciones', val: fmt(AD), sub: `${fmtPct(pct(AD, n))} de los inscritos`, icon: 'calendar', accent: 2 },
      { lbl: 'Certificados', val: fmt(cert), sub: `${fmtPct(pct(cert, n))} de avance${off && off.cert === cert ? ' · coincide con el resumen oficial' : ''}`, icon: 'cert', accent: 3 },
      { lbl: 'Consultaron bases de datos', val: fmtPct(pct(bd, n)), sub: `${fmt(bd)} estudiantes · ${fmt(off ? off.usoBD : 0)} sesiones + búsquedas + descargas`, icon: 'layers', accent: 4 },
      { lbl: 'Usaron préstamo de material', val: fmtPct(pct(pr, n)), sub: `${fmt(pr)} estudiantes · ${fmt(off ? off.totPrest : 0)} préstamos`, icon: 'book' },
      { lbl: 'Usuarios únicos (formulario)', val: fmt(uuForm), sub: 'personas distintas en el formulario de asistencia Piloso', icon: 'clip', accent: 2 },
    ]);
    C.funnel('pcFunBox', [
      { lbl: 'Inscritos en grupos COYE', v: n },
      { lbl: 'Asistieron al menos a una capacitación', v: asistio, color: '#B4445C' },
      { lbl: 'Asistieron a Nivel A+B', v: A, color: '#B4445C' },
      { lbl: 'Asistieron a Nivel DHI', v: D, color: '#B4445C' },
      { lbl: 'Asistieron a ambos niveles', v: AD, color: '#CF6F83' },
      { lbl: 'Certificados', v: cert, color: '#1b64be' },
    ]);
    C.setRead('pcFun', `Cada estudiante del Piloso asiste a <b>dos capacitaciones</b> (Nivel A+B y Nivel DHI). En la pestaña de Asistencia cada nivel cuenta como una asistencia, pero el estudiante se cuenta <b>una sola vez</b> como usuario. ${fmt(n - asistio)} inscritos no tienen fecha de asistencia en el cuadro de control.`);
    const profs = uniq(P.map(r => r.prof)).map(p => { const rr = P.filter(r => r.prof === p); return [p, pct(rr.filter(r => r.cert).length, rr.length), rr.length]; }).sort((a, b) => b[1] - a[1]);
    C.bar('pcProf', profs.map(x => x[0]), [{ label: '% certificados', data: profs.map(x => +x[1].toFixed(1)), colors: profs.map(x => x[1] < 60 ? '#d9572b' : C.SERIES[0]) }],
      { horizontal: true, max: 100, pctAxis: true, labels: true, labelFormat: v => fmt(v, 0) + ' %', trunc: 32, afterLabel: ctx => `${profs[ctx.dataIndex][2]} estudiantes` });
    C.setRead('pcProf', 'Naranja: grupos por debajo del 60 % de certificación, prioritarios para seguimiento con el profesor.');
    const cm = [9, 10, 11, 12];
    C.bar('pcMes', cm.map(m => MESES[m]), [{ label: 'Certificados', data: cm.map(m => P.filter(r => r.mesCert === m).length), color: C.SERIES[1] }], { labels: true });
    const modA = countBy(P.filter(r => r.fA), r => r.mA || 'Sin dato'), modD = countBy(P.filter(r => r.fD), r => r.mD || 'Sin dato');
    const mods = uniq([...modA.keys(), ...modD.keys()]).filter(m => (modA.get(m) || 0) + (modD.get(m) || 0) > 2);
    const MC = { Virtual: C.SERIES[1], Presencial: C.SERIES[0], 'Híbrida': C.SERIES[2] };
    C.bar('pcMod', ['Nivel A+B', 'Nivel DHI'], mods.map((m, i) => ({ label: m, color: MC[m] || '#B5ADAF', data: [modA.get(m) || 0, modD.get(m) || 0] })), { stacked: true });
    const facs = uniq(P.map(r => r.fac).filter(Boolean));
    const fs = facs.map(fa => { const rr = P.filter(r => r.fac === fa); return [fa.replace('Facultad de ', ''), pct(rr.filter(r => r.cert).length, rr.length), rr.length]; }).sort((a, b) => b[1] - a[1]);
    C.bar('pcFac', fs.map(x => x[0]), [{ label: '% certificados', data: fs.map(x => +x[1].toFixed(1)) }], { horizontal: true, max: 100, pctAxis: true, labels: true, labelFormat: v => fmt(v, 0) + ' %', trunc: 20, afterLabel: ctx => `${fs[ctx.dataIndex][2]} inscritos` });
    C.table('pcTable', [
      { k: 'prof', lbl: 'Profesor(a)' }, { k: 'total', lbl: 'Estudiantes', n: true }, { k: 'cert', lbl: 'Con certificado', n: true },
      { k: 'av', lbl: '% avance', n: true, html: r => `<b>${fmtPct(r.av)}</b>` }, { k: 'bd', lbl: 'Consultaron BD', n: true }, { k: 'pbd', lbl: '% BD', n: true, fmt: v => fmtPct(v) },
      { k: 'usoBD', lbl: 'Uso BD', n: true, fmt: fmt }, { k: 'prest', lbl: 'Con préstamo', n: true }, { k: 'totPrest', lbl: 'Préstamos', n: true },
    ], RAW.piloso_control.resumen_profesor.map(r => ({ ...r, av: pct(r.cert, r.total), pbd: pct(r.bd, r.total) })), { sortK: 'av' });
  }

  function drawHerr() {
    const ses = asistencia.filter(a => /Euromonitor|LegisComex/.test(a.ac) && a.fu.startsWith('Capacit'));
    const HC = M.kpiSemestre().hCert;
    document.getElementById('he2-kpis').innerHTML = C.kpis([
      { lbl: 'Asistencias a sesiones Euromonitor', val: fmt(ses.filter(a => /Euromonitor/.test(a.ac)).length), sub: 'capacitaciones presenciales o virtuales en clase', icon: 'clip', accent: 3 },
      { lbl: 'Asistencias a sesiones LegisComex', val: fmt(ses.filter(a => /LegisComex/.test(a.ac)).length), sub: 'capacitaciones presenciales o virtuales en clase', icon: 'clip', accent: 2 },
      { lbl: 'Matriculados en el curso virtual', val: fmt(HC ? HC.ini : entrada.length), sub: `«Cuéntanos sobre ti» · ${fmtPct(pct(entrada.filter(e => e.experiencia !== 'Intermedio/Avanzado').length, entrada.length))} con experiencia nula o básica`, icon: 'users' },
      ...(HC ? [{ lbl: 'Doble certificación', val: fmt(HC.ambos), sub: `${fmtPct(HC.pctAmbos)} de los matriculados · ${fmt(HC.any)} con al menos un certificado`, icon: 'cert', accent: 4 }]
        : [{ lbl: 'Certificados', val: '<span style="font-size:17px">Sin datos</span>', sub: 'faltan los reportes de las plataformas', icon: 'alert', accent: 4 }]),
    ]) + `<div class="note nodata">El detalle del curso (embudo, coincidencia de certificados, certificación según el perfil de entrada y satisfacción por módulo) está en <a href="#encuestas" data-goto="encuestas">Encuestas de satisfacción</a>. Allí también está la convocatoria: invitaciones, correos de bienvenida y matrícula.</div>`;
  }


  (window.VIEWS = window.VIEWS || []).push({ id: 'oferta', title: 'Oferta y gestión', order: 6, render });
})();
