"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { crearClienteServidor } from "@/server/supabase/server";
import { rutaInicial } from "@/domain/permisos";
import type { Perfil } from "@/domain/tipos";

const esquemaLogin = z.object({
  correo: z.email().max(254),
  contrasena: z.string().min(1).max(200),
});

/** No registrar el formulario, mensajes del proveedor ni datos de sesión. */
export async function iniciarSesion(formData: FormData) {
  const datos = esquemaLogin.safeParse({
    correo: formData.get("correo"),
    contrasena: formData.get("contrasena"),
  });
  if (!datos.success) redirect("/login?error=formato");

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: datos.data.correo,
    password: datos.data.contrasena,
  });
  if (error || !data.user) {
    if (error?.code === "invalid_credentials") redirect("/login?error=credenciales");
    const estado = error?.status;
    const motivo = !error ? "sin_usuario"
      : estado === 0 ? "conexion"
      : estado === 429 ? "limite"
      : error.code === "email_not_confirmed" ? "correo_no_confirmado"
      : error.code === "user_banned" ? "cuenta_bloqueada"
      : "auth";
    console.error("[login]", { motivo, estado });
    if (motivo === "correo_no_confirmado" || motivo === "cuenta_bloqueada") {
      redirect("/login?error=credenciales");
    }
    redirect("/login?error=servicio");
  }

  // La cuenta debe tener un perfil activo (una baja lógica impide el acceso).
  const { data: perfil, error: errorPerfil, status } = await supabase
    .from("perfiles")
    .select("rol")
    .eq("auth_id", data.user.id)
    .is("eliminado_en", null)
    .maybeSingle();
  if (errorPerfil || !perfil) {
    if (errorPerfil) console.error("[login]", { motivo: "lectura_perfil", estado: status });
    await supabase.auth.signOut({ scope: "local" });
    if (errorPerfil) redirect("/login?error=servicio");
    redirect("/login?error=cuenta");
  }
  redirect(rutaInicial((perfil as Pick<Perfil, "rol">).rol));
}

/** Cierre de sesión. */
export async function cerrarSesion() {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}
