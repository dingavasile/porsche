import Link from "next/link";
export const metadata = { title: "Pagina nu există" };
export default function NotFound() {
  return <div className="wrap page"><div className="empty"><h1>Pagina nu există</h1><p className="lead">Anunțul poate fi vândut sau retras.</p><Link className="btn" href="/masini">Vezi mașinile disponibile</Link></div></div>;
}
