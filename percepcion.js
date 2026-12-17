/* Pestaña 5 · Percepción por programa académico */
(function () {
  'use strict';
  const { formacion, pilosoEnc, comentarios, fmt, fmtPct, pct, countBy, sortEntries, uniq, esc, survey, pilosoSurvey, wilson } = M;
  const sortEs = a => a.slice().sort((x, y) => String(x).localeCompare(String(y), 'es'));
  const DEFS = [
    { id: 'fac', lbl: 'Facultad', all: 'Todas las facultades', options: sortEs(uniq(formacion.map(r => r.fac).filter(x => x && x.startsWith('Facultad')))) },
    { id: 'linea', lbl: 'Línea de formación', all: 'Todas', options: [['piloso', 'Curso Piloso (A+B y DHI)'], ['otras', 'Otras capacitaciones']] },
    { id: 'min', lbl: 'Mínimo de respuestas', all: '10 o más', options: [['5', '5 o más'], ['20', '20 o más'], ['40', '40 o más']] },
  ];
  const LABELS = { fac: 'Facultad', linea: 'Línea', min: 'Mínimo' };

  function render(el) {
    el.innerHTML = `
      <div class="panel-head"><h2>Percepción por programa académico</h2>
        <p>Cómo valora cada programa la formación recibida. Se combinan la encuesta de Formación de Usuarios (satisfacción y excelencia en 6 dimensiones), la evaluación del Curso Piloso (índice y recomendación) y el tono de los comentarios abiertos. Las diferencias de <b>10 puntos o más</b> frente al promedio global se resaltan automáticamente.</p></div>
      ${C.filterBar('fq', DEFS)}
      <div class="scope" id="fq-scope"></div>
      <div id="fq-kpis"></div>
      <div class="grid g2">
        ${C.card('qRank', 'Ranking de excelencia por programa', '% de valoraciones «Excelente». La línea de lectura indica el promedio de la selección.', { size: 'xtall' })}
        ${C.card('qHeat', 'Mapa de calor: % «Excelente» por programa y dimensión', 'Programas que cumplen el mínimo de respuestas. Escala de color de 50 % a 100 %.', { html: '<div id="qHeatBox"></div>' })}
      </div>
      <div class="grid g2">
        ${C.card('qFac', 'Comparativo por facultad', 'Satisfacción (Excelente + Bueno), % Excelente e índice de la evaluación Piloso por facultad.')}
        ${C.card('qDiff', 'Diferencias relevantes frente al promedio', 'Programas cuya excelencia se aparta 10 puntos o más del promedio de la selección.', { html: '<div id="qDiffBox"></div>' })}
      </div>
      <div class="section-title">Tabla de percepción por programa</div>
      <div class="card"><div class="desc">IC 95 % de Wilson para el % «Excelente». Evaluación Piloso: índice 0–100 y % que recomendaría el curso (4 o 5). Comentarios: % de comentarios con propuesta de mejora o dificultad.</div>
        <div class="tbl-scroll" id="qTable"></div></div>`;
    const read = C.bindFilters('fq', DEFS, f => draw(f));
    draw(read());
  }

  function draw(f) {
    const min = Number(f.min || 10);
    let rows = formacion.filter(r => r.prog && (!f.fac || r.fac === f.fac));
    if (f.linea === 'piloso') rows = rows.filter(r => r.curso.startsWith('Piloso'));
    if (f.linea === 'otras') rows = rows.filter(r => !r.curso.startsWith('Piloso'));
    const G = survey(rows);
    document.getElementById('fq-scope').innerHTML = C.scopeText(f, LABELS) + ` · <b>${fmt(rows.length)}</b> respuestas con programa identificado.`;
    const progs = sortEntries(countBy(rows, 'prog')).filter(x => x[1] >= min).map(x => x[0]);
    const P = progs.map(p => {
      const rr = rows.filter(r => r.prog === p), s = survey(rr);
      const pe = pilosoEnc.filter(r => r.prog === p), ps = pe.length >= 5 ? pilosoSurvey(pe) : null;
      const cm = comentarios.filter(c => c.pr === p);
      let e = 0, t = 0; s.porItem.filter(i => i.comparable).forEach(i => { e += i.counts.Excelente; t += i.N; });
      const ci = wilson(e, t);
      return { prog: p, fac: (rr[0].fac || '').replace('Facultad de ', ''), n: rr.length, sat: s.sat, exc: s.exc, idx: s.idx, imp: s.impacto, d: s.exc - G.exc,
        ci: `${fmt(ci[0], 1)}–${fmt(ci[1], 1)}`, pn: pe.length, pidx: ps ? ps.idx : NaN, prec: ps ? ps.items.find(i => i.k === 'recomienda').top2 : NaN,
        cn: cm.length, cneg: cm.length >= 5 ? pct(cm.filter(c => c.s === 'negativo').length, cm.length) : NaN, s };
    });
    const best = P.slice().sort((a, b) => b.exc - a.exc);
    document.getElementById('fq-kpis').innerHTML = C.kpis([
      { lbl: 'Programas analizados', val: fmt(P.length), sub: `con ${min} o más respuestas`, icon: 'book' },
      { lbl: '% Excelente promedio', val: fmtPct(G.exc), sub: `satisfacción ${fmtPct(G.sat)}`, icon: 'star', accent: 2 },
      { lbl: 'Mayor excelencia', val: best[0] ? fmtPct(best[0].exc) : '—', sub: best[0] ? esc(best[0].prog) : '', icon: 'award', accent: 3 },
      { lbl: 'Menor excelencia', val: best.length ? fmtPct(best[best.length - 1].exc) : '—', sub: best.length ? esc(best[best.length - 1].prog) : '', icon: 'alert', accent: 4 },
      { lbl: 'Brecha entre extremos', val: best.length > 1 ? fmt(best[0].exc - best[best.length - 1].exc, 1) + '<small> pts</small>' : '—', sub: 'diferencia en % Excelente', icon: 'trend' },
    ]);
    if (!P.length) return;
    C.bar('qRank', best.map(p => `${p.prog} (n=${p.n})`), [{ label: '% Excelente', data: best.map(p => +p.exc.toFixed(1)), colors: best.map(p => Math.abs(p.d) >= 10 ? (p.d > 0 ? '#1b64be' : '#d9572b') : C.SERIES[0]) }],
      { horizontal: true, max: 100, pctAxis: true, labels: true, labelFormat: v => fmt(v, 1) + ' %', trunc: 36, catFont: 10.5, afterLabel: ctx => `Diferencia vs promedio: ${fmt(best[ctx.dataIndex].d, 1)} pts` });
    C.setRead('qRank', `Promedio de la selección: <b>${fmtPct(G.exc)}</b>. Azul = 10 puntos o más por encima; naranja = 10 puntos o más por debajo.`);
    const IT = M.ITEMS;
    C.heatmap('qHeatBox', best.map(p => p.prog), IT.map(i => i.k), (p, k) => { const x = best.find(b => b.prog === p).s.porItem.find(i => i.k === k); return +x.exc.toFixed(1); },
      { colLabel: k => IT.find(i => i.k === k).n.replace('Recursos (contenido)', 'Contenido').replace('Recursos digitales', 'R. digitales').replace('Capacitador(a)', 'Capacitador'), fmtCell: v => fmt(v, 0), pctScale: true, min: 50, rowTrunc: 28 });
    const facs = uniq(rows.map(r => r.fac).filter(x => x && x.startsWith('Facultad')));
    const FS = facs.map(fa => ({ fa, s: survey(rows.filter(r => r.fac === fa)), p: pilosoEnc.filter(r => r.fac === fa) }));
    C.bar('qFac', FS.map(x => x.fa.replace('Facultad de ', '')), [
      { label: '% Satisfacción', data: FS.map(x => +x.s.sat.toFixed(1)), color: C.CAT_COLOR.Excelente },
      { label: '% Excelente', data: FS.map(x => +x.s.exc.toFixed(1)), color: C.SERIES[0] },
      { label: 'Índice evaluación Piloso', data: FS.map(x => x.p.length >= 5 ? +pilosoSurvey(x.p).idx.toFixed(1) : null), color: C.SERIES[3] },
    ], { max: 100, trunc: 22, afterLabel: ctx => `n encuesta = ${FS[ctx.dataIndex].s.n} · n Piloso = ${FS[ctx.dataIndex].p.length}` });
    const diffs = P.filter(p => Math.abs(p.d) >= 10).sort((a, b) => b.d - a.d);
    document.getElementById('qDiffBox').innerHTML = diffs.length ? `<table class="tbl"><thead><tr><th>Programa</th><th class="n">n</th><th class="n">% Excelente</th><th class="n">Diferencia</th></tr></thead><tbody>${diffs.map(p => `<tr><td>${esc(p.prog)}</td><td class="n">${p.n}</td><td class="n">${fmtPct(p.exc)}</td><td class="n"><span class="diff-hl ${p.d > 0 ? 'flag-up' : 'flag-down'}">${p.d > 0 ? '▲ +' : '▼ '}${fmt(p.d, 1)} pts</span></td></tr>`).join('')}</tbody></table>
      <div class="read" style="margin-top:10px">Con muestras pequeñas el intervalo de confianza es amplio: confirme la diferencia en la tabla inferior antes de tomar decisiones.</div>`
      : '<div class="empty">Ningún programa se aparta 10 puntos o más del promedio en esta selección.</div>';
    C.table('qTable', [
      { k: 'prog', lbl: 'Programa' }, { k: 'fac', lbl: 'Facultad' }, { k: 'n', lbl: 'Respuestas', n: true },
      { k: 'sat', lbl: '% Satisf.', n: true, fmt: v => fmtPct(v) }, { k: 'exc', lbl: '% Excelente', n: true, html: r => `<b>${fmtPct(r.exc)}</b>` }, { k: 'ci', lbl: 'IC 95 %', n: true },
      { k: 'd', lbl: 'Dif. vs prom.', n: true, html: r => Math.abs(r.d) >= 10 ? `<span class="diff-hl">${r.d > 0 ? '+' : ''}${fmt(r.d, 1)}</span>` : `${r.d > 0 ? '+' : ''}${fmt(r.d, 1)}` },
      { k: 'idx', lbl: 'Índice 0–100', n: true, fmt: v => fmt(v, 1) }, { k: 'imp', lbl: 'Impacto +', n: true, fmt: v => fmtPct(v) },
      { k: 'pn', lbl: 'n Piloso', n: true }, { k: 'pidx', lbl: 'Índice Piloso', n: true, fmt: v => fmt(v, 1) }, { k: 'prec', lbl: '% recomienda', n: true, fmt: v => fmtPct(v) },
      { k: 'cn', lbl: 'Coment.', n: true }, { k: 'cneg', lbl: '% con mejora', n: true, fmt: v => fmtPct(v) },
    ], P, { sortK: 'n' });
  }

  (window.VIEWS = window.VIEWS || []).push({ id: 'percepcion', title: 'Percepción por programa', order: 5, render });
})();
