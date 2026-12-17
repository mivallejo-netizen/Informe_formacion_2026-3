# Asistencia y Encuesta de Formación de Usuarios – Julio a Diciembre 2026 | CRAI – UAO

Informe interactivo que integra en un solo dashboard la **asistencia** a las actividades de formación de usuarios y los resultados de las **encuestas de satisfacción** del Centro de Recursos para el Aprendizaje y la Investigación (CRAI) de la Universidad Autónoma de Occidente, para el periodo julio–diciembre de 2026.

Conserva la estructura, los indicadores y la metodología de los informes de referencia de enero–junio de 2026:

- Dashboard de asistencia: <https://mivallejo-netizen.github.io/formacion2026-1/>
- Dashboard de satisfacción: <https://darosero-ops.github.io/Informe-usuarios/>
- Informe del curso Herramientas: <https://mivallejo-netizen.github.io/Herramientas-para-estudios-de-mercados-y-exportaciones/>

## Pestañas

| # | Pestaña | Contenido |
|---|---|---|
| 1 | Resumen ejecutivo | KPI del semestre, participación y calidad, principales resultados y comparativo secundario con enero–junio |
| 2 | Asistencia | Seis filtros más búsqueda; tendencia, oferta, modalidad, tipo de usuario, top 10 de actividades, mapa de calor, treemaps, radar, recurrencia y hallazgos automáticos |
| 3 | Programas y asignaturas | Rankings, búsqueda, mapa de calor programa × oferta, programas con baja participación y tabla consolidada |
| 4 | Encuestas de satisfacción | Encuesta de Formación (con filtros), evaluación del Curso Piloso, y LegisComex y Euromonitor con su encuesta de entrada |
| 5 | Percepción por programa | Excelencia por programa, mapa de calor por dimensión, comparativo por facultad y diferencias de 10 puntos o más |
| 6 | Oferta y gestión | Sesiones por nivel, capacitador, modalidad, mes y origen; tabla de sesiones; seguimiento del Curso Piloso |
| 7 | Voz del usuario | Sentimiento, categorías, Pareto de mejora, temas, nubes de palabras y voces anonimizadas |
| 8 | Hallazgos y plan | Diagnóstico, hallazgos estratégicos priorizados, plan de acción y conclusiones |
| 9 | Metodología y datos | Fuentes, transformaciones, problemas de calidad, definiciones y fórmulas, limitaciones y estructura conservada |

## Estructura del proyecto

```
index.html                 Página principal (estructura y carga de scripts)
css/styles.css             Estilos e identidad visual UAO-CRAI
assets/logo-crai-uao.png   Logotipo institucional (tomado sin modificar del informe Herramientas 2026)
data/dashboard-data.js     DATOS — generado por el ETL; sin datos personales
data/calidad_datos.json    Reporte de calidad y transformaciones del ETL
data/referencia_2026_1.json Indicadores agregados de enero–junio (solo para el comparativo)
data/relacion-oficial.js   Relación oficial del CRAI (formación, solicitudes y CRAI en Movimiento por mes); se edita a mano
content/narrativa.js       TEXTOS del análisis ejecutivo (cifras automáticas; interpretación editable)
js/model.js                CÁLCULOS — decodificación, indicadores y estadísticos
js/components.js           COMPONENTES — gráficos, tablas, mapa de calor, treemap, nube, filtros
js/views/*.js              Una vista por pestaña
js/app.js                  Navegación y arranque
js/vendor/chart.umd.js     Chart.js 4.4.1 (MIT), incluido localmente: no depende de un CDN
etl/build_data.py          ETL: Excel → data/dashboard-data.js
etl/config.py              Archivos esperados y tablas de homologación
etl/qualitative.py         Reglas del análisis cualitativo
etl/plantilla.py           Sesiones desde la plantilla de control de solicitudes
etl/build_reference_2026_1.py  Recalcula los agregados de 2026-1
docs/REFERENCIAS.md        Inventario de lo conservado de los dashboards de referencia
```

Los datos, los cálculos y los componentes visuales están separados: para un nuevo semestre normalmente **no hay que tocar el código de las vistas**.

## Publicar con GitHub Pages

1. Cree un repositorio (por ejemplo `formacion2026-2`) y suba **todo el contenido de esta carpeta** a la raíz, incluido el archivo `.nojekyll`.
2. En el repositorio, entre a **Settings → Pages**.
3. En **Build and deployment** elija **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`. Guarde.
4. Después de uno o dos minutos el informe queda en `https://<usuario>.github.io/<repositorio>/`.

Para verlo en su computador sin publicarlo, basta con abrir `index.html` en el navegador. Si prefiere un servidor local: `python -m http.server` y luego <http://localhost:8000>.

> **No suba a GitHub los archivos Excel originales** ni la carpeta donde los guarde. Contienen nombres, documentos y correos. El repositorio solo necesita los archivos de esta carpeta.

## Actualizar los datos en futuros semestres

**Requisitos:** Python 3.9 o superior y `pip install -r etl/requirements.txt`.

