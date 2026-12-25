import type {
  EventoAyudaLocal,
  IntentoLocal,
  ProgresoLocal,
  TipoEventoAyuda,
} from '../types/problemario';

const STORAGE_KEY = 'itesg_problemario_progreso_v1';

function leer(): ProgresoLocal {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { intentos: [], eventos_ayuda: [] };
    const parsed = JSON.parse(raw) as Partial<ProgresoLocal>;
    return {
      intentos: Array.isArray(parsed.intentos) ? parsed.intentos : [],
      eventos_ayuda: Array.isArray(parsed.eventos_ayuda)
        ? parsed.eventos_ayuda
        : [],
    };
  } catch {
    return { intentos: [], eventos_ayuda: [] };
  }
}

function guardar(progreso: ProgresoLocal): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progreso));
  } catch {
    // Silencioso si el almacenamiento está lleno o deshabilitado
  }
}

export function obtenerProgresoLocal(): ProgresoLocal {
  return leer();
}

export function registrarIntentoLocal(params: {
  ejercicio_id: string;
  ejercicio_version_id: string;
  alternativa_id: string;
  es_correcta: boolean;
}): IntentoLocal {
  const progreso = leer();
  const previos = progreso.intentos.filter(
    (i) => i.ejercicio_version_id === params.ejercicio_version_id,
  );
  const nuevo: IntentoLocal = {
    id: `loc_int_${Date.now()}_${previos.length + 1}`,
    ejercicio_id: params.ejercicio_id,
    ejercicio_version_id: params.ejercicio_version_id,
    alternativa_id: params.alternativa_id,
    es_correcta: params.es_correcta,
    numero_intento: previos.length + 1,
    created_at: new Date().toISOString(),
  };
  progreso.intentos.push(nuevo);
  guardar(progreso);
  return nuevo;
}

export function registrarEventoAyudaLocal(
  ejercicioVersionId: string,
  tipo: TipoEventoAyuda,
  timestamp?: string,
): EventoAyudaLocal {
  const progreso = leer();
  const nuevo: EventoAyudaLocal = {
    id: `loc_ayuda_${Date.now()}_${tipo}`,
    ejercicio_version_id: ejercicioVersionId,
    tipo,
    created_at: timestamp ?? new Date().toISOString(),
  };
  progreso.eventos_ayuda.push(nuevo);
  guardar(progreso);
  return nuevo;
}

export function limpiarProgresoLocal(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function fueResueltoCorrectamente(
  progreso: ProgresoLocal,
  ejercicioVersionId: string,
): boolean {
  return progreso.intentos.some(
    (i) => i.ejercicio_version_id === ejercicioVersionId && i.es_correcta,
  );
}

export function fuePrimerIntentoSinAyuda(
  progreso: ProgresoLocal,
  ejercicioVersionId: string,
): boolean {
  const intentos = progreso.intentos
    .filter((i) => i.ejercicio_version_id === ejercicioVersionId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const primero = intentos[0];
  if (!primero || !primero.es_correcta) return false;
  const ayudasAntes = progreso.eventos_ayuda.some(
    (e) =>
      e.ejercicio_version_id === ejercicioVersionId &&
      e.created_at <= primero.created_at,
  );
  return !ayudasAntes;
}

export function vioSolucionLocal(
  progreso: ProgresoLocal,
  ejercicioVersionId: string,
): boolean {
  return progreso.eventos_ayuda.some(
    (e) =>
      e.ejercicio_version_id === ejercicioVersionId && e.tipo === 'solucion',
  );
}
