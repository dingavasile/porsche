// Desenează iconițele PNG în public/email (Gmail nu afișează SVG). Comandă: node supabase/email/iconite.mjs
import { mkdirSync } from "node:fs";
import sharp from "sharp";
const P = {
  mail: "M3.5 6h17v12.5h-17zM4 6.5l8 6.5 8-6.5", check: "M5 12.5l4.5 4.5L19 7.5", car: "M4 16.5v-4l2-5h12l2 5v4zM4 12.5h16M7 16.5v2M17 16.5v2M7.2 14.5h.6M16.2 14.5h.6",
  shield: "M12 3.5l7.500 2.800v5.200c0 4.500-3 7.500-7.500 9.200-4.500-1.700-7.500-4.700-7.500-9.200V6.300zM8.800 12l2.300 2.300 4.200-4.400", phone: "M6 4h3.500l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500V18c0 1.200-.8 2-2 2C10.500 20 4 13.500 4 6c0-1.200.8-2 2-2z",
  clock: "M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM12 7.500V12l3 2", eye: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 14.800a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600z",
  lock: "M5.500 10.500h13v9.500h-13zM8.500 10.500V7.500a3.500 3.500 0 0 1 7 0v3M12 14v2.500", key: "M8 16.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12.500h9M18 12.500v3.500M15 12.500v2.500",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20.500c0-4 3.600-6 8-6s8 2 8 6", enter: "M13.500 4H19v16h-5.500M4 12h10M10.500 8l4 4-4 4", alert: "M12 4L21 19.500H3zM12 10v4.500M12 17v.1",
  link: "M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1", pin: "M12 21s-6.500-6-6.500-10.800a6.500 6.500 0 0 1 13 0C18.500 15 12 21 12 21zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
};
const out = new URL("../../public/email/", import.meta.url); mkdirSync(out, { recursive: true });
const draw = (d, size, r, bg, fg) => { const s = size * 3, k = Math.round(s * 0.5), o = (s - k) / 2; return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}"><rect width="${s}" height="${s}" rx="${r * 3}" fill="${bg}"/><g transform="translate(${o} ${o}) scale(${k / 24})" fill="none" stroke="${fg}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></g></svg>`)).png({ palette: true, colours: 64 }); };
for (const [n, d] of Object.entries(P)) for (const [t, ...a] of [["mare", 68, 18, "#0b5a45", "#ffffff"], ["da", 42, 12, "#0b5a45", "#ffffff"], ["nu", 42, 12, "#ffffff", "#0b5a45"]]) await draw(d, ...a).toFile(new URL(`${n}-${t}.png`, out).pathname.replaceAll("%20", " "));
