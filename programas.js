/* Pestaña 3 · Programas académicos y asignaturas */
(function () {
  'use strict';
  const { asistencia, formacion, pilosoControl, fmt, fmtPct, pct, countBy, sortEntries, uniq, uniqueUsers, esc, survey } = M;

  function render(el) {
    const { ATT_DEFS, ATT_LABELS } = window.ATT;
    el.innerHTML = `
      <div class="panel-head"><h2>Programas académicos y asignaturas</h2>
        <p>Participación por programa académico, facultad y asignatura. En el Curso Piloso la asignatura es <b>Comunicación Oral y Escrita (COYE)</b>; en Capacitaciones y CRAI en Movimiento se muestra la facultad del asistente, porque las bases de este semestre no registran la asignatura. Los filtros son los mismos de la pestaña de Asistencia.</p></div>
      ${C.filterBar('fp', ATT_DEFS)}
      ${C.hint('Haga clic en una barra, sector o punto de los gráficos para filtrar por ese valor. Un segundo clic quita el filtro.')}
      <div class="scope" id="fp-scope"></div>
      <div id="fp-kpis"></div>

      <div class="section-title">Rankings</div>
      <div class="grid g2">
        ${C.card('pTop', 'Programas con mayor asistencia', 'Los 15 programas con más asistencias y sus usuarios únicos.', { size: 'xtall' })}
        ${C.card('pFac', 'Asistencias por facultad y oferta', 'Composición de la participación de cada facultad según la oferta de formación.', { size: 'xtall' })}
      </div>

      <div class="section-title">Búsqueda por programa y asignatura</div>
      <div class="grid g2">
        <div class="card"><h3>Programas académicos</h3><div class="desc">Ranking de asistencias por programa del asistente.</div>
          <input type="search" class="search" id="pSearchProg" placeholder="Buscar programa…" aria-label="Buscar programa"><div class="rank-list" id="pListProg" style="margin-top:10px"></div></div>
        <div class="card"><h3>Asignaturas / facultades</h3><div class="desc">COYE para el Curso Piloso; facultad o dependencia para las demás ofertas.</div>
          <input type="search" class="search" id="pSearchAsig" placeholder="Buscar asignatura o facultad…" aria-label="Buscar asignatura"><div class="rank-list" id="pListAsig" style="margin-top:10px"></div></div>
      </div>

      <div class="section-title">Distribución por oferta</div>
      <div class="grid g2">
        ${C.card('pHeat', 'Mapa de calor: programa por oferta', 'Asistencias de los 18 programas con mayor participación en cada oferta.', { html: '<div id="pHeatBox"></div>' })}
        ${C.card('pLow', 'Programas con baja participación', 'Programas de pregrado con 10 asistencias o menos en la selección: candidatos a acciones de difusión o formación a la medida.', { html: '<div id="pLowBox"></div>' })}
      </div>

      <div class="section-title">Tabla consolidada por programa</div>
      <div class="card">
        <div class="desc">Asistencia (según los filtros), satisfacción en la encuesta de Formación de Usuarios y cobertura del Curso Piloso (cuadro de control). La satisfacción se muestra solo con 5 o más respuestas. Haga clic en un encabezado para ordenar.</div>
        <input type="search" class="search" id="pSearchTbl" placeholder="Buscar en la tabla…" aria-label="Buscar en la tabla" style="max-width:340px;margin-bottom:10px">
        <div class="tbl-scroll" id="pTable"></div>
      </div>`;

    const read = C.bindFilters('fp', ATT_DEFS, f => draw(f));
    ['pSearchProg', 'pSearchAsig', 'pSearchTbl'].forEach(id => document.getElementById(id).addEventListener('input', () => draw(read())));
    draw(read());
  }

  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function draw(f) {
    const d = window.ATT.filterAtt(f);
    document.getElementById('fp-scope').innerHTML = C.scopeText(f, window.ATT.ATT_LABELS) + ` · <b>${fmt(d.length)}</b> asistencias.`;
    const conProg = d.filter(a => a.pr !== 'Sin dato');
    const porProg = sortEntries(countBy(conProg, 'pr'));
    const top3 = porProg.slice(0, 3).reduce((s, x) => s + x[1], 0);
    const bajos = porProg.filter(([p, n]) => n <= 10 && !/^(Maestr|Especial|Doctor)/.test(p));
    document.getElementById('fp-kpis').innerHTML = C.kpis([
      { lbl: 'Programas con participación', val: fmt(porProg.length), sub: `${fmt(d.length - conProg.length)} asistencias sin programa (profesores, administrativos, invitados o sin dato)`, icon: 'book' },
      { lbl: 'Programa líder', val: `<span style="font-size:16px;line-height:1.25;display:block">${esc(porProg[0] ? porProg[0][0] : '—')}</span>`, sub: porProg[0] ? `${fmt(porProg[0][1])} asistencias · ${fmt(uniqueUsers(conProg.filter(a => a.pr === porProg[0][0])))} usuarios` : '', icon: 'star', accent: 2 },
      { lbl: 'Concentración en los 3 primeros', val: fmtPct(pct(top3, conProg.length)), sub: 'de las asistencias con programa identificado', icon: 'target', accent: 3 },
      { lbl: 'Facultades representadas', val: fmt(new Set(d.map(a => a.fa).filter(x => x !== 'Sin dato')).size), sub: 'de las 4 facultades', icon: 'layers', accent: 4 },
      { lbl: 'Programas con baja participación', val: fmt(bajos.length), sub: 'pregrado con ≤ 10 asistencias', icon: 'alert' },
    ]);

    const top = porProg.slice(0, 15);
    C.bar('pTop', top.map(x => x[0]), [
      { label: 'Asistencias', data: top.map(x => x[1]), color: C.SERIES[0] },
      { label: 'Usuarios únicos', data: top.map(x => uniqueUsers(conProg.filter(a => a.pr === x[0]))), color: C.SERIES[1] },
    ], { horizontal: true, trunc: 30, catFont: 11, pick: lab => C.setFilter('fp', 'pr', lab) });

    const facs = sortEntries(countBy(d.filter(a => a.fa !== 'Sin dato'), 'fa')).map(x => x[0]);
    const facShort = s => s.replace('Facultad de ', '');
    C.bar('pFac', facs.map(facShort), window.ATT.OFERTAS.map(o => ({ label: C.OFERTA_CORTA[o], color: C.OFERTA_COLOR[o], data: facs.map(fa => d.filter(a => a.fa === fa && a.fu === o).length) })), { stacked: true, horizontal: true, trunc: 34 });

    const qp = norm(document.getElementById('pSearchProg').value), qa = norm(document.getElementById('pSearchAsig').value);
    C.rankList('pListProg', porProg.filter(x => norm(x[0]).includes(qp)).map(x => [x[0], x[1], uniqueUsers(conProg.filter(a => a.pr === x[0]))]),
      { fmt: (v, u) => `${fmt(v)} · ${fmt(u)} us.`, tip: (n, v, u) => `${fmt(v)} asistencias · ${fmt(u)} usuarios únicos · ${fmt(100 * v / Math.max(1, conProg.length), 1)} %` });
    const porAsig = sortEntries(countBy(d, 'as')).filter(x => norm(x[0]).includes(qa));
    C.rankList('pListAsig', porAsig.map(x => [x[0], x[1], uniqueUsers(d.filter(a => a.as === x[0]))]),
      { fmt: (v, u) => `${fmt(v)} · ${fmt(u)} us.`, color: C.SERIES[1], tip: (n, v, u) => `${fmt(v)} asistencias · ${fmt(u)} usuarios únicos` });

    const heatRows = porProg.slice(0, 18).map(x => x[0]);
    C.heatmap('pHeatBox', heatRows, window.ATT.OFERTAS, (p, o) => conProg.filter(a => a.pr === p && a.fu === o).length, { colLabel: o => C.OFERTA_CORTA[o], total: true, rowTrunc: 30 });

    document.getElementById('pLowBox').innerHTML = bajos.length
      ? `<div class="tbl-scroll" style="max-height:420px"><table class="tbl"><thead><tr><th>Programa</th><th class="n">Asistencias</th><th class="n">Usuarios</th><th>Ofertas</th></tr></thead><tbody>${bajos.sort((a, b) => a[1] - b[1]).map(([p, n]) => `<tr><td>${esc(p)}</td><td class="n">${fmt(n)}</td><td class="n">${fmt(uniqueUsers(conProg.filter(a => a.pr === p)))}</td><td>${uniq(conProg.filter(a => a.pr === p).map(a => C.OFERTA_CORTA[a.fu])).join(', ')}</td></tr>`).join('')}</tbody></table></div>`
      : '<div class="empty">Ningún programa de pregrado con 10 asistencias o menos en esta selección.</div>';

    // Tabla consolidada
    const qt = norm(document.getElementById('pSearchTbl').value);
    const progs = uniq(conProg.map(a => a.pr));
    const rows = progs.map(p => {
      const ap = conProg.filter(a => a.pr === p);
      const sv = formacion.filter(r => r.prog === p), s = survey(sv);
      const pc = pilosoControl.filter(r => r.prog === p);
      return {
        prog: p, fac: (ap[0] && ap[0].fa !== 'Sin dato' ? ap[0].fa : '—').replace('Facultad de ', ''),
        asis: ap.length, uu: uniqueUsers(ap), share: pct(ap.length, conProg.length),
        pil: ap.filter(a => a.fu === 'Curso Piloso').length, cap: ap.filter(a => a.fu.startsWith('Capacit')).length, mov: ap.filter(a => a.fu === 'CRAI en Movimiento').length,
        nEnc: sv.length, sat: sv.length >= 5 ? s.sat : NaN, exc: sv.length >= 5 ? s.exc : NaN,
        insc: pc.length, cert: pc.length ? pct(pc.filter(r => r.cert).length, pc.length) : NaN,
      };
    }).filter(r => norm(r.prog + ' ' + r.fac).includes(qt));
    const maxA = Math.max(1, ...rows.map(r => r.asis));
    C.table('pTable', [
      { k: 'prog', lbl: 'Programa' }, { k: 'fac', lbl: 'Facultad' },
      { k: 'asis', lbl: 'Asistencias', n: true, html: r => `<span class="bar" style="width:${(40 * r.asis / maxA).toFixed(0)}px"></span>${fmt(r.asis)}` },
      { k: 'uu', lbl: 'Usuarios únicos', n: true, fmt: fmt }, { k: 'share', lbl: '% del total', n: true, fmt: v => fmtPct(v) },
      { k: 'pil', lbl: 'Piloso', n: true, fmt: fmt }, { k: 'cap', lbl: 'Capacitaciones', n: true, fmt: fmt }, { k: 'mov', lbl: 'CRAI en Mov.', n: true, fmt: fmt },
      { k: 'nEnc', lbl: 'Encuestas', n: true, fmt: fmt }, { k: 'sat', lbl: 'Satisfacción', n: true, fmt: v => fmtPct(v) }, { k: 'exc', lbl: '% Excelente', n: true, fmt: v => fmtPct(v) },
      { k: 'insc', lbl: 'Inscritos Piloso', n: true, fmt: v => v ? fmt(v) : '—' }, { k: 'cert', lbl: '% certificados Piloso', n: true, fmt: v => fmtPct(v) },
    ], rows, { sortK: 'asis' });
  }

  (window.VIEWS = window.VIEWS || []).push({ id: 'programas', title: 'Programas y asignaturas', order: 3, render });
})();
