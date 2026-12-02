// Crea (o actualiza) las 4 cuentas de demostración en Supabase. Uso local, una sola vez:
//   node --env-file=.env.local scripts/seed-demo.mjs
// Necesita SUPABASE_SERVICE_ROLE_KEY y DEMO_PASSWORD en .env.local (nunca en Git ni en el navegador).
// La app NO usa service_role: este script es solo para preparar cuentas iniciales (SPEC-04).
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.DEMO_PASSWORD;
if (!url || !serviceKey || !password) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY o DEMO_PASSWORD en .env.local");
  process.exit(1);
}
if (password.length < 12) {
  console.error("DEMO_PASSWORD debe tener al menos 12 caracteres.");
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const CUENTAS = [
  { correo: "superadmin@interact2hack.test", nombre: "Super Admin Demo", rol: "super_admin" },
  { correo: "admin@interact2hack.test", nombre: "Administrador Demo", rol: "administrador" },
  { correo: "admin2@interact2hack.test", nombre: "Administrador Demo 2", rol: "administrador" },
  { correo: "estudiante1@interact2hack.test", nombre: "Estudiante Demo 1", rol: "estudiante" },
  { correo: "estudiante2@interact2hack.test", nombre: "Estudiante Demo 2", rol: "estudiante" },
];

async function buscarUsuario(correo) {
  for (let pagina = 1; pagina < 20; pagina++) {
    const { data, error } = await admin.auth.admin.listUsers({ page: pagina, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email === correo);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

for (const c of CUENTAS) {
  let user = await buscarUsuario(c.correo);
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email: c.correo,
      password,
      email_confirm: true,
    });
    if (error) throw error;
    user = data.user;
  }
  const { data: existente } = await admin.from("perfiles").select("id").eq("auth_id", user.id).maybeSingle();
  if (!existente) {
    const { error } = await admin
      .from("perfiles")
      .insert({ auth_id: user.id, nombre: c.nombre, correo: c.correo, rol: c.rol });
    if (error) throw error;
  }
  console.log(`OK ${c.rol.padEnd(14)} ${c.correo}`);
}
console.log("Cuentas de demostración listas.");
