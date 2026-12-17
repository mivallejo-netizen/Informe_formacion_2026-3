/* Pestaña 2 · Asistencia a capacitaciones (estructura del dashboard de asistencia 2026-1) */
(function () {
  'use strict';
  const { asistencia, MES_NUMS, MES_CORTO, MESES, fmt, fmtPct, pct, countBy, sortEntries, uniq, uniqueUsers, esc } = M;
  const OFERTAS = ['Curso Piloso', 'Capacitaciones, Talleres y Cursos Virtuales', 'CRAI en Movimiento', 'Curso Herramientas para estudios de mercados y exportaciones'];

  // ---- filtros compartidos con la pestaña de Programas
  const sortEs = a => a.slice().sort((x, y) => String(x).localeCompare(String(y), 'es'));
  const ATT_DEFS = [
    { id: 'mes', lbl: 'Mes', all: 'Todos los meses', options: MES_NUMS.filter(m => asistencia.some(a => a.me === m)).map(m => [String(m), MESES[m]]) },
    { id: 'fu', lbl: 'Oferta de capacitación', all: 'Todas las ofertas', options: OFERTAS.map(o => [o, C.OFERTA_CORTA[o]]) },
    { id: 'tu', lbl: 'Tipo de usuario', all: 'Todos los usuarios', options: sortEs(uniq(asistencia.map(a => a.tu))) },
    { id: 'pr', lbl: 'Programa académico', all: 'Todos los programas', options: sortEs(uniq(asistencia.map(a => a.pr))) },
    { id: 'as', lbl: 'Asignatura / Facultad', all: 'Todas', options: sortEs(uniq(asistencia.map(a => a.as))) },
    { id: 'mo', lbl: 'Modalidad', all: 'Todas las modalidades', options: sortEs(uniq(asistencia.map(a => a.mo))) },
    { id: 'q', lbl: 'Buscar actividad, programa o capacitador', type: 'search', ph: 'Ej.: Euromonitor, Cine, Rosero…' },
  ];
  const ATT_LABELS = { mes: 'Mes', fu: 'Oferta', tu: 'Tipo de usuario', pr: 'Programa', as: 'Asignatura/Facultad', mo: 'Modalidad', q: 'Búsqueda' };
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function filterAtt(f) {
    const q = norm(f.q);
    return asistencia.filter(a =>
      (!f.mes || a.me === Number(f.mes)) && (!f.fu || a.fu === f.fu) && (!f.tu || a.tu === f.tu) &&
      (!f.pr || a.pr === f.pr) && (!f.as || a.as === f.as) && (!f.mo || a.mo === f.mo) &&
      (!q || norm(`${a.ac} ${a.pr} ${a.ca} ${a.so} ${a.as}`).includes(q)));
  }
  window.ATT = { ATT_DEFS, ATT_LABELS, filterAtt, OFERTAS };

  function render(el) {
    el.innerHTML = `
      <div class="panel-head"><h2>Asistencia a capacitaciones</h2>
        <p>Asistencias registradas en las cuatro ofertas de formación del CRAI: Capacitaciones, talleres y cursos virtuales; Curso Piloso; CRAI en Movimiento; y Curso Herramientas para estudios de mercados y exportaciones (curso virtual: cuenta como participación haber iniciado el curso con la encuesta de entrada). Una <b>asistencia</b> es un registro de participación en una actividad; un <b>usuario único</b> es una persona contada una sola vez por su documento, aunque haya asistido a varias actividades (por ejemplo, a los dos niveles del Curso Piloso).</p></div>
      ${C.filterBar('fa', ATT_DEFS)}
      ${C.hint('Haga clic en una barra, sector o punto de los gráficos para filtrar por ese valor. Un segundo clic quita el filtro.')}
      <div class="scope" id="fa-scope"></div>
      <div id="fa-kpis"></div>

      <div class="section-title">Tendencia y volumen</div>
      <div class="grid g2">
        ${C.card('aTend', 'Tendencia mensual de asistencias', 'Asistencias por mes y su acumulado en el semestre.')}
        ${C.card('aStack', 'Evolución mensual por oferta', 'Composición de cada mes según la oferta de capacitación (barras apiladas).')}
      </div>

      <div class="section-title">Participación por oferta y segmento</div>
      <div class="grid g3">
        ${C.card('aDonut', 'Participación por oferta', 'Distribución porcentual de las asistencias entre las cuatro ofertas.', { size: 'sm' })}
        ${C.card('aMod', 'Distribución por modalidad', 'Modalidad del programa del asistente; en CRAI en Movimiento, canal de la asesoría.', { size: 'sm' })}
        ${C.card('aMas', 'Modalidad de asistencia a la sesión', 'Cómo asistió la persona a la capacitación (presencial o virtual). No aplica a CRAI en Movimiento.', { size: 'sm' })}
      </div>
      <div class="grid g2">
        ${C.card('aTU', 'Asistencias por tipo de usuario', 'Estudiantes de primer semestre, otros semestres, posgrado, profesores, administrativos, egresados e invitados.')}
        ${C.card('aUU', 'Asistencias frente a usuarios únicos por oferta', 'La diferencia entre ambas barras muestra la recurrencia: personas que asistieron a más de una actividad.')}
      </div>

      <div class="section-title">Ranking de actividades</div>
      <div class="grid">
        ${C.card('aTop', 'Las 10 actividades con mayor asistencia', 'Actividades y niveles de capacitación con mayor convocatoria.', { size: 'tall' })}
      </div>

      <div class="section-title">Comparativos y estructura</div>
      <div class="grid g2">
        ${C.card('aHeat', 'Mapa de calor: asistencia por mes y oferta', 'Más oscuro = mayor volumen. Pase el cursor sobre cada celda para ver el valor.', { html: '<div id="aHeatBox"></div>' })}
        ${C.card('aTree1', 'Treemap: participación por actividad', 'Vino = Curso Piloso; azul = Capacitaciones y talleres. El área es proporcional al número de asistencias.', { html: '<div class="treemap" id="aTree1Box"></div>' })}
      </div>
      <div class="grid g2">
        ${C.card('aTree2', 'Treemap: tipo de información o servicio (CRAI en Movimiento)', 'Asesorías de CRAI en Movimiento según el tipo de información o servicio recibido.', { html: '<div class="treemap" id="aTree2Box"></div>' })}
        ${C.card('aRadar', 'Comparativo entre ofertas: estacionalidad', 'Porcentaje de las asistencias de cada oferta que ocurrió en cada mes. Permite comparar ofertas de tamaño distinto.')}
      </div>
      <div class="grid g3">
        ${C.card('aTF', 'Asistencias por tipo de formación', 'Capacitación especializada, Curso Piloso y asesoría CRAI en Movimiento.', { size: 'sm' })}
        ${C.card('aRec', 'Recurrencia entre ofertas', 'Usuarios únicos según en cuántas ofertas distintas participaron en el semestre.', { size: 'sm' })}
        ${C.card('aCap', 'Asistencias por capacitador u orientador', 'Volumen atendido por cada integrante del equipo.', { size: 'sm' })}
      </div>

      <div class="section-title">Relación oficial del CRAI por tipo de usuario y canal</div>
      <div class="note nodata">Cifras agregadas del consolidado oficial del CRAI. <b>No cambian con los filtros</b> y cuentan registros sin depurar, así que no coinciden exactamente con los gráficos de esta pestaña. La conciliación está en <a href="#metodologia" data-goto="metodologia">Metodología y datos</a>.</div>
      <div class="grid g2">
        ${C.card('aOfTU', 'Formación de usuarios por tipo de usuario y mes', 'Relación oficial: asistencias reportadas por tipo de usuario (incluye estudiantes de intercambio).', { html: '<div id="aOfTUBox"></div>' })}
        ${C.card('aOfMov', 'CRAI en Movimiento por canal de atención y mes', 'Relación oficial: usuarios atendidos en asesorías personalizadas.', { html: '<div id="aOfMovBox"></div>' })}
      </div>

      <div class="section-title">Hallazgos principales de la selección</div>
      <ol class="findings" id="aInsights"></ol>`;

    const read = C.bindFilters('fa', ATT_DEFS, f => draw(f));
    draw(read());
    const OF = window.RELACION_OFICIAL;
    if (OF) {
      const hm = (box, t) => C.heatmap(box, t.filas.filter(f => f[2] > 0).map(f => f[0]), OF.meses, (r, m) => t.filas.find(f => f[0] === r)[1][OF.meses.indexOf(m)], { colLabel: m => MES_CORTO[m], total: true, rowTrunc: 32 });
      hm('aOfTUBox', OF.formacion); hm('aOfMovBox', OF.movimiento);
    }
    (window.ON_RESIZE = window.ON_RESIZE || []).push(() => draw(read()));
  }

  function draw(f) {
    const d = filterAtt(f);
    document.getElementById('fa-scope').innerHTML = C.scopeText(f, ATT_LABELS) + ` · <b>${fmt(d.length)}</b> asistencias.`;
    const porMes = countBy(d, 'me');
    const meses = MES_NUMS.filter(m => porMes.get(m));
    const porAct = countBy(d, 'ac');
    const actTop = sortEntries(porAct)[0];
    const mesPico = meses.length ? meses.reduce((a, b) => (porMes.get(a) >= porMes.get(b) ? a : b)) : null;
    const mesBajo = meses.length ? meses.reduce((a, b) => (porMes.get(a) <= porMes.get(b) ? a : b)) : null;
    const uu = uniqueUsers(d);

    document.getElementById('fa-kpis').innerHTML = C.kpis([
      { lbl: 'Total de asistencias', val: fmt(d.length), sub: 'registros válidos en la selección', icon: 'clip' },
      { lbl: 'Usuarios únicos', val: fmt(uu), sub: `${fmt(d.length / Math.max(uu, 1), 2)} asistencias por persona`, icon: 'users', accent: 2, title: 'Personas distintas identificadas por documento válido' },
      { lbl: 'Actividades distintas', val: fmt(porAct.size), sub: 'niveles, cursos y tipos de asesoría', icon: 'layers', accent: 3 },
      { lbl: 'Promedio mensual', val: fmt(meses.length ? d.length / meses.length : 0), sub: `asistencias por mes activo (${meses.length} meses)`, icon: 'calendar', accent: 4 },
      { lbl: 'Mes pico', val: mesPico ? MESES[mesPico] : '—', sub: mesPico ? `${fmt(porMes.get(mesPico))} asistencias` : '', icon: 'trend' },
      { lbl: 'Mes más bajo', val: mesBajo ? MESES[mesBajo] : '—', sub: mesBajo ? `${fmt(porMes.get(mesBajo))} asistencias` : '', icon: 'calendar', accent: 2 },
      { lbl: 'Actividad líder', val: `<span style="font-size:16px;line-height:1.25;display:block">${esc(actTop ? actTop[0] : '—')}</span>`, sub: actTop ? `${fmt(actTop[1])} asistencias` : '', icon: 'star', accent: 3 },
    ]);

    // Tendencia + acumulado
    const mesNum = n => MES_NUMS.find(m => MESES[m] === n);
    const ofDe = n => ATT.OFERTAS.find(o => C.OFERTA_CORTA[o] === n);
    const pick = (id, fn) => (lab => C.setFilter('fa', id, fn ? fn(lab) : lab));
    let acc = 0;
    C.line('aTend', meses.map(m => MESES[m]), [
      { label: 'Asistencias', data: meses.map(m => porMes.get(m)), color: C.SERIES[0] },
      { label: 'Acumulado', data: meses.map(m => (acc += porMes.get(m))), color: '#B5ADAF', dash: [5, 4] },
    ], { pick: pick('mes', mesNum) });
    // Apilado por oferta
    const ofs = ATT.OFERTAS.filter(o => d.some(a => a.fu === o));
    C.bar('aStack', meses.map(m => MESES[m]), ofs.map(o => ({ label: C.OFERTA_CORTA[o], color: C.OFERTA_COLOR[o], data: meses.map(m => d.filter(a => a.me === m && a.fu === o).length) })), { stacked: true, pick: pick('mes', mesNum) });
    // Donut oferta
    C.doughnut('aDonut', ofs.map(o => C.OFERTA_CORTA[o]), ofs.map(o => d.filter(a => a.fu === o).length), ofs.map(o => C.OFERTA_COLOR[o]), { legendPos: 'bottom', pick: pick('fu', ofDe) });
    // Modalidad
    const mod = sortEntries(countBy(d, 'mo'));
    C.bar('aMod', mod.map(x => x[0]), [{ label: 'Asistencias', data: mod.map(x => x[1]) }], { horizontal: true, labels: true, catFont: 11, trunc: 20, pick: pick('mo') });
    const mas = sortEntries(countBy(d.filter(a => a.fu !== 'CRAI en Movimiento'), 'ma'));
    C.bar('aMas', mas.map(x => x[0]), [{ label: 'Asistencias', data: mas.map(x => x[1]), color: C.SERIES[1] }], { labels: true });
    // Tipo de usuario
    const tu = sortEntries(countBy(d, 'tu'));
    C.bar('aTU', tu.map(x => x[0]), [{ label: 'Asistencias', data: tu.map(x => x[1]) }], { horizontal: true, labels: true, trunc: 36, pick: pick('tu') });
    // Asistencias vs usuarios únicos
    C.bar('aUU', ofs.map(o => C.OFERTA_CORTA[o]), [
      { label: 'Asistencias', data: ofs.map(o => d.filter(a => a.fu === o).length), color: C.SERIES[0] },
      { label: 'Usuarios únicos', data: ofs.map(o => uniqueUsers(d.filter(a => a.fu === o))), color: C.SERIES[1] },
    ], { labels: true, pick: pick('fu', ofDe) });
    // Rankings
    const acts = sortEntries(porAct);
    const top = acts.slice(0, 10);
    C.bar('aTop', top.map(x => x[0]), [{ label: 'Asistencias', data: top.map(x => x[1]) }], { horizontal: true, labels: true, trunc: 40, pick: pick('q') });
    // Heatmap
    C.heatmap('aHeatBox', ofs.map(o => C.OFERTA_CORTA[o]), MES_NUMS, (r, m) => d.filter(a => C.OFERTA_CORTA[a.fu] === r && a.me === m).length, { colLabel: m => MES_CORTO[m], total: true });
    // Treemaps
    const fuDe = {}; d.forEach(a => { fuDe[a.ac] = a.fu; });
    C.treemap('aTree1Box', sortEntries(countBy(d.filter(a => a.fu !== 'CRAI en Movimiento'), 'ac')), { max: 12, color: n => C.OFERTA_COLOR[fuDe[n]] });
    C.treemap('aTree2Box', sortEntries(countBy(d.filter(a => a.fu === 'CRAI en Movimiento'), 'ac')), { max: 14 });
    // Radar estacionalidad (% de cada oferta por mes)
    C.radar('aRadar', MES_NUMS.map(m => MESES[m]), ofs.map(o => { const tot = d.filter(a => a.fu === o).length || 1; return { label: C.OFERTA_CORTA[o], color: C.OFERTA_COLOR[o], data: MES_NUMS.map(m => +(100 * d.filter(a => a.fu === o && a.me === m).length / tot).toFixed(1)) }; }),
      { max: 60, step: 15, fmt: v => fmt(v, 1) + ' % de sus asistencias' });
    // Tipo de formación
    const tf = sortEntries(countBy(d, 'tf'));
    const tfColor = { 'Curso Piloso': C.SERIES[0], 'Capacitación Especializada': C.SERIES[1], 'Asesoría CRAI en Movimiento': C.SERIES[2] };
    C.bar('aTF', tf.map(x => x[0]), [{ label: 'Asistencias', data: tf.map(x => x[1]), colors: tf.map(x => tfColor[x[0]]) }], { horizontal: true, labels: true, legend: false, trunc: 22 });
    // Recurrencia
    const per = new Map(); d.forEach(a => { if (a.u > 0) { if (!per.has(a.u)) per.set(a.u, new Set()); per.get(a.u).add(a.fu); } });
    const rec = [1, 2, 3].map(k => [...per.values()].filter(s => s.size === k).length);
    C.bar('aRec', ['1 oferta', '2 ofertas', '3 ofertas'], [{ label: 'Usuarios únicos', data: rec, color: C.SERIES[1] }], { labels: true });
    // Capacitador
    const cap = sortEntries(countBy(d, 'ca')).slice(0, 10);
    C.bar('aCap', cap.map(x => x[0]), [{ label: 'Asistencias', data: cap.map(x => x[1]) }], { horizontal: true, labels: true, catFont: 10.5, trunc: 22, pick: pick('q') });

    // Hallazgos automáticos
    const ins = [];
    if (d.length) {
      const topOf = sortEntries(countBy(d, 'fu'))[0];
      ins.push(`<b>${C.OFERTA_CORTA[topOf[0]]}</b> concentra el ${fmtPct(pct(topOf[1], d.length))} de las asistencias de la selección (${fmt(topOf[1])}).`);
      if (mesPico) {
        const ago_sep = (porMes.get(8) || 0) + (porMes.get(9) || 0);
        ins.push(`El mes de mayor actividad fue <b>${MESES[mesPico].toLowerCase()}</b> (${fmt(porMes.get(mesPico))} asistencias). Agosto y septiembre suman el ${fmtPct(pct(ago_sep, d.length))} del total, en coincidencia con el arranque del Curso Piloso.`);
      }
      ins.push(`Se identificaron <b>${fmt(uu)} usuarios únicos</b> para ${fmt(d.length)} asistencias: en promedio cada persona registró ${fmt(d.length / Math.max(uu, 1), 2)} asistencias. ${rec[1] + rec[2] ? `${fmt(rec[1] + rec[2])} personas participaron en más de una oferta.` : ''}`);
      if (actTop) ins.push(`La actividad con mayor convocatoria fue <b>${esc(actTop[0])}</b> (${fmt(actTop[1])} asistencias, ${fmtPct(pct(actTop[1], d.length))}).`);
      const tuTop = tu[0];
      if (tuTop) ins.push(`<b>${esc(tuTop[0])}</b> es el segmento con más asistencias (${fmtPct(pct(tuTop[1], d.length))}). Profesores, administrativos, egresados e invitados suman ${fmt(d.filter(a => ['Profesores', 'Administrativos', 'Egresados', 'Invitados/PIB'].includes(a.tu)).length)} asistencias.`);
      const virt = d.filter(a => a.ma === 'Virtual').length, conMa = d.filter(a => ['Virtual', 'Presencial'].includes(a.ma)).length;
      if (conMa) ins.push(`En las sesiones con modalidad registrada, el <b>${fmtPct(pct(virt, conMa))}</b> de las asistencias fue virtual.`);
    }
    document.getElementById('aInsights').innerHTML = ins.length ? ins.map((t, i) => `<li><span class="num">${i + 1}</span><span class="t">${t}</span></li>`).join('') : '<li><span class="num">–</span><span class="t">Sin registros para esta selección.</span></li>';
  }

  (window.VIEWS = window.VIEWS || []).push({ id: 'asistencia', title: 'Asistencia', order: 2, render });
})();
