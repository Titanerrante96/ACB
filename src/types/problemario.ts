export type Dificultad = 'basico' | 'intermedio' | 'avanzado';
export type EstadoVersion = 'borrador' | 'publicado';
export type TipoEventoAyuda = 'pista' | 'solucion';

export interface Asignatura {
  id: string;
  nombre: string;
  orden: number;
  activa: boolean;
}

export interface Tema {
  id: string;
  asignatura_id: string;
  nombre: string;
  orden: number;
  activo: boolean;
}

export interface Subtema {
  id: string;
  tema_id: string;
  nombre: string;
  orden: number;
  activo: boolean;
}

export interface Ejercicio {
  id: string;
  subtema_id: string;
  activo: boolean;
}

export interface EjercicioVersion {
  id: string;
  ejercicio_id: string;
  version: number;
  enunciado_markdown: string;
  pista_markdown: string;
  solucion_markdown: string;
  dificultad: Dificultad;
  estado: EstadoVersion;
}

export interface Alternativa {
  id: string;
  ejercicio_version_id: string;
  texto_latex: string;
  es_correcta: boolean;
  retroalimentacion: string;
  error_conceptual_tag: string | null;
  orden: number;
}

export interface BancoEjerciciosJSON {
  schema_version: number;
  asignaturas: Asignatura[];
  temas: Tema[];
  subtemas: Subtema[];
  ejercicios: Ejercicio[];
  ejercicio_versiones: EjercicioVersion[];
  alternativas: Alternativa[];
}

/* =====================================================================
 * Contratos públicos que recibe la interfaz (Fase 1 y Fase 2).
 * No incluyen es_correcta, retroalimentacion ni solucion_markdown.
 * ===================================================================== */

export interface AlternativaPublica {
  id: string;
  ejercicio_version_id: string;
  texto_latex: string;
  orden: number;
}

export interface EjercicioPublico {
  ejercicio_id: string;
  ejercicio_version_id: string;
  version: number;
  subtema_id: string;
  enunciado_markdown: string;
  dificultad: Dificultad;
  estado: EstadoVersion;
  alternativas: AlternativaPublica[];
}

export interface ResultadoIntento {
  alternativa_id: string;
  es_correcta: boolean;
  retroalimentacion: string;
  error_conceptual_tag: string | null;
}

export interface RespuestaPista {
  ejercicio_version_id: string;
  pista_markdown: string;
  registrado_at: string;
}

export interface RespuestaSolucion {
  ejercicio_version_id: string;
  solucion_markdown: string;
  alternativa_correcta_id: string;
  registrado_at: string;
}

export interface ResumenSubtema {
  subtema: Subtema;
  tema_id: string;
  asignatura_id: string;
  ejercicios_ids: string[];
}

export interface IntentoLocal {
  id: string;
  ejercicio_id: string;
  ejercicio_version_id: string;
  alternativa_id: string;
  es_correcta: boolean;
  numero_intento: number;
  created_at: string;
}

export interface EventoAyudaLocal {
  id: string;
  ejercicio_version_id: string;
  tipo: TipoEventoAyuda;
  created_at: string;
}

export interface ProgresoLocal {
  intentos: IntentoLocal[];
  eventos_ayuda: EventoAyudaLocal[];
}
