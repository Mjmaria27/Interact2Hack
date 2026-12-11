import { AvisoTemporal } from "@/components/admin/AvisoTemporal";
import { BarraAdmin } from "@/components/admin/BarraAdmin";
import { ResumenInteractivo } from "@/components/admin/ResumenInteractivo";
import { TarjetaTablero } from "@/components/admin/TarjetaTablero";
import { Alerta } from "@/components/ui/Alerta";
import { BotonEnlace } from "@/components/ui/Boton";
import { EstadoBadge, textoEstado } from "@/components/ui/EstadoBadge";
import { TarjetaSenal } from "@/components/ui/Indicadores";
import { etiquetaDia, formatearDiaCompleto, formatearHora, tiempoRelativo } from "@/domain/formato";
import { ESTADOS_TAREA, type EstadoTarea } from "@/domain/tipos";
import { requerirRol } from "@/server/auth";
import { crearClienteServidor } from "@/server/supabase/server";
import { obtenerTablero, type TareaVista } from "@/server/tareas";

// Tablero de cumplimiento (M12, R36–R39). Se calcula en cada petición: los estados no se guardan (R35).
export const dynamic = "force-dynamic";

const AVISOS: Record<string, string> = { creada: "Tarea creada", eliminada: "Tarea eliminada" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  await requerirRol("super_admin", "administrador");
  const { aviso } = await searchParams;
  const ahora = new Date();
  const resultado = await obtenerTablero(await crearClienteServidor(), ahora);
  const total = resultado.ok ? resultado.tareas.length : 0;

  const tarjeta = (t: TareaVista) => (
    <div role="listitem" key={t.id} style={{ display: "contents" }}>
      <TarjetaTablero
        href={`/admin/tareas/${t.id}`}
        titulo={t.descripcion}
        estado={t.estado}
        hora={formatearHora(t.venceEn)}
        dia={etiquetaDia(t.venceEn, ahora)}
        tiempoRelativo={tiempoRelativo(t.venceEn, ahora)}
        lugar={t.lugar}
        responsables={t.responsables.length > 0 ? t.responsables.join(", ") : null}
        pasosMarcados={t.pasosMarcados}
        pasosTotales={t.pasosTotales}
      />
    </div>
  );

  return (
    <>
      <BarraAdmin activo="tablero" />
      {aviso && AVISOS[aviso] && <AvisoTemporal mensaje={AVISOS[aviso]} />}
      <main id="contenido" className="i2h-pagina i2h-pagina--ancha">
        <div className="i2h-titulo-pagina">
          <div>
            <h1>Tablero</h1>
            <span className="i2h-meta">
              {formatearDiaCompleto(ahora)}
              {resultado.ok && total > 0 ? ` · ${total} ${total === 1 ? "tarea" : "tareas"} en total` : ""}
            </span>
          </div>
          <div className="i2h-titulo-pagina__acciones">
            <BotonEnlace href="/admin/tareas/nueva" variante="secundario">
              + Crear tarea
            </BotonEnlace>
          </div>
        </div>

        {!resultado.ok && (
          <Alerta tipo="error" titulo={resultado.mensaje} accion={<BotonEnlace href="/admin">Reintentar</BotonEnlace>}>
            Tus datos no cambiaron. Vuelve a intentarlo.
          </Alerta>
        )}

        {resultado.ok && total === 0 && (
          <section className="i2h-panel" aria-label="Sin tareas">
            <h2>Aún no hay tareas</h2>
            <p className="i2h-meta">Cuando se creen tareas aparecerán aquí, ordenadas por estado.</p>
          </section>
        )}

        {resultado.ok && total > 0 && (() => {
          const porEstado = (e: EstadoTarea) => resultado.grupos.find((g) => g.estado === e)!.tareas;
          const porVencer = porEstado("por_vencer");
          const conteo = Object.fromEntries(ESTADOS_TAREA.map((e) => [e, porEstado(e).length])) as Record<EstadoTarea, number>;
          const paneles = Object.fromEntries(
            ESTADOS_TAREA.map((e) => [
              e,
              <div key={e} className="i2h-tt-grilla" role="list" aria-label={`Tareas ${textoEstado(e).toLowerCase()}`}>
                {porEstado(e).map(tarjeta)}
              </div>,
            ]),
          ) as Record<EstadoTarea, React.ReactNode>;
          return (
            <>
              {porVencer.length > 0 && (
                <TarjetaSenal
                  compacta
                  cantidad={porVencer.length}
                  tareas={porVencer.slice(0, 3).map((t) => ({
                    href: `/admin/tareas/${t.id}`,
                    texto: `${formatearHora(t.venceEn)} · ${t.descripcion}`,
                  }))}
                />
              )}

              <ResumenInteractivo conteo={conteo} paneles={paneles} />

              <details className="i2h-leyenda">
                <summary>Leyenda de estados</summary>
                <div className="i2h-acciones">
                  {ESTADOS_TAREA.map((e) => (
                    <EstadoBadge key={e} estado={e} />
                  ))}
                </div>
              </details>
            </>
          );
        })()}
      </main>
    </>
  );
}
