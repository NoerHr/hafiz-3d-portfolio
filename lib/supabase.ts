import { createClient } from "@supabase/supabase-js";

/**
 * Supabase powers the public Chat section (Auth + Postgres + Realtime).
 * Project "hafiz-portfolio" (ref ydubqfzkyxkozqtpvuvn).
 *
 * The publishable key is a public client key by design: row level
 * security on public.messages decides what it can do (read for
 * everyone, insert only as the signed-in user). The service role key
 * never belongs in this repo or in the browser.
 */
const url =
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://ydubqfzkyxkozqtpvuvn.supabase.co";
const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_S70FKHZ_Kg0W4nH5aqV8Nw_l7aFWSWL";

export const supabase = createClient(url, publishableKey);

export type ChatMessage = {
  id: number;
  user_id: string;
  username: string;
  avatar_url: string | null;
  body: string;
  created_at: string;
};
