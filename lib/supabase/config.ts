// La URL y la llave publishable de Supabase son públicas por diseño:
// viajan al navegador de cada visitante. La seguridad la dan las reglas (RLS)
// de la base de datos. La llave secret/service_role NUNCA va aquí.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://dnbazugbfdolbzldpcyj.supabase.co";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_7x2RW0_eD0CFjb5ZwN8r5w_YEZ8hFC6";
export const supabaseListo = Boolean(supabaseUrl && supabaseAnonKey);
