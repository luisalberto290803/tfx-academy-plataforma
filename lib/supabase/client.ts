"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseUrl } from "./config";

export function supabaseNavegador() {
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
