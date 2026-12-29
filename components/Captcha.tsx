"use client";
import { useEffect, useRef } from "react";
/** Verificarea anti-robot Cloudflare Turnstile. Fără cheia publică în mediu, nu se încarcă nimic, iar formularele merg ca înainte. */
export const CAPTCHA = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
type Api = { render: (el: HTMLElement, o: object) => string; remove: (id: string) => void };
const api = () => (window as unknown as { turnstile?: Api }).turnstile;
let loading: Promise<void> | null = null;
const load = () => (loading ??= new Promise<void>((ok, no) => {
  const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true;
  s.onload = () => ok(); s.onerror = () => { loading = null; s.remove(); no(new Error("captcha")); }; document.head.append(s);
}));
/** Codul e valabil o singură dată: după fiecare trimitere, formularul montează din nou componenta (key). onToken trebuie să fie stabil. */
export default function Captcha({ onToken }: { onToken: (token: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!CAPTCHA) return;
    let id = "", off = false;
    load().then(() => { if (!off && box.current) id = api()?.render(box.current, { sitekey: CAPTCHA, language: "ro", theme: "light", size: "flexible", callback: onToken, "expired-callback": () => onToken(""), "error-callback": () => onToken("") }) ?? ""; }).catch(() => {});
    return () => { off = true; if (id) api()?.remove(id); };
  }, [onToken]);
  return CAPTCHA ? <div ref={box} style={{ minHeight: 65 }} /> : null;
}
