import type { CookieOptions } from "@supabase/ssr";

/**
 * Atributos de las cookies de sesión. La app no usa cliente de Supabase en el navegador, así que
 * se fuerzan httpOnly, sameSite=lax y secure en producción en lugar de asumir los valores por defecto.
 */
export function opcionesCookieSesion(options: CookieOptions): CookieOptions {
  return {
    ...options,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
