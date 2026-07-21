import { createClient } from "@supabase/supabase-js";

/**
 * Supabase-client voor Realtime-functionaliteit (keukenscherm, live
 * plattegrond-updates). Gebruikt de publieke anon-key — veilig voor de
 * browser zolang Row Level Security in Supabase correct staat ingesteld
 * (enkel lezen toegestaan, geen writes via deze client).
 *
 * Vereist NEXT_PUBLIC_SUPABASE_URL en NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * Zonder deze variabelen valt de app terug op polling (zie kitchen-board.tsx).
 */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) return null;

  return createClient(url, anonKey, {
    realtime: { params: { eventsPerSecond: 10 } },
  });
}
