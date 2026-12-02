"use client";

import { useState } from "react";
import { Alerta, AvisoExito } from "@/components/ui/Alerta";
import { Boton } from "@/components/ui/Boton";
import { ChecklistEstudiante, ChecklistLectura, type PasoChecklist } from "@/components/ui/Checklist";
import { EstadoBadge } from "@/components/ui/EstadoBadge";
import { Progreso } from "@/components/ui/Progreso";

const PASOS: PasoChecklist[] = [
  { id: "1", texto: "Mover las mesas al frente del aula", marcado: true, marcadoPor: "Ana R.", bloqueado: true },
  { id: "2", texto: "Conectar el proyector y probar el audio", marcado: false },
  { id: "3", texto: "Colocar los carteles de bienvenida en la entrada del edificio Galileo", marcado: false },
];

const PASOS_LECTURA: PasoChecklist[] = [...PASOS, { id: "4", texto: "Paso marcado sin autor informado", marcado: true }];

/** Datos de ejemplo solo para verificar visualmente los componentes; no son datos reales. */
export function TareaDemo() {
  const [pasos, setPasos] = useState(PASOS);
  const marcados = pasos.filter((p) => p.marcado).length;
  const faltan = pasos.length - marcados;
  const sinGuardar = pasos.some((p, i) => p.marcado !== PASOS[i].marcado);
  const [ok, setOk] = useState(false);

  return (
    <>
      <div>
        <EstadoBadge estado="en_ejecucion" />
        <h1>Preparar el aula de mentoría</h1>
        <p className="i2h-meta">Aula 205 · Edificio Galileo · Vence 14:30</p>
      </div>
      <Alerta tipo="vencida">Esta tarea venció a las 14:30</Alerta>
      <Progreso variante="detalle" marcados={marcados} total={pasos.length} cambiosSinGuardar={sinGuardar} />

      <h2>Pasos</h2>
      <p className="i2h-meta">Versión del estudiante (interactiva):</p>
      <ChecklistEstudiante
        pasos={pasos}
        onCambiar={(id, marcado) =>
          setPasos((ps) => ps.map((p) => (p.id === id ? { ...p, marcado, marcadoPor: marcado ? "Tú" : null } : p)))
        }
      />
      <p className="i2h-meta">Versión del administrador (solo lectura):</p>
      <ChecklistLectura pasos={PASOS_LECTURA} />

      <div className="i2h-acciones">
        <Boton variante="secundario">Guardar avance</Boton>
      </div>
      <div>
        <Boton
          id="confirmar"
          variante="primario"
          bloque
          bloqueadoPorMotivo={faltan > 0 ? `Falta${faltan === 1 ? "" : "n"} ${faltan} paso${faltan === 1 ? "" : "s"} para confirmar` : undefined}
          onClick={() => setOk(true)}
        >
          Confirmar tarea
        </Boton>
      </div>

      <h2>Alertas</h2>
      <Alerta
        tipo="error"
        titulo="No se pudo guardar."
        accion={<Boton variante="secundario">Reintentar</Boton>}
      >
        Tus cambios siguen en esta pantalla.
      </Alerta>
      <Alerta tipo="info">Otro administrador está editando esta tarea. No puedes guardar hasta que termine.</Alerta>
      {ok && <AvisoExito>Tarea confirmada</AvisoExito>}
    </>
  );
}
