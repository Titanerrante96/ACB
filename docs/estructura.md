# Estructura mínima de carpetas y archivos — Fase 1

Diseño mínimo para el prototipo local con **React + Vite + TypeScript + Tailwind CSS + KaTeX**, leyendo datos desde `ejercicios.json` (sin Supabase aún).

```text
problemario-itesg/
├── AGENTS.md                     # Reglas y arquitectura del proyecto
├── docs/
│   ├── estructura.md             # Este documento
│   └── esquema-ejercicios.md     # Esquema de datos y ejemplo JSON
├── public/
│   ├── data/
│   │   └── ejercicios.json       # Banco local de ejercicios (Fase 1)
│   └── logo-acb.svg              # Logotipo de la Academia de Ciencias Básicas
├── src/
│   ├── main.tsx                  # Punto de entrada (incluye CSS de KaTeX)
│   ├── App.tsx                   # Rutas / vistas principales
│   ├── index.css                 # Tailwind CSS + variables de identidad visual
│   ├── types/
│   │   └── problemario.ts        # Tipos TypeScript alineados con el esquema SQL
│   ├── lib/
│   │   ├── dataLoader.ts         # Contrato asíncrono: obtenerEjercicio, evaluarIntento, verPista, verSolucion
│   │   └── localProgress.ts      # Progreso y eventos de ayuda en localStorage (Modo Invitado)
│   ├── components/
│   │   ├── MathText.tsx          # Renderiza texto Markdown + fórmulas LaTeX/KaTeX
│   │   ├── Layout.tsx            # Encabezado institucional y contenedor mobile-first
│   │   └── ExerciseCard.tsx      # Consume solo datos públicos; solicita pista, evaluación y solución bajo demanda
│   └── pages/
│       ├── HomePage.tsx          # Selección de asignaturas
│       ├── SubjectPage.tsx       # Navegación por temas y subtemas
│       ├── PracticePage.tsx      # Resolución de ejercicios de un subtema
│       └── ProgressPage.tsx      # Resumen local del estudiante (invitado)
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Decisiones clave de esta estructura

1. **Separación de datos y código:** Los reactivos viven en `public/data/ejercicios.json` (generado desde la fuente `.xlsx`), nunca escritos dentro de componentes React.
2. **Transición limpia a Fase 2:** `src/lib/dataLoader.ts` expone exclusivamente cuatro funciones asíncronas: `obtenerEjercicio`, `evaluarIntento`, `verPista` y `verSolucion`. Así, `ExerciseCard.tsx` nunca recibe respuestas correctas ni soluciones antes de tiempo, y en Fase 2 solo se reemplaza la implementación interna por Supabase RPC sin reescribir las pantallas.
3. **Alcance ajustado a Fase 1:** `PrivacyNotice.tsx` pasa a **Fase 2**, cuando realmente se habilite el registro formativo y se soliciten datos personales.
4. **Simplicidad mantenible:** Sin carpetas anidadas innecesarias, fácil de navegar desde VS Code o GitHub Desktop.
