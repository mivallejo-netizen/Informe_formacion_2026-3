/* =========================================================================
   components.js — componentes visuales reutilizables (sin lógica de negocio).
   Gráficos Chart.js, tarjetas, KPI, tablas, mapa de calor, treemap,
   nube de palabras, rankings, embudo y barras de filtros.
   ========================================================================= */
(function () {
  'use strict';
  const { fmt, esc } = window.M;

  // Paleta categórica validada (orden fijo; color sigue a la entidad, nunca al rango)
  // Paleta UAO validada (CVD y visión normal): subordinado + acentos del Manual de Identidad
  const SERIES = ['#AC0B32', '#009AE6', '#00C6A1', '#FE9800', '#9B4CD7', '#FF74C4'];
  const OFERTA_COLOR = {
    'Curso Piloso': SERIES[0],
    'Capacitaciones, Talleres y Cursos Virtuales': SERIES[1],
    'CRAI en Movimiento': SERIES[2],
    'Curso Herramientas para estudios de mercados y exportaciones': SERIES[3],
  };
  const OFERTA_CORTA = {
    'Curso Piloso': 'Curso Piloso',
    'Capacitaciones, Talleres y Cursos Virtuales': 'Capacitaciones y talleres',
    'CRAI en Movimiento': 'CRAI en Movimiento',
    'Curso Herramientas para estudios de mercados y exportaciones': 'Curso Herramientas',
  };
  // Escala divergente de calidad: azul (positivo) ↔ naranja/rojo (negativo)
  const CAT_COLOR = { Excelente: '#8A1428', Bueno: '#FF836C', Regular: '#C4D3EE', Deficiente: '#009AE6' };
  const SENT_COLOR = { positivo: '#AC0B32', neutro: '#D9CFC6', negativo: '#009AE6' };
  const SEQ = ['#FBF5EC', '#FFD3C8', '#FF9E8C', '#F2545B', '#C8102E', '#8A1428']; // rampa secuencial: crema → rojo → vino

  // ----------------------------------------------------------------- Chart.js defaults
  if (window.Chart) {
    Chart.defaults.font.family = "'DM Sans', Arial, sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = '#6E6264';
    Chart.defaults.borderColor = '#F1E8DE';
    Chart.defaults.plugins.legend.labels.boxWidth = 12;
    Chart.defaults.plugins.legend.labels.boxHeight = 12;
    Chart.defaults.plugins.legend.labels.useBorderRadius = true;
    Chart.defaults.plugins.legend.labels.borderRadius = 3;
    Chart.defaults.plugins.tooltip.backgroundColor = '#2A1418';
    Chart.defaults.plugins.tooltip.padding = 9;
    Chart.defaults.plugins.tooltip.cornerRadius = 6;
    Chart.defaults.plugins.tooltip.titleFont = { weight: '700' };
    Chart.defaults.maintainAspectRatio = false;
    Chart.defaults.animation.duration = 450;
    Chart.defaults.responsive = true;
    Chart.defaults.elements.bar.borderRadius = 4;
    Chart.defaults.elements.line.borderWidth = 2;
    Chart.defaults.elements.point.radius = 4;
    Chart.defaults.elements.point.hoverRadius = 6;

    // Etiquetas de valor al final de las barras (selectivas: solo cuando se piden)
    Chart.register({
      id: 'endLabels',
      afterDatasetsDraw(chart, args, opts) {
        if (!opts || !opts.enabled) return;
        const { ctx } = chart;
        const horizontal = chart.options.indexAxis === 'y';
        ctx.save();
        ctx.font = "600 11px 'DM Sans', system-ui, sans-serif";
        ctx.fillStyle = '#4A3A3D';
        chart.data.datasets.forEach((ds, di) => {
          if (opts.datasets && !opts.datasets.includes(di)) return;
          const meta = chart.getDatasetMeta(di);
          if (meta.hidden) return;
          meta.data.forEach((el, i) => {
            const v = ds.data[i];
            if (v == null || isNaN(v) || (opts.min != null && v < opts.min)) return;
            const txt = opts.format ? opts.format(v, i, di) : fmt(v);
            if (horizontal) { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, el.x + 5, el.y); }
            else { ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(txt, el.x, el.y - 4); }
          });
        });
        ctx.restore();
      },
    });
  }

  // Registro de gráficos por pestaña (para destruirlos al redibujar)
  const registry = {};
  function mount(id, config) {
    const el = document.getElementById(id);
    if (!el) return null;
    if (registry[id]) registry[id].destroy();
    if (!window.Chart) { el.parentElement.innerHTML = '<div class="empty">No se pudo cargar la librería de gráficos.</div>'; return null; }
    registry[id] = new Chart(el, config);
    return registry[id];
  }

  const gridX = (extra = {}) => ({ grid: { color: '#F1E8DE' }, border: { display: false }, ticks: { precision: 0 }, ...extra });
  const noGrid = (extra = {}) => ({ grid: { display: false }, border: { color: '#CFC8C2' }, ...extra });
  const truncate = (s, n = 34) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));

  /** Barras (vertical u horizontal). series: [{label, data, color}] */
  function bar(id, labels, series, o = {}) {
    const horizontal = !!o.horizontal;
    const valueAxis = { ...gridX(), beginAtZero: true, stacked: !!o.stacked, ...(o.max != null ? { max: o.max } : {}), ...(o.min != null ? { min: o.min } : {}),
      ticks: { precision: 0, callback: o.pctAxis ? (v => v + ' %') : undefined } };
    const catAxis = { ...noGrid(), stacked: !!o.stacked, ticks: { autoSkip: false, font: { size: o.catFont || 11.5 }, callback(v) { return truncate(this.getLabelForValue(v), o.trunc || 34); } } };
    return mount(id, {
      type: 'bar',
      data: { labels, datasets: series.map((s, i) => ({
        label: s.label, data: s.data, backgroundColor: s.colors || s.color || SERIES[i],
        borderColor: '#fff', borderWidth: o.stacked ? { top: 0, bottom: 0, left: horizontal ? 0 : 0, right: horizontal ? 2 : 0 } : 0,
        borderSkipped: false, maxBarThickness: o.thick || 30, categoryPercentage: o.cat || .78, barPercentage: .9,
      })) },
      options: {
        indexAxis: horizontal ? 'y' : 'x',
        layout: { padding: { right: o.labels && horizontal ? 74 : 6, top: o.labels && !horizontal ? 18 : 4 } },
        scales: horizontal ? { x: valueAxis, y: catAxis } : { y: valueAxis, x: catAxis },
        plugins: {
          legend: { display: series.length > 1 && o.legend !== false, position: 'bottom' },
          tooltip: { callbacks: {
            title: items => labels[items[0].dataIndex],
            label: ctx => (o.tooltip ? o.tooltip(ctx) : `${ctx.dataset.label ? ctx.dataset.label + ': ' : ''}${o.pctAxis ? fmt(ctx.raw, 1) + ' %' : fmt(ctx.raw)}`),
            afterLabel: o.afterLabel,
          } },
          endLabels: { enabled: !!o.labels, format: o.labelFormat, datasets: o.labelDatasets, min: o.labelMin },
        },
        onClick: o.pick ? ((evt, els, ch) => { if (els.length) o.pick(ch.data.labels[els[0].index], els[0].index); }) : undefined,
        onHover: o.pick ? ((evt, els) => { evt.native.target.style.cursor = els.length ? 'pointer' : 'default'; }) : undefined,
      },
    });
  }

  function line(id, labels, series, o = {}) {
    return mount(id, {
      type: 'line',
      data: { labels, datasets: series.map((s, i) => ({ label: s.label, data: s.data, borderColor: s.color || SERIES[i], backgroundColor: s.color || SERIES[i], tension: .3, fill: false, borderDash: s.dash || [], pointRadius: s.dash ? 0 : 4, pointBorderColor: '#fff', pointBorderWidth: 2 })) },
      options: {
        interaction: { mode: 'index', intersect: false },
        scales: { y: { ...gridX(), beginAtZero: true }, x: noGrid() },
        plugins: { legend: { display: series.length > 1, position: 'bottom' }, tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmt(ctx.raw)}` } } },
        onClick: o.pick ? ((evt, els, ch) => { if (els.length) o.pick(ch.data.labels[els[0].index], els[0].index); }) : undefined,
        onHover: o.pick ? ((evt, els) => { evt.native.target.style.cursor = els.length ? 'pointer' : 'default'; }) : undefined,
      },
    });
  }

  function doughnut(id, labels, data, colors, o = {}) {
    const total = data.reduce((s, x) => s + x, 0);
    return mount(id, {
      type: 'doughnut',
      data: { labels, datasets: [{ data, backgroundColor: colors, borderColor: '#fff', borderWidth: 2 }] },
      options: { cutout: '62%', plugins: { legend: { position: o.legendPos || 'right' }, tooltip: { callbacks: { label: ctx => `${ctx.label}: ${fmt(ctx.raw)} (${fmt(100 * ctx.raw / total, 1)} %)` } } },
        onClick: o.pick ? ((evt, els, ch) => { if (els.length) o.pick(ch.data.labels[els[0].index], els[0].index); }) : undefined,
        onHover: o.pick ? ((evt, els) => { evt.native.target.style.cursor = els.length ? 'pointer' : 'default'; }) : undefined },
    });
  }

  function radar(id, labels, series, o = {}) {
    return mount(id, {
      type: 'radar',
      data: { labels, datasets: series.map((s, i) => ({ label: s.label, data: s.data, borderColor: s.color || SERIES[i], backgroundColor: (s.color || SERIES[i]) + '22', pointBackgroundColor: s.color || SERIES[i], pointBorderColor: '#fff', borderWidth: 2 })) },
      options: {
        scales: { r: { min: o.min ?? 0, max: o.max ?? 100, ticks: { stepSize: o.step || 10, backdropColor: 'transparent', font: { size: 10 } }, grid: { color: '#F1E8DE' }, angleLines: { color: '#F1E8DE' }, pointLabels: { font: { size: 11.5 }, color: '#4A3A3D', callback: l => truncate(l, 26) } } },
        plugins: { legend: { display: series.length > 1, position: 'bottom' }, tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${o.fmt ? o.fmt(ctx.raw) : fmt(ctx.raw, 1)}` } } },
      },
    });
  }

  /** Pareto en un solo eje (0–100 %): barras = % de comentarios del tema, línea = % acumulado. */
  function pareto(id, labels, counts) {
    const total = counts.reduce((s, x) => s + x, 0) || 1;
    const share = counts.map(c => 100 * c / total);
    let acc = 0; const cum = share.map(s => (acc += s));
    return mount(id, {
      data: { labels, datasets: [
        { type: 'line', label: '% acumulado', data: cum, borderColor: '#4A3A3D', backgroundColor: '#4A3A3D', pointRadius: 3, tension: 0, order: 0 },
        { type: 'bar', label: '% de menciones de mejora', data: share, backgroundColor: '#FF051E', maxBarThickness: 34, order: 1 },
      ] },
      options: {
        interaction: { mode: 'index', intersect: false },
        scales: { y: { ...gridX(), min: 0, max: 100, ticks: { callback: v => v + ' %' } }, x: { ...noGrid(), ticks: { autoSkip: false, maxRotation: 50, minRotation: 30, font: { size: 10.5 }, callback(v) { return truncate(this.getLabelForValue(v), 24); } } } },
        plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { title: it => labels[it[0].dataIndex], label: ctx => ctx.datasetIndex === 1 ? `${fmt(counts[ctx.dataIndex])} menciones (${fmt(ctx.raw, 1)} %)` : `Acumulado: ${fmt(ctx.raw, 1)} %` } } },
      },
    });
  }

  // ----------------------------------------------------------------- tarjetas y KPI
  const ICONS = {
    users: '<path d="M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1"/><circle cx="9" cy="7" r="3.5"/><path d="M22 19v-1a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5V21h16"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    clip: '<path d="M9 5h6M9 3h6a1 1 0 0 1 1 1v2H8V4a1 1 0 0 1 1-1z"/><rect x="5" y="5" width="14" height="16" rx="2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
    cert: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M7 8.5h6M7 12h4"/><circle cx="16.5" cy="13.5" r="2.5"/><path d="m15 15.6-.8 4.4 2.3-1.2 2.3 1.2-.8-4.4"/>',
    thumb: '<path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3Z"/><path d="M7 10l4-7a2.5 2.5 0 0 1 2.5 2.8L13 10h5.6a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.4 21H7"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="m8.2 13.8-1.7 7.2L12 18l5.5 3-1.7-7.2"/>',
    layers: '<path d="m12 2 10 6-10 6L2 8z"/><path d="m2 16 10 6 10-6"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  };
  const icon = (name, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  function kpis(items) {
    return `<div class="kpis">${items.map(k => `
      <div class="kpi ${k.accent ? 'accent-' + k.accent : ''}" tabindex="0" role="button" aria-pressed="false" ${k.title ? `title="${esc(k.title)}"` : ''}>
        <div class="lbl">${k.icon ? `<span class="kpi-ico">${icon(k.icon)}</span>` : ''}<span>${esc(k.lbl)}</span></div>
        <div class="val">${k.val}</div>
        ${k.sub ? `<div class="sub">${k.sub}</div>` : ''}
      </div>`).join('')}</div>`;
  }

  // Tarjetas KPI: clic o Enter marca la tarjeta como activa (útil al presentar); otro clic la desmarca.
  document.addEventListener('click', e => { const k = e.target.closest('.kpi'); if (k) toggleKpi(k); });
  document.addEventListener('keydown', e => { const k = e.target.closest && e.target.closest('.kpi'); if (k && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleKpi(k); } });
  function toggleKpi(k) { const on = !k.classList.contains('is-active'); k.classList.toggle('is-active', on); k.setAttribute('aria-pressed', String(on)); }

  /** Tarjeta de gráfico. size: '', 'sm', 'tall', 'xtall'. table: muestra botón «Ver tabla». */
  function card(id, title, desc, o = {}) {
    const body = o.html != null ? o.html : `<div class="chart-box ${o.size || ''}"><canvas id="${id}" role="img" aria-label="${esc(title)}"></canvas></div>`;
    return `<div class="card ${o.cls || ''}" id="card-${id}">
      <div class="card-head"><div><h3>${esc(title)}</h3>${desc ? `<div class="desc">${desc}</div>` : ''}</div>
      ${o.table !== false && o.html == null ? `<button class="btn tbl-toggle" data-table-for="${id}" aria-expanded="false">Ver tabla</button>` : ''}</div>
      ${body}
      ${o.html == null ? `<div class="data-table-wrap" id="tbl-${id}"></div>` : ''}
      ${o.read ? `<div class="read" id="read-${id}">${o.read}</div>` : `<div class="read" id="read-${id}" hidden></div>`}
    </div>`;
  }
  function setRead(id, html) { const el = document.getElementById('read-' + id); if (el) { el.innerHTML = html; el.hidden = !html; } }

  // «Ver tabla»: construye una tabla con los datos del gráfico (alternativa accesible al color)
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-table-for]');
    if (!b) return;
    const id = b.dataset.tableFor, wrap = document.getElementById('tbl-' + id), ch = registry[id];
    if (!wrap) return;
    const open = !wrap.classList.contains('open');
    if (open && ch) {
      const ds = ch.data.datasets;
      const isPct = ch.options.scales && Object.values(ch.options.scales).some(s => s.ticks && s.ticks.callback && String(s.ticks.callback).includes('%'));
      wrap.innerHTML = `<table class="tbl"><thead><tr><th>Categoría</th>${ds.map(d => `<th class="n">${esc(d.label || 'Valor')}</th>`).join('')}</tr></thead><tbody>${
        ch.data.labels.map((l, i) => `<tr><td>${esc(l)}</td>${ds.map(d => `<td class="n">${d.data[i] == null ? '—' : fmt(d.data[i], Number.isInteger(d.data[i]) ? 0 : 1)}${isPct && !Number.isInteger(d.data[i]) ? ' %' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
    wrap.classList.toggle('open', open);
    b.setAttribute('aria-expanded', open);
    b.textContent = open ? 'Ocultar tabla' : 'Ver tabla';
  });

  // ----------------------------------------------------------------- tablas
  /** cols: [{k, lbl, n(bool numérico), fmt(fn), html(fn)}]. Ordenables al hacer clic. */
  function table(containerId, cols, rows, o = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    let sortK = o.sortK, sortDir = o.sortDir || -1;
    const draw = () => {
      let data = rows.slice();
      if (sortK) data.sort((a, b) => { const x = a[sortK], y = b[sortK]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'es')) * sortDir; });
      if (o.limit) data = data.slice(0, o.limit);
      el.innerHTML = data.length ? `<table class="tbl ${o.cls || ''}"><thead><tr>${cols.map(c => `<th class="${c.n ? 'n' : ''} sortable" data-k="${c.k}">${esc(c.lbl)}${sortK === c.k ? (sortDir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
        <tbody>${data.map(r => `<tr>${cols.map(c => `<td class="${c.n ? 'n' : ''}">${c.html ? c.html(r) : c.fmt ? c.fmt(r[c.k], r) : esc(r[c.k] ?? '—')}</td>`).join('')}</tr>`).join('')}</tbody></table>`
        : `<div class="empty">${o.empty || 'Sin registros para esta selección.'}</div>`;
      el.querySelectorAll('th.sortable').forEach(th => th.addEventListener('click', () => { const k = th.dataset.k; sortDir = sortK === k ? -sortDir : -1; sortK = k; draw(); }));
    };
    draw();
  }

  // ----------------------------------------------------------------- tooltip HTML
  const tipEl = () => document.getElementById('tip');
  document.addEventListener('mousemove', e => {
    const t = e.target.closest('[data-tip]'), tip = tipEl();
    if (!tip) return;
    if (!t) { tip.classList.remove('show'); return; }
    tip.innerHTML = t.dataset.tip;
    const x = Math.min(e.clientX + 14, window.innerWidth - 290), y = e.clientY + 16;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    tip.classList.add('show');
  });

  // ----------------------------------------------------------------- mapa de calor
  function heatColor(v, max) {
    if (!v) return { bg: '#F6F3F0', fg: '#B5ADAF' };
    const i = Math.min(SEQ.length - 1, Math.floor((v / max) * (SEQ.length - 1) + 0.0001));
    return { bg: SEQ[Math.max(1, i)], fg: i >= 3 ? '#fff' : '#3A3134' };
  }
  /** rows: [nombre], cols: [nombre], val(r,c) → número; fmtCell opcional */
  function heatmap(containerId, rows, cols, val, o = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    let max = 0; rows.forEach(r => cols.forEach(c => { const v = val(r, c); if (v > max) max = v; }));
    const min = o.min ?? 0;
    const color = v => o.pctScale ? heatColor(Math.max(0, v - min), 100 - min) : heatColor(v, max);
    el.innerHTML = `<div class="heat-wrap"><table class="heatmap"><thead><tr><th></th>${cols.map(c => `<th>${esc(o.colLabel ? o.colLabel(c) : c)}</th>`).join('')}${o.total ? '<th>Total</th>' : ''}</tr></thead><tbody>${
      rows.map(r => {
        let tot = 0;
        const cells = cols.map(c => { const v = val(r, c); tot += v || 0; const k = color(v); const txt = v == null || (v === 0 && !o.showZero) ? '·' : (o.fmtCell ? o.fmtCell(v) : fmt(v));
          return `<td style="background:${k.bg};color:${k.fg}" data-tip="<b>${esc(r)}</b><br>${esc(o.colLabel ? o.colLabel(c) : c)}: ${o.fmtCell ? o.fmtCell(v) : fmt(v)}${o.tipExtra ? o.tipExtra(r, c) : ''}">${txt}</td>`; }).join('');
        return `<tr><th class="row" title="${esc(r)}">${esc(truncate(r, o.rowTrunc || 34))}</th>${cells}${o.total ? `<td style="font-weight:700;color:#3A3134">${fmt(tot)}</td>` : ''}</tr>`;
      }).join('')}</tbody></table></div>
      <div class="heat-legend"><span>${o.pctScale ? fmt(min) + ' %' : 'Menor'}</span><span class="ramp" style="background:linear-gradient(90deg,${SEQ.join(',')})"></span><span>${o.pctScale ? '100 %' : 'Mayor'}</span></div>`;
  }

  // ----------------------------------------------------------------- treemap (squarified)
  function squarify(items, x, y, w, h) {
    const out = [];
    const total = items.reduce((s, i) => s + i.v, 0);
    if (!total) return out;
    const scale = (w * h) / total;
    let rest = items.map(i => ({ ...i, a: i.v * scale }));
    const worst = (row, side) => { const s = row.reduce((t, r) => t + r.a, 0); const mx = Math.max(...row.map(r => r.a)), mn = Math.min(...row.map(r => r.a)); return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn)); };
    while (rest.length) {
      const side = Math.min(w, h);
      let row = [rest[0]], i = 1;
      while (i < rest.length && worst([...row, rest[i]], side) <= worst(row, side)) { row.push(rest[i]); i++; }
      const s = row.reduce((t, r) => t + r.a, 0);
      if (w >= h) { const rw = s / h; let yy = y; row.forEach(r => { const rh = r.a / rw; out.push({ ...r, x, y: yy, w: rw, h: rh }); yy += rh; }); x += rw; w -= rw; }
      else { const rh = s / w; let xx = x; row.forEach(r => { const rw2 = r.a / rh; out.push({ ...r, x: xx, y, w: rw2, h: rh }); xx += rw2; }); y += rh; h -= rh; }
      rest = rest.slice(row.length);
    }
    return out;
  }
  function treemap(containerId, entries, o = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const items = entries.filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]);
    if (!items.length) { el.innerHTML = '<div class="empty">Sin registros para esta selección.</div>'; return; }
    const W = el.clientWidth || 600, H = el.clientHeight || 320;
    const total = items.reduce((s, e) => s + e[1], 0);
    const maxN = o.max || 12;
    let list = items.slice(0, maxN).map(e => ({ n: e[0], v: e[1], c: o.color ? o.color(e[0]) : null }));
    if (items.length > maxN) list.push({ n: `Otras (${items.length - maxN})`, v: items.slice(maxN).reduce((s, e) => s + e[1], 0), c: '#B5ADAF', other: true });
    const rects = squarify(list, 0, 0, W, H);
    el.innerHTML = rects.map((r, i) => {
      const bg = r.c || (r.other ? '#B5ADAF' : SEQ[Math.max(2, SEQ.length - 1 - Math.floor(i / Math.max(1, rects.length / 4)))]);
      const light = ['#B5ADAF', '#FE9800', '#00C6A1', '#C4D3EE', '#FF74C4', '#FF836C', SEQ[1], SEQ[2]].includes(bg);
      const showTxt = r.w > 62 && r.h > 34;
      return `<div class="tm ${light ? 'dark-text' : ''}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;background:${bg}" data-tip="<b>${esc(r.n)}</b><br>${fmt(r.v)} asistencias · ${fmt(100 * r.v / total, 1)} %">${showTxt ? `<b>${esc(truncate(r.n, Math.max(8, Math.floor(r.w / 7))))}</b>${fmt(r.v)} · ${fmt(100 * r.v / total, 1)} %` : ''}</div>`;
    }).join('');
  }

  // ----------------------------------------------------------------- nube de palabras
  function wordcloud(containerId, words, o = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!words.length) { el.innerHTML = '<div class="empty">Sin comentarios suficientes.</div>'; return; }
    const max = words[0][1], min = words[words.length - 1][1];
    // orden pseudoaleatorio estable para que no quede ordenada por tamaño
    const shuffled = words.map((w, i) => ({ w, k: (i * 7919) % 101 })).sort((a, b) => a.k - b.k).map(x => x.w);
    const colors = o.colors || ['#8A1428', '#FF051E', '#4A3A3D', '#AC0B32', '#6E6264'];
    el.innerHTML = shuffled.map(([w, n], i) => {
      const s = 12 + 26 * Math.sqrt((n - min) / Math.max(1, max - min));
      return `<span style="font-size:${s.toFixed(1)}px;color:${colors[i % colors.length]}" data-tip="<b>${esc(w)}</b>: ${fmt(n)} menciones">${esc(w)}</span>`;
    }).join(' ');
  }

  // ----------------------------------------------------------------- ranking HTML
  function rankList(containerId, entries, o = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!entries.length) { el.innerHTML = '<div class="empty">Sin resultados.</div>'; return; }
    const max = Math.max(...entries.map(e => e[1]));
    el.innerHTML = entries.map(([n, v, extra]) => `<div class="rank-row" data-tip="<b>${esc(n)}</b><br>${o.tip ? o.tip(n, v, extra) : fmt(v)}"><span class="name">${esc(n)}</span><span class="track"><span class="fill" style="width:${(100 * v / max).toFixed(1)}%;${o.color ? 'background:' + o.color : ''}"></span></span><span class="v">${o.fmt ? o.fmt(v, extra) : fmt(v)}</span></div>`).join('');
  }

  // ----------------------------------------------------------------- embudo
  /** Embudo. o.prev: el porcentaje se calcula sobre la etapa anterior (conversión entre etapas);
   *  o.sqrt: ancho de barra en raíz cuadrada para que las etapas pequeñas sigan visibles. */
  function funnel(containerId, steps, o = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const max = steps[0].v || 1;
    const w = v => o.sqrt ? 100 * Math.sqrt(v / max) : 100 * v / max;
    el.innerHTML = `<div class="funnel">${steps.map((s, i) => {
      const base = o.prev && i ? steps[i - 1].v : max;
      const pc = i ? 100 * s.v / base : null;
      const rel = o.prev ? 'de la etapa anterior' : 'de la cohorte';
      return `<div class="step"><span>${esc(s.lbl)}${s.sub ? `<small class="fsub">${esc(s.sub)}</small>` : ''}</span><div class="bar" style="width:${Math.max(o.minW || 12, w(s.v)).toFixed(1)}%;background:${s.color || SERIES[0]}" data-tip="<b>${esc(s.lbl)}</b><br>${fmt(s.v)} ${s.unit || 'personas'}${i ? ` · ${fmt(pc, 1)} % ${rel}` : ''}">${fmt(s.v)}${i ? `<span class="conv">${fmt(pc, 1)} %</span>` : ''}</div></div>`;
    }).join('')}</div>`;
  }

  // ----------------------------------------------------------------- filtros
  /** defs: [{id, lbl, options:[...], all:'Todos'}] → HTML; onChange se conecta después */
  function filterBar(prefix, defs, o = {}) {
    return `<div class="filters" role="group" aria-label="Filtros">${defs.map(d => d.type === 'search'
      ? `<div><label for="${prefix}-${d.id}">${esc(d.lbl)}</label><input type="search" id="${prefix}-${d.id}" placeholder="${esc(d.ph || 'Buscar…')}" autocomplete="off"></div>`
      : `<div><label for="${prefix}-${d.id}">${esc(d.lbl)}</label><select id="${prefix}-${d.id}"><option value="">${esc(d.all || 'Todos')}</option>${d.options.map(op => { const [v, l] = Array.isArray(op) ? op : [op, op]; return `<option value="${esc(v)}">${esc(l)}</option>`; }).join('')}</select></div>`).join('')}
      <div class="actions"><button class="btn" id="${prefix}-reset" type="button">↺ Limpiar filtros</button></div></div>`;
  }
  function bindFilters(prefix, defs, onChange) {
    const read = () => Object.fromEntries(defs.map(d => [d.id, (document.getElementById(`${prefix}-${d.id}`) || {}).value || '']));
    defs.forEach(d => { const el = document.getElementById(`${prefix}-${d.id}`); if (el) el.addEventListener(d.type === 'search' ? 'input' : 'change', () => onChange(read())); });
    const r = document.getElementById(`${prefix}-reset`);
    if (r) r.addEventListener('click', () => { defs.forEach(d => { const el = document.getElementById(`${prefix}-${d.id}`); if (el) el.value = ''; }); onChange(read()); });
    return read;
  }
  /** Fija el valor de un filtro (clic en un gráfico) y dispara la actualización. */
  function setFilter(prefix, id, value) {
    const el = document.getElementById(`${prefix}-${id}`);
    if (!el) return;
    const v = String(value);
    if (el.tagName === 'SELECT' && ![...el.options].some(o => o.value === v)) return;
    el.value = el.value === v ? '' : v; // segundo clic sobre el mismo valor = quitar filtro
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input'));
    el.closest('.filters')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  const hint = txt => `<div class="hint">${icon('target')} ${txt}</div>`;
  const scopeText = (f, labels) => {
    const parts = Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${labels[k] || k}: <b>${esc(v)}</b>`);
    return parts.length ? 'Selección · ' + parts.join(' · ') : 'Mostrando <b>todo el semestre</b> (sin filtros).';
  };

  window.C = { SERIES, OFERTA_COLOR, OFERTA_CORTA, CAT_COLOR, SENT_COLOR, SEQ, registry, mount, bar, line, doughnut, radar, pareto,
    kpis, card, setRead, table, heatmap, treemap, wordcloud, rankList, funnel, filterBar, bindFilters, scopeText, icon, truncate, setFilter, hint };
})();
