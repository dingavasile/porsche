import type { Metadata } from "next";
import Detail from "@/components/Detail";
import { SEED_CARS } from "@/lib/data";
import { eur, photoUrl } from "@/lib/format";
type P = { params: Promise<{ id: string }> };
export const generateStaticParams = () => SEED_CARS.map((c) => ({ id: c.id }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const c = SEED_CARS.find((x) => x.id === id);
  if (!c) return { title: "Anunț" };
  const title = `${c.make} ${c.model} ${c.trim} ${c.year}`;
  return { title, description: `${title}, ${eur(c.price)}, ${c.city}. ${c.text}`, openGraph: { title, images: [photoUrl(c.photos[0], 1200)] } };
}
export default async function Page({ params }: P) { return <Detail id={(await params).id} />; }
