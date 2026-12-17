/* Pestaña 1 · Resumen ejecutivo */
(function () {
  'use strict';
  const { asistencia, formacion, MES_NUMS, MESES, fmt, fmtPct, pct, esc, survey } = M;

  function render(el) {
    const K = M.kpiSemestre();
    const N = window.NARRATIVA(K);
    window.__K = K; window.__N = N;
    const R = K.R;
    el.innerHTML = `
      <div class="panel-head"><h2>Resumen ejecutivo</h2>
        <p>Síntesis del semestre julio–diciembre 2026: cobertura, participación, calidad e impacto de la formación de usuarios del CRAI. Los indicadores principales corresponden solo a este periodo; la comparación con enero–junio aparece al final, en una sección secundaria.</p></div>
      <div class="hero"><p>${N.hero}</p></div>
      ${C.kpis([
        { lbl: 'Total de asistencias', val: fmt(K.asist), sub: `Piloso ${fmt(K.pil)} · Capacitaciones ${fmt(K.cap)} · CRAI en Mov. ${fmt(K.mov)} · Curso Herramientas ${fmt(K.her)}`, icon: 'clip' },
        { lbl: 'Usuarios únicos', val: fmt(K.uu), sub: 'personas distintas por documento válido', icon: 'users', accent: 2 },
        { lbl: 'Actividades de formación', val: fmt(K.actividades), sub: `${fmt(K.sesiones)} sesiones realizadas · ${fmt(K.horas, 1)} horas de formación`, icon: 'layers', accent: 3 },
        { lbl: 'Encuestas respondidas', val: fmt(K.encForm + K.encPil + K.encHerr), sub: `Formación ${fmt(K.encForm)} · Piloso ${fmt(K.encPil)} · Herramientas ${fmt(K.encHerr)}`, icon: 'chat', accent: 4 },
        { lbl: 'Satisfacción global', val: fmtPct(K.sat), sub: 'Excelente + Bueno · encuesta de Formación', icon: 'check' },
        { lbl: 'Valoración «Excelente»', val: fmtPct(K.exc), sub: 'sobre el total de valoraciones', icon: 'star', accent: 2 },
        { lbl: 'Impacto positivo', val: fmtPct(K.impacto), sub: 'aprendió, le resultó útil o aprendió y se divirtió', icon: 'trend', accent: 3 },
        { lbl: 'Índice global de satisfacción', val: fmt(K.idx, 1) + '<small> /100</small>', sub: 'escala 1–4 llevada a 0–100', icon: 'target', accent: 4 },
        { lbl: 'Certificación Curso Piloso', val: fmtPct(K.pilCertPct), sub: `${fmt(K.pilCert)} de ${fmt(K.pilInsc)} inscritos`, icon: 'cert' },
        { lbl: 'Recomendaría el Piloso', val: fmtPct(K.pilRec), sub: '4 o 5 en escala 1–5', icon: 'thumb', accent: 2 },
      ])}

      ${K.OFI ? `
      <div class="section-title">Relación oficial del CRAI · julio–diciembre 2026</div>
      ${C.kpis([
        { lbl: 'Formación de usuarios (reportado)', val: fmt(K.OFI.OF.formacion.total), sub: 'asistencias por tipo de usuario; incluye CRAI en Movimiento e intercambio', icon: 'clip' },
        { lbl: 'Solicitudes de formación', val: fmt(K.OFI.OF.solicitudes.total), sub: 'sesiones realizadas, según la plantilla de control', icon: 'calendar', accent: 2 },
        { lbl: 'CRAI en Movimiento', val: fmt(K.OFI.OF.movimiento.total), sub: 'usuarios atendidos por canal (asesorías personalizadas)', icon: 'chat', accent: 3 },
        { lbl: 'Estudiantes de intercambio', val: fmt((K.OFI.OF.formacion.filas.find(f => /intercambio/i.test(f[0])) || [0, 0, 0])[2]), sub: 'julio · no figuran en las bases de asistencia recibidas', icon: 'users', accent: 4 },
      ])}
      <div class="grid">
        ${C.card('rOfi', 'Formación de usuarios por mes según la relación oficial', 'Asistencias reportadas por el CRAI en cada mes del semestre.', { size: 'sm' })}
      </div>` : ''}

      <div class="section-title">Participación y calidad</div>
      <div class="grid g2">
        ${C.card('rOferta', 'Participación por oferta de formación', 'Asistencias y usuarios únicos por oferta. En el Piloso cada estudiante asiste a dos niveles, por eso hay casi el doble de asistencias que de personas.')}
        ${C.card('rMes', 'Comportamiento mensual del semestre', 'Asistencias por mes y oferta.')}
      </div>
      <div class="grid g2">
        ${C.card('rSat', 'Calidad por dimensión', '% de valoraciones «Excelente» por dimensión en la encuesta de Formación de Usuarios.')}
        <div class="card"><h3>Indicadores por instrumento de evaluación</h3><div class="desc">Cada instrumento tiene su escala. El índice 0–100 permite leerlos en una misma métrica de referencia, pero no se promedian entre sí.</div><div class="tbl-scroll" id="rInst"></div></div>
      </div>

      <div class="section-title">Principales resultados y hallazgos</div>
      <ol class="findings">${N.resultados.map(([t, d], i) => `<li><span class="num">${i + 1}</span><span class="t"><b>${t}.</b> ${d}</span></li>`).join('')}</ol>
      <p class="scope" style="margin-top:10px">Análisis completo en <a href="#hallazgos" data-goto="hallazgos">Hallazgos y plan de acción</a>.</p>

      <div class="section-title secondary">Sección secundaria · Comparativo semestral (referencia enero–junio 2026)</div>
      <div class="note">Los valores de enero–junio se recalcularon con la misma fórmula a partir de los datos publicados en los dashboards de referencia de 2026-1. Se resaltan las variaciones de 10 % o más (o de 10 puntos o más en los porcentajes). <b>Advertencia:</b> en 2026-2 se eliminaron registros duplicados del Piloso (mismo estudiante y nivel); el informe de 2026-1 no documenta ese criterio, así que parte de la diferencia en el Piloso puede deberse a la depuración. Enero–junio no publicó documentos, así que no hay un conteo comparable de usuarios únicos.</div>
      <div class="grid g2">
        ${C.card('rComp', 'Asistencias por oferta: enero–junio frente a julio–diciembre', 'Comparación de volumen por oferta de formación.')}
        <div class="card"><h3>Tabla comparativa de indicadores</h3><div class="tbl-scroll" id="rCompTbl"></div></div>
      </div>`;

    const ofs = window.ATT ? window.ATT.OFERTAS : ['Curso Piloso', 'Capacitaciones, Talleres y Cursos Virtuales', 'CRAI en Movimiento', 'Curso Herramientas para estudios de mercados y exportaciones'];
    C.bar('rOferta', ofs.map(o => C.OFERTA_CORTA[o]), [
      { label: 'Asistencias', data: ofs.map(o => asistencia.filter(a => a.fu === o).length), color: C.SERIES[0] },
      { label: 'Usuarios únicos', data: ofs.map(o => M.uniqueUsers(asistencia.filter(a => a.fu === o))), color: C.SERIES[1] },
    ], { labels: true });
    const ms = MES_NUMS.filter(m => asistencia.some(a => a.me === m));
    C.bar('rMes', ms.map(m => MESES[m]), ofs.map(o => ({ label: C.OFERTA_CORTA[o], color: C.OFERTA_COLOR[o], data: ms.map(m => asistencia.filter(a => a.me === m && a.fu === o).length) })), { stacked: true });
    const S = survey(formacion);
    const items = S.porItem.slice().sort((a, b) => b.exc - a.exc);
    C.bar('rSat', items.map(i => i.n + (i.comparable ? '' : ' *')), [{ label: '% Excelente', data: items.map(i => +i.exc.toFixed(1)) }], { horizontal: true, max: 100, pctAxis: true, labels: true, labelFormat: v => fmt(v, 1) + ' %' });
    C.setRead('rSat', `Todas las dimensiones superan el 97 % de satisfacción (Excelente + Bueno). La diferencia está en la excelencia: de <b>${fmtPct(items[0].exc)}</b> en ${esc(items[0].n.toLowerCase())} a <b>${fmtPct(items[items.length - 1].exc)}</b> en ${esc(items[items.length - 1].n.toLowerCase())}. * Dimensión nueva en 2026-2.`);
    C.table('rInst', [
      { k: 'i', lbl: 'Instrumento' }, { k: 'n', lbl: 'Respuestas', n: true, fmt: fmt },
      { k: 'idx', lbl: 'Índice 0–100', n: true, html: r => `<b>${fmt(r.idx, 1)}</b>` }, { k: 'top', lbl: 'Indicador principal', n: false },
    ], [
      { i: 'Formación de Usuarios (6 dimensiones)', n: K.encForm, idx: K.idx, top: `${fmtPct(K.sat)} satisfacción · ${fmtPct(K.exc)} excelente` },
      { i: 'Evaluación Curso Piloso (9 preguntas)', n: K.encPil, idx: K.pilIdx, top: `${fmtPct(K.pilMet)} satisfecho con la metodología` },
      { i: 'Herramientas · LegisComex', n: K.H.LegisComex.n, idx: K.H.LegisComex.idx, top: `${fmtPct(K.H.LegisComex.sat)} Excelente + Bueno` },
      { i: 'Herramientas · Euromonitor', n: K.H.Euromonitor.n, idx: K.H.Euromonitor.idx, top: `${fmtPct(K.H.Euromonitor.sat)} Excelente + Bueno` },
    ]);

    if (K.OFI) {
      const PM = K.OFI.porMes;
      C.bar('rOfi', PM.map(x => x.mes), [{ label: 'Formación de usuarios (relación oficial)', data: PM.map(x => x.oficial), color: C.SERIES[0] }], { labels: true });

    }
    if (R) {
      C.bar('rComp', ofs.map(o => C.OFERTA_CORTA[o]), [
        { label: 'Enero–junio 2026', data: [R.pil, R.cap, R.mov], color: '#B5ADAF' },
        { label: 'Julio–diciembre 2026', data: [K.pil, K.cap, K.mov], color: C.SERIES[0] },
      ], { labels: true });
      const rows = [
        ['Total de asistencias (3 ofertas comparables)', R.asist, K.asistComp, 'n'], ['Asistencias Curso Piloso', R.pil, K.pil, 'n'], ['Asistencias Capacitaciones y talleres', R.cap, K.cap, 'n'],
        ['Asistencias CRAI en Movimiento', R.mov, K.mov, 'n'], ['Actividades distintas', R.act, K.actividades, 'n'], ['Respuestas encuesta de Formación', R.enc, K.encForm, 'n'],
        ['Satisfacción global', R.sat, K.sat, 'p'], ['Valoración «Excelente»', R.exc, K.exc, 'p'], ['Impacto positivo', R.imp, K.impacto, 'p'],
        ...M.ITEMS_GLOBAL.map(it => { const r = R.porItem[it.k]; const v = S.porItem.find(x => x.k === it.k); return [`% Excelente · ${it.n}`, pct(r.Excelente, r.n), v.exc, 'p']; }),
      ].map(([lbl, a, b, t]) => {
        const delta = t === 'p' ? b - a : pct(b - a, a);
        const big = Math.abs(delta) >= 10;
        return { lbl, a, b, t, delta, big };
      });
      C.table('rCompTbl', [
        { k: 'lbl', lbl: 'Indicador' },
        { k: 'a', lbl: '2026-1', n: true, fmt: (v, r) => r.t === 'p' ? fmtPct(v) : fmt(v) },
        { k: 'b', lbl: '2026-2', n: true, fmt: (v, r) => `<b>${r.t === 'p' ? fmtPct(v) : fmt(v)}</b>` },
        { k: 'delta', lbl: 'Variación', n: true, html: r => { const dz = Math.abs(r.delta) < 0.05 ? 0 : r.delta; const txt = `${dz > 0 ? '▲ +' : dz < 0 ? '▼ ' : '= '}${fmt(Math.abs(dz) < 0.05 ? 0 : dz, 1)}${r.t === 'p' ? ' pts' : ' %'}`; return r.big ? `<span class="diff-hl">${txt}</span>` : `<span class="${r.delta >= 0 ? 'flag-up' : 'flag-down'}" style="font-weight:600">${txt}</span>`; } },
      ], rows);
    }
  }

  (window.VIEWS = window.VIEWS || []).push({ id: 'resumen', title: 'Resumen ejecutivo', order: 1, render });
})();
