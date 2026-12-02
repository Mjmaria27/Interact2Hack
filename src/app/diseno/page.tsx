import { notFound } from "next/navigation";
import { requerirSesion } from "@/server/auth";
import { Boton, BotonEnlace } from "@/components/ui/Boton";
import { AreaTexto, Campo, CampoContrasena } from "@/components/ui/Campo";
import { Encabezado } from "@/components/ui/Encabezado";
import { ESTADOS_TAREA } from "@/domain/tipos";
import { EstadoBadge } from "@/components/ui/EstadoBadge";
import { Indicador, TarjetaSenal } from "@/components/ui/Indicadores";
import { Progreso } from "@/components/ui/Progreso";
import { TarjetaTarea } from "@/components/ui/TarjetaTarea";
import { TareaDemo } from "./tarea-demo";

// Galería de componentes para verificar el sistema de diseño (SPEC-03). Solo en desarrollo y con sesión iniciada.
// Cada vista respeta D-10: como máximo una superficie señal morada (tarjeta señal o botón primario).
export default async function DisenoPage({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  await requerirSesion();
  const { vista = "tablero" } = await searchParams;

  return (
    <>
      <Encabezado>
        <BotonEnlace href="/diseno?vista=tablero">Tablero</BotonEnlace>
        <BotonEnlace href="/diseno?vista=tarea">Tarea</BotonEnlace>
        <BotonEnlace href="/diseno?vista=formularios">Formularios</BotonEnlace>
      </Encabezado>
      <main id="contenido" className="i2h-pagina">
        {vista === "tarea" ? <TareaDemo /> : vista === "formularios" ? <Formularios /> : <Tablero />}
      </main>
    </>
  );
}

function Tablero() {
  return (
    <>
      <h1>Tablero de ejemplo</h1>
      <TarjetaSenal
        cantidad={2}
        tareas={[
          { href: "#", texto: "14:30 · Preparar aula 205" },
          { href: "#", texto: "14:45 · Instalar carteles" },
        ]}
      />
      <div className="i2h-grilla">
        <Indicador tipo="vencidas" cifra={1} />
        <Indicador tipo="por_vencer" cifra={2} />
      </div>
      <h2>Vencidas (1)</h2>
      <div className="i2h-grilla">
        <TarjetaTarea href="#" titulo="Preparar el aula de mentoría con proyector, micrófono y mesas" estado="vencida" hora="14:30" tiempoRelativo="Venció hace 5 min" lugar="Aula 205 · Edificio Galileo" responsables="Ana R., Mateo V." pasosMarcados={3} pasosTotales={5} />
      </div>
      <h2>Por vencer (1)</h2>
      <div className="i2h-grilla">
        <TarjetaTarea href="#" titulo="Instalar carteles en la entrada" estado="por_vencer" hora="14:45" tiempoRelativo="Vence en 12 min" lugar="Entrada principal" responsables={null} pasosMarcados={0} pasosTotales={4} />
      </div>
      <h2>En ejecución</h2>
      <div className="i2h-grilla">
        <TarjetaTarea href="#" titulo="Verificar conexión de red" estado="en_ejecucion" hora="16:00" tiempoRelativo="Vence en 1 h 30 min" lugar="Auditorio" responsables="Tú y 1 más" pasosMarcados={1} pasosTotales={3} />
      </div>
      <h2>Sin asignar</h2>
      <div className="i2h-grilla">
        <TarjetaTarea href="#" titulo="Repartir credenciales" estado="sin_asignar" hora="17:00" tiempoRelativo="Vence en 2 h 30 min" lugar="Recepción" responsables={null} pasosMarcados={0} pasosTotales={2} />
      </div>
      <h2>Terminadas</h2>
      <div className="i2h-grilla">
        <TarjetaTarea href="#" titulo="Armar el escenario" estado="terminada" hora="09:00" tiempoRelativo="Venció hace 5 h" lugar="Escenario" responsables="Tú" pasosMarcados={5} pasosTotales={5} />
      </div>
      <h2>Estados</h2>
      <div className="i2h-acciones">
        {ESTADOS_TAREA.map((e) => (
          <EstadoBadge key={e} estado={e} />
        ))}
      </div>
      <Progreso marcados={3} total={5} />
      <div className="i2h-acciones">
        <Boton variante="secundario">Editar</Boton>
        <Boton variante="destructivo">Eliminar tarea</Boton>
        <Boton variante="enlace">Ver todas las vencidas</Boton>
      </div>
    </>
  );
}

function Formularios() {
  return (
    <>
      <h1>Formularios</h1>
      <form className="i2h-formulario i2h-angosta">
        <Campo etiqueta="Nombre" obligatorio ayuda="Como aparecerá en la plataforma." />
        <Campo etiqueta="Correo" type="email" obligatorio error="Escriba un correo válido." />
        <CampoContrasena etiqueta="Contraseña" obligatorio />
        <Campo etiqueta="Vencimiento" type="datetime-local" obligatorio />
        <AreaTexto etiqueta="Descripción" obligatorio />
        <Campo etiqueta="Campo deshabilitado" disabled defaultValue="No editable" />
        <Boton variante="primario" bloque type="submit">
          Guardar tarea
        </Boton>
      </form>
      <BotonEnlace href="/cuenta">Volver a mi cuenta</BotonEnlace>
    </>
  );
}
