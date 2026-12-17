# Inventario de los informes de referencia y estructura conservada

Este documento registra lo que se revisó en los tres informes de referencia antes de construir el informe consolidado de julio–diciembre de 2026, y dónde quedó cada elemento.

## 1. Dashboard de asistencia 2026-1 (mivallejo-netizen/formacion2026-1)

**Fuentes integradas:** Capacitaciones, talleres y cursos virtuales; Curso Piloso; CRAI en Movimiento (2.144 registros).
**Tecnología:** HTML de un solo archivo con Chart.js 4.4.0.

| Elemento | Se conserva en | Nota |
|---|---|---|
| Filtros: mes, oferta, tipo de usuario, programa, asignatura/facultad, modalidad, limpiar | Pestañas 2 y 3 | Se añade búsqueda por actividad, programa o capacitador |
| KPI: total, actividades distintas, promedio mensual, mes pico, mes más bajo, actividad líder | Pestaña 2 | Se añade usuarios únicos |
| Tendencia mensual con acumulado | Pestaña 2 | — |
| Evolución mensual apilada por oferta | Pestañas 1 y 2 | — |
| Participación % por oferta | Pestaña 2 | — |
| Distribución por modalidad | Pestaña 2 | Misma definición; se añade la modalidad de asistencia |
| Asistencias por tipo de usuario | Pestaña 2 | Mismas categorías |
| Top 10 de actividades | Pestaña 2 | El bottom 10 se retiró por solicitud del CRAI |
| Mapa de calor mes × oferta | Pestaña 2 | — |
| Treemap por actividad (Capacitaciones + Piloso) | Pestaña 2 | Coloreado por oferta |
| Treemap por tipo de información (CRAI en Movimiento) | Pestaña 2 | — |
| Radar comparativo entre ofertas | Pestaña 2 | Normalizado al % de cada oferta |
| Asistencias por tipo de formación | Pestaña 2 | — |
| Hallazgos principales (automáticos) | Pestaña 2 | — |
| Ventana «Programas y asignaturas» con búsqueda | Pestaña 3 | Ahora es una pestaña completa |

## 2. Dashboard de satisfacción 2026-1 (darosero-ops/Informe-usuarios)

**Fuente:** Encuesta de Formación de Usuarios (971 respuestas) y cuadro de 95 solicitudes de sesiones.
**Tecnología:** HTML de un solo archivo con Chart.js 4.4.1.

| Elemento | Se conserva en | Nota |
|---|---|---|
| Filtros por facultad y capacitación | Pestaña 4 | Se añaden capacitador, tipo de usuario y mes |
| KPI: respuestas, satisfacción global, % Excelente, impacto positivo | Pestañas 1 y 4 | Se añaden % Bueno, índice 0–100, IC 95 % y vinculación con la asistencia |
| Distribución por indicador (barras 100 %) | Pestaña 4 | Incluye «Casos prácticos» (nuevo) |
| Satisfacción por indicador | Pestaña 4 | Eje completo de 0 a 100 % |
| Resultado al terminar la capacitación | Pestaña 4 | — |
| Excelencia por línea de capacitación | Pestaña 4 | Marca las líneas con menos de 10 respuestas |
| Satisfacción por programa | Pestañas 4 y 5 | Un solo eje (sin doble eje) |
| Detalle de indicadores (conteos y %) | Pestaña 4 | Se añaden promedio, mediana, moda y desviación estándar |
| Oferta del semestre: sesiones por nivel, capacitador, modalidad, mes, origen | Pestaña 6 | Sesiones, fechas y capacitadores de la plantilla de control; asistentes reconstruidos desde los formularios |
| Seguimiento de solicitudes (tabla con filtros) | Pestaña 6 | — |
| Voz del usuario por temas | Pestaña 7 | Ampliada con sentimiento, Pareto y nubes de palabras |

## 3. Informe Herramientas para estudios de mercados y exportaciones (feb–nov 2026)

**Tecnología:** HTML de un solo archivo con d3.js. Aporta el logotipo institucional y la metodología del índice 0–100.

| Elemento | Se conserva en | Nota |
|---|---|---|
| Índice 0–100 = (promedio − 1) ÷ 3 × 100 | Pestañas 1, 4 y 5 | Generalizado a cualquier escala |
| LegisComex frente a Euromonitor | Pestaña 4 | — |
| Estadísticos por pregunta | Pestaña 4 | — |
| Resultado percibido al terminar | Pestaña 4 | — |
| Perfil de entrada («Cuéntanos sobre ti») | Pestaña 4 | — |
| Sentimiento, Pareto, nube de palabras, voces anonimizadas | Pestaña 7 | — |
| Percepción por programa | Pestaña 5 | — |
| Hallazgos estratégicos y plan de acción | Pestaña 8 | — |
| Metodología y datos | Pestaña 9 | — |
| Embudo de convocatoria, matrícula y certificación | Pestañas 4 y 6 | Convocatoria (dato del CRAI) → correos de bienvenida → matrícula (encuesta inicial «Cuéntanos sobre ti») → al menos un certificado → doble certificación |
