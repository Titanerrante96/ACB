import { useEffect, useState } from 'react';
import {
  evaluarIntento,
  verPista,
  verSolucion,
} from '../lib/dataLoader';
import {
  registrarEventoAyudaLocal,
  registrarIntentoLocal,
} from '../lib/localProgress';
import type {
  EjercicioPublico,
  RespuestaPista,
  RespuestaSolucion,
  ResultadoIntento,
} from '../types/problemario';
import { MathText } from './MathText';

interface ExerciseCardProps {
  ejercicio: EjercicioPublico;
  indexLabel?: string;
  onProgressChange?: () => void;
}

const ETIQUETA_DIFICULTAD: Record<EjercicioPublico['dificultad'], string> = {
  basico: 'Básico',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
};

function shuffleArray<T>(items: T[]): T[] {
  const copia = [...items];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export function ExerciseCard({
  ejercicio,
  indexLabel,
  onProgressChange,
}: ExerciseCardProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resultadosPorAlt, setResultadosPorAlt] = useState<
    Record<string, ResultadoIntento>
  >({});
  const [ultimoResultado, setUltimoResultado] =
    useState<ResultadoIntento | null>(null);
  const [intentosCount, setIntentosCount] = useState(0);
  const [evaluando, setEvaluando] = useState(false);

  const [pista, setPista] = useState<RespuestaPista | null>(null);
  const [pistaVisible, setPistaVisible] = useState(false);
  const [cargandoPista, setCargandoPista] = useState(false);

  const [solucion, setSolucion] = useState<RespuestaSolucion | null>(null);
  const [cargandoSolucion, setCargandoSolucion] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [alternativasMezcladas, setAlternativasMezcladas] = useState(() =>
    shuffleArray(ejercicio.alternativas),
  );

  useEffect(() => {
    setAlternativasMezcladas(shuffleArray(ejercicio.alternativas));
    setSelectedId(null);
    setResultadosPorAlt({});
    setUltimoResultado(null);
    setIntentosCount(0);
    setPista(null);
    setPistaVisible(false);
    setSolucion(null);
    setErrorMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ejercicio.ejercicio_version_id]);

  const resuelto = ultimoResultado?.es_correcta === true;

  async function handleComprobar() {
    if (!selectedId || evaluando) return;
    setErrorMsg(null);
    setEvaluando(true);
    try {
      const resultado = await evaluarIntento(
        ejercicio.ejercicio_version_id,
        selectedId,
      );
      setResultadosPorAlt((prev) => ({ ...prev, [selectedId]: resultado }));
      setUltimoResultado(resultado);
      setIntentosCount((c) => c + 1);
      registrarIntentoLocal({
        ejercicio_id: ejercicio.ejercicio_id,
        ejercicio_version_id: ejercicio.ejercicio_version_id,
        alternativa_id: selectedId,
        es_correcta: resultado.es_correcta,
      });
      onProgressChange?.();
    } catch {
      setErrorMsg('No se pudo evaluar el intento. Intenta nuevamente.');
    } finally {
      setEvaluando(false);
    }
  }

  async function handleTogglePista() {
    if (pista) {
      setPistaVisible((v) => !v);
      return;
    }
    setErrorMsg(null);
    setCargandoPista(true);
    try {
      const resp = await verPista(ejercicio.ejercicio_version_id);
      setPista(resp);
      setPistaVisible(true);
      registrarEventoAyudaLocal(
        ejercicio.ejercicio_version_id,
        'pista',
        resp.registrado_at,
      );
      onProgressChange?.();
    } catch {
      setErrorMsg('No se pudo cargar la pista.');
    } finally {
      setCargandoPista(false);
    }
  }

  async function handleVerSolucion() {
    if (solucion || cargandoSolucion) return;
    setErrorMsg(null);
    setCargandoSolucion(true);
    try {
      const resp = await verSolucion(ejercicio.ejercicio_version_id);
      setSolucion(resp);
      registrarEventoAyudaLocal(
        ejercicio.ejercicio_version_id,
        'solucion',
        resp.registrado_at,
      );
      onProgressChange?.();
    } catch {
      setErrorMsg('No se pudo cargar la solución.');
    } finally {
      setCargandoSolucion(false);
    }
  }

  return (
    <article
      className="rounded-lg border p-4 sm:p-6 space-y-5"
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
      }}
    >
      {/* Encabezado de metadatos */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex items-center gap-2 flex-wrap">
          {indexLabel && (
            <span
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {indexLabel}
            </span>
          )}
          <span
            className="text-[11px] font-medium px-2 py-0.5 rounded border"
            style={{
              backgroundColor: 'var(--color-surface-muted)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-muted)',
            }}
          >
            {ETIQUETA_DIFICULTAD[ejercicio.dificultad]}
          </span>
          {ejercicio.estado === 'borrador' && (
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
        <span
          className="text-[11px]"
          style={{ color: 'var(--color-text-muted)' }}
        >
          v{ejercicio.version}
          {intentosCount > 0 ? ` · ${intentosCount} ${intentosCount === 1 ? 'intento' : 'intentos'}` : ''}
        </span>
      </div>

      {/* Enunciado */}
      <div className="text-[15px] sm:text-base">
        <MathText text={ejercicio.enunciado_markdown} />
      </div>

      {/* Alternativas */}
      <fieldset className="space-y-2.5 m-0 p-0 border-0">
        <legend className="sr-only">Alternativas de respuesta</legend>
        {alternativasMezcladas.map((alt, idx) => {
          const isSelected = selectedId === alt.id;
          const prevRes = resultadosPorAlt[alt.id];
          const isRevealedCorrect =
            solucion?.alternativa_correcta_id === alt.id;

          let bg = 'var(--color-surface)';
          let border = 'var(--color-border)';
          let badgeBg = 'var(--color-surface-muted)';
          let badgeColor = 'var(--color-text-muted)';

          if (prevRes?.es_correcta || isRevealedCorrect) {
            bg = 'var(--color-success-bg)';
            border = 'var(--color-success-border)';
            badgeBg = 'var(--color-success)';
            badgeColor = 'var(--color-text-inverse)';
          } else if (prevRes && !prevRes.es_correcta) {
            bg = 'var(--color-error-bg)';
            border = 'var(--color-error-border)';
            badgeBg = 'var(--color-error)';
            badgeColor = 'var(--color-text-inverse)';
          } else if (isSelected) {
            bg = 'var(--color-primary-soft)';
            border = 'var(--color-primary)';
            badgeBg = 'var(--color-primary)';
            badgeColor = 'var(--color-text-inverse)';
          }

          return (
            <button
              key={alt.id}
              type="button"
              onClick={() => {
                setSelectedId(alt.id);
                if (prevRes) setUltimoResultado(prevRes);
              }}
              className="w-full min-h-[48px] text-left rounded-md border px-3.5 py-2.5 flex items-center gap-3 transition-colors cursor-pointer"
              style={{ backgroundColor: bg, borderColor: border }}
              aria-pressed={isSelected}
            >
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                style={{ backgroundColor: badgeBg, color: badgeColor }}
              >
                {idx + 1}
              </span>
              <span className="flex-1 min-w-0 text-[15px]">
                <MathText text={alt.texto_latex} />
              </span>
            </button>
          );
        })}
      </fieldset>

      {/* Mensaje de error si falla una operación */}
      {errorMsg && (
        <div
          className="rounded-md border px-3.5 py-2.5 text-sm"
          style={{
            backgroundColor: 'var(--color-error-bg)',
            borderColor: 'var(--color-error-border)',
            color: 'var(--color-error)',
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Acción principal: comprobar */}
      <div
        className="flex flex-col sm:flex-row gap-2.5 mt-6 pt-5 border-t"
        style={{ borderColor: 'var(--color-border)' }}
      >
        <button
          type="button"
          onClick={handleComprobar}
          disabled={!selectedId || evaluando}
          className="min-h-[44px] flex-1 rounded-md px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--color-primary)',
            color: 'var(--color-text-inverse)',
          }}
        >
          {evaluando
            ? 'Evaluando...'
            : resuelto
              ? 'Comprobar de nuevo'
              : intentosCount > 0
                ? 'Volver a intentar'
                : 'Comprobar respuesta'}
        </button>

        <button
          type="button"
          onClick={handleTogglePista}
          disabled={cargandoPista}
          className="min-h-[44px] rounded-md border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border-strong)',
            color: 'var(--color-text)',
          }}
        >
          {cargandoPista
            ? 'Cargando...'
            : pistaVisible
              ? 'Ocultar pista'
              : 'Ver pista'}
        </button>
      </div>

      {/* Retroalimentación de la alternativa seleccionada */}
      {ultimoResultado && (
        <div
          className="rounded-md border p-3.5 text-sm space-y-1"
          style={{
            backgroundColor: ultimoResultado.es_correcta
              ? 'var(--color-success-bg)'
              : 'var(--color-error-bg)',
            borderColor: ultimoResultado.es_correcta
              ? 'var(--color-success-border)'
              : 'var(--color-error-border)',
          }}
        >
          <div
            className="font-semibold"
            style={{
              color: ultimoResultado.es_correcta
                ? 'var(--color-success)'
                : 'var(--color-error)',
            }}
          >
            {ultimoResultado.es_correcta
              ? 'Respuesta correcta'
              : 'Respuesta incorrecta — puedes volver a intentarlo'}
          </div>
          <MathText text={ultimoResultado.retroalimentacion} />
        </div>
      )}

      {/* Pista conceptual */}
      {pista && pistaVisible && (
        <div
          className="rounded-md border p-3.5 text-sm space-y-1"
          style={{
            backgroundColor: 'var(--color-warning-bg)',
            borderColor: 'var(--color-warning-border)',
          }}
        >
          <div
            className="font-semibold"
            style={{ color: 'var(--color-warning)' }}
          >
            Pista conceptual
          </div>
          <MathText text={pista.pista_markdown} />
        </div>
      )}

      {/* Solución paso a paso */}
      <div className="pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
        {!solucion ? (
          <button
            type="button"
            onClick={handleVerSolucion}
            disabled={cargandoSolucion}
            className="text-sm font-medium underline underline-offset-4 cursor-pointer"
            style={{ color: 'var(--color-primary)' }}
          >
            {cargandoSolucion
              ? 'Cargando solución...'
              : 'Ver solución paso a paso'}
          </button>
        ) : (
          <div
            className="rounded-md border p-4 text-sm space-y-2"
            style={{
              backgroundColor: 'var(--color-surface-muted)',
              borderColor: 'var(--color-border-strong)',
            }}
          >
            <div
              className="font-semibold"
              style={{ color: 'var(--color-primary)' }}
            >
              Solución paso a paso
            </div>
            <MathText text={solucion.solucion_markdown} />
          </div>
        )}
      </div>
    </article>
  );
}
