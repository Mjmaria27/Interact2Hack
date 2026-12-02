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

/** Inicio de sesión (R1). Mensaje genérico ante cualquier fallo para no revelar si la cuenta existe. */
export async function iniciarSesion(formData: FormData) {
  const datos = esquemaLogin.safeParse({
    correo: formData.get("correo"),
    contrasena: formData.get("contrasena"),
  });
  if (!datos.success) redirect("/login?error=credenciales");

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: datos.data.correo,
    password: datos.data.contrasena,
  });
  if (error || !data.user) redirect("/login?error=credenciales");

  // La cuenta debe tener un perfil activo (una baja lógica impide el acceso).
  const { data: perfil } = await supabase
    .from("perfiles")
    .select("rol")
    .eq("auth_id", data.user.id)
    .is("eliminado_en", null)
    .maybeSingle();
  if (!perfil) {
    await supabase.auth.signOut();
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
