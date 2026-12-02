import { EncabezadoAdmin } from "@/components/EncabezadoAdmin";
import { BotonEnlace } from "@/components/ui/Boton";

export default function TareaNoEncontrada() {
  return (
    <>
      <EncabezadoAdmin />
      <main id="contenido" className="i2h-pagina">
        <h1>Tarea no encontrada</h1>
        <p className="i2h-meta">La tarea no existe o no tienes acceso a ella.</p>
        <BotonEnlace href="/admin">Volver al tablero</BotonEnlace>
      </main>
    </>
  );
}
