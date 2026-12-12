import { validarSolicitudEscritura, type CambioPaso, type FalloEscrituraTarea, type PasoGuardado, type ResultadoEscritura, type SolicitudEscrituraTarea } from "@/domain/ejecucion-tarea";

export type CambiosChecklist = ReadonlyMap<string, boolean>;

export type BloqueoEdicion = Extract<FalloEscrituraTarea, {
  estado: "sin_asignacion" | "terminada" | "vencida_sin_inicio" | "inicio_no_verificable";
}>["estado"];

export type BaseEjecucion = {
  pasos: PasoGuardado[];
  observaciones: string | null;
  venceEn: string;
  vencida: boolean;
  bloqueo: BloqueoEdicion | null;
  escrituraDisponible: boolean;
};

export type LecturaEjecucion =
  | { estado: "consultada"; base: BaseEjecucion }
  | { estado: "sin_asignacion" | "error_recuperable" };

export function bloqueoPorResultado(estado: ResultadoEscritura["estado"]): BloqueoEdicion | null {
  switch (estado) {
    case "confirmada":
      return "terminada";
    case "sin_asignacion":
    case "terminada":
    case "vencida_sin_inicio":
    case "inicio_no_verificable":
      return estado;
    default:
      return null;
  }
}

export function requiereRevisarProgreso(estado: ResultadoEscritura["estado"] | undefined): boolean {
  return estado === "conflicto" || estado === "pasos_pendientes" || estado === "error_recuperable";
}

export function baseTrasEscritura(base: BaseEjecucion, resultado: ResultadoEscritura): BaseEjecucion {
  const bloqueo = bloqueoPorResultado(resultado.estado);
  if (resultado.estado === "guardada" || resultado.estado === "confirmada") {
    return { ...base, bloqueo, pasos: resultado.progreso.pasos, observaciones: resultado.progreso.observaciones };
  }
  return bloqueo ? { ...base, bloqueo } : base;
}

export function reconciliarPasos(
  base: PasoGuardado[],
  cambios: CambiosChecklist,
  actualizados: PasoGuardado[],
) {
  const conservados = new Map<string, boolean>();
  const conflictos = new Map<string, { texto: string; marcado: boolean }>();
  const nuevos = new Map(actualizados.map((paso) => [paso.id, paso]));
  for (const paso of base) {
    const marcado = cambios.get(paso.id);
    if (marcado === undefined) continue;
    const actual = nuevos.get(paso.id);
    if (actual && actual.texto === paso.texto && actual.orden === paso.orden) {
      if ((actual.marcadoEn !== null) === marcado) continue;
      if (actual.marcadoEn === paso.marcadoEn && (marcado || actual.marcaPropia)) {
        conservados.set(paso.id, marcado);
        continue;
      }
    }
    conflictos.set(paso.id, { texto: paso.texto, marcado });
  }
  return { conservados, conflictos };
}

export function cambiarMarca(
  pasos: PasoGuardado[],
  cambios: CambiosChecklist,
  id: string,
  marcado: boolean,
): CambiosChecklist {
  const paso = pasos.find((p) => p.id === id);
  if (!paso) return cambios;
  const registrado = paso.marcadoEn !== null;
  if (registrado && !paso.marcaPropia) return cambios;
  if ((cambios.get(id) ?? registrado) === marcado) return cambios;

  const siguientes = new Map(cambios);
  if (marcado === registrado) siguientes.delete(id);
  else siguientes.set(id, marcado);
  return siguientes;
}

export function resumirBorrador(registrados: PasoGuardado[], cambios: CambiosChecklist) {
  const cambiosPasos: CambioPaso[] = [];
  const pasos = registrados.map((paso) => {
    const registrado = paso.marcadoEn !== null;
    const bloqueado = registrado && !paso.marcaPropia;
    const cambio = bloqueado ? undefined : cambios.get(paso.id);
    const marcado = cambio ?? registrado;
    const sinGuardar = marcado !== registrado;
    if (sinGuardar) {
      cambiosPasos.push({
        pasoId: paso.id,
        marcado,
        esperado: { texto: paso.texto, orden: paso.orden, marcadoEn: paso.marcadoEn },
      });
    }
    return {
      id: paso.id,
      texto: paso.texto,
      marcado,
      marcadoPor: sinGuardar ? null : paso.marcadoPor,
      bloqueado,
      sinGuardar,
    };
  });
  const marcados = pasos.filter((paso) => paso.marcado).length;

  return {
    pasos,
    marcados,
    faltan: pasos.length - marcados,
    cambiosPasos,
    sinGuardar: cambiosPasos.length > 0,
    checklistCompleto: pasos.length > 0 && marcados === pasos.length,
  };
}

export function prepararSolicitudEscritura(
  operacion: SolicitudEscrituraTarea["operacion"],
  tareaId: string,
  borrador: ReturnType<typeof resumirBorrador>,
  observacionesGuardadas: string | null,
  textoLocal: string,
) {
  const valor = textoLocal.trim() ? textoLocal : null;
  const observaciones = textoLocal === (observacionesGuardadas ?? "") || valor === observacionesGuardadas
    ? undefined
    : { esperado: observacionesGuardadas, valor };

  return validarSolicitudEscritura({
    operacion,
    tareaId,
    pasos: borrador.cambiosPasos,
    ...(observaciones && { observaciones }),
  });
}
