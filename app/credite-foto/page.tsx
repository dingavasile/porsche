import type { Metadata } from "next";
import { PHOTO_CREDITS } from "@/lib/data";
export const metadata: Metadata = { title: "Credite foto" };
export default function Page() {
  return <div className="wrap page narrow" style={{ marginInline: 0 }}><h1>Credite foto</h1><p className="lead" style={{ margin: "16px 0 32px" }}>Fotografiile demo vin de pe Unsplash. Ele ilustrează modelul, nu o mașină aflată la vânzare.</p>
    <dl className="specs">{PHOTO_CREDITS.map(([t, u]) => <div key={t}><dt>{t}</dt><dd><a className="link" href={`https://unsplash.com/@${u}`} rel="noreferrer" target="_blank">@{u}</a></dd></div>)}</dl></div>;
}
