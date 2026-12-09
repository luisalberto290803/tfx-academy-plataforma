// La URL y la llave anon/publishable de Supabase son públicas por diseño:
// viajan al navegador. La seguridad la dan las reglas (RLS) de la base de datos.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const supabaseListo = Boolean(supabaseUrl && supabaseAnonKey);
