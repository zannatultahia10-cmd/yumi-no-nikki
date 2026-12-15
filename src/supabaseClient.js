
import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  "https://zivrvumkanvhyzcffyzv.supabase.co";

const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

console.log("ACTIVE SUPABASE URL:", supabaseUrl);

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);
