import { useEffect, useState } from 'react';
import { obtenerCatalogoCompleto } from '../lib/dataLoader';
import {
  fueResueltoCorrectamente,
  obtenerProgresoLocal,
} from '../lib/localProgress';
import type { Asignatura } from '../types/problemario';

interface HomePageProps {
  onNavigate: (hash: string) => void;
}

interface AsignaturaResumen {
  asignatura: Asignatura;
  totalTemas: number;
  totalEjercicios: number;
  resueltos: number;
  tieneBorradores: boolean;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [items, setItems] = useState<AsignaturaResumen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    obtenerCatalogoCompleto()
      .then((cat) => {
        if (!active) return;
        const progreso = obtenerProgresoLocal();
        const resumen = cat.asignaturas.map((asignatura) => {
          const temasAsig = cat.temas.filter(
            (t) => t.asignatura_id === asignatura.id,
          );
          const ejs = cat.ejerciciosDisponibles.filter(
            (e) => e.asignatura_id === asignatura.id,
          );
          const resueltos = ejs.filter((e) =>
            fueResueltoCorrectamente(progreso, e.ejercicio_version_id),
          ).length;
          return {
            asignatura,
            totalTemas: temasAsig.length,
            totalEjercicios: ejs.length,
            resueltos,
            tieneBorradores: ejs.some((e) => e.estado === 'borrador'),
          };
        });
        setItems(resumen);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('No se pudo cargar el catálogo de asignaturas.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight m-0">
          Problemario Digital Interactivo
        </h1>
        <p className="text-sm m-0" style={{ color: 'var(--color-text-muted)' }}>
          Selecciona una asignatura para practicar ejercicios con pistas,
          retroalimentación inmediata y soluciones paso a paso.
        </p>
      </section>

      {loading && (
        <div
          className="rounded-lg border p-6 text-sm"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-muted)',
          }}
        >
          Cargando asignaturas...
        </div>
      )}

      {error && (
        <div
          className="rounded-lg border p-4 text-sm"
          style={{
            backgroundColor: 'var(--color-error-bg)',
            borderColor: 'var(--color-error-border)',
            color: 'var(--color-error)',
          }}
        >
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-3">
          {items.map(({ asignatura, totalTemas, totalEjercicios, resueltos, tieneBorradores }) => {
            const pct =
              totalEjercicios > 0
                ? Math.round((resueltos / totalEjercicios) * 100)
                : 0;
            return (
              <button
                key={asignatura.id}
                type="button"
                onClick={() => onNavigate(`#/asignatura/${asignatura.id}`)}
                className="w-full text-left rounded-lg border p-4 sm:p-5 space-y-3 transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-semibold m-0">
                        {asignatura.nombre}
                      </h2>
                      {tieneBorradores && (
                        <span
                          className="text-[11px] font-semibold px-2 py-0.5 rounded border"
                          style={{
                            backgroundColor: 'var(--color-draft-bg)',
                            borderColor: 'var(--color-draft-border)',
                            color: 'var(--color-draft)',
                          }}
                        >
                          Borrador
                        </span>
                      )}
                    </div>
                    <p
                      className="text-xs m-0"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      {totalTemas} {totalTemas === 1 ? 'tema' : 'temas'} ·{' '}
                      {totalEjercicios}{' '}
                      {totalEjercicios === 1 ? 'ejercicio' : 'ejercicios'}
                    </p>
                  </div>
                  <span
                    className="text-xs font-medium shrink-0 mt-1"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    Abrir →
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span style={{ color: 'var(--color-text-muted)' }}>
                      Avance local
                    </span>
                    <span className="font-medium">
                      {resueltos}/{totalEjercicios} ({pct}%)
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--color-surface-muted)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: 'var(--color-primary)',
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
