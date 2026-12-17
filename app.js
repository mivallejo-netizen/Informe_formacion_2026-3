/* =========================================================================
   app.js — arranque, navegación por pestañas y encabezado.
   Cada pestaña se dibuja la primera vez que se abre (los gráficos necesitan
   un contenedor visible para medir su tamaño).
   ========================================================================= */
(function () {
  'use strict';
  const VIEWS = (window.VIEWS || []).sort((a, b) => a.order - b.order);
  const rendered = new Set();
  const { fmt, RAW } = window.M;

  // Encabezado
  const meta = RAW.meta;
  document.getElementById('header-meta').innerHTML = [
    `<span class="chip brand">${C.icon('calendar')} ${meta.periodo.nombre}</span>`,
    `<span class="chip">${fmt(meta.fuentes.length)} bases integradas</span>`,
    `<span class="chip">Corte de datos: ${meta.generado.slice(0, 10)}</span>`,
  ].join('');
  document.getElementById('footer-gen').textContent = `Datos procesados el ${meta.generado} · Las cifras se recalculan según los filtros aplicados.`;

  // Pestañas
  const tablist = document.getElementById('tablist');
  tablist.innerHTML = VIEWS.map((v, i) => `<button class="tab-btn" role="tab" id="btn-${v.id}" aria-controls="tab-${v.id}" aria-selected="false" data-tab="${v.id}"><span class="n">${i + 1}</span>${v.title}</button>`).join('');

  function activate(id, push = true) {
    if (!VIEWS.some(v => v.id === id)) id = VIEWS[0].id;
    VIEWS.forEach(v => {
      const on = v.id === id;
      document.getElementById('tab-' + v.id).classList.toggle('active', on);
      const b = document.getElementById('btn-' + v.id);
      b.setAttribute('aria-selected', on);
      if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    if (!rendered.has(id)) {
      const v = VIEWS.find(x => x.id === id);
      try { v.render(document.getElementById('tab-' + id)); }
      catch (err) { console.error(err); document.getElementById('tab-' + id).innerHTML = `<div class="note warn">No se pudo dibujar esta sección: ${err.message}</div>`; }
      rendered.add(id);
    }
    if (push) history.replaceState(null, '', '#' + id);
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }
  tablist.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) activate(b.dataset.tab); });
  tablist.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const ids = VIEWS.map(v => v.id), cur = ids.indexOf(document.querySelector('.tab-btn[aria-selected="true"]').dataset.tab);
    const next = ids[(cur + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length];
    activate(next); document.getElementById('btn-' + next).focus();
  });
  // Enlaces internos entre pestañas: <a data-goto="asistencia">
  document.addEventListener('click', e => { const a = e.target.closest('[data-goto]'); if (a) { e.preventDefault(); activate(a.dataset.goto); } });
  window.addEventListener('hashchange', () => activate(location.hash.slice(1), false));

  // Redibujo de componentes HTML dependientes del ancho (treemaps)
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { (window.ON_RESIZE || []).forEach(fn => { try { fn(); } catch (e) { /* */ } }); }, 200); });

  activate(location.hash.slice(1) || VIEWS[0].id, false);
})();
