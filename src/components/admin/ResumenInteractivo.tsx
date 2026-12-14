import Link from "next/link";
import { Avance, categorias } from "@/components/ui/Estados";
import { ORDEN_ESTADOS } from "@/domain/estado";
import type { EstadoTarea } from "@/domain/tipos";
import type { Ficha } from "./TarjetaTablero";

const destino = (estado: EstadoTarea) => "/admin?vista=todas&estado=" + estado;
export function ResumenInteractivo({ tareas }: { tareas: Ficha[] }) {
  const porEstado = (e: EstadoTarea) => tareas.filter((t) => t.estado === e);
  const vencidas = porEstado("vencida"),
    proximas = porEstado("por_vencer"),
    activas = porEstado("en_ejecucion");
  const terminadas = porEstado("terminada").length;
  const pasos = tareas.reduce((n, t) => n + t.pasosTotales, 0);
  const marcados = tareas.reduce((n, t) => n + t.pasosMarcados, 0);
  function indicador(e: EstadoTarea) {
    return (
      <Link data-estado={e} href={destino(e)}>
        <span>{categorias[e]}</span>
        <span className="number">{porEstado(e).length}</span>
      </Link>
    );
  }
  function resumen(e: EstadoTarea, lista: Ficha[], limite: number) {
    return (
      <section data-estado={e} className="grupo">
        <div className="cabecera">
          <h3>
            {categorias[e]} · {lista.length}
          </h3>
          {lista.length > 0 && <Link href={destino(e)}>Ver todas →</Link>}
        </div>
        {lista.slice(0, limite).map((t) => (
          <Link key={t.id} className="prioridad" href={"/admin/tareas/" + t.id}>
            <strong>{t.descripcion}</strong>
            <span className="muted">{t.responsables.join(", ") || "Sin asignar"}</span>
            <span className="muted">
              {t.fecha} · {t.pasosMarcados}/{t.pasosTotales} pasos
            </span>
            <Avance cantidad={t.pasosMarcados} total={t.pasosTotales} />
          </Link>
        ))}
        {!lista.length && <p className="muted">Sin tareas en este estado.</p>}
      </section>
    );
  }
  return (
    <>
      <div className="summary">
        <div className="metric">
          <span className="muted">REQUIEREN ATENCIÓN</span>
          <div className="split">
            {indicador("vencida")}
            {indicador("por_vencer")}
          </div>
        </div>
        {ORDEN_ESTADOS.slice(2).map((e) => (
          <div key={e} className="metric">
            {indicador(e)}
          </div>
        ))}
      </div>
      {(vencidas.length > 0 || proximas.length > 0) && (
        <div className="alert">
          <strong>Atención</strong> · {vencidas.length} fuera de plazo · {proximas.length} con vencimiento en
          los próximos 30 minutos
        </div>
      )}
      <section className="avance-equipo">
        <div className="cabecera">
          <h2>Progreso del equipo</h2>
          <strong>{pasos ? Math.round((100 * marcados) / pasos) : 0}%</strong>
        </div>
        <Avance cantidad={marcados} total={pasos} />
        <p className="muted">
          {marcados} de {pasos} pasos completados · {terminadas} de {tareas.length} tareas terminadas
        </p>
      </section>
      <div className="supervision">
        <div>
          {resumen("vencida", vencidas, 2)}
          {resumen("por_vencer", proximas, 2)}
        </div>
        {resumen("en_ejecucion", activas, 4)}
      </div>
    </>
  );
}
