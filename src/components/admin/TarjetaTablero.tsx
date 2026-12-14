import Link from "next/link";
import type { TareaVista } from "@/server/tareas";
import { Avance } from "@/components/ui/Estados";
import { textoEstado } from "@/components/ui/EstadoBadge";
export type Ficha = Pick<
  TareaVista,
  "id" | "estado" | "descripcion" | "lugar" | "responsables" | "pasosMarcados" | "pasosTotales"
> & { fecha: string };
export function TarjetaTablero({ t }: { t: Ficha }) {
  return (
    <article className="task" data-estado={t.estado}>
      <div>
        <div className="status">● {textoEstado(t.estado)}</div>
        <strong>{t.descripcion}</strong>
        <div className="muted">⌖ {t.lugar}</div>
      </div>
      <div>
        <div className="muted">Responsables</div>
        {t.responsables.join(", ") || "Sin asignar"}
        <div className="muted">{t.fecha}</div>
      </div>
      <div>
        {t.pasosMarcados} de {t.pasosTotales} pasos
        <Avance cantidad={t.pasosMarcados} total={t.pasosTotales} />
      </div>
      <div className="acciones-ficha">
        <Link
          className="ver"
          href={"/admin/tareas/" + t.id + "?desde=tareas"}
          aria-label={"Ver detalle de " + t.descripcion}
        >
          Ver detalle →
        </Link>
        {t.estado !== "terminada" && (
          <Link
            className="ver"
            href={"/admin/tareas/" + t.id + "/editar?desde=tareas"}
            aria-label={"Editar " + t.descripcion}
          >
            Editar
          </Link>
        )}
      </div>
    </article>
  );
}
