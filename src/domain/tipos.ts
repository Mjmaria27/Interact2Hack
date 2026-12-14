// Contratos de datos compartidos (SPEC-04). Reflejan las migraciones de supabase/migrations.

export const ROLES = ["super_admin", "administrador", "estudiante"] as const;
export type Rol = (typeof ROLES)[number];

export type Perfil = {
  id: string;
  auth_id: string | null;
  nombre: string;
  correo: string;
  rol: Rol;
  disponible: boolean;
  eliminado_en: string | null;
  creado_en: string;
};

export type Tarea = {
  id: string;
  descripcion: string;
  lugar: string;
  vence_en: string;
  creada_por: string;
  creada_en: string;
  observaciones: string | null;
  iniciada_en?: string | null;
  tiene_actividad: boolean;
  terminada_en: string | null;
  terminada_por: string | null;
};

export type TareaResponsable = {
  tarea_id: string;
  estudiante_id: string;
  asignado_en: string;
};

export type TareaPaso = {
  id: string;
  tarea_id: string;
  orden: number;
  texto: string;
  marcado_por: string | null;
  marcado_por_nombre: string | null;
  marcado_en: string | null;
};

export type TareaBloqueo = {
  tarea_id: string;
  perfil_id: string;
  expira_en: string;
};

/** Argumentos de la función SQL crear_tarea (RPC). */
export type CrearTareaArgs = {
  p_descripcion: string;
  p_lugar: string;
  p_vence_en: string;
  p_pasos: string[];
  p_responsables?: string[];
};

export const esAdmin = (rol: Rol) => rol === "super_admin" || rol === "administrador";

/** Los cinco estados de tarea del PRD (R31). La lógica que los calcula llega con SPEC-05 (R35). */
export const ESTADOS_TAREA = ["vencida", "por_vencer", "pendiente", "en_ejecucion", "sin_asignar", "terminada"] as const;
export type EstadoTarea = (typeof ESTADOS_TAREA)[number];
