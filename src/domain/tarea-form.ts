// Validación de los datos de una tarea (PRD v0.4: R13, R14, R20, S-23, S-34, S-35). Pura: se usa en la interfaz
// (validación inmediata) y en el servidor (validación definitiva); la base de datos vuelve a imponer las reglas.
import { z } from "zod";
import { datetimeLocalAIso } from "./formato";

export const LIMITES = { descripcion: 500, lugar: 200, indicacionesAdmin: 1000, paso: 300, pasos: 50, responsables: 50 } as const;

const texto = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "Es obligatorio.")
    .max(max, `Máximo ${max} caracteres.`);

const paso = z.object({
  /** Presente solo en pasos que ya existen (edición). */
  id: z.uuid().optional(),
  texto: z.string().trim().max(LIMITES.paso, `Cada paso admite como máximo ${LIMITES.paso} caracteres.`),
});

export type PasoForm = z.infer<typeof paso>;

const esquema = z.object({
  descripcion: texto(LIMITES.descripcion),
  lugar: texto(LIMITES.lugar),
  indicacionesAdmin: z.string().trim().max(LIMITES.indicacionesAdmin, "Máximo 1000 caracteres.").optional(),
  /** «YYYY-MM-DDTHH:mm» en hora de Ecuador (S-18). */
  vence: z
    .string()
    .min(1, "Es obligatorio.")
    .refine((v) => datetimeLocalAIso(v) !== null, "No es una fecha y hora válidas."),
  pasos: z.array(paso).max(LIMITES.pasos, `Como máximo ${LIMITES.pasos} pasos.`),
  /** Opcional: se puede guardar sin responsables y asignar después (S-23). */
  responsables: z.array(z.uuid()).max(LIMITES.responsables, `Como máximo ${LIMITES.responsables} responsables.`),
});

export type EntradaTarea = z.input<typeof esquema>;
export type DatosTarea = {
  descripcion: string;
  lugar: string;
  indicacionesAdmin?: string;
  venceEn: string;
  /** Pasos no vacíos, en orden. */
  pasos: PasoForm[];
  responsables: string[];
};

export type ResultadoValidacion =
  | { ok: true; datos: DatosTarea }
  | { ok: false; errores: Record<string, string> };

/** Valida y normaliza. Los errores van por campo (`descripcion`, `lugar`, `vence`, `pasos`, `responsables`). */
export function validarTarea(entrada: unknown): ResultadoValidacion {
  const r = esquema.safeParse(entrada);
  if (!r.success) {
    const errores: Record<string, string> = {};
    for (const i of r.error.issues) {
      const campo = String(i.path[0] ?? "general");
      if (!errores[campo]) errores[campo] = i.message;
    }
    return { ok: false, errores };
  }
  const pasos = r.data.pasos.filter((p) => p.texto.length > 0 || p.id);
  // Un paso existente no puede quedar vacío: se pide texto o quitarlo.
  if (pasos.some((p) => p.id && p.texto.length === 0)) {
    return { ok: false, errores: { pasos: "Un paso no puede quedar vacío: escríbalo o quítelo." } };
  }
  if (pasos.length === 0) {
    return { ok: false, errores: { pasos: "El checklist necesita al menos un paso." } }; // S-34
  }
  return {
    ok: true,
    datos: {
      descripcion: r.data.descripcion,
      lugar: r.data.lugar,
      ...(r.data.indicacionesAdmin && { indicacionesAdmin: r.data.indicacionesAdmin }),
      venceEn: datetimeLocalAIso(r.data.vence)!,
      pasos,
      responsables: [...new Set(r.data.responsables)],
    },
  };
}
