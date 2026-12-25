import { useEffect, useState } from 'react';
import { obtenerCatalogoCompleto } from '../lib/dataLoader';
import {
  fuePrimerIntentoSinAyuda,
  fueResueltoCorrectamente,
  limpiarProgresoLocal,
  obtenerProgresoLocal,
  vioSolucionLocal,
} from '../lib/localProgress';

interface ProgressPageProps {
  onNavigate: (hash: string) => void;
}

interface ResumenGlobal {
  disponibles: number;
  practicados: number;
  resueltos: number;
  sinAyuda: number;
  conSolucion: number;
  intentosTotales: number;
  porcentaje: number;
}

export function ProgressPage({ onNavigate }: ProgressPageProps) {
  const [resumen, setResumen] = useState<ResumenGlobal | null>(null);
  const [porTema, setPorTema] = useState<
    Array<{
      id: string;
      nombre: string;
      subtemaId: string | null;
      total: number;
      resueltos: number;
      intentos: number;
      vioSolucion: boolean;
    }>
  >([]);
  const [confirmando, setConfirmando] = useState(false);

  function cargar() {
    obtenerCatalogoCompleto().then((cat) => {
      const progreso = obtenerProgresoLocal();
      const ejs = cat.ejerciciosDisponibles;
      const practicados = ejs.filter((e) =>
        progreso.intentos.some(
          (i) => i.ejercicio_version_id === e.ejercicio_version_id,
        ),
      ).length;
      const resueltos = ejs.filter((e) =>
        fueResueltoCorrectamente(progreso, e.ejercicio_version_id),
      ).length;
      const sinAyuda = ejs.filter((e) =>
        fuePrimerIntentoSinAyuda(progreso, e.ejercicio_version_id),
      ).length;
      const conSolucion = ejs.filter((e) =>
        vioSolucionLocal(progreso, e.ejercicio_version_id),
      ).length;

      setResumen({
        disponibles: ejs.length,
        practicados,
        resueltos,
        sinAyuda,
        conSolucion,
        intentosTotales: progreso.intentos.length,
        porcentaje:
          ejs.length > 0 ? Math.round((resueltos / ejs.length) * 100) : 0,
      });

      setPorTema(
        cat.temas.map((tema) => {
          const ejsTema = ejs.filter((e) => e.tema_id === tema.id);
          const primerSub = cat.subtemas.find((s) => s.tema_id === tema.id);
          return {
            id: tema.id,
            nombre: tema.nombre,
            subtemaId: primerSub?.id ?? null,
            total: ejsTema.length,
            resueltos: ejsTema.filter((e) =>
              fueResueltoCorrectamente(progreso, e.ejercicio_version_id),
            ).length,
            intentos: progreso.intentos.filter((i) =>
              ejsTema.some(
                (e) => e.ejercicio_version_id === i.ejercicio_version_id,
              ),
            ).length,
            vioSolucion: ejsTema.some((e) =>
              vioSolucionLocal(progreso, e.ejercicio_version_id),
            ),
          };
        }),
      );
    });
  }

  useEffect(() => {
    cargar();
  }, []);

  function handleReset() {
    limpiarProgresoLocal();
    setConfirmando(false);
    cargar();
  }

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight m-0">
          Mi progreso (Modo Invitado)
        </h1>
        <p className="text-sm m-0" style={{ color: 'var(--color-text-muted)' }}>
          Resumen guardado únicamente en este navegador. No se envía a ningún
          servidor.
        </p>
      </header>

      {resumen && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: 'Avance', value: `${resumen.porcentaje}%` },
              {
                label: 'Resueltos',
                value: `${resumen.resueltos}/${resumen.disponibles}`,
              },
              { label: 'Practicados', value: String(resumen.practicados) },
              {
                label: '1.er intento sin ayuda',
                value: String(resumen.sinAyuda),
              },
              { label: 'Con solución vista', value: String(resumen.conSolucion) },
              { label: 'Intentos totales', value: String(resumen.intentosTotales) },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border p-3.5"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div
                  className="text-xs"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  {stat.label}
                </div>
                <div className="text-xl font-semibold mt-1">{stat.value}</div>
              </div>
            ))}
          </div>

          <section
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
              <h2 className="text-sm font-semibold m-0">Detalle por tema</h2>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
              {porTema.map((t) => (
                <div
                  key={t.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{t.nombre}</div>
                    <div
                      className="text-xs"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      {t.resueltos}/{t.total} resueltos · {t.intentos}{' '}
                      {t.intentos === 1 ? 'intento' : 'intentos'}
                      {t.vioSolucion ? ' · solución vista' : ''}
                    </div>
                  </div>
                  {t.subtemaId && (
                    <button
                      type="button"
                      onClick={() => onNavigate(`#/practica/${t.subtemaId}`)}
                      className="text-xs font-medium shrink-0 cursor-pointer"
                      style={{ color: 'var(--color-primary)' }}
                    >
                      Ir →
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <div className="pt-2">
            {!confirmando ? (
              <button
                type="button"
                onClick={() => setConfirmando(true)}
                className="text-xs font-medium underline underline-offset-4 cursor-pointer"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Reiniciar progreso local
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-xs" style={{ color: 'var(--color-error)' }}>
                  ¿Borrar todos los intentos de este navegador?
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-semibold px-3 py-1.5 rounded border cursor-pointer"
                  style={{
                    backgroundColor: 'var(--color-error-bg)',
                    borderColor: 'var(--color-error-border)',
                    color: 'var(--color-error)',
                  }}
                >
                  Sí, borrar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmando(false)}
                  className="text-xs px-2 py-1.5 cursor-pointer"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
