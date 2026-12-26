import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DealerPage from "@/components/DealerPage";
import { DEALERS } from "@/lib/data";
type P = { params: Promise<{ id: string }> };
export const generateStaticParams = () => DEALERS.map((d) => ({ id: d.id }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const { id } = await params; const d = DEALERS.find((x) => x.id === id); return { title: d?.name ?? "Dealer", description: d?.about }; }
export default async function Page({ params }: P) { const { id } = await params; if (!DEALERS.some((d) => d.id === id)) notFound(); return <DealerPage id={id} />; }
