# Problemario Digital Interactivo — ITESG

Directrices arquitectónicas, funcionales, de seguridad y de datos del proyecto institucional para la **Academia de Ciencias Básicas** del **Instituto Tecnológico Superior de Guanajuato (ITESG), México**.

---

## 1. Perfil del proyecto y antecedentes

- **Responsable:** Docente e investigador del ITESG, con formación en ingeniería química, modelado matemático, simulación y optimización. Usa Python, Excel/CSV y herramientas técnicas con comodidad, pero no es desarrollador de software profesional.
- **Estilo de comunicación:** Explicaciones claras, directas y sin jerga innecesaria. Priorizar soluciones robustas, simples y mantenibles durante los próximos 5+ años.
- **Antecedente:** Se inició un prototipo en Emergent (React + backend propio en Python + MongoDB), pero presentaba bloqueos de exportación y dependencia de créditos. Se decidió descartar ese código y reconstruir desde cero con propiedad total del repositorio (Git/GitHub), costos mínimos y cero dependencia de créditos para operar.

---

## 2. Arquitectura tecnológica definitiva

- **Frontend:** React + Vite + TypeScript + Tailwind CSS + KaTeX (compilación estática, mobile-first, renderizado matemático ultrarrápido).
- **Base de datos, API y autenticación:** Supabase (PostgreSQL) con Row Level Security (RLS).
- **Decisión clave:** No se usará backend propio en Python ni MongoDB. Supabase provee la base relacional, la autenticación y la API REST/RPC directamente.
- **Rol de Python:** Únicamente como herramienta **local** para validar e importar masivamente bancos de ejercicios desde archivos **Excel (`.xlsx`)** con hojas `ejercicios` y `alternativas` (verificar columnas, IDs estables, delimitadores LaTeX balanceados y exactamente una respuesta correcta por reactivo).
- **Alojamiento previsto:** Cloudflare Pages o Vercel para el frontend (despliegue automático desde GitHub). Supabase Cloud para pruebas/piloto, con posibilidad futura de auto-alojarlo con Docker en un servidor institucional del ITESG.
- **Herramientas en computadora (cuando se pase a PC):** Visual Studio Code, Node.js (LTS) y GitHub Desktop.

---

## 3. Experiencia visual e identidad

- **Estética:** Profesional, minimalista, moderna, limpia e institucional (estilo editorial/suizo, espacios en blanco, sin saturación visual).
- **Identidad visual:** Se cuenta con paleta de colores y logotipo de la Academia de Ciencias Básicas (integración mediante Tailwind CSS).
- **Prohibido:** Interfaces infantiles, gamificación excesiva, plantillas genéricas sobrecargadas o adornos innecesarios.
- **Responsividad:** 100% adaptable a teléfonos móviles (prioridad alta, ya que los estudiantes practicarán principalmente desde su celular).

---

## 4. Requerimientos funcionales completos

### A. Módulo de estudiantes
- Navegación por asignaturas iniciales: **Aritmética**, **Álgebra**, **Cálculo Diferencial** y **Cálculo Integral**.
- Estructura extensible para agregar nuevas asignaturas, temas y subtemas desde datos, sin reconstruir la aplicación.
- Ejercicios interactivos de opción múltiple (4 alternativas inicialmente) con soporte completo para LaTeX/KaTeX.
- Pistas conceptuales desplegables.
- Retroalimentación específica según la alternativa seleccionada.
- Varios intentos permitidos por ejercicio.
- Soluciones explicadas paso a paso.

### B. Seguimiento individual del estudiante
Cada estudiante puede consultar su progreso por asignatura, tema y subtema:
- Ejercicios disponibles vs. practicados.
- Ejercicios resueltos correctamente.
- Ejercicios revisados mediante solución.
- Número de intentos realizados.
- Porcentaje de avance.

### C. Panel docente (protegido)
- Consulta de estudiantes registrados.
- Filtros por asignatura, grupo, tema y subtema.
- Visualización de progreso individual y grupal.
- Identificación de errores conceptuales frecuentes (agrupados por distractor/etiqueta).
- Consulta de intentos, uso de pistas y consulta de soluciones (con fecha y hora vía `eventos_ayuda`).
- Exportación de reportes filtrados a CSV y Excel (`.xlsx`) directamente desde el navegador.

---

## 5. Seguridad, acceso y privacidad (LFPDPPP)

Se separan claramente tres niveles de acceso:

1. **Modo Invitado:** Sin registro; el progreso se guarda únicamente en `localStorage` del navegador.
2. **Modo Práctica Formativa (sin contraseñas):** Registro rápido con matrícula, nombre, carrera y grupo utilizando **Supabase Anonymous Sign-Ins** y políticas **RLS basadas en `auth.uid()`**.
   - La sesión anónima conserva el acceso en el navegador sin pedir contraseña cada vez.
   - **La matrícula es un dato declarado, no una identidad verificada, y NO es `UNIQUE`** (si el estudiante borra caché o cambia de dispositivo, obtiene un nuevo `auth.uid()` y puede volver a registrarse sin error; el panel docente gestiona posibles duplicados).
   - Debe mostrar un aviso discreto indicando que es práctica formativa y **no** evidencia calificable.
   - **Aviso de privacidad obligatorio (Fase 2):** Antes de solicitar cualquier dato personal (matrícula, nombre, carrera, grupo), se debe mostrar un aviso de privacidad conforme a la **LFPDPPP (México)** con aceptación explícita.
