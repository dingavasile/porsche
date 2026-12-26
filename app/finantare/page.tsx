import type { Metadata } from "next";
import Link from "next/link";
import Finance from "@/components/Finance";
export const metadata: Metadata = { title: "Calculator de rate" };
export default function Page() {
  return <div className="wrap page"><div className="head"><div><h1>Calculator de rate</h1><p className="lead">Schimbă avansul, perioada și dobânda ca să vezi ce rată ți se potrivește.</p></div></div><Finance price={90000} editable /><p style={{ marginTop: 40 }}><Link className="btn" href="/masini">Caută mașini</Link></p></div>;
}
