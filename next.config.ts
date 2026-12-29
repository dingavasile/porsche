import type { NextConfig } from "next";
/** Ce are voie să încarce pagina și unde are voie să trimită date. 'unsafe-inline' la scripturi este cerut de paginile statice Next;
 *  un cod unic pe cerere (nonce) l-ar înlocui, dar paginile nu s-ar mai putea servi direct din cache. */
const dev = process.env.NODE_ENV === "development", base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", bot = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? "https://challenges.cloudflare.com" : "";
const csp = Object.entries({
  "default-src": ["'self'"],
  "script-src": ["'self'", "'unsafe-inline'", dev && "'unsafe-eval'", bot],
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": ["'self'", "data:", "blob:", "https://images.unsplash.com", base],
  "font-src": ["'self'"],
  "connect-src": ["'self'", "data:", "blob:", "https://images.unsplash.com", base, dev && "ws:"],
  "frame-src": [bot || "'none'"], "worker-src": ["'self'"], "frame-ancestors": ["'none'"], "object-src": ["'none'"], "base-uri": ["'self'"], "form-action": ["'self'"],
}).map(([k, v]) => `${k} ${v.filter(Boolean).join(" ")}`).join("; ");
const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy", value: csp },
];
const config: NextConfig = { reactStrictMode: true, headers: async () => [{ source: "/:path*", headers }] };
export default config;
