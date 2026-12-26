/** Adevărat când Supabase e configurat. Folosit de componentele de server. */
export const LIVE_SITE = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
