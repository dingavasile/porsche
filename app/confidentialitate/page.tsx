import type { Metadata } from "next";
import Legal from "@/components/Legal";
import { operator, SITE } from "@/lib/site";
export const metadata: Metadata = { title: "Confidențialitate" };
const Table = ({ head, rows }: { head: string[]; rows: string[][] }) => <div className="scroll" tabIndex={0} role="region" aria-label={head.join(", ")}><table><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></div>;
export default function Page() {
  return <Legal title="Confidențialitate" lead="Ce date folosim, de ce, cine le primește și ce poți cere." sections={[
    ["operator", "Cine răspunde de date", <><p>Operatorul datelor este {operator("name")}, {operator("address")}. Pentru orice întrebare despre datele tale, scrie la {operator("email")}.</p></>],
    ["date", "Ce date folosim și de ce", <Table key="t" head={["Date", "De ce", "Temei"]} rows={[
      ["Nume, e-mail, parolă (păstrată doar ca amprentă criptografică), tip de cont, CUI pentru firme", "Crearea contului și autentificarea", "Contractul cu tine"],
      ["Telefon, oraș, datele mașinii, VIN, fotografii, descriere", "Publicarea anunțului și contactul cu cumpărătorii", "Contractul cu tine"],
      ["Decizii de aprobare, motive, suspendări, note și condiții comerciale", "Administrarea clienților și aplicarea regulilor", "Contractul și interesul nostru legitim de a ține site-ul sigur"],
      ["VIN, rulaj și date ale evenimentelor unei mașini", "Istoricul afișat la verificarea VIN", "Interesul legitim al cumpărătorilor și al nostru de a preveni frauda"],
      ["Adresa IP și date tehnice din jurnalele serverelor", "Securitate și funcționare", "Interesul legitim"],
      ["Mesajele și sesizările pe care ni le trimiți", "Răspuns și respectarea obligațiilor legale", "Obligație legală sau interes legitim"]]} />],
    ["public", "Ce văd ceilalți", <><p>Numele afișat, tipul vânzătorului, orașul, datele mașinii, seria VIN, descrierea și fotografiile sunt publice după aprobare. Telefonul apare numai când un vizitator apasă „Arată telefonul”. Adresa de e-mail nu este publică.</p><p>Înainte să încarci fotografii, acoperă actele, adresele și persoanele care apar în ele.</p></>],
    ["furnizori", "Cine ne ajută să ținem site-ul", <><Table head={["Furnizor", "Ce face", "Când primește date"]} rows={[
      ["Supabase", "Conturi, bază de date și fotografii; baza este găzduită în Frankfurt, Germania", "Când folosești site-ul"],
      ["Vercel", "Găzduirea paginilor", "La fiecare vizită"],
      ["Resend", "Trimiterea e-mailurilor de cont; păstrează datele de cont și jurnalele în SUA", "Când îți confirmi contul sau resetezi parola"],
      ["Unsplash", "Fotografiile anunțurilor marcate „Exemplu”", "Când se încarcă aceste fotografii"],
      ["NHTSA (autoritate din SUA)", "Decodarea seriei VIN", "Doar seria VIN, când ceri decodarea"],
      ["WhatsApp", "Conversația cu vânzătorul", "Doar dacă apeși linkul de WhatsApp"]]} /><p>Unii furnizori sunt firme din SUA sau pot accesa date de acolo. Transferurile se bazează pe Cadrul UE-SUA privind confidențialitatea datelor ori pe clauzele contractuale standard. Nu vindem datele și nu le folosim pentru reclame.</p></>],
    ["durata", "Cât le păstrăm", <><ul><li>Contul și datele de contact: până ceri închiderea contului.</li><li>Anunțul și fotografiile: până le ștergi sau până se închide contul.</li><li>Istoricul adăugat de administrator la o serie VIN: cât este util pentru verificarea mașinii. Nu conține numele proprietarului.</li><li>Jurnalele furnizorilor: conform termenelor lor.</li><li>Documente cerute de lege, de exemplu facturile: cât prevede legea.</li></ul></>],
    ["browser", "Ce salvăm în browser", <><p>Nu folosim cookie-uri de reclamă sau de analiză. Păstrăm în browserul tău doar ce este necesar pentru funcțiile pe care le folosești:</p><Table head={["Ce", "Rol", "Durată"]} rows={[
      ["Sesiunea contului", "Te ține conectat", "Până ieși din cont"],
      ["Favorite și comparație", "Le regăsești la următoarea vizită", "Până le scoți sau golești datele browserului"],
      ["Ciorna anunțului, cu fotografii", "Nu pierzi ce ai completat", "Expiră după 30 de zile și se șterge la trimitere sau la ieșirea din cont"]]} /></>],
    ["drepturi", "Drepturile tale", <><p>Poți cere acces la date, corectarea sau ștergerea lor, restricționarea folosirii și o copie într-un format uzual. Te poți opune folosirii bazate pe interes legitim.</p><p>Scrie la {operator("email")} de pe adresa contului. Răspundem în cel mult o lună. Te poți plânge și la autoritatea daneză, <a className="link" href="https://www.datatilsynet.dk" target="_blank" rel="noreferrer">Datatilsynet</a>, sau la Autoritatea Națională de Supraveghere a Prelucrării Datelor cu Caracter Personal, <a className="link" href="https://www.dataprotection.ro" target="_blank" rel="noreferrer">dataprotection.ro</a>.</p><p>Nu luăm decizii bazate exclusiv pe prelucrare automată care să te afecteze. Fără datele cerute la cont și la anunț nu putem publica o mașină.</p></>],
    ["securitate", "Securitate", <><p>Conexiunea este criptată, fiecare utilizator își poate modifica numai propriile date, iar zona de administrare cere un al doilea cod. Dacă un incident îți pune datele în pericol, te anunțăm conform legii.</p></>],
    ["schimbari", "Schimbări", <><p>Când schimbăm în mod important felul în care {SITE.name} folosește datele, te anunțăm pe e-mail sau pe site înainte.</p></>],
  ]} />;
}
