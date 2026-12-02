import { EncabezadoAdmin } from "@/components/EncabezadoAdmin";

// Estado de carga del tablero y del detalle.
export default function Cargando() {
  return (
    <>
      <EncabezadoAdmin />
      <main id="contenido" className="i2h-pagina" aria-busy="true">
        <h1>Tablero</h1>
        <p className="i2h-meta" role="status">
          Cargando tareas…
        </p>
      </main>
    </>
  );
}