1. **Reúna los archivos Excel** del semestre en una carpeta fuera del repositorio. Los nombres pueden variar, pero deben coincidir con los patrones de `ARCHIVOS` en `etl/config.py`:
   - Asistencia a Capacitaciones, talleres y cursos virtuales
   - Asistencia Curso PILOSO
   - CRAI en Movimiento
   - Cuadro de control del Curso Piloso
   - Encuesta Curso de Formación de Usuarios
   - Encuesta de evaluación Curso Piloso
   - «Cuéntanos sobre ti» del curso Herramientas (además de la encuesta de entrada, es la fuente de participación del Curso Herramientas, que se suma como cuarta oferta en la pestaña Asistencia)
   - Encuesta Herramientas · LegisComex
   - Encuesta Herramientas · Euromonitor
   - Certificados LegisComex y Euromonitor (archivos `*Certificado*LegisComex*.xlsx` y `*Certificado*Euromonitor*.xlsx`)
   - Plantilla de control de formación (`*PLANTILLA*CONTROL*FORMACI*.xlsx`): sesiones, fechas y capacitadores
   - Plantilla de control de solicitudes de formación (opcional, recomendada: es la fuente de las sesiones; su columna «Asistentes» no se usa)
2. **Ajuste el periodo** en `etl/config.py` (`PERIODO` y `MESES`), y el título en `index.html` (etiqueta `<title>` y encabezado `<h1>`).
3. **Ejecute el ETL:**
   ```bash
   python etl/build_data.py --entrada "C:/ruta/a/excels_2027-1"
   ```
   El ETL regenera `data/dashboard-data.js` y `data/calidad_datos.json`, e imprime los valores **sin homologar**. Antes de escribir los datos verifica que no salga ningún documento ni correo.
4. **Revise los valores sin homologar** (pestaña 9 o `data/calidad_datos.json`). Si aparece un programa, una actividad o un capacitador nuevo, añádalo al diccionario correspondiente de `etl/config.py` y vuelva a ejecutar el paso 3.
5. **Si cambian las columnas** de algún formulario, ajuste los índices de columna en la función correspondiente de `etl/build_data.py` (cada fuente tiene su bloque comentado).
6. **Relación oficial del CRAI:** transcriba en `data/relacion-oficial.js` las tres tablas del consolidado del semestre (formación por tipo de usuario, solicitudes de formación y CRAI en Movimiento por canal). El dashboard comprueba que filas y columnas sumen sus totales y concilia automáticamente las cifras con las bases (pestaña 9).
7. **Comparativo semestral (opcional):** para comparar con el semestre anterior, reemplace `data/referencia_2026_1.json` por los agregados del periodo previo. El script `etl/build_reference_2026_1.py` muestra cómo se calcularon.
8. **Revise la narrativa** en `content/narrativa.js`. Las cifras se actualizan solas, pero las interpretaciones deben confirmarse: si un indicador cambió de dirección, ajuste el texto. Revise también las citas de `VOCES` en `etl/config.py`. Deben ser textuales y sin nombres; las que no existan en las nuevas respuestas se descartan solas.
9. **Publique:** haga *commit* y *push* de los archivos cambiados. GitHub Pages se actualiza automáticamente.

## Metodología (resumen)

- **Asistencia ≠ usuario.** Una asistencia es un registro; un usuario único es una persona contada una vez por documento. En el Curso Piloso cada estudiante asiste a **dos capacitaciones** (Nivel A+B y Nivel DHI) y se cuenta una sola vez como usuario.
- **Duplicados:** Piloso = mismo documento y mismo nivel; otras ofertas = mismo documento, actividad y día.
- **Satisfacción global** = % Excelente + Bueno sobre las valoraciones de 6 dimensiones (las mismas de 2026-1). «Casos prácticos» es nueva y se informa aparte.
- **Impacto positivo** = % que aprendió algo nuevo, le resultó útil o aprendió y se divirtió.
- **Índice 0–100** = (promedio − 1) ÷ (máximo − 1) × 100, la metodología del informe Herramientas.
- Los instrumentos con escalas distintas (Formación, Piloso, Herramientas) **no se suman ni se promedian entre sí**.
- **Relación oficial ≠ asistencias depuradas.** La relación oficial del CRAI (1.893) cuenta los registros sin depurar de las tres ofertas, más 65 estudiantes de intercambio; las asistencias depuradas (1.762) son la base del análisis. Ambas se muestran y se concilian, pero no se suman.
- **Sesiones:** se toman de la plantilla de control de solicitudes (85, igual que la relación oficial): fecha, hora, nivel, capacitador, modalidad, solicitante y horas. Su columna «Asistentes» no se usa porque es un valor estimado; los asistentes de cada sesión se calculan con los formularios de asistencia del mismo día, asignados por hora de diligenciamiento.

El detalle completo está en la pestaña **9 · Metodología y datos**.

## Datos y privacidad

El dashboard publica solo cifras agregadas y un identificador consecutivo por persona, que no permite identificarla. No incluye nombres, documentos, correos, contraseñas ni textos completos de comentarios. Las citas de la «Voz del usuario» son breves, anónimas y sin nombres. Se mencionan los nombres del equipo capacitador y de los profesores solicitantes, como en los informes de 2026-1.

## Créditos

CRAI · Centro de Recursos para el Aprendizaje y la Investigación, Universidad Autónoma de Occidente.
Gráficos con [Chart.js](https://www.chartjs.org) 4.4.1 (licencia MIT). Tipografías DM Sans y DM Serif Display (SIL Open Font License), cargadas desde Google Fonts, con tipografías del sistema como respaldo.
