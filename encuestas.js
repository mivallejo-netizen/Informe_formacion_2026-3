/* Pestaña 4 · Encuestas de satisfacción (estructura del dashboard de satisfacción 2026-1 + Piloso + Herramientas) */
(function () {
  'use strict';
  const { formacion, pilosoEnc, herramientas, entrada, MES_NUMS, MESES, CATS, fmt, fmtPct, pct, countBy, sortEntries, uniq, esc, survey, pilosoSurvey, herrSurvey, stats } = M;
  const sortEs = a => a.slice().sort((x, y) => String(x).localeCompare(String(y), 'es'));
  const DEFS = [
    { id: 'fac', lbl: 'Facultad', all: 'Todas las facultades', options: sortEs(uniq(formacion.map(r => r.fac).filter(Boolean))) },
    { id: 'curso', lbl: 'Capacitación', all: 'Todas las capacitaciones', options: sortEntries(countBy(formacion, 'curso')).map(x => x[0]) },
    { id: 'cap', lbl: 'Capacitador(a)', all: 'Todos', options: sortEntries(countBy(formacion, 'cap')).map(x => x[0]) },
    { id: 'tu', lbl: 'Tipo de usuario', all: 'Todos', options: sortEs(uniq(formacion.map(r => r.tu))) },
    { id: 'mes', lbl: 'Mes de respuesta', all: 'Todos los meses', options: MES_NUMS.filter(m => formacion.some(r => r.mes === m)).map(m => [String(m), MESES[m]]) },
  ];
  const LABELS = { fac: 'Facultad', curso: 'Capacitación', cap: 'Capacitador', tu: 'Tipo de usuario', mes: 'Mes' };
  const filt = f => formacion.filter(r => (!f.fac || r.fac === f.fac) && (!f.curso || r.curso === f.curso) && (!f.cap || r.cap === f.cap) && (!f.tu || r.tu === f.tu) && (!f.mes || r.mes === Number(f.mes)));

  function render(el) {
    el.innerHTML = `
      <div class="panel-head"><h2>Encuestas de satisfacción</h2>
        <p>Tres instrumentos, cada uno con su propia escala. Por eso se presentan por separado y no se suman: <b>(1)</b> Encuesta del Curso de Formación de Usuarios, instrumento institucional comparable con enero–junio; <b>(2)</b> Encuesta de evaluación del Curso Piloso; <b>(3)</b> Encuestas de los módulos LegisComex y Euromonitor del curso Herramientas para estudios de mercados y exportaciones, con su encuesta de entrada.</p></div>

      <div class="section-title">1 · Encuesta del Curso de Formación de Usuarios</div>
      ${C.filterBar('fe', DEFS)}
      ${C.hint('Haga clic en una barra, sector o punto de los gráficos para filtrar por ese valor. Un segundo clic quita el filtro.')}
      <div class="scope" id="fe-scope"></div>
      <div id="fe-kpis"></div>
      <div class="grid g2">
        ${C.card('eStack', 'Distribución de respuestas por indicador', 'Porcentaje de respuestas en cada categoría de la escala, por dimensión de calidad.')}
        ${C.card('eSat', 'Satisfacción por indicador', '% Excelente + Bueno (satisfacción) y % Excelente de cada dimensión. Eje completo de 0 a 100 %.')}
      </div>
      <div class="grid g3">
        ${C.card('eRadar', 'Perfil de satisfacción por dimensión', 'Índice 0–100 de cada dimensión. El eje parte de 50 para que se vean las diferencias.', { size: 'sm' })}
        ${C.card('eRes', 'Resultado declarado al terminar la capacitación', '«Al terminar la capacitación, usted considera que…»', { size: 'sm' })}
        ${C.card('eCap', 'Excelencia por capacitador(a)', '% de valoraciones «Excelente» (6 dimensiones). Solo capacitadores con 20 o más respuestas.', { size: 'sm' })}
      </div>
      <div class="grid g2">
        ${C.card('eCur', 'Excelencia por línea de capacitación', '% de valoraciones «Excelente» por curso. Las barras grises tienen menos de 10 respuestas: interprételas con cautela.')}
        ${C.card('eProg', 'Satisfacción por programa académico', 'Programas con 10 o más respuestas en la selección, ordenados por número de respuestas.', { size: 'tall' })}
      </div>
      <div class="grid">
        ${C.card('ePerc', 'Percepción de aprendizaje y autonomía', 'Proporción de respuestas favorables, neutras y desfavorables en las preguntas de resultado formativo.')}
      </div>
      <div class="grid">
        <div class="card"><h3>Detalle de indicadores con conteos, porcentajes y estadísticos</h3>
          <div class="desc">Escala: Excelente = 4, Bueno = 3, Regular = 2, Deficiente = 1. Índice 0–100 = (promedio − 1) ÷ 3 × 100. IC 95 % de Wilson para el % de satisfacción. * Casos prácticos no existía en 2026-1 y no entra en la satisfacción global.</div>
          <div class="tbl-scroll" id="eTable"></div></div>
      </div>

      <div class="section-title">2 · Encuesta de evaluación del Curso Piloso</div>
      <div class="note">Encuesta anónima, sin documento, de estudiantes de primer semestre. Sus escalas son de 3, 4 y 5 puntos, así que se resumen con el <b>índice 0–100</b> y con el <b>% en las dos mejores opciones</b> (top-2). No se combina con la encuesta de formación.</div>
      <div id="pe-kpis"></div>
      <div class="grid g2">
        ${C.card('pIdx', 'Índice 0–100 y top-2 por pregunta', 'Índice = (promedio − 1) ÷ (máximo − 1) × 100. Top-2 = % en las dos mejores opciones.', { size: 'tall' })}
        ${C.card('pSino', 'Resultados de autonomía informacional', '% de estudiantes que responde «Sí».', { size: 'sm' })}
      </div>
      <div class="grid g2">
        ${C.card('pRec', 'Recursos utilizados durante el curso', 'Estudiantes que marcaron cada recurso (selección múltiple).', { size: 'tall' })}
        ${C.card('pNps', '¿Recomendaría el Curso Piloso a un nuevo estudiante?', 'Distribución de la escala de 1 a 5.', { size: 'tall' })}
      </div>

      <div class="section-title">3 · Herramientas para estudios de mercados y exportaciones</div>
      <div class="note">Fuentes: encuestas de satisfacción de cada módulo, encuesta de entrada «Cuéntanos sobre ti» (primera actividad del curso; quien la responde se cuenta como persona que <b>inició</b> el curso) y reportes de certificados de LegisComex y Euromonitor del Campus Virtual, cruzados por documento. <b>Convocatoria:</b> dato informado por el CRAI (invitaciones masivas a la Comunidad UAO y correos de bienvenida individuales). <b>Matrícula:</b> personas que respondieron la encuesta inicial «Cuéntanos sobre ti», primer momento del curso; se excluyen 3 respuestas de febrero que corresponden a pruebas del equipo.</div>
      <div id="he-kpis"></div>
      <div class="grid g2">
        ${C.card('hIdx', 'LegisComex frente a Euromonitor: índice por pregunta', 'Índice 0–100 de cada pregunta. Material, contenidos y pertinencia usan la escala de 4 puntos; adaptación al entorno usa una escala de acuerdo de 5 puntos.')}
        ${C.card('hRes', 'Resultado percibido al terminar el módulo', '«Al terminar la capacitación, usted considera que…»')}
      </div>
      <div class="grid g3" id="hCertBlock">
        ${C.card('hFun', 'Embudo del curso', 'Desde la convocatoria hasta la doble certificación. Cada porcentaje se calcula sobre la etapa anterior.', { html: '<div id="hFunBox"></div>' })}
        ${C.card('hCoin', 'Coincidencia de certificados', 'Personas únicas por plataforma, cruzadas por documento.', { size: 'sm' })}
        ${C.card('hMes', 'Certificados emitidos por mes', 'Fecha de emisión registrada en cada reporte.', { size: 'sm' })}
      </div>
      <div class="grid g2" id="hCertBlock2">
        ${C.card('hExpCert', 'Certificación según experiencia previa', '% de los matriculados que obtuvo al menos un certificado y ambos, según su experiencia en comercio exterior.')}
        ${C.card('hMotCert', 'Certificación según motivo para tomar el curso', '% de los matriculados que obtuvo ambos certificados, por motivo declarado.')}
      </div>
      <div class="grid g3">
        ${C.card('hExp', 'Perfil de entrada: experiencia previa', 'Encuesta «Cuéntanos sobre ti».', { size: 'sm' })}
        ${C.card('hMot', 'Perfil de entrada: motivo para tomar el curso', 'Motivo principal declarado.', { size: 'sm' })}
        ${C.card('hVin', 'Perfil de entrada: vínculo con la Universidad', 'Tipo de participante inscrito.', { size: 'sm' })}
      </div>
      <div class="card" style="margin-top:16px"><h3>Estadísticos por pregunta y plataforma</h3><div class="tbl-scroll" id="hTable"></div></div>`;

    const read = C.bindFilters('fe', DEFS, f => drawFormacion(f));
    drawFormacion(read());
    drawPiloso();
    drawHerr();
  }

  function drawFormacion(f) {
    const rows = filt(f), s = survey(rows);
    document.getElementById('fe-scope').innerHTML = C.scopeText(f, LABELS) + ` · <b>${fmt(rows.length)}</b> respuestas.`;
    document.getElementById('fe-kpis').innerHTML = C.kpis([
      { lbl: 'Respuestas', val: fmt(s.n), sub: `${fmt(s.valoraciones)} valoraciones (6 dimensiones)`, icon: 'chat' },
      { lbl: 'Satisfacción global', val: fmtPct(s.sat), sub: `Excelente + Bueno · IC 95 %: ${fmt(s.satCI[0], 1)}–${fmt(s.satCI[1], 1)}`, icon: 'check', accent: 2 },
      { lbl: 'Valoración «Excelente»', val: fmtPct(s.exc), sub: 'sobre el total de valoraciones', icon: 'star', accent: 3 },
      { lbl: 'Valoración «Bueno»', val: fmtPct(s.bueno), sub: 'sobre el total de valoraciones', icon: 'star', accent: 4 },
      { lbl: 'Impacto positivo', val: fmtPct(s.impacto), sub: 'aprendió, le fue útil o aprendió y se divirtió', icon: 'trend' },
      { lbl: 'Índice global 0–100', val: fmt(s.idx, 1), sub: 'promedio de la escala 1–4 llevado a 0–100', icon: 'target', accent: 2 },
      { lbl: 'Vinculadas con asistencia', val: fmtPct(pct(s.vinculadas, s.n)), sub: `${fmt(s.vinculadas)} respuestas coinciden con un registro de asistencia (documento + actividad)`, icon: 'link', accent: 3 },
    ]);
    if (!rows.length) return;
    const items = s.porItem;
    const lab = items.map(i => i.n + (i.comparable ? '' : ' *'));
    C.bar('eStack', lab, CATS.map(c => ({ label: c, color: C.CAT_COLOR[c], data: items.map(i => +(100 * i.counts[c] / Math.max(1, i.N)).toFixed(1)) })), { stacked: true, horizontal: true, max: 100, pctAxis: true });
    C.bar('eSat', lab, [
      { label: '% Satisfacción', data: items.map(i => +i.sat.toFixed(1)), color: C.CAT_COLOR.Excelente },
      { label: '% Excelente', data: items.map(i => +i.exc.toFixed(1)), color: C.SERIES[0] },
    ], { horizontal: true, max: 100, pctAxis: true, labels: true, labelFormat: v => fmt(v, 1) });
    C.radar('eRadar', lab, [{ label: 'Índice 0–100', data: items.map(i => +i.idx.toFixed(1)), color: C.SERIES[0] }], { min: 50, max: 100 });
    const resCats = ['Aprendió algo nuevo', 'Le resultó útil', 'Aprendió y se divirtió', 'Nada interesante', 'No le gustó'];
    const resN = resCats.map(c => rows.filter(r => r.resultado === c).length);
    C.bar('eRes', resCats, [{ label: 'Respuestas', data: resN, colors: ['#1b64be', '#1b64be', '#1b64be', '#d9572b', '#d9572b'] }], { horizontal: true, labels: true, labelFormat: v => `${fmt(v)} · ${fmt(100 * v / rows.length, 1)} %` });
    const exc6 = rr => { let e = 0, t = 0; rr.forEach(r => M.ITEMS_GLOBAL.forEach(it => { if (r[it.k]) { t++; if (r[it.k] === 'Excelente') e++; } })); return [pct(e, t), rr.length]; };
    const caps = uniq(rows.map(r => r.cap)).map(c => [c, ...exc6(rows.filter(r => r.cap === c))]).filter(x => x[2] >= 20).sort((a, b) => b[1] - a[1]);
    C.bar('eCap', caps.map(x => x[0]), [{ label: '% Excelente', data: caps.map(x => +x[1].toFixed(1)), color: C.SERIES[0] }], { horizontal: true, max: 100, pctAxis: true, labels: true, labelFormat: v => fmt(v, 1) + ' %', afterLabel: ctx => `n = ${caps[ctx.dataIndex][2]} respuestas`, trunc: 26, pick: lab => C.setFilter('fe', 'cap', lab) });
    // por curso (ignora el filtro de curso para comparar todas las líneas)
    const rowsNoCur = filt({ ...f, curso: '' });
    const curs = uniq(rowsNoCur.map(r => r.curso)).map(c => [c, ...exc6(rowsNoCur.filter(r => r.curso === c))]).sort((a, b) => b[1] - a[1]);
    C.bar('eCur', curs.map(x => x[0]), [{ label: '% Excelente', data: curs.map(x => +x[1].toFixed(1)), colors: curs.map(x => x[2] < 10 ? '#B5ADAF' : C.SERIES[0]) }],
      { max: 100, pctAxis: true, labels: true, labelFormat: v => fmt(v, 0) + ' %', afterLabel: ctx => `n = ${curs[ctx.dataIndex][2]} respuestas`, trunc: 18, pick: lab => C.setFilter('fe', 'curso', lab) });
    // por programa
    const progs = sortEntries(countBy(rows.filter(r => r.prog), 'prog')).filter(x => x[1] >= 10).slice(0, 16);
    const ps = progs.map(([p]) => survey(rows.filter(r => r.prog === p)));
    C.bar('eProg', progs.map(x => `${x[0]} (n=${x[1]})`), [
      { label: '% Satisfacción', data: ps.map(s2 => +s2.sat.toFixed(1)), color: C.CAT_COLOR.Excelente },
      { label: '% Excelente', data: ps.map(s2 => +s2.exc.toFixed(1)), color: C.SERIES[0] },
    ], { horizontal: true, max: 100, pctAxis: true, trunc: 36, catFont: 10.5 });
    // percepción
    const P = [
      ['independencia', 'Independencia para buscar fuentes', v => v === 'Si' ? 1 : v === 'No' ? -1 : 0],
      ['motiva', 'Motiva a investigar más allá de clase', v => v === 'Si' ? 1 : v === 'No' ? -1 : 0],
      ['conocimiento', 'Conocimiento de recursos digitales', v => v === 'Alto' ? 1 : v === 'Bajo' ? -1 : 0],
      ['confianza', 'Confianza para seleccionar fuentes', v => /^(Totalmente de acuerdo|De acuerdo)$/.test(v) ? 1 : /desacuerdo$/.test(v) && !/^Ni/.test(v) ? -1 : 0],
      ['uso', 'Puede usar lo aprendido en sus trabajos', v => /^(Totalmente de acuerdo|De acuerdo)$/.test(v) ? 1 : /desacuerdo$/.test(v) && !/^Ni/.test(v) ? -1 : 0],
    ];
    const share = (k, fn, t) => +(100 * rows.filter(r => r[k] && fn(r[k]) === t).length / Math.max(1, rows.filter(r => r[k]).length)).toFixed(1);
    C.bar('ePerc', P.map(p => p[1]), [
      { label: 'Favorable', color: '#1b64be', data: P.map(p => share(p[0], p[2], 1)) },
      { label: 'Neutral / medio', color: '#B5ADAF', data: P.map(p => share(p[0], p[2], 0)) },
      { label: 'Desfavorable', color: '#d9572b', data: P.map(p => share(p[0], p[2], -1)) },
    ], { stacked: true, horizontal: true, max: 100, pctAxis: true, trunc: 38 });
    C.setRead('ePerc', 'Conocimiento «Alto» es la única opción favorable de su escala (Alto / Medio / Bajo), por eso esa pregunta tiene una proporción neutral mayor.');
    // tabla detalle
    const fmtC = (c, n) => `${fmt(c)} <span style="color:#6B6466">(${fmt(100 * c / Math.max(1, n), 1)} %)</span>`;
    C.table('eTable', [
      { k: 'n', lbl: 'Indicador', html: r => esc(r.n) + (r.comparable ? '' : ' *') },
      { k: 'N', lbl: 'n', n: true, fmt: fmt },
      { k: 'E', lbl: 'Excelente', n: true, html: r => fmtC(r.counts.Excelente, r.N) }, { k: 'B', lbl: 'Bueno', n: true, html: r => fmtC(r.counts.Bueno, r.N) },
      { k: 'R', lbl: 'Regular', n: true, html: r => fmtC(r.counts.Regular, r.N) }, { k: 'D', lbl: 'Deficiente', n: true, html: r => fmtC(r.counts.Deficiente, r.N) },
      { k: 'sat', lbl: '% Satisf.', n: true, html: r => `<b>${fmtPct(r.sat)}</b>` }, { k: 'ci', lbl: 'IC 95 %', n: true },
      { k: 'mean', lbl: 'Promedio', n: true, fmt: v => fmt(v, 2) }, { k: 'median', lbl: 'Mediana', n: true, fmt: v => fmt(v, 1) }, { k: 'mode', lbl: 'Moda', n: true, fmt: v => fmt(v) },
      { k: 'sd', lbl: 'Desv. est.', n: true, fmt: v => fmt(v, 2) }, { k: 'idx', lbl: 'Índice 0–100', n: true, fmt: v => fmt(v, 1) },
    ], items.map(i => { const ci = M.wilson(i.counts.Excelente + i.counts.Bueno, i.N); return { ...i, mean: i.st.mean, median: i.st.median, mode: i.st.mode, sd: i.st.sd, ci: `${fmt(ci[0], 1)}–${fmt(ci[1], 1)}` }; }));
  }

  function drawPiloso() {
    const s = pilosoSurvey(pilosoEnc);
    const it = k => s.items.find(i => i.k === k);
    const sn = k => s.sino.find(i => i.k === k);
    document.getElementById('pe-kpis').innerHTML = C.kpis([
      { lbl: 'Respuestas', val: fmt(s.n), sub: 'estudiantes de primer semestre', icon: 'chat' },
      { lbl: 'Índice global 0–100', val: fmt(s.idx, 1), sub: 'promedio de los índices de las 9 preguntas', icon: 'target', accent: 2 },
      { lbl: 'Satisfacción con la metodología', val: fmtPct(it('metodologia').top2), sub: 'muy satisfecho o satisfecho', icon: 'check', accent: 3 },
      { lbl: 'Pertinencia para su formación', val: fmtPct(it('pertinencia').top2), sub: 'muy o algo pertinente', icon: 'star', accent: 4 },
      { lbl: 'Recomendaría el curso', val: fmtPct(it('recomienda').top2), sub: `4 o 5 en escala 1–5 · promedio ${fmt(it('recomienda').st.mean, 2)}`, icon: 'thumb' },
      { lbl: 'Detecta noticias falsas', val: fmtPct(sn('noticias').si), sub: 'se siente más capaz de verificar información', icon: 'shield', accent: 2 },
    ]);
    const items = s.items.slice().sort((a, b) => b.idx - a.idx);
    C.bar('pIdx', items.map(i => i.n), [
      { label: 'Índice 0–100', data: items.map(i => +i.idx.toFixed(1)), color: C.SERIES[0] },
      { label: '% top-2', data: items.map(i => +i.top2.toFixed(1)), color: C.CAT_COLOR.Bueno },
    ], { horizontal: true, max: 100, trunc: 40, catFont: 11, tooltip: ctx => `${ctx.dataset.label}: ${fmt(ctx.raw, 1)}${ctx.datasetIndex ? ' %' : ''}`, afterLabel: ctx => { const i = items[ctx.dataIndex]; return `Promedio ${fmt(i.st.mean, 2)} de ${i.max} · mediana ${fmt(i.st.median)} · moda ${fmt(i.st.mode)} · DE ${fmt(i.st.sd, 2)} · n = ${i.N}`; } });
    C.bar('pSino', s.sino.map(i => i.n), [{ label: '% Sí', data: s.sino.map(i => +i.si.toFixed(1)), color: C.SERIES[1] }], { horizontal: true, max: 100, pctAxis: true, labels: true, labelFormat: v => fmt(v, 1) + ' %', trunc: 34 });
    const rec = sortEntries(countBy(pilosoEnc.flatMap(r => r.recursos || []), x => x)).slice(0, 13);
    C.bar('pRec', rec.map(x => x[0]), [{ label: 'Estudiantes', data: rec.map(x => x[1]) }], { horizontal: true, labels: true, labelFormat: v => `${fmt(v)} · ${fmt(100 * v / pilosoEnc.length, 0)} %`, trunc: 34 });
    const r = it('recomienda');
    C.bar('pNps', ['1', '2', '3', '4', '5'], [{ label: 'Estudiantes', data: [1, 2, 3, 4, 5].map(v => pilosoEnc.filter(x => x.recomienda === v).length), colors: ['#d9572b', '#f18a59', '#B5ADAF', '#84b9f3', '#1b64be'] }], { labels: true, labelFormat: v => `${fmt(v)} (${fmt(100 * v / pilosoEnc.length, 0)} %)` });
    C.setRead('pNps', `El <b>${fmt(r.top2, 1)} %</b> recomendaría el curso (4 o 5). El ${fmt(100 * pilosoEnc.filter(x => x.recomienda <= 2).length / pilosoEnc.length, 1)} % no lo recomendaría (1 o 2).`);
  }

  function drawHerr() {
    const plats = ['LegisComex', 'Euromonitor'];
    const S = Object.fromEntries(plats.map(p => [p, herrSurvey(herramientas[p])]));
    const HC = M.kpiSemestre().hCert, HR = M.herrCert;
    const PC = { LegisComex: C.SERIES[1], Euromonitor: C.SERIES[2] };
    document.getElementById('he-kpis').innerHTML = C.kpis([
      { lbl: 'Encuestas LegisComex', val: fmt(S.LegisComex.n), sub: 'una por persona (documento)', icon: 'chat', accent: 2 },
      { lbl: 'Encuestas Euromonitor', val: fmt(S.Euromonitor.n), sub: 'una por persona (documento)', icon: 'chat', accent: 3 },
      { lbl: 'Índice LegisComex', val: fmt(S.LegisComex.idx, 1) + '<small> /100</small>', sub: `Excelente ${fmtPct(S.LegisComex.exc)} · Exc. + Bueno ${fmtPct(S.LegisComex.sat)}`, icon: 'target', accent: 2 },
      { lbl: 'Índice Euromonitor', val: fmt(S.Euromonitor.idx, 1) + '<small> /100</small>', sub: `Excelente ${fmtPct(S.Euromonitor.exc)} · Exc. + Bueno ${fmtPct(S.Euromonitor.sat)}`, icon: 'target', accent: 3 },
      ...(HC ? [
        ...(M.HERR_CONV ? [{ lbl: 'Convocatoria', val: fmt(M.HERR_CONV.alcance), sub: `usuarios de la Comunidad UAO · ${fmt(M.HERR_CONV.invitaciones)} invitaciones`, icon: 'mail', accent: 4 },
          { lbl: 'Correos de bienvenida', val: fmt(M.HERR_CONV.bienvenida), sub: 'enviados a usuarios individuales', icon: 'mail', accent: 2 }] : []),
        { lbl: 'Matriculados', val: fmt(HC.ini), sub: `respondieron la encuesta inicial «Cuéntanos sobre ti»${M.HERR_CONV ? ` · ${fmtPct(pct(HC.ini, M.HERR_CONV.bienvenida))} de las bienvenidas` : ''}`, icon: 'users', accent: 4 },
        { lbl: 'Certificados LegisComex', val: fmt(HC.L), sub: `${fmtPct(pct(HC.L, HC.ini))} de los matriculados`, icon: 'cert', accent: 2 },
        { lbl: 'Certificados Euromonitor', val: fmt(HC.E), sub: `${fmtPct(pct(HC.E, HC.ini))} de los matriculados`, icon: 'cert', accent: 3 },
        { lbl: 'Doble certificación', val: fmt(HC.ambos), sub: `${fmtPct(HC.pctAmbos)} de los matriculados · finalizaron el curso`, icon: 'check' },
        { lbl: 'Con al menos un certificado', val: fmt(HC.any), sub: `${fmtPct(HC.pctAny)} de los matriculados · LegisComex, Euromonitor o ambos`, icon: 'cert', accent: 4 },
      ] : [{ lbl: 'Encuestas de entrada', val: fmt(entrada.length), sub: '«Cuéntanos sobre ti»', icon: 'users', accent: 4 }]),
    ]);
    if (HC) {
      const ini = HR.filter(r => r.inicio);
      const CV = M.HERR_CONV;
      C.funnel('hFunBox', [
        ...(CV ? [{ lbl: 'Convocatoria', sub: `${fmt(CV.invitaciones)} invitaciones a la Comunidad UAO`, v: CV.alcance, unit: 'usuarios', color: '#8A1428' },
          { lbl: 'Correos de bienvenida', sub: 'usuarios individuales', v: CV.bienvenida, unit: 'usuarios', color: '#AC0B32' }] : []),
        { lbl: 'Matrícula', sub: 'encuesta inicial «Cuéntanos sobre ti»', v: HC.ini, color: '#FF051E' },
        { lbl: 'Al menos un certificado', sub: 'LegisComex, Euromonitor o ambos', v: HC.any, color: '#FF836C' },
        { lbl: 'Doble certificación', sub: 'finalizaron el curso', v: HC.ambos, color: '#009AE6' },
      ], { prev: true, sqrt: true, minW: 30 });
      C.setRead('hFun', `${CV ? `De ${fmt(CV.alcance)} usuarios convocados, ${fmt(CV.bienvenida)} recibieron correo de bienvenida (${fmtPct(pct(CV.bienvenida, CV.alcance))}) y ${fmt(HC.ini)} se matricularon al responder la encuesta inicial (${fmtPct(pct(HC.ini, CV.bienvenida))} de las bienvenidas; ${fmtPct(pct(HC.ini, CV.alcance))} de la convocatoria). ` : ''}${fmt(HC.soloIni)} matriculados (${fmtPct(pct(HC.soloIni, HC.ini))}) no obtuvieron ningún certificado; la ausencia de certificado no prueba que la persona no haya avanzado en los módulos. El porcentaje de cada barra se calcula sobre la etapa anterior, y el ancho usa raíz cuadrada para que las etapas pequeñas sigan visibles.`);
      C.bar('hCoin', ['Solo LegisComex', 'Ambas', 'Solo Euromonitor'], [{ label: 'Personas', data: [HC.L - HC.ambos, HC.ambos, HC.E - HC.ambos], colors: [C.SERIES[1], '#1b64be', C.SERIES[2]] }], { labels: true });
      const cm = [8, 9, 10, 11, 12];
      C.bar('hMes', cm.map(m => M.MES_CORTO[m]), [
        { label: 'LegisComex', data: cm.map(m => HR.filter(r => r.mL === m).length), color: C.SERIES[1] },
        { label: 'Euromonitor', data: cm.map(m => HR.filter(r => r.mE === m).length), color: C.SERIES[2] },
      ]);
      const ord = ['Nulo', 'Básico', 'Intermedio/Avanzado'].filter(x => ini.some(r => r.exp === x));
      C.bar('hExpCert', ord.map(x => `${x} (n=${ini.filter(r => r.exp === x).length})`), [
        { label: 'Al menos un certificado', data: ord.map(x => { const rr = ini.filter(r => r.exp === x); return +pct(rr.filter(r => r.L || r.E).length, rr.length).toFixed(1); }), color: '#B4445C' },
        { label: 'Doble certificación', data: ord.map(x => { const rr = ini.filter(r => r.exp === x); return +pct(rr.filter(r => r.L && r.E).length, rr.length).toFixed(1); }), color: '#1b64be' },
      ], { max: 100, pctAxis: true, labels: true, labelFormat: v => fmt(v, 0) + ' %' });
      C.setRead('hExpCert', 'Con grupos pequeños (menos de 10 personas) el porcentaje es poco estable: léalo como indicio, no como diferencia concluyente.');
      const mots = sortEntries(countBy(ini, 'mot')).filter(x => x[1] >= 3).map(x => x[0]);
      C.bar('hMotCert', mots.map(x => `${x} (n=${ini.filter(r => r.mot === x).length})`), [
        { label: 'Doble certificación', data: mots.map(x => { const rr = ini.filter(r => r.mot === x); return +pct(rr.filter(r => r.L && r.E).length, rr.length).toFixed(1); }), color: '#1b64be' },
      ], { horizontal: true, max: 100, pctAxis: true, labels: true, labelFormat: v => fmt(v, 0) + ' %', trunc: 34, catFont: 10.5 });
    } else { ['hCertBlock', 'hCertBlock2'].forEach(id => document.getElementById(id).remove()); }
    const qs = S.LegisComex.q.map(q => q.n);
    C.bar('hIdx', qs, plats.map(p => ({ label: p, color: PC[p], data: S[p].q.map(q => +q.idx.toFixed(1)) })), { max: 100, labels: true, labelFormat: v => fmt(v, 1), trunc: 22,
      afterLabel: ctx => { const q = S[plats[ctx.datasetIndex]].q[ctx.dataIndex]; return `% mejor opción ${fmt(q.exc, 1)} % · % dos mejores ${fmt(q.sat, 1)} % · n = ${q.N}`; } });
    const res = ['Aprendió algo nuevo', 'Le resultó útil', 'Aprendió y se divirtió'];
    C.bar('hRes', res, plats.map(p => ({ label: p, color: PC[p], data: res.map(x => +(100 * herramientas[p].filter(r => r.resultado === x).length / herramientas[p].length).toFixed(1)) })), { pctAxis: true, max: 100, labels: true, labelFormat: v => fmt(v, 0) + ' %' });
    const exp = sortEntries(countBy(entrada, 'experiencia'));
    C.bar('hExp', exp.map(x => x[0]), [{ label: 'Personas', data: exp.map(x => x[1]), color: C.SERIES[1] }], { labels: true, labelFormat: v => `${fmt(v)} (${fmt(100 * v / entrada.length, 0)} %)` });
    const mot = sortEntries(countBy(entrada, 'motivo'));
    C.bar('hMot', mot.map(x => x[0]), [{ label: 'Personas', data: mot.map(x => x[1]), color: C.SERIES[2] }], { horizontal: true, labels: true, trunc: 22, catFont: 10.5 });
    const vin = sortEntries(countBy(entrada, 'vinculo'));
    C.bar('hVin', vin.map(x => x[0]), [{ label: 'Personas', data: vin.map(x => x[1]), color: C.SERIES[0] }], { horizontal: true, labels: true, trunc: 20 });
    const rows = plats.flatMap(p => S[p].q.map(q => ({ plat: p, q: q.n, n: q.N, mean: q.st.mean, median: q.st.median, mode: q.st.mode, sd: q.st.sd, exc: q.exc, sat: q.sat, idx: q.idx, max: q.max })));
    C.table('hTable', [
      { k: 'plat', lbl: 'Plataforma' }, { k: 'q', lbl: 'Pregunta' }, { k: 'max', lbl: 'Escala', n: true, fmt: v => `1–${v}` }, { k: 'n', lbl: 'n', n: true },
      { k: 'mean', lbl: 'Promedio', n: true, fmt: v => fmt(v, 2) }, { k: 'median', lbl: 'Mediana', n: true, fmt: v => fmt(v, 1) }, { k: 'mode', lbl: 'Moda', n: true },
      { k: 'sd', lbl: 'Desv. est.', n: true, fmt: v => fmt(v, 2) }, { k: 'exc', lbl: '% máxima', n: true, fmt: v => fmtPct(v) }, { k: 'sat', lbl: '% dos mejores', n: true, fmt: v => fmtPct(v) },
      { k: 'idx', lbl: 'Índice 0–100', n: true, html: r => `<b>${fmt(r.idx, 1)}</b>` },
    ], rows);
  }

  (window.VIEWS = window.VIEWS || []).push({ id: 'encuestas', title: 'Encuestas de satisfacción', order: 4, render });
})();
