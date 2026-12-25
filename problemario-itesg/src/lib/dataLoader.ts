import type {
  Asignatura,
  BancoEjerciciosJSON,
  EjercicioPublico,
  EjercicioVersion,
  RespuestaPista,
  RespuestaSolucion,
  ResultadoIntento,
  Subtema,
  Tema,
} from '../types/problemario';

// En Fase 1 (prototipo local) se muestran ejercicios en estado "borrador".
// En Fase 2 (producción), esta capa se reemplaza por consultas/RPC a Supabase.
const INCLUIR_BORRADORES = true;

let cacheBanco: BancoEjerciciosJSON | null = null;

async function cargarBanco(): Promise<BancoEjerciciosJSON> {
  if (cacheBanco) return cacheBanco;
  const resp = await fetch('./data/ejercicios.json');
  if (!resp.ok) {
    throw new Error(`No se pudo cargar ejercicios.json (HTTP ${resp.status})`);
  }
  const data: BancoEjerciciosJSON = await resp.json();
  cacheBanco = data;
  return data;
}

function obtenerVersionActiva(
  banco: BancoEjerciciosJSON,
  ejercicioId: string,
): EjercicioVersion | null {
  const versiones = banco.ejercicio_versiones
    .filter((v) => {
      if (v.ejercicio_id !== ejercicioId) return false;
      if (INCLUIR_BORRADORES) return true;
      return v.estado === 'publicado';
    })
    .sort((a, b) => b.version - a.version);
  return versiones[0] ?? null;
}

export async function listarAsignaturas(): Promise<Asignatura[]> {
  const banco = await cargarBanco();
  return [...banco.asignaturas]
    .filter((a) => a.activa)
    .sort((a, b) => a.orden - b.orden);
}

export async function listarTemasPorAsignatura(
  asignaturaId: string,
): Promise<Tema[]> {
  const banco = await cargarBanco();
  return banco.temas
    .filter((t) => t.asignatura_id === asignaturaId && t.activo)
    .sort((a, b) => a.orden - b.orden);
}

export async function listarSubtemasPorTema(temaId: string): Promise<Subtema[]> {
  const banco = await cargarBanco();
  return banco.subtemas
    .filter((s) => s.tema_id === temaId && s.activo)
    .sort((a, b) => a.orden - b.orden);
}

export async function listarEjerciciosPorSubtema(
  subtemaId: string,
): Promise<Array<{ ejercicio_id: string; ejercicio_version_id: string; estado: EjercicioVersion['estado']; dificultad: EjercicioVersion['dificultad'] }>> {
  const banco = await cargarBanco();
  const activos = banco.ejercicios.filter(
    (e) => e.subtema_id === subtemaId && e.activo,
  );
  const lista: Array<{ ejercicio_id: string; ejercicio_version_id: string; estado: EjercicioVersion['estado']; dificultad: EjercicioVersion['dificultad'] }> = [];
  for (const ej of activos) {
    const ver = obtenerVersionActiva(banco, ej.id);
    if (ver) {
      lista.push({
        ejercicio_id: ej.id,
        ejercicio_version_id: ver.id,
        estado: ver.estado,
        dificultad: ver.dificultad,
      });
    }
  }
  return lista;
}

