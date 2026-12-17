/* Pestaña 7 · Voz del usuario y análisis cualitativo */
(function () {
  'use strict';
  const { comentarios, RAW, fmt, fmtPct, pct, countBy, sortEntries, uniq, esc } = M;
  const Q = RAW.cualitativo;
  const TEMA = Object.fromEntries(Q.temas.map(t => [t.k, t]));
  const sortEs = a => a.slice().sort((x, y) => String(x).localeCompare(String(y), 'es'));
  const DEFS = [
    { id: 'i', lbl: 'Instrumento', all: 'Todos', options: uniq(comentarios.map(c => c.i)) },
    { id: 'k', lbl: 'Pregunta abierta', all: 'Todas', options: uniq(comentarios.map(c => c.k)) },
    { id: 's', lbl: 'Sentimiento', all: 'Todos', options: [['positivo', 'Positivo'], ['neutro', 'Neutro'], ['negativo', 'Negativo (mejora o dificultad)']] },
    { id: 'fa', lbl: 'Facultad', all: 'Todas', options: sortEs(uniq(comentarios.map(c => c.fa)).filter(x => x.startsWith('Facultad'))) },
    { id: 'cat', lbl: 'Categoría', all: 'Todas', options: Q.categorias },
  ];
  const LABELS = { i: 'Instrumento', k: 'Pregunta', s: 'Sentimiento', fa: 'Facultad', cat: 'Categoría' };
  const filt = f => comentarios.filter(c => (!f.i || c.i === f.i) && (!f.k || c.k === f.k) && (!f.s || c.s === f.s) && (!f.fa || c.fa === f.fa) && (!f.cat || c.cat === f.cat));
  const SENTS = ['positivo', 'neutro', 'negativo'];
  const SENT_LBL = { positivo: 'Positivo', neutro: 'Neutro', negativo: 'Negativo' };

  function render(el) {
    el.innerHTML = `
      <div class="panel-head"><h2>Voz del usuario y análisis cualitativo</h2>
        <p>${fmt(Q.total_campos)} campos abiertos de las cuatro encuestas. Tras excluir las respuestas sin contenido («ninguna», «N/A», «.»), quedan <b>${fmt(Q.sustantivos)} comentarios sustantivos</b>. Cada uno se clasifica por tema, categoría y sentimiento con reglas de palabras clave documentadas en la pestaña de Metodología. Un comentario puede tocar varios temas. Para proteger a los encuestados no se publican los textos completos: solo conteos y citas breves verificadas, sin nombres.</p></div>
      ${C.filterBar('fv', DEFS)}
      ${C.hint('Haga clic en una barra, sector o punto de los gráficos para filtrar por ese valor. Un segundo clic quita el filtro.')}
      <div class="scope" id="fv-scope"></div>
      <div id="fv-kpis"></div>
      <div class="grid g2">
        ${C.card('vSent', 'Sentimiento por instrumento', 'Negativo = el comentario propone una mejora o reporta una dificultad.')}
        ${C.card('vCat', 'Frecuencia por categoría', 'Categoría principal de cada comentario, con su porcentaje.')}
      </div>
      <div class="grid g2">
        ${C.card('vPareto', 'Pareto de oportunidades de mejora', 'Temas mencionados en los comentarios con propuesta de mejora o dificultad. La línea es el porcentaje acumulado: los primeros temas concentran la mayoría de las menciones.', { size: 'tall' })}
        <div class="card"><h3>Temas recurrentes</h3><div class="desc">Menciones de cada tema y su balance de sentimiento.</div><div class="tbl-scroll" id="vTemas" style="max-height:400px"></div></div>
      </div>
      <div class="grid g2">
        ${C.card('vCloud', 'Nube de palabras (todo el semestre)', 'Palabras más frecuentes en los comentarios sustantivos, sin palabras vacías ni nombres propios. No cambia con los filtros.', { html: '<div class="wordcloud" id="vCloudBox"></div>' })}
        ${C.card('vCloudNeg', 'Palabras en comentarios de mejora', 'Vocabulario más frecuente cuando el usuario propone cambios o reporta dificultades.', { html: '<div class="wordcloud" id="vCloudNegBox"></div>' })}
      </div>
      <div class="section-title">Hallazgos cualitativos por dimensión</div>
      <div class="h-grid" id="vDims"></div>
      <div class="section-title">Voces de los participantes</div>
      <p class="scope">Citas textuales y anonimizadas, seleccionadas por ser representativas de cada tema. El sistema verifica que cada cita exista en las respuestas originales.</p>
      <div class="voices" id="vVoices"></div>`;
    const read = C.bindFilters('fv', DEFS, f => draw(f));
    draw(read());
    C.wordcloud('vCloudBox', Q.palabras.slice(0, 60));
    C.wordcloud('vCloudNegBox', Q.palabras_negativas.slice(0, 40), { colors: ['#b8361e', '#d9572b', '#3A3134', '#8A1428'] });
    document.getElementById('vVoices').innerHTML = Q.voces.map(v => `<div class="voice"><span class="pill ${v.s === 'positivo' ? 'pos' : v.s === 'negativo' ? 'neg' : 'neu'}">${esc((TEMA[v.tema] || {}).n || v.tema)}</span><q>${esc(v.texto)}</q><div class="meta">${esc(v.instrumento)}</div></div>`).join('');
  }

  function draw(f) {
    const d = filt(f);
    document.getElementById('fv-scope').innerHTML = C.scopeText(f, LABELS) + ` · <b>${fmt(d.length)}</b> comentarios.`;
    const sc = countBy(d, 's');
    const neg = d.filter(c => c.s === 'negativo');
    const temaNeg = sortEntries(countBy(neg.flatMap(c => c.t.filter(t => t !== 'felicita' && t !== 'otros')), x => x));
    document.getElementById('fv-kpis').innerHTML = C.kpis([
      { lbl: 'Comentarios sustantivos', val: fmt(d.length), sub: `de ${fmt(Q.total_campos)} campos abiertos`, icon: 'chat' },
      { lbl: 'Positivos', val: fmtPct(pct(sc.get('positivo') || 0, d.length)), sub: `${fmt(sc.get('positivo') || 0)} comentarios`, icon: 'check', accent: 2 },
      { lbl: 'Neutros', val: fmtPct(pct(sc.get('neutro') || 0, d.length)), sub: `${fmt(sc.get('neutro') || 0)} comentarios`, icon: 'chat', accent: 3 },
      { lbl: 'Con propuesta de mejora', val: fmtPct(pct(sc.get('negativo') || 0, d.length)), sub: `${fmt(sc.get('negativo') || 0)} comentarios`, icon: 'bulb', accent: 4 },
      { lbl: 'Primer tema de mejora', val: `<span style="font-size:16px;line-height:1.25;display:block">${esc(temaNeg[0] ? TEMA[temaNeg[0][0]].n : '—')}</span>`, sub: temaNeg[0] ? `${fmt(temaNeg[0][1])} menciones · ${fmtPct(pct(temaNeg[0][1], neg.length))} de los comentarios de mejora` : '', icon: 'target' },
    ]);
    const ins = uniq(d.map(c => c.i));
    C.bar('vSent', ins, SENTS.map(s => ({ label: SENT_LBL[s], color: C.SENT_COLOR[s], data: ins.map(i => { const r = d.filter(c => c.i === i); return +(100 * r.filter(c => c.s === s).length / Math.max(1, r.length)).toFixed(1); }) })),
      { stacked: true, horizontal: true, max: 100, pctAxis: true, trunc: 28, pick: lab => C.setFilter('fv', 'i', lab), afterLabel: ctx => `n = ${d.filter(c => c.i === ins[ctx.dataIndex]).length} comentarios` });
    const cats = sortEntries(countBy(d, 'cat'));
    C.bar('vCat', cats.map(x => x[0]), [{ label: 'Comentarios', data: cats.map(x => x[1]) }], { horizontal: true, labels: true, pick: lab => C.setFilter('fv', 'cat', lab), labelFormat: v => `${fmt(v)} · ${fmt(100 * v / Math.max(1, d.length), 1)} %` });
    C.setRead('vCat', '«Otros» agrupa sobre todo felicitaciones y expresiones de satisfacción general que no señalan un aspecto concreto del servicio.');
    const top = temaNeg.slice(0, 12);
    C.pareto('vPareto', top.map(x => TEMA[x[0]].n), top.map(x => x[1]));
    const temas = sortEntries(countBy(d.flatMap(c => c.t), x => x)).map(([k, n]) => {
      const r = d.filter(c => c.t.includes(k));
      return { k, tema: TEMA[k].n, cat: TEMA[k].cat, n, share: pct(n, d.length), pos: pct(r.filter(c => c.s === 'positivo').length, r.length), negp: pct(r.filter(c => c.s === 'negativo').length, r.length) };
    });
    C.table('vTemas', [
      { k: 'tema', lbl: 'Tema' }, { k: 'cat', lbl: 'Categoría' }, { k: 'n', lbl: 'Menciones', n: true }, { k: 'share', lbl: '% coment.', n: true, fmt: v => fmtPct(v) },
      { k: 'pos', lbl: '% positivo', n: true, html: r => `<span class="pill pos">${fmt(r.pos, 0)} %</span>` }, { k: 'negp', lbl: '% mejora', n: true, html: r => `<span class="pill neg">${fmt(r.negp, 0)} %</span>` },
    ], temas, { sortK: 'n' });

    // Dimensiones solicitadas en el análisis cualitativo
    const cnt = (temasK, s) => d.filter(c => c.t.some(t => temasK.includes(t)) && (!s || c.s === s)).length;
    const dims = [
      ['star', 'Aspectos positivos de la formación', `${fmt(cnt(['felicita', 'utilidad', 'busqueda', 'apa'], 'positivo'))} comentarios positivos destacan la utilidad para la carrera, el aprendizaje de búsqueda de fuentes confiables y de citación en APA, y felicitaciones generales.`],
      ['bulb', 'Oportunidades de mejora', `La demanda principal es <b>más práctica, ejemplos y dinamismo</b> (${fmt(cnt(['practica'], 'negativo'))} comentarios de mejora). Le siguen la claridad del contenido (${fmt(cnt(['contenido'], 'negativo'))}), la plataforma y el buscador (${fmt(cnt(['plataforma'], 'negativo'))}) y la duración (${fmt(cnt(['duracion'], 'negativo'))}).`],
      ['users', 'Comentarios sobre los capacitadores', `${fmt(cnt(['capacitador']))} comentarios mencionan al capacitador; el ${fmtPct(pct(cnt(['capacitador'], 'positivo'), cnt(['capacitador'])), 0)} es positivo (claridad, dominio y disposición). Las críticas se refieren sobre todo a la atención simultánea de asistentes presenciales y virtuales.`],
      ['book', 'Contenidos y metodologías', `${fmt(cnt(['contenido', 'practica', 'videos', 'material']))} comentarios hablan de contenidos y metodología. Se valoran los H5P y los ejercicios. Se pide actualizar videos con años de antigüedad, hacerlos más cortos y añadir casos reales.`],
      ['alert', 'Dificultades reportadas', `Conectividad y equipos (${fmt(cnt(['tecnologia']))}), interfaz de Búsqueda Total y bases con acceso restringido (${fmt(cnt(['plataforma'], 'negativo'))}), audio en sesiones híbridas, y estudiantes de transferencia externa que cuestionan la obligatoriedad del Piloso.`],
      ['target', 'Necesidades de capacitación', `${fmt(cnt(['necesidad']))} comentarios piden más cursos o sesiones: uso responsable de la inteligencia artificial, búsqueda avanzada en bases especializadas, escritura académica y más acompañamiento por nivel.`],
      ['calendar', 'Horarios, duración y carga', `${fmt(cnt(['duracion', 'horarios', 'carga'], 'negativo'))} comentarios de mejora mencionan tiempos de entrega, extensión del curso virtual y cruce con la carga de otras asignaturas.`],
      ['chat', 'Recomendaciones de los usuarios', 'Incluir ejercicios aplicados a cada carrera, retroalimentación individual, videos cortos y actualizados, guardar el progreso en el curso virtual, grabar las sesiones y reforzar la difusión de la oferta.'],
    ];
    document.getElementById('vDims').innerHTML = dims.map(([ic, t, p]) => `<div class="h-card"><h4>${C.icon(ic)} ${t}</h4><p>${p}</p></div>`).join('');
  }

  (window.VIEWS = window.VIEWS || []).push({ id: 'voz', title: 'Voz del usuario', order: 7, render });
})();
