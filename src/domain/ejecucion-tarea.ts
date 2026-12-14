import { z } from "zod";

const uuid = z.uuid().transform((id) => id.toLowerCase());
const instante = z.iso.datetime({ offset: true });

const cambioPaso = z.strictObject({
  pasoId: uuid,
  marcado: z.boolean(),
  esperado: z.strictObject({
    texto: z.string(),
    orden: z.number().int().positive(),
    marcadoEn: instante.nullable(),
  }),
}).refine(
  ({ marcado, esperado }) => marcado !== (esperado.marcadoEn !== null),
  { path: ["marcado"], message: "El estado solicitado debe diferir del paso guardado." },
);

const cambioObservaciones = z.strictObject({
  esperado: z.string().nullable(),
  valor: z.string().refine((valor) => valor.trim().length > 0).nullable(),
}).refine(({ esperado, valor }) => esperado !== valor, {
  path: ["valor"],
  message: "Las observaciones enviadas deben diferir del texto guardado.",
});

const campos = {
  tareaId: uuid,
  pasos: z.array(cambioPaso).refine(
    (pasos) => new Set(pasos.map((paso) => paso.pasoId)).size === pasos.length,
    "El mismo paso no puede enviarse más de una vez.",
  ),
  // Omitido = conservar. Un valor null dentro del cambio = borrar.
  observaciones: cambioObservaciones.optional(),
};

const solicitudEscritura = z.discriminatedUnion("operacion", [
  z.strictObject({ operacion: z.literal("guardar"), ...campos }),
  z.strictObject({ operacion: z.literal("confirmar"), ...campos }),
]);

export type SolicitudEscrituraTarea = z.infer<typeof solicitudEscritura>;
export type SolicitudGuardarAvance = Extract<SolicitudEscrituraTarea, { operacion: "guardar" }>;
export type SolicitudConfirmarTarea = Extract<SolicitudEscrituraTarea, { operacion: "confirmar" }>;
export type CambioPaso = z.infer<typeof cambioPaso>;

/** Valida el formato. La sesión, asignación, autoría y precondiciones se comprueban en la transacción. */
export function validarSolicitudEscritura(entrada: unknown) {
  return solicitudEscritura.safeParse(entrada);
}

const pasoGuardado = z.strictObject({
  id: uuid,
  orden: z.number().int().positive(),
  texto: z.string(),
  marcadoEn: instante.nullable(),
  marcadoPor: z.string().nullable(),
  marcaPropia: z.boolean(),
});
export type PasoGuardado = z.infer<typeof pasoGuardado>;

const progresoGuardado = z.strictObject({
  tareaId: uuid,
  pasos: z.array(pasoGuardado),
  observaciones: z.string().nullable(),
  iniciadaEn: instante.nullable(),
});

export const respuestaGuardarAvance = z.strictObject({
  estado: z.literal("guardada"),
  progreso: progresoGuardado,
});

export const respuestaConfirmarTarea = z.strictObject({
  estado: z.literal("confirmada"),
  progreso: progresoGuardado,
  terminadaEn: instante,
});

export type FalloEscrituraTarea =
  | { estado: "conflicto" }
  | { estado: "sin_asignacion" }
  | { estado: "terminada" }
  | { estado: "vencida_sin_inicio" }
  | { estado: "inicio_no_verificable" }
  | { estado: "pasos_pendientes" }
  | { estado: "error_recuperable" }
  | { estado: "datos_invalidos" };

export type ResultadoGuardarAvance =
  | z.infer<typeof respuestaGuardarAvance>
  | FalloEscrituraTarea;

export type ResultadoConfirmarTarea =
  | z.infer<typeof respuestaConfirmarTarea>
  | FalloEscrituraTarea;

export type ResultadoEscritura = ResultadoGuardarAvance | ResultadoConfirmarTarea;

/** Elegibilidad de lectura. La base vuelve a decidir con el plazo y la asignación vigentes. */
export function bloqueoPorVencimiento(
  vencida: boolean,
  iniciadaEn: string | null | undefined,
  tieneActividad: boolean,
): Extract<FalloEscrituraTarea, { estado: "vencida_sin_inicio" | "inicio_no_verificable" }> | null {
  // undefined indica que la consulta todavía se ejecuta contra el esquema anterior.
  if (!vencida || iniciadaEn !== null) return null;
  return { estado: tieneActividad ? "inicio_no_verificable" : "vencida_sin_inicio" };
}

export function presentarResultadoEscritura(resultado: ResultadoEscritura) {
  switch (resultado.estado) {
    case "guardada":
      return { tipo: "exito", mensaje: "Avance guardado.", siguiente: "actualizar_borrador" } as const;
    case "confirmada":
      return { tipo: "exito", mensaje: "Tarea confirmada.", siguiente: "mostrar_lectura" } as const;
    case "conflicto":
      return { tipo: "error", mensaje: "La tarea cambió. Revisa el progreso guardado antes de volver a enviar.", siguiente: "revisar_cambios" } as const;
    case "sin_asignacion":
      return { tipo: "error", mensaje: "Ya no puedes modificar esta tarea. Vuelve a Mis tareas.", siguiente: "volver_al_listado" } as const;
    case "terminada":
      return { tipo: "error", mensaje: "La tarea ya fue confirmada. Puedes consultar el progreso final.", siguiente: "mostrar_lectura" } as const;
    case "vencida_sin_inicio":
      return { tipo: "error", mensaje: "La tarea venció antes de que se guardara el primer paso.", siguiente: "mostrar_lectura" } as const;
    case "inicio_no_verificable":
      return { tipo: "error", mensaje: "La tarea venció y no se puede verificar que haya comenzado a tiempo.", siguiente: "mostrar_lectura" } as const;
    case "pasos_pendientes":
      return { tipo: "error", mensaje: "Todavía hay pasos pendientes. Revisa el checklist antes de confirmar.", siguiente: "revisar_cambios" } as const;
    case "error_recuperable":
      return { tipo: "error", mensaje: "No pudimos verificar el resultado. Revisa el progreso guardado antes de reintentar.", siguiente: "verificar_y_reintentar" } as const;
    case "datos_invalidos":
      return { tipo: "error", mensaje: "Revisa los cambios antes de volver a enviar.", siguiente: "revisar_cambios" } as const;
  }
}