export async function obtenerCatalogoCompleto(): Promise<{
  asignaturas: Asignatura[];
  temas: Tema[];
  subtemas: Subtema[];
  ejerciciosDisponibles: Array<{
    ejercicio_id: string;
    ejercicio_version_id: string;
    subtema_id: string;
    tema_id: string;
    asignatura_id: string;
    estado: EjercicioVersion['estado'];
  }>;
}> {
  const banco = await cargarBanco();
  const temaMap = new Map(banco.temas.map((t) => [t.id, t]));
  const subtemaMap = new Map(banco.subtemas.map((s) => [s.id, s]));

  const ejerciciosDisponibles = banco.ejercicios
    .filter((e) => e.activo)
    .flatMap((ej) => {
      const ver = obtenerVersionActiva(banco, ej.id);
      const sub = subtemaMap.get(ej.subtema_id);
      const tema = sub ? temaMap.get(sub.tema_id) : undefined;
      if (!ver || !sub || !tema) return [];
      return [
        {
          ejercicio_id: ej.id,
          ejercicio_version_id: ver.id,
          subtema_id: sub.id,
          tema_id: tema.id,
          asignatura_id: tema.asignatura_id,
          estado: ver.estado,
        },
      ];
    });

  return {
    asignaturas: [...banco.asignaturas]
      .filter((a) => a.activa)
      .sort((a, b) => a.orden - b.orden),
    temas: [...banco.temas]
      .filter((t) => t.activo)
      .sort((a, b) => a.orden - b.orden),
    subtemas: [...banco.subtemas]
      .filter((s) => s.activo)
      .sort((a, b) => a.orden - b.orden),
    ejerciciosDisponibles,
  };
}

/* =====================================================================
 * Contrato asíncrono principal (alineado con Fase 2 / Supabase RPC).
 * ===================================================================== */

export async function obtenerEjercicio(
  ejercicioId: string,
): Promise<EjercicioPublico | null> {
  const banco = await cargarBanco();
  const ej = banco.ejercicios.find((e) => e.id === ejercicioId && e.activo);
  if (!ej) return null;
  const ver = obtenerVersionActiva(banco, ej.id);
  if (!ver) return null;

  const alternativas = banco.alternativas
    .filter((a) => a.ejercicio_version_id === ver.id)
    .sort((a, b) => a.orden - b.orden)
    .map(({ id, ejercicio_version_id, texto_latex, orden }) => ({
      id,
      ejercicio_version_id,
      texto_latex,
      orden,
    }));

  return {
    ejercicio_id: ej.id,
    ejercicio_version_id: ver.id,
    version: ver.version,
    subtema_id: ej.subtema_id,
    enunciado_markdown: ver.enunciado_markdown,
    dificultad: ver.dificultad,
    estado: ver.estado,
    alternativas,
  };
}

export async function evaluarIntento(
  ejercicioVersionId: string,
  alternativaId: string,
): Promise<ResultadoIntento> {
  const banco = await cargarBanco();
  const alt = banco.alternativas.find(
    (a) =>
      a.id === alternativaId && a.ejercicio_version_id === ejercicioVersionId,
  );
  if (!alt) {
    throw new Error('Alternativa no encontrada para la versión indicada.');
  }
  return {
    alternativa_id: alt.id,
    es_correcta: alt.es_correcta,
    retroalimentacion: alt.retroalimentacion,
    error_conceptual_tag: alt.error_conceptual_tag,
  };
}

export async function verPista(
  ejercicioVersionId: string,
): Promise<RespuestaPista> {
  const banco = await cargarBanco();
  const ver = banco.ejercicio_versiones.find((v) => v.id === ejercicioVersionId);
  if (!ver) {
    throw new Error('Versión de ejercicio no encontrada.');
  }
  return {
    ejercicio_version_id: ver.id,
    pista_markdown: ver.pista_markdown,
    registrado_at: new Date().toISOString(),
  };
}

export async function verSolucion(
  ejercicioVersionId: string,
): Promise<RespuestaSolucion> {
  const banco = await cargarBanco();
  const ver = banco.ejercicio_versiones.find((v) => v.id === ejercicioVersionId);
  if (!ver) {
    throw new Error('Versión de ejercicio no encontrada.');
  }
  const correcta = banco.alternativas.find(
    (a) => a.ejercicio_version_id === ver.id && a.es_correcta,
  );
  if (!correcta) {
    throw new Error('No se encontró alternativa correcta para este ejercicio.');
  }
  return {
    ejercicio_version_id: ver.id,
    solucion_markdown: ver.solucion_markdown,
    alternativa_correcta_id: correcta.id,
    registrado_at: new Date().toISOString(),
  };
}
