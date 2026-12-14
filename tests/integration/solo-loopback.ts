const origenExplicito = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]+)?\/?$/i;

export function origenSupabaseLocal(valor: string | undefined): string {
  if (!valor || !origenExplicito.test(valor) || /\s/u.test(valor)) {
    throw new Error("SPEC-08 requiere una URL local explícita: localhost, 127.0.0.1 o [::1].");
  }
  try {
    return new URL(valor).origin;
  } catch {
    throw new Error("La URL local de SPEC-08 no es válida.");
  }
}

export function fetchSupabaseLocal(origen: string, enviar: typeof fetch = fetch): typeof fetch {
  const permitido = origenSupabaseLocal(origen);
  return async (entrada, opciones) => {
    const destino = new URL(entrada instanceof Request ? entrada.url : String(entrada));
    if (destino.origin !== permitido || destino.username || destino.password) {
      throw new Error("SPEC-08 bloqueó una solicitud fuera del origen Supabase local.");
    }
    return enviar(entrada, { ...opciones, redirect: "error" });
  };
}
