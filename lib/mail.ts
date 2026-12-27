// Designul și textele e-mailurilor. Îl folosesc serverul (app/api/email) și generatorul supabase/email/build.mjs, de aceea importul are extensie.
import { OPERATOR, SITE } from "./site.ts";
const { name: NAME, url: URL_SITE } = SITE, { name: FIRM, cvr: CVR, email: MAIL } = OPERATOR;
export const HELP = `<a href="mailto:${MAIL}" style="color:#0b5a45;text-decoration:underline">${MAIL}</a>`;
const FONT = "font-family:Archivo,'Helvetica Neue',Helvetica,Arial,sans-serif", tbl = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
type Item = [icon: string, title: string, text: string, done: 0 | 1];
export type Mail = { icon: string; title: string; pre: string; body: string; photo?: { src: string; alt: string; name: string; spec: string }; items?: Item[]; code?: string; cta?: string; link?: string; showLink?: boolean; note: string; why: string; home: string; img: string };
/** items: [iconiță, titlu, explicație, făcut?]; photo: { src, alt, name, spec }; img: adresa folderului cu iconițe. */
export function shell({ icon, title, pre, body, photo, items, code, cta, link, showLink, note, why, home, img }: Mail): string {
  const pic = (n: string, s: number, r: number) => `<img src="${img}/${n}.png" width="${s}" height="${s}" alt="" style="display:block;width:${s}px;height:${s}px;border:0;border-radius:${r}px">`;
  const item = ([n, a, b, done]: Item) => `<tr><td width="42" valign="top" style="padding:10px 0">${pic(`${n}-${done ? "da" : "nu"}`, 42, 12)}</td><td valign="middle" style="padding:10px 0 10px 16px;${FONT};font-size:14px;line-height:20px;color:#476257"><strong style="font-size:16px;line-height:22px;color:#0d0f10;font-weight:600;word-break:break-word">${a}</strong><br>${b}</td></tr>`;
  return `<!doctype html>
<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${title}</title>
<style>@media(max-width:480px){.p{padding-left:24px!important;padding-right:24px!important}.g{padding-left:16px!important;padding-right:16px!important}.h{font-size:28px!important;line-height:33px!important}.b,.b a{display:block!important;width:auto!important}}</style></head>
<body style="margin:0;padding:0;background:#eff1f2;color:#0d0f10;${FONT};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${pre}</div>
<table ${tbl} width="100%" bgcolor="#eff1f2"><tr><td align="center" style="padding:32px 12px">
<table ${tbl} width="100%" style="max-width:600px;${FONT};color:#0d0f10">
<tr><td class="p" bgcolor="#ffffff" style="padding:30px 40px ${photo ? 22 : 30}px;border-radius:12px 12px 0 0;${FONT};font-size:20px;line-height:24px;font-weight:700"><a href="${home}" style="color:#0d0f10;text-decoration:none">${NAME}</a></td></tr>
${photo ? `<tr><td bgcolor="#ffffff"><img src="${photo.src}" width="600" alt="${photo.alt}" style="display:block;width:100%;height:auto;border:0"></td></tr>\n<tr><td class="p" bgcolor="#ffffff" style="padding:16px 40px 28px;${FONT};font-size:14px;line-height:21px;color:#565c61"><strong style="font-size:17px;line-height:24px;color:#0d0f10;font-weight:600">${photo.name}</strong><br>${photo.spec}</td></tr>\n` : ""}<tr><td class="p" bgcolor="#ffffff" style="padding:0 40px 40px;border-radius:0 0 12px 12px;${FONT}">
${pic(`${icon}-mare`, 68, 18)}
<h1 class="h" style="margin:24px 0 12px;font-size:34px;line-height:39px;font-weight:700;letter-spacing:-0.3px">${title}</h1>
<p style="margin:0;font-size:16px;line-height:25px;color:#565c61;overflow-wrap:anywhere">${body}</p>
${code ? `<p style="margin:26px 0 0;padding:22px 12px;background:#e3efea;border-radius:12px;text-align:center;font-size:34px;line-height:40px;font-weight:700;letter-spacing:6px;color:#0b5a45">${code}</p>\n` : ""}${items ? `<table ${tbl} width="100%" style="margin-top:26px"><tr><td class="g" bgcolor="#e3efea" style="padding:10px 22px;border-radius:12px"><table ${tbl} width="100%">${items.map(item).join("")}</table></td></tr></table>\n` : ""}${cta ? `<table ${tbl} class="b" style="margin-top:26px"><tr><td align="center" bgcolor="#0b5a45" style="border-radius:7px"><a href="${link}" style="display:inline-block;padding:15px 30px;${FONT};font-size:16px;line-height:20px;font-weight:600;color:#ffffff;text-decoration:none">${cta}</a></td></tr></table>\n` : ""}<p style="margin:26px 0 0;font-size:14px;line-height:22px;color:#565c61">${note}</p>
${showLink ? `<p style="margin:14px 0 0;font-size:13px;line-height:20px;color:#565c61">Butonul nu merge? Copiază linkul în browser:<br><a href="${link}" style="color:#565c61;word-break:break-all">${link}</a></p>\n` : ""}</td></tr>
<tr><td class="p" style="padding:22px 40px 0;${FONT};font-size:12px;line-height:19px;color:#565c61">${why} Nu este o reclamă.<br>${FIRM}, CVR ${CVR}, ${MAIL}</td></tr>
</table></td></tr></table></body></html>
`;
}