3. **Modo Docente (autenticado):** Acceso protegido mediante Supabase Auth (correo y contraseña). **El rol docente se verifica exclusivamente en la tabla `docentes`** (nunca solo en el frontend ni en metadatos editables por el usuario). A futuro, la arquitectura permite activar Magic Link al correo institucional para estudiantes si alguna evaluación requiere verificar identidad.

### Reglas críticas de seguridad (RLS y entrega de respuestas en Supabase)
- Ningún estudiante ni usuario anónimo puede leer los registros o estadísticas de otros estudiantes por matrícula.
- Los usuarios anónimos solo pueden insertar y consultar sus propios datos usando `auth.uid()`.
- Solo docentes autenticados y verificados en la tabla `docentes` pueden leer datos globales y exportarlos.
- **Protección de respuestas desde el contrato de datos:** `dataLoader.ts` expone funciones asíncronas (`obtenerEjercicio`, `evaluarIntento`, `verPista`, `verSolucion`). La pantalla no recibe respuestas correctas (`es_correcta`), retroalimentación de evaluación ni soluciones antes de tiempo. En Fase 2, estas operaciones se ejecutan en el servidor (vistas restringidas o funciones RPC en PostgreSQL) registrando los eventos en `eventos_ayuda`.
- Considerar protección de datos académicos personales (LFPDPPP en México) y respaldos periódicos.

---

## 6. Modelo de datos y analítica educativa

La base de datos PostgreSQL almacena información estructurada para apoyar investigación educativa futura (sin implementar IA avanzada todavía, pero dejando los datos limpios para ello):

- **`asignaturas`**, **`temas`**, **`subtemas`**: Jerarquía curricular extensible con IDs estables.
- **`ejercicios`**: Identidad estable del reactivo (`id`, `subtema_id`, `activo`, `created_at`).
- **`ejercicio_versiones`**: Versión inmutable del contenido ligada a `ejercicio_id` (`id`, `ejercicio_id`, `version`, `enunciado_markdown`, `pista_markdown`, `solucion_markdown`, `dificultad`, `estado`: `borrador` / `publicado`, `created_at`). **Una versión publicada nunca se sobrescribe**; cualquier corrección genera una nueva versión.
- **`alternativas`**: ID estable, ligada a `ejercicio_version_id`, `texto_latex`, `es_correcta`, `retroalimentacion`, `error_conceptual_tag` y `orden` (sin campo `clave`).
- **`estudiantes`**: `user_id` (`auth.uid()`), `matricula` (dato declarado, **NO `UNIQUE`**), nombre, carrera, grupo, fecha de aceptación del aviso de privacidad y fecha de alta.
- **`intentos`**: estudiante, `ejercicio_version_id`, `alternativa_id`, `numero_intento`, `tiempo_segundos` y `created_at`.
- **`eventos_ayuda`**: estudiante, `ejercicio_version_id`, `tipo` (`pista` / `solucion`) y fecha/hora (`created_at`).
- **`docentes`**: `user_id` (`auth.uid()`), correo institucional, rol/permisos y estado activo (fuente única de verificación del rol docente).

### Notas analíticas y de integridad clave
- Separar **`ejercicios`** de **`ejercicio_versiones`** (y referenciar la versión desde `alternativas`, `intentos` y `eventos_ayuda`) garantiza que corregir o mejorar un reactivo nunca corrompa el historial ni los análisis longitudinales.
- El indicador **"primer intento sin ayuda"** se calcula comparando la fecha/hora del primer intento en `intentos` contra las fechas registradas en `eventos_ayuda` para ese estudiante y versión.

---

## 7. Administración de bancos de problemas

- Nunca editar ejercicios dentro del código fuente.
- Usar un archivo maestro **Excel (`.xlsx`)** con dos hojas relacionadas: **`ejercicios`** y **`alternativas`** (IDs estables, `version` y `orden`, sin campo `clave`), que un script local en Python valida y convierte a JSON o carga a Supabase.
- En Fase 4 se agregará un importador visual de `.xlsx`/CSV en el panel docente.

---

## 8. Plan de implementación por fases

- **Fase 1 (Prototipo local):** Estructura de carpetas limpia, identidad visual institucional, navegación móvil, motor de ejercicios con KaTeX, `dataLoader.ts` con contrato asíncrono (`obtenerEjercicio`, `evaluarIntento`, `verPista`, `verSolucion`) y datos leídos de `ejercicios.json` (sin Supabase ni aviso de privacidad aún).
- **Fase 2 (Base relacional y carga masiva):** Tablas SQL en Supabase con `ejercicio_versiones`, `eventos_ayuda`, `matricula` no `UNIQUE`, RLS (`auth.uid()`), Supabase Anonymous Sign-Ins, verificación docente en `docentes`, entrega protegida de respuestas/soluciones desde servidor, script validador en Python para `.xlsx`, componente `PrivacyNotice` obligatorio antes del registro formativo, modo invitado y seguimiento individual.
- **Fase 3 (Panel docente y piloto):** Autenticación docente, dashboard de filtros y errores conceptuales, exportación CSV/Excel, despliegue en Cloudflare Pages/Vercel y piloto con 1–3 grupos reales.
- **Fase 4 (Escala institucional):** Respaldos automatizados, evaluación de auto-alojamiento institucional en ITESG, importador visual y eventual analítica avanzada/IA sobre datos reales limpios.
