// Designul și textele e-mailurilor. Le folosesc serverul (app/api) și generatorul supabase/email/build.mjs, de aceea importul are extensie.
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

// Mesajele de cont
/** Valorile intră în HTML așa cum sunt: `accountMail` le curăță, iar generatorul pune aici variabilele Supabase. */
export type AccountInfo = { email: string; newEmail: string; oldEmail: string; code: string; phone: string; oldPhone: string; provider: string };
type AccountText = Omit<Mail, "link" | "showLink" | "why" | "home" | "img"> & { subject: string; type?: string; toAccount?: boolean };
const b = (d: AccountInfo) => `<strong style="color:#0d0f10">${d.email}</strong>`;
const ONCE = "Linkul expiră în scurt timp și poate fi folosit o singură dată.";
const ALERT = `Dacă nu ai fost tu, schimbă imediat parola și scrie-ne la ${HELP}.`, OK = "Dacă ai fost tu, nu trebuie să faci nimic.";
/** Cheia este adresa șablonului în Supabase; type este tipul verificat de /confirmare. */
export const ACCOUNT = {
  "confirm-sign-up": (d) => ({ subject: `Confirmă adresa de e-mail pentru ${NAME}`, icon: "mail", title: "Confirmă adresa de e-mail", pre: "Mai ai un singur pas și contul este activ.", body: `Mai ai un singur pas ca să poți adăuga anunțuri. Confirmă adresa ${b(d)}.`, items: [["check", "Cont creat", "Datele tale sunt salvate", 1], ["mail", "Confirmă adresa", "Apeși butonul de mai jos", 0], ["car", "Adaugă mașina", "Fotografii, istoric și preț", 0]], cta: "Confirmă adresa", type: "email", note: `${ONCE} Dacă nu ai creat tu contul, ignoră mesajul.` }),
  "invite-user": (d) => ({ subject: `Ai fost invitat pe ${NAME}`, icon: "user", title: "Contul tău te așteaptă", pre: "Acceptă invitația și alege-ți parola.", body: `Ai primit o invitație pentru adresa ${b(d)}.`, items: [["mail", "Accepți invitația", "Apeși butonul de mai jos", 0], ["lock", "Alegi o parolă", "Din contul tău", 0], ["car", "Adaugi mașina", "Fotografii, istoric și preț", 0]], cta: "Acceptă invitația", type: "invite", note: `${ONCE} Dacă nu te așteptai la invitație, ignoră mesajul.` }),
  "magic-link-or-otp": (d) => ({ subject: `Linkul tău de intrare în ${NAME}`, icon: "enter", title: "Intră în cont", pre: "Intri direct din acest mesaj, fără parolă.", body: `Folosește butonul de mai jos ca să intri în contul ${b(d)}.`, items: [["key", "Fără parolă", "Linkul te autentifică direct", 0], ["shield", "Doar pentru tine", "Nu trimite linkul nimănui", 0]], cta: "Intră în cont", type: "magiclink", note: `${ONCE} Dacă nu l-ai cerut tu, ignoră mesajul.` }),
  "change-email-address": (d) => ({ subject: "Confirmă noua adresă de e-mail", icon: "mail", title: "Confirmă noua adresă", pre: "Schimbarea se face doar după confirmare.", body: "Ai cerut schimbarea adresei de e-mail a contului.", items: [["user", d.email, "Adresa actuală", 0], ["mail", d.newEmail, "Adresa nouă", 0]], cta: "Confirmă schimbarea", type: "email_change", note: `${ONCE} Dacă nu ai cerut tu schimbarea, nu apăsa butonul și scrie-ne la ${HELP}.` }),
  "reset-password": (d) => ({ subject: "Alege o parolă nouă", icon: "lock", title: "Alege o parolă nouă", pre: "Ai cerut resetarea parolei.", body: `Am primit o cerere de resetare a parolei pentru contul ${b(d)}.`, items: [["check", "Cerere primită", "Linkul este pregătit", 1], ["lock", "Alegi parola", "Apeși butonul de mai jos", 0], ["enter", "Intri în cont", "Folosești parola nouă", 0]], cta: "Alege parola", type: "recovery", note: `${ONCE} Dacă nu ai cerut resetarea, ignoră mesajul. Parola actuală rămâne valabilă.` }),
  "reauthentication": (d) => ({ subject: "Codul tău de verificare", icon: "shield", title: "Codul tău de verificare", pre: "Scrie codul pe site ca să continui.", body: "Scrie codul pe site ca să confirmi că ești tu.", code: d.code, items: [["clock", "Expiră repede", "Folosește-l acum", 0], ["lock", "Doar pentru tine", "Noi nu îți cerem niciodată codul", 0]], note: "Dacă nu ai cerut tu codul, schimbă parola." }),
  "password-changed": (d) => ({ subject: "Parola contului a fost schimbată", icon: "lock", title: "Parola a fost schimbată", pre: OK, body: `Parola contului ${b(d)} tocmai a fost schimbată.`, items: [["check", "Ai fost tu?", "Nu trebuie să faci nimic", 1], ["alert", "Nu ai fost tu?", "Folosește „Am uitat parola” din pagina de intrare", 0]], cta: "Mergi la cont", toAccount: true, note: `Ai nevoie de ajutor? Scrie-ne la ${HELP}.` }),
  "email-address-changed": (d) => ({ subject: "Adresa de e-mail a contului a fost schimbată", icon: "mail", title: "Adresa de e-mail a fost schimbată", pre: "De acum intri în cont cu adresa nouă.", body: `De acum intri în cont cu adresa nouă. ${OK}`, items: [["user", d.oldEmail, "Adresa veche", 0], ["check", d.email, "Adresa nouă", 1]], note: `Dacă nu ai fost tu, scrie-ne imediat la ${HELP}.` }),
  "phone-number-changed": (d) => ({ subject: "Numărul de telefon al contului a fost schimbat", icon: "phone", title: "Telefonul a fost schimbat", pre: OK, body: `Numărul de telefon al contului ${b(d)} a fost schimbat. ${OK}`, items: [["phone", d.oldPhone, "Numărul vechi", 0], ["check", d.phone, "Numărul nou", 1]], cta: "Verifică datele", toAccount: true, note: ALERT }),
  "sign-in-method-linked": (d) => ({ subject: "Ai o metodă nouă de intrare în cont", icon: "link", title: "Metodă nouă de intrare", pre: "Contul tău are o metodă nouă de intrare.", body: `Poți intra acum în contul ${b(d)} și prin serviciul de mai jos. ${OK}`, items: [["check", d.provider, "Serviciu adăugat", 1]], cta: "Mergi la cont", toAccount: true, note: ALERT }),
  "sign-in-method-removed": (d) => ({ subject: "O metodă de intrare în cont a fost scoasă", icon: "link", title: "Metodă de intrare scoasă", pre: "O metodă de intrare nu mai este activă.", body: `Nu mai poți intra în contul ${b(d)} prin serviciul de mai jos. ${OK}`, items: [["alert", d.provider, "Serviciu scos", 0]], cta: "Mergi la cont", toAccount: true, note: ALERT }),
  "mfa-method-added": (d) => ({ subject: "Verificarea în doi pași a fost activată", icon: "shield", title: "Verificare în doi pași activată", pre: "Contul tău este mai bine protejat.", body: `La contul ${b(d)} a fost adăugată o metodă nouă de verificare.`, items: [["check", "Protecție activă", "Contul cere și un cod la verificare", 1], ["key", "Păstrează aplicația", "Vei avea nevoie de codurile ei", 0]], cta: "Mergi la cont", toAccount: true, note: ALERT }),
  "mfa-method-removed": (d) => ({ subject: "O metodă de verificare a fost scoasă din cont", icon: "alert", title: "Metodă de verificare scoasă", pre: "Verifică dacă ai făcut tu schimbarea.", body: `Din contul ${b(d)} a fost scoasă o metodă de verificare în doi pași.`, items: [["check", "Ai fost tu?", "Nu trebuie să faci nimic", 1], ["alert", "Nu ai fost tu?", "Schimbă parola și scrie-ne", 0]], cta: "Mergi la cont", toAccount: true, note: ALERT }),
} satisfies Record<string, (d: AccountInfo) => AccountText>;
export type AccountKind = keyof typeof ACCOUNT;
/** link: adresa butonului de confirmare; home: adresa site-ului; img: folderul cu iconițe. */
export function accountHtml(kind: AccountKind, d: AccountInfo, link: string, home: string, img: string) {
  const { subject, type, toAccount, ...m }: AccountText = ACCOUNT[kind](d);
  return { subject, html: shell({ ...m, link: toAccount ? `${home}/cont` : link, showLink: !!type, home, img, why: `Ai primit acest mesaj pentru că are legătură cu un cont de pe ${NAME}.` }) };
}
const clean = (d: Partial<AccountInfo>) => { const v = (k: keyof AccountInfo) => esc(d[k]); return { email: v("email"), newEmail: v("newEmail"), oldEmail: v("oldEmail"), code: v("code"), phone: v("phone"), oldPhone: v("oldPhone"), provider: v("provider") }; };
/** Mesajul gata de trimis. Linkul duce mereu la site-ul nostru, indiferent ce adresă cere apelantul. */
export function accountMail(kind: AccountKind, d: Partial<AccountInfo>, hash = "") {
  const type = (ACCOUNT[kind](clean(d)) as AccountText).type;
  return accountHtml(kind, clean(d), `${URL_SITE}/confirmare?token_hash=${encodeURIComponent(hash)}&amp;type=${type}`, URL_SITE, `${URL_SITE}/email`);
}
