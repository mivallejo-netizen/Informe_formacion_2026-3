/* =========================================================================
   model.js — capa de cálculo. No toca el DOM.
   Decodifica las tablas compactas de data/dashboard-data.js y expone
   funciones puras para indicadores, estadísticos y agregaciones.
   ========================================================================= */
(function () {
  'use strict';
  const RAW = window.DASHBOARD_DATA;

  /** Decodifica una tabla {f, d, r} a un arreglo de objetos. */
  function decode(t) {
    if (!t) return [];
    const { f, d = {}, r } = t;
    return r.map(row => {
      const o = {};
      f.forEach((k, i) => {
        let v = row[i];
        const dict = d[k];
        if (dict && Array.isArray(v)) v = v.map(x => (typeof x === 'number' ? dict[x] : x));
        else if (dict && typeof v === 'number') v = dict[v];
        o[k] = v;
      });
      return o;
    });
  }

  const MESES = RAW.meta.meses; // {7:"Julio",...}
  const MES_NUMS = Object.keys(MESES).map(Number).sort((a, b) => a - b);
  const MES_CORTO = { 7: 'Jul', 8: 'Ago', 9: 'Sep', 10: 'Oct', 11: 'Nov', 12: 'Dic' };

  const asistencia = decode(RAW.asistencia).map(a => ({ ...a, mesNombre: MESES[a.me] }));
  const sesiones = decode(RAW.sesiones);
  const formacion = decode(RAW.encuesta.formacion);
  const pilosoEnc = decode(RAW.encuesta.piloso.rows);
  const herramientas = Object.fromEntries(Object.entries(RAW.encuesta.herramientas).map(([k, v]) => [k, decode(v)]));
  const entrada = decode(RAW.encuesta.entrada);
  const herrCert = decode(RAW.encuesta.herramientas_cert);
  const pilosoControl = decode(RAW.piloso_control.estudiantes);
  const comentarios = decode(RAW.cualitativo.comentarios);

  // ----------------------------------------------------------------- utilidades
  const fmt = (n, dec = 0) => { if (typeof dec !== 'number') dec = 0; return (n == null || isNaN(n)) ? '—' :
    Number(n).toLocaleString('es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec }); };
  const pct = (a, b) => (b ? (100 * a) / b : NaN);
  const fmtPct = (v, dec = 1) => (v == null || isNaN(v)) ? '—' : fmt(v, dec) + ' %';
  const countBy = (rows, key) => {
    const m = new Map();
    rows.forEach(r => { const k = (typeof key === 'function' ? key(r) : r[key]) ?? 'Sin dato'; m.set(k, (m.get(k) || 0) + 1); });
    return m;
  };
  const sortEntries = (m, desc = true) => [...m.entries()].sort((a, b) => desc ? b[1] - a[1] : a[1] - b[1]);
  const uniq = (arr) => [...new Set(arr)];
  const uniqueUsers = rows => new Set(rows.filter(r => r.u > 0).map(r => r.u)).size;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ----------------------------------------------------------------- estadística
  function stats(vals) {
    const v = vals.filter(x => x != null && !isNaN(x)).sort((a, b) => a - b);
    const n = v.length;
    if (!n) return { n: 0 };
    const mean = v.reduce((s, x) => s + x, 0) / n;
    const median = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
    const freq = countBy(v, x => x);
    const mode = sortEntries(freq)[0][0];
    const sd = n > 1 ? Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1)) : 0;
    return { n, mean, median, mode, sd };
  }
  /** Intervalo de confianza de Wilson al 95 % para una proporción (en %). */
  function wilson(k, n, z = 1.96) {
    if (!n) return [NaN, NaN];
    const p = k / n, d = 1 + z * z / n;
    const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
    return [100 * Math.max(0, c - h), 100 * Math.min(1, c + h)];
  }
  /** Índice 0–100 de una escala 1..max: (promedio − 1) / (max − 1) × 100 (metodología del informe Herramientas). */
  const index100 = (mean, max) => ((mean - 1) / (max - 1)) * 100;

  // ----------------------------------------------------------------- encuesta de formación
  const CATS = ['Excelente', 'Bueno', 'Regular', 'Deficiente'];
  const SCORE = { Excelente: 4, Bueno: 3, Regular: 2, Deficiente: 1 };
  const ITEMS = RAW.encuesta.items;                      // [{k,n,comparable}]
  const ITEMS_GLOBAL = ITEMS.filter(i => i.comparable);  // los 6 de la metodología 2026-1
  const POSITIVOS = ['Aprendió algo nuevo', 'Le resultó útil', 'Aprendió y se divirtió'];

  /** Indicadores de la encuesta de formación para un subconjunto de respuestas. */
  function survey(rows) {
    const porItem = ITEMS.map(it => {
      const c = { Excelente: 0, Bueno: 0, Regular: 0, Deficiente: 0 };
      const scores = [];
      rows.forEach(r => { const v = r[it.k]; if (c[v] != null) { c[v]++; scores.push(SCORE[v]); } });
      const n = scores.length, st = stats(scores);
      return {
        ...it, counts: c, N: n,
        sat: pct(c.Excelente + c.Bueno, n), exc: pct(c.Excelente, n), bueno: pct(c.Bueno, n),
        reg: pct(c.Regular, n), def: pct(c.Deficiente, n),
        idx: n ? index100(st.mean, 4) : NaN, st,
      };
    });
    let tot = 0, sat = 0, exc = 0, bue = 0, sum = 0;
    porItem.filter(i => i.comparable).forEach(i => {
      tot += i.N; sat += i.counts.Excelente + i.counts.Bueno; exc += i.counts.Excelente; bue += i.counts.Bueno;
      sum += i.counts.Excelente * 4 + i.counts.Bueno * 3 + i.counts.Regular * 2 + i.counts.Deficiente;
    });
    const pos = rows.filter(r => POSITIVOS.includes(r.resultado)).length;
    return {
      n: rows.length, porItem, valoraciones: tot,
      sat: pct(sat, tot), exc: pct(exc, tot), bueno: pct(bue, tot),
      satCI: wilson(sat, tot), excCI: wilson(exc, tot),
      idx: tot ? index100(sum / tot, 4) : NaN,
      impacto: pct(pos, rows.length), impactoN: pos,
      vinculadas: rows.filter(r => r.vinculada).length,
    };
  }

  // ----------------------------------------------------------------- evaluación Piloso
  function pilosoSurvey(rows) {
    const esc = RAW.encuesta.piloso.escalas;
    const items = Object.entries(esc).map(([k, e]) => {
      const vals = rows.map(r => r[k]).filter(v => v != null);
      const st = stats(vals);
      const top2 = vals.filter(v => v >= e.max - 1).length;
      const dist = e.labels.map((lab, i) => ({ lab, n: vals.filter(v => v === e.max - i).length }));
      return { k, n: e.n, max: e.max, labels: e.labels, st, idx: st.n ? index100(st.mean, e.max) : NaN, top2: pct(top2, vals.length), dist, N: vals.length };
    });
    const sino = Object.entries(RAW.encuesta.piloso.sino).map(([k, n]) => {
      const vals = rows.map(r => r[k]).filter(v => v != null);
      return { k, n, si: pct(vals.filter(v => v === 1).length, vals.length), N: vals.length };
    });
    const idxGlobal = items.reduce((s, i) => s + (isNaN(i.idx) ? 0 : i.idx), 0) / items.filter(i => !isNaN(i.idx)).length;
    return { n: rows.length, items, sino, idx: idxGlobal };
  }

  // ----------------------------------------------------------------- Herramientas
  const SCORE_ACUERDO = { 'Totalmente de acuerdo': 5, 'De acuerdo': 4, 'Ni de acuerdo ni en desacuerdo': 3, 'En desacuerdo': 2, 'Totalmente en desacuerdo': 1 };
  function herrSurvey(rows) {
    const q = [['material', 'Material de apoyo'], ['contenido', 'Contenidos y temáticas'], ['pertinencia', 'Pertinencia para la asignatura']].map(([k, n]) => {
      const vals = rows.map(r => SCORE[r[k]]).filter(Boolean);
      const st = stats(vals);
      const c = Object.fromEntries(CATS.map(x => [x, rows.filter(r => r[k] === x).length]));
      return { k, n, N: vals.length, st, idx: index100(st.mean, 4), exc: pct(c.Excelente, vals.length), sat: pct(c.Excelente + c.Bueno, vals.length), counts: c, max: 4 };
    });
    const ad = rows.map(r => SCORE_ACUERDO[r.adapta]).filter(Boolean);
    const sta = stats(ad);
    q.push({ k: 'adapta', n: 'Se adapta a las necesidades del entorno', N: ad.length, st: sta, idx: index100(sta.mean, 5),
      exc: pct(rows.filter(r => r.adapta === 'Totalmente de acuerdo').length, ad.length),
      sat: pct(rows.filter(r => ['Totalmente de acuerdo', 'De acuerdo'].includes(r.adapta)).length, ad.length), max: 5 });
    const allScores = []; // índice global: promedio de índices de las 4 preguntas
    const idx = q.reduce((s, x) => s + x.idx, 0) / q.length;
    const tot = q.slice(0, 3).reduce((s, x) => s + x.N, 0);
    const sat = q.slice(0, 3).reduce((s, x) => s + x.counts.Excelente + x.counts.Bueno, 0);
    const exc = q.slice(0, 3).reduce((s, x) => s + x.counts.Excelente, 0);
    return { n: rows.length, q, idx, sat: pct(sat, tot), exc: pct(exc, tot), impacto: pct(rows.filter(r => POSITIVOS.includes(r.resultado)).length, rows.length) };
  }


  // ----------------------------------------------------------------- indicadores del semestre (contexto para la narrativa)
  function kpiSemestre() {
    const A = asistencia, ref = RAW.referencia_2026_1;
    const of = k => A.filter(a => a.fu === k);
    const PIL = 'Curso Piloso', CAP = 'Capacitaciones, Talleres y Cursos Virtuales', MOV = 'CRAI en Movimiento', HER = 'Curso Herramientas para estudios de mercados y exportaciones';
    const S = survey(formacion), PS = pilosoSurvey(pilosoEnc);
    const H = { LegisComex: herrSurvey(herramientas.LegisComex), Euromonitor: herrSurvey(herramientas.Euromonitor) };
    const porMes = countBy(A, 'me');
    const mesPico = [...porMes.entries()].sort((a, b) => b[1] - a[1])[0];
    const progs = sortEntries(countBy(A.filter(a => a.pr !== 'Sin dato'), 'pr'));
    const conProg = A.filter(a => a.pr !== 'Sin dato').length;
    const capMNI = of(CAP).filter(a => a.pr === 'Mercadeo y Negocios Internacionales').length;
    const per = new Map(); A.forEach(a => { if (a.u > 0) { if (!per.has(a.u)) per.set(a.u, new Set()); per.get(a.u).add(a.fu); } });
    const multi = [...per.values()].filter(x => x.size > 1).length;
    const pc = pilosoControl, cert = pc.filter(r => r.cert).length;
    const profCert = uniq(pc.map(r => r.prof)).map(p => { const rr = pc.filter(r => r.prof === p); return { p, v: pct(rr.filter(r => r.cert).length, rr.length), n: rr.length }; });
    const negC = comentarios.filter(c => c.s === 'negativo');
    const temaNeg = sortEntries(countBy(negC.flatMap(c => c.t.filter(t => t !== 'felicita' && t !== 'otros')), x => x));
    const TEMA = Object.fromEntries(RAW.cualitativo.temas.map(t => [t.k, t.n]));
    const item = k => S.porItem.find(i => i.k === k);
    const itemsOrd = S.porItem.slice().sort((a, b) => b.exc - a.exc);
    const excCurso = uniq(formacion.map(r => r.curso)).map(c => { const rr = formacion.filter(r => r.curso === c); return { c, n: rr.length, exc: survey(rr).exc }; }).filter(x => x.n >= 30).sort((a, b) => b.exc - a.exc);
    const actCnt = sortEntries(countBy(A, 'ac'));
    const conMa = A.filter(a => a.ma === 'Virtual' || a.ma === 'Presencial');
    const ses = sesiones, sesCap = ses.filter(s => s.oferta !== 'Curso Piloso');
    const R = ref ? {
      asist: ref.asistencia.total, pil: ref.asistencia.por_fuente[PIL], cap: ref.asistencia.por_fuente[CAP], mov: ref.asistencia.por_fuente[MOV],
      act: ref.asistencia.actividades_distintas, enc: ref.encuesta.respuestas, sat: ref.encuesta.satisfaccion_global, exc: ref.encuesta.excelente, imp: ref.encuesta.impacto_positivo,
      porAct: ref.asistencia.por_actividad, porItem: ref.encuesta.por_item, porTU: ref.asistencia.por_tipo_usuario,
    } : null;
    const rawPil = (RAW.meta.fuentes.find(f => f.clave === 'asist_piloso') || {}).registros_brutos;
    return {
      asist: A.length, uu: uniqueUsers(A), pil: of(PIL).length, cap: of(CAP).length, mov: of(MOV).length, her: of(HER).length, uuHer: uniqueUsers(of(HER)),
      asistComp: A.length - of(HER).length,
      uuPil: uniqueUsers(of(PIL)), uuCap: uniqueUsers(of(CAP)), uuMov: uniqueUsers(of(MOV)), rawPil,
      actividades: new Set(A.map(a => a.ac)).size, multi,
      mesPico: mesPico ? MESES[mesPico[0]] : '—', mesPicoN: mesPico ? mesPico[1] : 0,
      agoSep: pct((porMes.get(8) || 0) + (porMes.get(9) || 0), A.length),
      pilAgoSep: pct(of(PIL).filter(a => a.me === 8 || a.me === 9).length, of(PIL).length),
      virtual: pct(conMa.filter(a => a.ma === 'Virtual').length, conMa.length),
      pilVirtual: pct(of(PIL).filter(a => a.ma === 'Virtual').length, of(PIL).length),
      capPresencial: pct(of(CAP).filter(a => a.ma === 'Presencial').length, of(CAP).length),
      primerSem: pct(A.filter(a => a.tu === 'Estudiantes Primer Semestre').length, A.length),
      posgrado: A.filter(a => /Maestr|Especializ|Doctor|Posgrado/.test(a.tu)).length,
      profes: A.filter(a => a.tu === 'Profesores').length,
      nProgs: progs.length, topProg: progs[0] ? progs[0][0] : '—', topProgN: progs[0] ? progs[0][1] : 0, topProgShare: progs[0] ? pct(progs[0][1], conProg) : NaN,
      top3Share: pct(progs.slice(0, 3).reduce((t, x) => t + x[1], 0), conProg),
      capMNIshare: pct(capMNI, of(CAP).length),
      lowProgs: progs.filter(([p, n]) => n <= 10 && !/^(Maestr|Especial|Doctor)/.test(p)).map(x => x[0]),
      actTop: actCnt[0], actCap: sortEntries(countBy(of(CAP), 'ac')), movTop: sortEntries(countBy(of(MOV), 'ac')).slice(0, 3),
      sesiones: ses.length, sesCap: sesCap.length, sesPil: ses.length - sesCap.length,
      sesDoc: sesCap.filter(s => s.origen === 'Solicitada por docente').length,
      sesConReg: ses.filter(s => s.asistentes > 0).length,
      asisSes: ses.filter(s => s.asistentes > 0).length ? ses.reduce((t, s) => t + s.asistentes, 0) / ses.filter(s => s.asistentes > 0).length : 0,
      horas: ses.reduce((t, s) => t + (s.horas || 0), 0),
      sesFuente: (RAW.sesiones_meta || {}).fuente || 'reconstruidas',
      sesVirtual: pct(ses.filter(s => s.modalidad === 'Virtual').length, ses.length),
      encForm: formacion.length, encPil: pilosoEnc.length, encHerr: herramientas.LegisComex.length + herramientas.Euromonitor.length, entrada: entrada.length,
      sat: S.sat, exc: S.exc, bueno: S.bueno, impacto: S.impacto, idx: S.idx, vinc: pct(S.vinculadas, S.n), satCI: S.satCI,
      itemTop: itemsOrd[0], itemLow: itemsOrd[itemsOrd.length - 1], itemLow2: itemsOrd[itemsOrd.length - 2], casos: item('casos'), capacitador: item('capacitador'),
      excCurso, independencia: pct(formacion.filter(r => r.independencia === 'Si').length, formacion.length),
      motiva: pct(formacion.filter(r => r.motiva === 'Si').length, formacion.length),
      conocAlto: pct(formacion.filter(r => r.conocimiento === 'Alto').length, formacion.length),
      pilIdx: PS.idx, pilItems: PS.items, pilSino: PS.sino,
      pilRec: PS.items.find(i => i.k === 'recomienda').top2, pilRecLow: pct(pilosoEnc.filter(r => r.recomienda <= 2).length, pilosoEnc.length),
      pilPert: PS.items.find(i => i.k === 'pertinencia').top2, pilMet: PS.items.find(i => i.k === 'metodologia').top2,
      pilCoh: PS.items.find(i => i.k === 'coherencia').top2, pilPertCOYE: PS.items.find(i => i.k === 'pertCOYE'),
      pilNoticias: PS.sino.find(i => i.k === 'noticias').si,
      H, pilInsc: pc.length, pilCert: cert, pilCertPct: pct(cert, pc.length), pilBD: pct(pc.filter(r => r.bd).length, pc.length),
      pilPrest: pct(pc.filter(r => r.prestamo).length, pc.length), pilAmbos: pc.filter(r => r.fA && r.fD).length,
      profLow: profCert.filter(x => x.v < 60).sort((a, b) => a.v - b.v), profHigh: profCert.filter(x => x.v >= 85).length, nProf: profCert.length,
      coment: comentarios.length, negPct: pct(negC.length, comentarios.length), posPct: pct(comentarios.filter(c => c.s === 'positivo').length, comentarios.length),
      temaNeg: temaNeg.slice(0, 5).map(([k, n]) => ({ k, n: TEMA[k], c: n, p: pct(n, negC.length) })),
      hCert: herrCert.length ? (() => { const ini = herrCert.filter(r => r.inicio); const any = herrCert.filter(r => r.L || r.E);
        return { ini: ini.length, L: herrCert.filter(r => r.L).length, E: herrCert.filter(r => r.E).length, ambos: herrCert.filter(r => r.L && r.E).length, any: any.length,
          pctAny: pct(any.length, ini.length), pctAmbos: pct(herrCert.filter(r => r.L && r.E).length, ini.length), soloIni: ini.filter(r => !r.L && !r.E).length }; })() : null,
      entradaBasico: pct(entrada.filter(e => e.experiencia !== 'Intermedio/Avanzado').length, entrada.length),
      entradaComplementar: pct(entrada.filter(e => /Complementar/.test(e.motivo)).length, entrada.length),
      OFI: oficial(),
      R, d: R ? {
        asist: pct(A.length - of(HER).length - R.asist, R.asist), pil: pct(of(PIL).length - R.pil, R.pil), cap: pct(of(CAP).length - R.cap, R.cap), mov: pct(of(MOV).length - R.mov, R.mov),
        sat: S.sat - R.sat, exc: S.exc - R.exc, imp: S.impacto - R.imp,
      } : null,
    };
  }


  // ----------------------------------------------------------------- relación oficial del CRAI (fuente agregada)
  function oficial() {
    const OF = window.RELACION_OFICIAL;
    if (!OF) return null;
    const checks = [];
    ['formacion', 'solicitudes', 'movimiento'].forEach(k => {
      const t = OF[k];
      t.filas.forEach(([n, v, tot]) => { const s = v.reduce((a, b) => a + b, 0); if (s !== tot) checks.push(`${k} · ${n}: la fila suma ${s} y el total dice ${tot}`); });
      OF.meses.forEach((m, i) => { const s = t.filas.reduce((a, f) => a + f[1][i], 0); if (s !== t.totalMes[i]) checks.push(`${k} · ${MESES[m]}: la columna suma ${s} y el total dice ${t.totalMes[i]}`); });
      const st = t.totalMes.reduce((a, b) => a + b, 0); if (st !== t.total) checks.push(`${k}: los meses suman ${st} y el total dice ${t.total}`);
    });
    // Conciliación mensual: relación oficial vs bases (brutas y depuradas)
    const B = RAW.conciliacion || {};
    const brutoMes = m => Object.values(B.brutos_mes || {}).reduce((a, o) => a + (o[m] || 0), 0);
    const HER = 'Curso Herramientas para estudios de mercados y exportaciones'; // el curso Herramientas no figura en la relación oficial
    const depMes = m => asistencia.filter(a => a.me === m && a.fu !== HER).length;
    const movMes = m => ((B.brutos_mes || {})['CRAI en Movimiento'] || {})[m] || 0;
    const porMes = OF.meses.map((m, i) => ({ m, mes: MESES[m], oficial: OF.formacion.totalMes[i], bruto: brutoMes(m), depurado: depMes(m),
      intercambio: OF.formacion.filas.find(f => /intercambio/i.test(f[0]))[1][i], movOf: OF.movimiento.totalMes[i], movBruto: movMes(m), solicitudes: OF.solicitudes.totalMes[i],
      sesiones: sesiones.filter(s => s.mes === m).length }));
    // Conciliación por tipo de usuario
    const MAP = [
      ['Estudiantes primer semestre', ['Estudiantes Primer Semestre']],
      ['Estudiantes otros semestres', ['Estudiantes Otros Semestres', 'Estudiantes de Posgrado (sin programa)']],
      ['Estudiantes de especializaciones', ['Estudiantes de Especializaciones']],
      ['Estudiantes de maestría', ['Estudiantes de Maestría']],
      ['Estudiantes de doctorado', ['Estudiantes de Doctorado']],
      ['Estudiantes de intercambio', []],
      ['Profesores', ['Profesores']], ['Administrativos', ['Administrativos']], ['Egresados', ['Egresados']], ['Invitados/PIB', ['Invitados/PIB']],
    ];
    const bt = B.brutos_tu || {};
    const porTU = MAP.map(([n, cats]) => ({ n, oficial: (OF.formacion.filas.find(f => f[0] === n) || [0, 0, 0])[2],
      bruto: cats.reduce((a, c) => a + (bt[c] || 0), 0), depurado: asistencia.filter(a => a.fu !== HER && cats.includes(a.tu)).length }));
    const brutoTotal = Object.values(B.brutos_mes || {}).reduce((a, o) => a + Object.values(o).reduce((x, y) => x + y, 0), 0);
    return { OF, checks, porMes, porTU, brutoTotal };
  }

  // ----------------------------------------------------------------- API
  window.M = {
    RAW, HERR_CONV: (RAW.encuesta || {}).herramientas_conv || null, MESES, MES_NUMS, MES_CORTO, CATS, SCORE, ITEMS, ITEMS_GLOBAL, POSITIVOS,
    asistencia, sesiones, formacion, pilosoEnc, herramientas, entrada, herrCert, pilosoControl, comentarios,
    fmt, pct, fmtPct, countBy, sortEntries, uniq, uniqueUsers, esc, stats, wilson, index100,
    survey, pilosoSurvey, herrSurvey, decode, kpiSemestre, oficial,
  };
})();
