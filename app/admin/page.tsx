import LiveAdmin from "@/components/LiveAdmin";
import { LIVE_SITE } from "@/lib/env";
import type { Metadata } from "next";
import Admin from "@/components/Admin";
export const metadata: Metadata = { title: "Administrare" };
export default function Page() { return LIVE_SITE ? <LiveAdmin /> : <Admin />; }
