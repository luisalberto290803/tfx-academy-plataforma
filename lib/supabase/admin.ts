import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./config";
import { secreto } from "../entorno";

// Cliente con la llave secret de Supabase. Solo se usa en el servidor (webhook).
export function supabaseAdmin() {
  const llave = secreto("SUPABASE_SERVICE_ROLE_KEY");
  if (!llave) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY");
  return createClient(supabaseUrl, llave, { auth: { persistSession: false, autoRefreshToken: false } });
}
