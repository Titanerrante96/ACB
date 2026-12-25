import { useEffect, useState } from 'react';
import { obtenerCatalogoCompleto } from '../lib/dataLoader';
import {
  fueResueltoCorrectamente,
  obtenerProgresoLocal,
  vioSolucionLocal,
} from '../lib/localProgress';
import type { Asignatura, Subtema, Tema } from '../types/problemario';

interface SubjectPageProps {
  asignaturaId: string;
  onNavigate: (hash: string) => void;
}

interface SubtemaVista {
  subtema: Subtema;
  total: number;
  resueltos: number;
  solucionesVistas: number;
  tieneBorradores: boolean;
}

interface TemaVista {
  tema: Tema;
  subtemas: SubtemaVista[];
}

export function SubjectPage({ asignaturaId, onNavigate }: SubjectPageProps) {
  const [asignatura, setAsignatura] = useState<Asignatura | null>(null);
  const [temasVista, setTemasVista] = useState<TemaVista[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    obtenerCatalogoCompleto()
      .then((cat) => {
        if (!active) return;
        const asig = cat.asignaturas.find((a) => a.id === asignaturaId) ?? null;
        if (!asig) {
          setError('No se encontró la asignatura solicitada.');
          setLoading(false);
          return;
        }
        const progreso = obtenerProgresoLocal();
        const temas = cat.temas.filter((t) => t.asignatura_id === asig.id);
        const vista: TemaVista[] = temas.map((tema) => {
          const subs = cat.subtemas.filter((s) => s.tema_id === tema.id);
          return {
            tema,
            subtemas: subs.map((subtema) => {
              const ejs = cat.ejerciciosDisponibles.filter(
                (e) => e.subtema_id === subtema.id,
              );
              return {
                subtema,
                total: ejs.length,
                resueltos: ejs.filter((e) =>
                  fueResueltoCorrectamente(progreso, e.ejercicio_version_id),
                ).length,
                solucionesVistas: ejs.filter((e) =>
                  vioSolucionLocal(progreso, e.ejercicio_version_id),
                ).length,
                tieneBorradores: ejs.some((e) => e.estado === 'borrador'),
              };
            }),
          };
        });
        setAsignatura(asig);
        setTemasVista(vista);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Error al cargar los temas.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [asignaturaId]);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => onNavigate('#/')}
        className="text-sm font-medium cursor-pointer"
        style={{ color: 'var(--color-primary)' }}
      >
        ← Asignaturas
      </button>

      {loading && (
        <div
          className="rounded-lg border p-6 text-sm"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-muted)',
          }}
        >
          Cargando temas...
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

      {!loading && !error && asignatura && (
        <>
          <header className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight m-0">
              {asignatura.nombre}
            </h1>
            <p
              className="text-sm m-0"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Elige un tema para comenzar a practicar.
            </p>
          </header>

          <div className="space-y-4">
            {temasVista.map(({ tema, subtemas }, idx) => (
              <section
                key={tema.id}
                className="rounded-lg border overflow-hidden"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div
                  className="px-4 py-3 border-b"
                  style={{
                    backgroundColor: 'var(--color-surface-muted)',
                    borderColor: 'var(--color-border)',
                  }}
                >
                  <h2 className="text-sm font-semibold m-0">
                    {idx + 1}. {tema.nombre}
                  </h2>
                </div>

                <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
                  {subtemas.map(
                    ({
                      subtema,
                      total,
                      resueltos,
                      solucionesVistas,
                      tieneBorradores,
                    }) => (
                      <button
                        key={subtema.id}
                        type="button"
                        onClick={() => onNavigate(`#/practica/${subtema.id}`)}
                        className="w-full min-h-[56px] px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
                        style={{ backgroundColor: 'var(--color-surface)' }}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[15px] font-medium">
                              {subtema.nombre}
                            </span>
                            {tieneBorradores && (
                              <span
                                className="text-[10px] font-semibold px-1.5 py-0.5 rounded border"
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
                          <div
                            className="text-xs"
                            style={{ color: 'var(--color-text-muted)' }}
                          >
                            {resueltos}/{total} resueltos
                            {solucionesVistas > 0
                              ? ` · ${solucionesVistas} con solución vista`
                              : ''}
                          </div>
                        </div>
                        <span
                          className="text-xs font-medium shrink-0"
                          style={{ color: 'var(--color-primary)' }}
                        >
                          Practicar →
                        </span>
                      </button>
                    ),
                  )}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
