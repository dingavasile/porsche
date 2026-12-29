export const num = (n: number) => Math.round(n).toLocaleString("de-DE");
export const eur = (n: number) => `${num(n)} €`;
export const km = (n: number) => `${num(n)} km`;
/** Acordul numeralului: 1 anunț, 5 anunțuri, 20 de anunțuri */
/** TVA standard în România din august 2025. */
export const VAT = 0.21;
export const kw = (hp: number) => Math.round(hp * 0.73549875);
export const showMonth = (m?: string) => (m ? `${m.slice(5)}.${m.slice(0, 4)}` : undefined);
/** „3/2021” sau „03.2021” devine „2021-03”; undefined dacă nu e o lună. */
export function readMonth(s: string) { const m = /^\s*(\d{1,2})\s*[./-]\s*(\d{4})\s*$/.exec(s); return m && +m[1] >= 1 && +m[1] <= 12 ? `${m[2]}-${m[1].padStart(2, "0")}` : undefined; }
export const plural = (n: number, one: string, many: string) => {
  if (n === 1) return `1 ${one}`;
  const r = n % 100;
  return `${num(n)} ${n !== 0 && (r === 0 || r >= 20) ? "de " : ""}${many}`;
};
export const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const photoUrl = (id: string, w: number) =>
  /^(data|https?):/.test(id) ? id : `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;

/** Cifra de control a CUI-ului românesc (nu confirmă că firma există). */
export function validCui(raw: string) {
  const s = raw.toUpperCase().replace(/^RO/, "").replace(/\s/g, "");
  if (!/^\d{2,10}$/.test(s)) return false;
  const body = s.slice(0, -1).padStart(9, "0");
  const sum = [..."753217532"].reduce((a, k, i) => a + Number(k) * Number(body[i]), 0);
  return ((sum * 10) % 11) % 10 === Number(s.at(-1));
}

const WMI: Record<string, string> = {
  WP0: "Porsche", WP1: "Porsche (SUV)", WBS: "BMW M", WBA: "BMW", WBY: "BMW", WDD: "Mercedes-Benz", W1K: "Mercedes-Benz", W1N: "Mercedes-Benz (SUV)", WDC: "Mercedes-Benz (SUV)",
  WAU: "Audi", WUA: "Audi Sport", WA1: "Audi (SUV)", ZFF: "Ferrari", ZHW: "Lamborghini", ZPB: "Lamborghini (SUV)", ZAM: "Maserati", SCB: "Bentley", SCF: "Aston Martin", SAL: "Land Rover", SAJ: "Jaguar", VF1: "Renault", UU1: "Dacia", WVW: "Volkswagen", JTH: "Lexus", YV1: "Volvo", TSM: "Suzuki", TMB: "Škoda",
};
export const cleanVin = (v: string) => v.toUpperCase().replace(/[\s-]/g, "");
export const validVin = (v: string) => /^[A-HJ-NPR-Z0-9]{17}$/.test(v);
const REGION: [RegExp, string][] = [[/^W/, "Germania"], [/^S[A-M]/, "Marea Britanie"], [/^Z[A-U]/, "Italia"], [/^V[F-R]/, "Franța"], [/^V[S-W]/, "Spania"], [/^U[U-Z]/, "România"], [/^T[J-P]/, "Cehia"], [/^T[R-V]/, "Ungaria"], [/^(Y[S-W]|7S)/, "Suedia"], [/^J/, "Japonia"], [/^K[L-R]/, "Coreea de Sud"], [/^[145]/, "Statele Unite"], [/^2/, "Canada"], [/^3/, "Mexic"], [/^L/, "China"], [/^[S-Z]/, "Europa"]];
/** Ce se poate citi direct din serie. Anul din poziția 10 e obligatoriu doar în America de Nord. */
export function vinDetails(v: string) {
  const codes = "ABCDEFGHJKLMNPRSTVWXY123456789", i = codes.indexOf(v[9]), max = new Date().getFullYear() + 1;
  const years = i < 0 ? [] : [1980 + i, 2010 + i].filter((y) => y <= max);
  return { make: vinMake(v), region: REGION.find(([r]) => r.test(v))?.[1], year: years.length ? years.join(" sau ") : undefined };
}
/** Public se vede seria fără ultimele 6 caractere, ca să nu poată fi folosită la clonarea mașinii. La fel face și baza (vin_public). */
export const maskVin = (v: string) => `${v.slice(0, 11)}******`;
export const vinMake = (v: string) => WMI[v.slice(0, 3)];

export function monthly(price: number, downPct: number, residualPct: number, months: number, rate: number) {
  const r = rate / 1200, pv = price * (1 - downPct / 100), fv = (price * residualPct) / 100;
  return r === 0 ? (pv - fv) / months : (pv - fv / (1 + r) ** months) * (r / (1 - (1 + r) ** -months));
}

export function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0];
  const sep = first.split(";").length > first.split(",").length ? ";" : ",";
  const rows: string[][] = []; let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell.trim()); cell = ""; }
    else if (c === "\n") { row.push(cell.trim()); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  row.push(cell.trim()); rows.push(row);
  return rows.filter((r) => r.some(Boolean));
}
