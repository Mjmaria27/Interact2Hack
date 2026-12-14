import { Apertura } from "./avisos";
import { ORDEN_ESTADOS } from "@/domain/estado";
import { notFound } from "next/navigation";
import { Alerta } from "@/components/ui/Alerta";
import { Avance } from "@/components/ui/Estados";
import { textoEstado } from "@/components/ui/EstadoBadge";
import { requerirRol } from "@/server/auth";
import { obtenerTareasEstudiante } from "@/server/tareas/estudiantes";
import { baseEjecucionEstudiante } from "@/server/tareas/lectura-ejecucion";
import { presentarTareaAsignada } from "./presentacion-tarea";
import { consultarEjecucionEstudiante, escribirTareaEstudiante } from "./tareas/actions";
import { ChecklistBorrador } from "./tareas/[id]/checklist-borrador";
import { Bandeja, Volver } from "./navegacion";

export async function Espacio({ id }: { id?: string }) {
  const perfil = await requerirRol("estudiante");
  const tareas = await obtenerTareasEstudiante(perfil.id);
  const ahora = new Date();
  const fichas = tareas.map((t) => {
    const { estado, pasosMarcados, fechaHora } = presentarTareaAsignada(t, ahora);
    return {
      id: t.id,
      estado,
      fechaHora,
      venceEn: t.vence_en,
      descripcion: t.descripcion,
      lugar: t.lugar,
      iniciada: !!t.iniciada_en || t.tiene_actividad,
      marcados: pasosMarcados,
      total: t.pasos.length,
      bloqueada: estado === "vencida" && !!baseEjecucionEstudiante(t, perfil.id, ahora).bloqueo,
    };
  });
  const terminadas = fichas.filter((t) => t.estado === "terminada").length;
  // El orden por fecha de Supabase se conserva dentro de cada categoría.
  fichas.sort((a, b) => ORDEN_ESTADOS.indexOf(a.estado) - ORDEN_ESTADOS.indexOf(b.estado));
  const tarea = id ? tareas.find((t) => t.id === id) : undefined;
  if (id && !tarea) notFound();
  return (
    <main id="contenido">
      <div className="overview">
        <div className="intro">
          <div className="eyebrow">MI ESPACIO DE TRABAJO</div>
          <h1>Mis tareas asignadas</h1>
          <p>Consulta tus pendientes y registra tu avance.</p>
        </div>
        <div className="summary">
          <strong>{tareas.length}</strong>
          <span className="muted">Tareas asignadas</span>
          <Avance cantidad={terminadas} total={tareas.length} />
          <span className="muted">
            {terminadas}/{tareas.length} terminadas
          </span>
        </div>
      </div>
      <div className={id ? "workspace open" : "workspace"}>
        <Bandeja tareas={fichas} actual={id} />
        {tarea && (
          <section className="detail" aria-label="Detalle de tarea">
            <Volver />
            <Apertura key={tarea.id} id={tarea.id}>
              <Detalle tarea={tarea} perfilId={perfil.id} ahora={ahora} />
            </Apertura>
          </section>
        )}
      </div>
    </main>
  );
}

function Detalle({
  tarea,
  perfilId,
  ahora,
}: {
  tarea: Awaited<ReturnType<typeof obtenerTareasEstudiante>>[number];
  perfilId: string;
  ahora: Date;
}) {
  const { estado, fechaHora, tiempoRelativo } = presentarTareaAsignada(tarea, ahora);
  const base = baseEjecucionEstudiante(tarea, perfilId, ahora);
  return (
    <>
      <div className="line" data-estado={estado}>
        <span className="status">● {textoEstado(estado)}</span>
        <span className="muted">
          {estado === "terminada"
            ? "Solo lectura"
            : tarea.iniciada_en
              ? "Inicio registrado"
              : tarea.tiene_actividad
                ? "Inicio sin fecha verificable"
                : "Pendiente de inicio"}
        </span>
      </div>
      <h2>{tarea.descripcion}</h2>
      <div className="metadata">
        <span>⌖ {tarea.lugar}</span>
        <time dateTime={tarea.vence_en}>◷ {fechaHora}</time>
        <span>{tiempoRelativo}</span>
      </div>
      <div className="info">
        <strong>Indicaciones del administrador</strong>
        <p className="estudiante-observaciones">{tarea.indicaciones_admin || "Sin indicaciones."}</p>
      </div>
      {base.vencida && !base.bloqueo && (
        <p className="notice">Puedes continuar porque el equipo inició la tarea antes del vencimiento.</p>
      )}
      <div className="estudiante-bloque">
        <strong>Checklist</strong>
        {tarea.pasos.length === 0 ? (
          <Alerta>Esta tarea no tiene pasos registrados.</Alerta>
        ) : (
          <ChecklistBorrador
            key={tarea.id}
            tareaId={tarea.id}
            titulo={tarea.descripcion}
            inicial={base}
            escribirAction={escribirTareaEstudiante}
            consultarAction={consultarEjecucionEstudiante}
          />
        )}
      </div>

      {tarea.pasos.length === 0 && tarea.observaciones && (
        <section className="i2h-panel estudiante-bloque" aria-labelledby="titulo-observaciones">
          <h2 id="titulo-observaciones">Observaciones de ejecución</h2>
          <p className="estudiante-observaciones">{tarea.observaciones}</p>
        </section>
      )}
    </>
  );
}
