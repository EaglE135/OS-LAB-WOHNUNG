import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * isCloudMode: true si hay credenciales válidas de Supabase.
 * Si está en false, la app corre en modo demo con localStorage.
 */
export const isCloudMode = Boolean(url && anonKey);

export const supabase = isCloudMode
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
