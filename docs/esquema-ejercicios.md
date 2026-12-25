# Esquema de datos: `ejercicios.json` y fuente `.xlsx`

Diseño compatible directamente con las tablas relacionales de **PostgreSQL/Supabase** y con la carga masiva desde un archivo maestro **Excel (`.xlsx`)** validado con Python.

## Principios de diseño

1. **Identidad y versionado inmutable:** Se separan las tablas `ejercicios` (identidad estable) y `ejercicio_versiones` (contenido versionado). **Una versión publicada no se sobrescribe**: cualquier corrección crea una nueva fila en `ejercicio_versiones` con `version` incrementada.
2. **Referencia por versión:** `alternativas`, `intentos` y `eventos_ayuda` referencian `ejercicio_version_id`, preservando con exactitud lo que vio cada estudiante.
3. **Fuente maestra en Excel (`.xlsx`):** Dos hojas principales: **`ejercicios`** (datos del reactivo y su versión) y **`alternativas`** (ligadas a `ejercicio_version_id`). Se elimina `clave` (`A–D`) y se conservan **`orden`** e **`id` estable**.
4. **Eventos de ayuda separados:** En Fase 2, abrir una pista o solución se registra en `eventos_ayuda` (`estudiante_id`, `ejercicio_version_id`, `tipo`, `created_at`). El indicador **"primer intento sin ayuda"** se calcula comparando la fecha del primer intento contra las fechas en `eventos_ayuda`.
5. **Matrícula no única:** En Fase 2, `estudiantes.matricula` **no es `UNIQUE`**, para no bloquear a estudiantes que obtengan un nuevo `auth.uid()` al borrar caché o cambiar de dispositivo.
6. **Entrega segura de respuestas:** `dataLoader.ts` expone `obtenerEjercicio`, `evaluarIntento`, `verPista` y `verSolucion` de forma asíncrona; la pantalla no recibe `es_correcta`, `retroalimentacion` ni `solucion_markdown` antes de tiempo.

---

## Definición de tablas (colecciones)

| Colección | Campos principales | Notas |
| :--- | :--- | :--- |
| `asignaturas` | `id`, `nombre`, `orden`, `activa` | `orden` controla la aparición en pantalla. |
| `temas` | `id`, `asignatura_id`, `nombre`, `orden`, `activo` | Referencia a `asignaturas.id`. |
| `subtemas` | `id`, `tema_id`, `nombre`, `orden`, `activo` | Referencia a `temas.id`. |
| `ejercicios` | `id`, `subtema_id`, `activo` | Identidad estable del reactivo. |
| `ejercicio_versiones` | `id`, `ejercicio_id`, `version`, `enunciado_markdown`, `pista_markdown`, `solucion_markdown`, `dificultad`, `estado` | Inmutable cuando `estado = "publicado"`. |
| `alternativas` | `id`, `ejercicio_version_id`, `texto_latex`, `es_correcta`, `retroalimentacion`, `error_conceptual_tag`, `orden` | Sin `clave`. Exactamente una alternativa con `es_correcta: true` por versión. |

### Tablas operativas adicionales (Fase 2 — Supabase)

| Tabla | Campos principales | Notas |
| :--- | :--- | :--- |
| `estudiantes` | `user_id`, `matricula`, `nombre`, `carrera`, `grupo`, `aviso_privacidad_at`, `created_at` | `matricula` es dato declarado, **no `UNIQUE`**. |
| `intentos` | `id`, `estudiante_id`, `ejercicio_version_id`, `alternativa_id`, `numero_intento`, `tiempo_segundos`, `created_at` | Referencia la versión exacta evaluada. |
| `eventos_ayuda` | `id`, `estudiante_id`, `ejercicio_version_id`, `tipo`, `created_at` | `tipo`: `pista` \| `solucion`. |

---

## Ejemplo completo de `ejercicios.json`

```json
{
  "schema_version": 2,
  "asignaturas": [
    {
      "id": "asig_calc_dif",
      "nombre": "Cálculo Diferencial",
      "orden": 3,
      "activa": true
    }
  ],
  "temas": [
    {
      "id": "tema_derivadas",
      "asignatura_id": "asig_calc_dif",
      "nombre": "Derivadas de funciones algebraicas",
      "orden": 1,
      "activo": true
    }
  ],
  "subtemas": [
    {
      "id": "sub_regla_potencia",
      "tema_id": "tema_derivadas",
      "nombre": "Regla de la potencia",
      "orden": 1,
      "activo": true
    }
  ],
  "ejercicios": [
    {
      "id": "ej_cd_0001",
      "subtema_id": "sub_regla_potencia",
      "activo": true
    }
  ],
  "ejercicio_versiones": [
    {
      "id": "ej_cd_0001_v1",
      "ejercicio_id": "ej_cd_0001",
      "version": 1,
      "enunciado_markdown": "Determina la derivada de la función $f(x) = 3x^4 - 5x^2 + 7$.",
      "pista_markdown": "Aplica la regla $\\frac{d}{dx}(x^n) = n x^{n-1}$ a cada término. Recuerda que la derivada de una constante es $0$.",
      "solucion_markdown": "Derivamos término a término:\n\n$$f'(x) = 3(4x^3) - 5(2x) + 0 = 12x^3 - 10x$$",
      "dificultad": "basico",
      "estado": "publicado"
    }
  ],
  "alternativas": [
    {
      "id": "alt_cd_0001_v1_01",
      "ejercicio_version_id": "ej_cd_0001_v1",
      "texto_latex": "$12x^3 - 10x$",
      "es_correcta": true,
      "retroalimentacion": "Correcto. Aplicaste bien la regla de la potencia en cada término y derivaste la constante como cero.",
      "error_conceptual_tag": null,
      "orden": 1
    },
    {
      "id": "alt_cd_0001_v1_02",
      "ejercicio_version_id": "ej_cd_0001_v1",
      "texto_latex": "$12x^3 - 10x + 7$",
      "es_correcta": false,
      "retroalimentacion": "El término constante $7$ no permanece igual; su derivada es $0$.",
      "error_conceptual_tag": "no_deriva_constante",
      "orden": 2
    },
    {
      "id": "alt_cd_0001_v1_03",
      "ejercicio_version_id": "ej_cd_0001_v1",
      "texto_latex": "$3x^3 - 5x$",
      "es_correcta": false,
      "retroalimentacion": "Restaste 1 a los exponentes, pero faltó multiplicar cada coeficiente por el exponente original.",
      "error_conceptual_tag": "omite_factor_exponente",
      "orden": 3
    },
    {
      "id": "alt_cd_0001_v1_04",
      "ejercicio_version_id": "ej_cd_0001_v1",
      "texto_latex": "$12x^4 - 10x^2$",
      "es_correcta": false,
      "retroalimentacion": "Multiplicaste bien por el exponente, pero olvidaste restar $1$ a cada exponente.",
      "error_conceptual_tag": "no_reduce_exponente",
      "orden": 4
    }
  ]
}
```