// Mesajele despre anunțuri
/** Textele vin de la utilizatori: fără asta, un titlu sau un motiv ar putea strecura linkuri în e-mail. */
const esc = (v?: string | number | null) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const WHY = `Ai primit acest mesaj pentru că ai un anunț pe ${NAME}.`;
export type ListingInfo = { id: string; name: string; spec: string; photo: string; reason?: string | null; seller?: string; city?: string };
type Text = Omit<Mail, "photo" | "home" | "img"> & { subject: string };
export const LISTING = {
  primit: (c: ListingInfo): Text => ({ subject: `Am primit anunțul: ${c.name}`, icon: "clock", title: "Am primit anunțul tău", pre: "Îl verificăm și îți scriem când este gata.", body: "Îl verificăm înainte să apară pe site. Îți scriem imediat ce avem un răspuns.", items: [["check", "Trimis", "Datele și fotografiile au ajuns la noi", 1], ["shield", "În verificare", "Ne uităm la date și la fotografii", 0], ["eye", "Publicare", "Anunțul apare pe site după aprobare", 0]], cta: "Vezi anunțurile mele", link: `${URL_SITE}/cont`, note: `Ai observat o greșeală? Scrie-ne la ${HELP}.`, why: WHY }),
  aprobat: (c: ListingInfo): Text => ({ subject: `Anunțul tău este publicat: ${c.name}`, icon: "check", title: "Anunțul tău este publicat", pre: "Cumpărătorii îl pot vedea acum.", body: "Cumpărătorii îl pot vedea acum și te pot contacta direct.", items: [["check", "Aprobat", "Am verificat anunțul", 1], ["eye", "Vizibil pe site", "Apare în căutări și filtre", 1], ["phone", "Răspunde la telefon", "Cumpărătorii te sună direct", 0]], cta: "Vezi anunțul", link: `${URL_SITE}/masini/${encodeURIComponent(c.id)}`, note: "După ce vinzi mașina, marchează anunțul ca vândut din contul tău.", why: WHY }),
  respins: (c: ListingInfo): Text => ({ subject: `Anunțul are nevoie de modificări: ${c.name}`, icon: "alert", title: "Anunțul are nevoie de modificări", pre: "Vezi motivul și trimite-l din nou.", body: "Nu l-am putut publica în forma actuală. Motivul este mai jos.", items: [["alert", "Motivul", esc(c.reason), 0]], cta: "Mergi la anunțuri", link: `${URL_SITE}/cont`, note: `Ai o întrebare despre motiv? Scrie-ne la ${HELP}.`, why: WHY }),
  retras: (c: ListingInfo): Text => ({ subject: `Anunțul a fost retras: ${c.name}`, icon: "alert", title: "Anunțul a fost retras", pre: "Anunțul nu mai apare pe site.", body: "Anunțul nu mai apare pe site. Motivul este mai jos.", items: [["alert", "Motivul", esc(c.reason), 0]], cta: "Mergi la anunțuri", link: `${URL_SITE}/cont`, note: `Dacă crezi că este o greșeală, scrie-ne la ${HELP}.`, why: WHY }),
  administrator: (c: ListingInfo): Text => ({ subject: `Anunț nou de verificat: ${c.name}`, icon: "car", title: "Ai un anunț de verificat", pre: "Așteaptă aprobarea ta.", body: "Un vânzător a trimis un anunț nou. Apare pe site doar după ce îl aprobi.", items: [["user", esc(c.seller), "Vânzător", 0], ["pin", esc(c.city), "Oraș", 0]], cta: "Deschide administrarea", link: `${URL_SITE}/admin`, note: "Aprobi sau respingi anunțul din pagina de administrare.", why: `Ai primit acest mesaj pentru că administrezi ${NAME}.` }),
};
/** c: { id, name, spec, photo, reason?, seller?, city? } → { subject, html } */
export function listingMail(kind: keyof typeof LISTING, c: ListingInfo, img = `${URL_SITE}/email`) {
  const { subject, ...m } = LISTING[kind](c);
  return { subject: subject.replace(/[\r\n]+/g, " "), html: shell({ ...m, photo: { src: esc(c.photo), alt: esc(c.name), name: esc(c.name), spec: esc(c.spec) }, home: URL_SITE, img }) };
}
