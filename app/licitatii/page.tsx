import type { Metadata } from "next";
import Auctions from "@/components/Auctions";
export const metadata: Metadata = { title: "Licitații" };
export default function Page() { return <Auctions />; }
