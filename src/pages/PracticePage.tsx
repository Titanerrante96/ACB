import { useEffect, useState } from 'react';
import { ExerciseCard } from '../components/ExerciseCard';
import {
  listarEjerciciosPorSubtema,
  obtenerCatalogoCompleto,
  obtenerEjercicio,
} from '../lib/dataLoader';
import type { EjercicioPublico } from '../types/problemario';

interface PracticePageProps {
  subtemaId: string;
  onNavigate: (hash: string) => void;
}

export function PracticePage({ subtemaId, onNavigate }: PracticePageProps) {
  const [tituloSubtema, setTituloSubtema] = useState('');
  const [tituloTema, setTituloTema] = useState('');
  const [asignaturaId, setAsignaturaId] = useState<string | null>(null);
  const [idsEjercicios, setIdsEjercicios] = useState<string[]>([]);
  const [indiceActual, setIndiceActual] = useState(0);
  const [ejercicio, setEjercicio] = useState<EjercicioPublico | null>(null);
  const [siguienteSubtemaId, setSiguienteSubtemaId] = useState<string | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setIndiceActual(0);

    Promise.all([
      obtenerCatalogoCompleto(),
      listarEjerciciosPorSubtema(subtemaId),
    ])
      .then(([cat, lista]) => {
        if (!active) return;
        const sub = cat.subtemas.find((s) => s.id === subtemaId);
        if (!sub) {
          setError('No se encontró el subtema solicitado.');
          setLoading(false);
          return;
        }
        const tema = cat.temas.find((t) => t.id === sub.tema_id);
        setTituloSubtema(sub.nombre);
        setTituloTema(tema?.nombre ?? '');
        setAsignaturaId(tema?.asignatura_id ?? null);

        // Calcular siguiente subtema dentro de la misma asignatura
        if (tema) {
          const temasAsig = cat.temas.filter(
            (t) => t.asignatura_id === tema.asignatura_id,
          );
          const subsOrdenados = temasAsig.flatMap((t) =>
            cat.subtemas.filter((s) => s.tema_id === t.id),
          );
          const pos = subsOrdenados.findIndex((s) => s.id === subtemaId);
          setSiguienteSubtemaId(
            pos >= 0 && pos < subsOrdenados.length - 1
              ? subsOrdenados[pos + 1].id
              : null,
          );
        } else {
          setSiguienteSubtemaId(null);
        }

        setIdsEjercicios(lista.map((e) => e.ejercicio_id));
        if (lista.length === 0) {
          setEjercicio(null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!active) return;
        setError('No se pudo cargar la práctica.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [subtemaId]);

  useEffect(() => {
    const id = idsEjercicios[indiceActual];
    if (!id) return;
    let active = true;
    setLoading(true);
    obtenerEjercicio(id)
      .then((ej) => {
        if (!active) return;
        setEjercicio(ej);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('No se pudo cargar el ejercicio.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [idsEjercicios, indiceActual]);

  const backHash = asignaturaId ? `#/asignatura/${asignaturaId}` : '#/';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate(backHash)}
          className="text-sm font-medium cursor-pointer"
          style={{ color: 'var(--color-primary)' }}
        >
          ← Volver a temas
        </button>
        {idsEjercicios.length > 0 && (
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--color-text-muted)' }}
          >
            Ejercicio {indiceActual + 1} de {idsEjercicios.length}
          </span>
        )}
      </div>

      {tituloSubtema && (
        <header className="space-y-0.5">
          {tituloTema && (
            <div
              className="text-xs font-medium uppercase tracking-wide"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {tituloTema}
            </div>
          )}
          <h1 className="text-xl font-semibold tracking-tight m-0">
            {tituloSubtema}
          </h1>
        </header>
      )}

      {loading && (
        <div
          className="rounded-lg border p-6 text-sm"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-muted)',
          }}
        >
          Cargando ejercicio...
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

      {!loading && !error && !ejercicio && (
        <div
          className="rounded-lg border p-6 text-sm"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-muted)',
          }}
        >
          No hay ejercicios disponibles en este subtema todavía.
        </div>
      )}

      {!loading && !error && ejercicio && (
        <>
          <ExerciseCard
            ejercicio={ejercicio}
            indexLabel={`Ejercicio ${indiceActual + 1}`}
          />

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setIndiceActual((i) => Math.max(0, i - 1))}
              disabled={indiceActual === 0}
              className="min-h-[42px] rounded-md border px-3.5 py-2 text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
              }}
            >
              ← Anterior
            </button>

            {indiceActual < idsEjercicios.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setIndiceActual((i) =>
                    Math.min(idsEjercicios.length - 1, i + 1),
                  )
                }
                className="min-h-[42px] rounded-md border px-3.5 py-2 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border-strong)',
                }}
              >
                Siguiente ejercicio →
              </button>
            ) : siguienteSubtemaId ? (
              <button
                type="button"
                onClick={() => onNavigate(`#/practica/${siguienteSubtemaId}`)}
                className="min-h-[42px] rounded-md px-3.5 py-2 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-primary-soft)',
                  color: 'var(--color-primary)',
                }}
              >
                Siguiente tema →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('#/progreso')}
                className="min-h-[42px] rounded-md px-3.5 py-2 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-primary-soft)',
                  color: 'var(--color-primary)',
                }}
              >
                Ver mi progreso →
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
