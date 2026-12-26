import { jsPDF } from "jspdf";
import { checks, NOT_CHECKED } from "./checks";
import type { Car } from "./data";
import { grouped } from "./equipment";
import { eur, photoUrl, VAT } from "./format";
import { SITE } from "./site";

type Pic = { data: string };
/** Decupează fotografia la formatul cerut și o micșorează pentru document. */
async function picture(id: string, w: number, h: number): Promise<Pic | null> {
  try {
    const r = await fetch(photoUrl(id, 1600)); if (!r.ok) return null;
    const b = await createImageBitmap(await r.blob()), c = document.createElement("canvas"); c.width = w; c.height = h;
    const k = Math.max(w / b.width, h / b.height), x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, w, h);
    x.drawImage(b, (w - b.width * k) / 2, (h - b.height * k) / 2, b.width * k, b.height * k); b.close();
    return { data: c.toDataURL("image/jpeg", 0.82) };
  } catch { return null; }
}
async function font(weight: number) {
  const r = await fetch(`/fonts/archivo-${weight}.ttf`); if (!r.ok) throw new Error("font");
  const b = new Uint8Array(await r.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s);
}
export async function carPdf(car: Car, name: string, specs: [string, string][], state: [string, string][]) {
  const [regular, bold, cover, ...more] = await Promise.all([font(400), font(600), car.photos[0] ? picture(car.photos[0], 1400, 700) : null, ...car.photos.slice(1, 7).map((p) => picture(p, 700, 467))]);
  const d = new jsPDF({ unit: "mm", format: "a4", compress: true }), L = 16, W = 178, B = 278; let y = 16;
  d.addFileToVFS("a.ttf", regular); d.addFont("a.ttf", "Archivo", "normal"); d.addFileToVFS("b.ttf", bold); d.addFont("b.ttf", "Archivo", "bold");
  d.setProperties({ title: `Fișa vehiculului: ${name}`, subject: "Date declarate de vânzător", creator: SITE.name });
  const ink = () => d.setTextColor(13, 15, 16), soft = () => d.setTextColor(86, 92, 97);
  const put = (t: string, x: number, size: number, o: { b?: boolean; right?: boolean } = {}) => { d.setFont("Archivo", o.b ? "bold" : "normal").setFontSize(size); d.text(t, x, y, o.right ? { align: "right" } : undefined); };
  const wrap = (t: string, w: number, size: number, b = false) => { d.setFont("Archivo", b ? "bold" : "normal").setFontSize(size); return d.splitTextToSize(t, w) as string[]; };
  const room = (h: number) => { if (y + h > B) { d.addPage(); y = 20; } };
  const rule = (yy: number, x = L, w = W) => { d.setDrawColor(217, 221, 223).setLineWidth(0.25); d.line(x, yy, x + w, yy); };
  const head = (t: string, need = 24) => { room(need); y += 9; ink(); put(t, L, 14, { b: true }); y += 7; };
  const table = (rows: [string, string][]) => {
    const col = (W - 10) / 2;
    for (let i = 0; i < rows.length; i += 2) {
      const cells = rows.slice(i, i + 2).map(([k, v]) => ({ k, v: wrap(v, col - 36, 9.5, true) })), h = Math.max(...cells.map((c) => c.v.length)) * 4.4 + 3.4; room(h);
      cells.forEach((c, j) => { const x = L + j * (col + 10); soft(); put(c.k, x, 9.5); ink(); d.setFont("Archivo", "bold"); d.text(c.v, x + col, y, { align: "right" }); rule(y + h - 5, x, col); });
      y += h;
    }
  };
  ink(); put(SITE.name, L, 12, { b: true }); soft(); put(`Fișa vehiculului, ${new Date().toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric" })}`, L + W, 9.5, { right: true }); y += 6;
  if (car.example) { d.setFillColor(248, 237, 214); d.rect(L, y, W, 8, "F"); y += 5.4; d.setTextColor(77, 48, 0); put("Exemplu demonstrativ. Mașina și vânzătorul sunt fictivi.", L + 4, 9.5, { b: true }); y += 6; }
  if (cover) { d.addImage(cover.data, "JPEG", L, y, W, W / 2); y += W / 2 + 11; } else y += 8;
  ink(); const price = eur(car.price); d.setFont("Archivo", "bold").setFontSize(20); const pw = d.getTextWidth(price); const title = wrap(name, W - pw - 10, 20, true);
  d.text(title, L, y); put(price, L + W, 20, { b: true, right: true }); y += title.length * 8;
  soft(); put(`${car.year}, ${car.city}`, L, 10.5); if (car.vat) put(`${eur(car.price / (1 + VAT))} fără TVA, deductibil`, L + W, 9.5, { right: true }); y += 2;
  head("Date tehnice"); table(specs);
  if (state.length) { head("Stare, declarată de vânzător"); table(state); }
  const eq = grouped(car.equipment ?? []);
  if (eq.length) {
    head("Dotări");
    for (const [t, items] of eq) {
      room(12); ink(); put(t, L, 9.5, { b: true }); y += 5.2;
      for (let i = 0; i < items.length; i += 3) { const cells = items.slice(i, i + 3).map((x) => wrap(x, W / 3 - 5, 9.5)), h = Math.max(...cells.map((c) => c.length)) * 4.4 + 0.8; room(h); soft(); d.setFont("Archivo", "normal"); cells.forEach((c, j) => d.text(c, L + j * (W / 3), y)); y += h; }
      y += 2.6;
    }
  }
  head("Descrierea vânzătorului"); ink(); for (const line of wrap(car.text || "Fără descriere.", W, 10)) { room(5); put(line, L, 10); y += 5; }
  head("Verificări automate", 40);
  for (const c of checks(car)) {
    const text = wrap(c.text, W - 40, 9.5), h = 5 + text.length * 4.4 + 3; room(h);
    ink(); put(c.title, L, 9.8, { b: true }); const [r, g, b, label] = c.state === "ok" ? [11, 90, 69, "Se potrivește"] : c.state === "atentie" ? [163, 39, 28, "Atenție"] : [122, 76, 0, "Neclar"];
    d.setTextColor(r as number, g as number, b as number); put(label as string, L + W, 9.5, { b: true, right: true }); y += 4.8; soft(); d.setFont("Archivo", "normal"); d.text(text, L, y); y += text.length * 4.4; rule(y - 1.2); y += 4;
  }
  head("Ce nu este verificat", 34); soft(); for (const x of NOT_CHECKED) { put(`•  ${x}`, L, 9.5); y += 4.8; }
  y += 1.5; for (const line of wrap("Pentru acestea, cere certificatul RAR Auto-Pass, un raport de istoric și o inspecție într-un service ales de tine.", W, 9.5)) { put(line, L, 9.5); y += 4.6; }
  const pics = more.filter((p): p is Pic => !!p), pwid = (W - 6) / 2, ph = pwid / 1.5;
  if (pics.length) { head("Fotografii", ph + 20); for (let i = 0; i < pics.length; i += 2) { room(ph + 4); pics.slice(i, i + 2).forEach((p, j) => d.addImage(p.data, "JPEG", L + j * (pwid + 6), y, pwid, ph)); y += ph + 6; } }
  const n = d.getNumberOfPages(), link = `${SITE.url}/masini/${car.id}`;
  for (let i = 1; i <= n; i++) { d.setPage(i); y = 288; rule(283); soft(); put("Date declarate de vânzător. Nu este un raport de istoric.", L, 8.5); put(`${i} / ${n}`, L + W, 8.5, { right: true }); y = 292; if (!car.example) { put(link, L, 8.5); d.link(L, 289, 120, 4, { url: link }); } }
  const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return { doc: d, file: `fisa-${slug}-${car.year}.pdf` };
}
