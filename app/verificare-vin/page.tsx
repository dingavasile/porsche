import type { Metadata } from "next";
import VinCheck from "@/components/VinCheck";
export const metadata: Metadata = { title: "Verificare VIN" };
export default function Page() { return <VinCheck />; }
