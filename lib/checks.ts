import type { Car } from "./data";
import { plain, validVin, vinDetails } from "./format";
export type Check = { state: "ok" | "atentie" | "neclar"; title: string; text: string };
const brand = (s: string) => plain(s).split(/[\s(-]/)[0];
/** Verificări făcute doar din datele anunțului. Nu înlocuiesc istoricul sau inspecția. */
export function checks(car: Pick<Car, "make" | "year" | "vin" | "firstReg" | "km" | "history">): Check[] {
  const out: Check[] = [], d = car.vin && validVin(car.vin) ? vinDetails(car.vin) : null;
  if (!car.vin) out.push({ state: "neclar", title: "Seria VIN lipsește", text: "Cere-o vânzătorului înainte de vizionare." });
  else out.push(d ? { state: "ok", title: "Seria VIN are formatul corect", text: "17 caractere, fără litere nepermise." } : { state: "atentie", title: "Seria VIN are un format greșit", text: "Verifică seria în talon." });
  if (d) {
    out.push(!d.make ? { state: "neclar", title: "Producătorul nu a putut fi citit", text: `Codul ${car.vin!.slice(0, 3)} nu este în lista noastră.` } : brand(d.make) === brand(car.make) ? { state: "ok", title: "Marca se potrivește cu seria", text: `Seria indică ${d.make}.` } : { state: "atentie", title: "Marca nu se potrivește cu seria", text: `Anunțul spune ${car.make}, iar seria indică ${d.make}.` });
    const years = d.year?.split(" sau ").map(Number) ?? [];
    out.push(years.some((y) => Math.abs(y - car.year) <= 1) ? { state: "ok", title: "Anul este compatibil cu seria", text: `Seria permite ${d.year}, iar anunțul spune ${car.year}.` } : { state: "neclar", title: "Anul nu poate fi confirmat din serie", text: "Mărcile europene nu sunt obligate să îl scrie. Compară cu talonul." });
  }
  if (car.firstReg) { const gap = +car.firstReg.slice(0, 4) - car.year; out.push(gap >= -1 && gap <= 2 ? { state: "ok", title: "Data înmatriculării se potrivește cu anul", text: `An de fabricație ${car.year}, prima înmatriculare în ${car.firstReg.slice(0, 4)}.` } : { state: "atentie", title: "Data înmatriculării nu se potrivește cu anul", text: `An de fabricație ${car.year}, prima înmatriculare în ${car.firstReg.slice(0, 4)}.` }); }
  const kms = (car.history ?? []).flatMap((x) => (x.km === undefined ? [] : [x.km]));
  if (kms.some((x, i) => x > car.km || (i > 0 && x < kms[i - 1]))) out.push({ state: "atentie", title: "Kilometrii din istoric nu se leagă", text: "Un rând are mai mulți kilometri decât un an de după el sau decât rulajul din anunț. Cere-i vânzătorului o explicație." });
  if (car.history?.some((x) => x.year < car.year - 1)) out.push({ state: "atentie", title: "Istoricul începe înainte de fabricație", text: `Anul fabricației din anunț este ${car.year}.` });
  return out;
}
