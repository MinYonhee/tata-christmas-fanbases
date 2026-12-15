// Uso: node --env-file=.env.local scripts/create-admin.mjs @adm1 SenhaForte123
import bcrypt from "bcryptjs";
import { createClient } from "@supabase/supabase-js";

const [, , rawHandle, password] = process.argv;

if (!rawHandle || !password || password.length < 6) {
  console.error("Uso: node --env-file=.env.local scripts/create-admin.mjs @usuario SenhaMin6");
  process.exit(1);
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const x_handle = rawHandle.trim().replace(/^@+/, "").toLowerCase();
const password_hash = await bcrypt.hash(password, 10);

const { error } = await supabase.from("users").upsert(
  {
    x_handle,
    password_hash,
    team: null,
    role: "admin",
    status: "approved",
  },
  { onConflict: "x_handle" }
);

if (error) {
  console.error("Erro ao criar admin:", error.message);
  process.exit(1);
}

console.log(`Admin @${x_handle} criado/atualizado com sucesso.`);