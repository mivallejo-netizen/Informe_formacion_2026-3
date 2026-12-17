/* Pestaña 8 · Hallazgos, conclusiones y oportunidades de mejora */
(function () {
  'use strict';
  const { esc } = M;
  const PRIO = { alta: 'Alta', media: 'Media', baja: 'Baja' };

  function render(el) {
    const K = window.__K || M.kpiSemestre();
    const N = window.__N || window.NARRATIVA(K);
    const list = arr => `<ul>${arr.map(x => `<li>${x}</li>`).join('')}</ul>`;
    el.innerHTML = `
      <div class="panel-head"><h2>Hallazgos, conclusiones y oportunidades de mejora</h2>
        <p>Análisis ejecutivo basado en los indicadores del semestre. Los hallazgos estratégicos están ordenados por su impacto institucional, y cada afirmación remite a una cifra que puede verificarse en las pestañas anteriores.</p></div>

      <div class="section-title">Diagnóstico del semestre</div>
      <div class="h-grid">
        <div class="h-card"><h4>${C.icon('award')} Principales fortalezas de la gestión formativa</h4>${list(N.fortalezas)}</div>
        <div class="h-card"><h4>${C.icon('trend')} Comportamiento de la asistencia</h4><p>${N.asistencia}</p><p><a href="#asistencia" data-goto="asistencia">Ver Asistencia →</a></p></div>
        <div class="h-card"><h4>${C.icon('check')} Resultados de satisfacción</h4><p>${N.satisfaccion}</p><p><a href="#encuestas" data-goto="encuestas">Ver Encuestas →</a></p></div>
        <div class="h-card"><h4>${C.icon('star')} Líneas de formación con mejores resultados</h4>${list(N.mejoresLineas)}</div>
        <div class="h-card"><h4>${C.icon('alert')} Actividades que requieren fortalecimiento</h4>${list(N.fortalecer)}</div>
        <div class="h-card"><h4>${C.icon('book')} Programas con mayor y menor participación</h4><p>${N.programas}</p><p><a href="#programas" data-goto="programas">Ver Programas →</a></p></div>
        <div class="h-card"><h4>${C.icon('target')} Oportunidades de ampliación de cobertura</h4>${list(N.cobertura)}</div>
        <div class="h-card"><h4>${C.icon('bulb')} Recomendaciones para mejorar la oferta</h4>${list(N.recomendaciones)}</div>
      </div>

      <div class="section-title">Hallazgos estratégicos (priorizados por impacto institucional)</div>
      <div class="h-grid">${N.estrategicos.map(h => `<div class="h-card"><h4>${C.icon(h.icon)} ${esc(h.tipo)}<span class="prio pill ${h.prio}">Prioridad ${PRIO[h.prio]}</span></h4><p><b>${esc(h.t)}.</b> ${h.p}</p></div>`).join('')}</div>

      <div class="section-title">Plan de acción para el siguiente periodo académico</div>
      <div class="card"><div class="desc">Matriz ejecutiva de acciones de mejora. Prioridad e impacto según el alcance institucional y la evidencia de este informe.</div>
        <div class="tbl-scroll" id="hPlan" style="max-height:none"></div></div>

      <div class="section-title">Conclusiones ejecutivas</div>
      <ol class="findings">${N.conclusiones.map((c, i) => `<li><span class="num">${i + 1}</span><span class="t">${c}</span></li>`).join('')}</ol>`;

    C.table('hPlan', [
      { k: 'a', lbl: 'Acción' }, { k: 'obj', lbl: 'Objetivo' }, { k: 'just', lbl: 'Justificación (evidencia)' }, { k: 'resp', lbl: 'Responsable sugerido' },
      { k: 'prio', lbl: 'Prioridad', html: r => `<span class="pill ${r.prio}">${PRIO[r.prio]}</span>` }, { k: 'imp', lbl: 'Impacto esperado' }, { k: 'plazo', lbl: 'Plazo' }, { k: 'ind', lbl: 'Indicador de seguimiento' },
    ], N.plan.map((r, i) => ({ ...r, ord: i })), { cls: 'matrix', sortK: 'ord', sortDir: 1 });
  }

  (window.VIEWS = window.VIEWS || []).push({ id: 'hallazgos', title: 'Hallazgos y plan', order: 8, render });
})();
