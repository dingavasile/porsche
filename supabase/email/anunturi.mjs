// E-mailurile despre anunțuri. Sunt gata ca design; trimiterea lor nu este construită încă.
import { HELP, NAME, URL_SITE, shell } from "./design.mjs";
/** Textele vin de la utilizatori: fără asta, un titlu sau un motiv ar putea strecura linkuri în e-mail. */
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const WHY = `Ai primit acest mesaj pentru că ai un anunț pe ${NAME}.`;
export const LISTING = {
  primit: (c) => ({ subject: `Am primit anunțul: ${c.name}`, icon: "clock", title: "Am primit anunțul tău", pre: "Îl verificăm și îți scriem când este gata.", body: "Îl verificăm înainte să apară pe site. Îți scriem imediat ce avem un răspuns.", items: [["check", "Trimis", "Datele și fotografiile au ajuns la noi", 1], ["shield", "În verificare", "Ne uităm la date și la fotografii", 0], ["eye", "Publicare", "Anunțul apare pe site după aprobare", 0]], cta: "Vezi anunțurile mele", link: `${URL_SITE}/cont`, note: `Ai observat o greșeală? Scrie-ne la ${HELP}.`, why: WHY }),
  aprobat: (c) => ({ subject: `Anunțul tău este publicat: ${c.name}`, icon: "check", title: "Anunțul tău este publicat", pre: "Cumpărătorii îl pot vedea acum.", body: "Cumpărătorii îl pot vedea acum și te pot contacta direct.", items: [["check", "Aprobat", "Am verificat anunțul", 1], ["eye", "Vizibil pe site", "Apare în căutări și filtre", 1], ["phone", "Răspunde la telefon", "Cumpărătorii te sună direct", 0]], cta: "Vezi anunțul", link: `${URL_SITE}/masini/${encodeURIComponent(c.id)}`, note: "După ce vinzi mașina, marchează anunțul ca vândut din contul tău.", why: WHY }),
  respins: (c) => ({ subject: `Anunțul are nevoie de modificări: ${c.name}`, icon: "alert", title: "Anunțul are nevoie de modificări", pre: "Vezi motivul și trimite-l din nou.", body: "Nu l-am putut publica în forma actuală. Motivul este mai jos.", items: [["alert", "Motivul", esc(c.reason), 0]], cta: "Mergi la anunțuri", link: `${URL_SITE}/cont`, note: `Ai o întrebare despre motiv? Scrie-ne la ${HELP}.`, why: WHY }),
  retras: (c) => ({ subject: `Anunțul a fost retras: ${c.name}`, icon: "alert", title: "Anunțul a fost retras", pre: "Anunțul nu mai apare pe site.", body: "Anunțul nu mai apare pe site. Motivul este mai jos.", items: [["alert", "Motivul", esc(c.reason), 0]], cta: "Mergi la anunțuri", link: `${URL_SITE}/cont`, note: `Dacă crezi că este o greșeală, scrie-ne la ${HELP}.`, why: WHY }),
  administrator: (c) => ({ subject: `Anunț nou de verificat: ${c.name}`, icon: "car", title: "Ai un anunț de verificat", pre: "Așteaptă aprobarea ta.", body: "Un vânzător a trimis un anunț nou. Apare pe site doar după ce îl aprobi.", items: [["user", esc(c.seller), "Vânzător", 0], ["pin", esc(c.city), "Oraș", 0]], cta: "Deschide administrarea", link: `${URL_SITE}/admin`, note: "Aprobi sau respingi anunțul din pagina de administrare.", why: `Ai primit acest mesaj pentru că administrezi ${NAME}.` }),
};
/** c: { id, name, spec, photo, reason?, seller?, city? } → { subject, html } */
export function listingMail(kind, c, img = `${URL_SITE}/email`) {
  const { subject, ...m } = LISTING[kind](c);
  return { subject: subject.replace(/[\r\n]+/g, " "), html: shell({ ...m, photo: { src: esc(c.photo), alt: esc(c.name), name: esc(c.name), spec: esc(c.spec) }, home: URL_SITE, img }) };
}
