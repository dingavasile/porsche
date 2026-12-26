import type { Metadata } from "next";
import { Suspense } from "react";
import Account from "@/components/Account";
import LiveAccount from "@/components/LiveAccount";
import { LIVE_SITE } from "@/lib/env";
export const metadata: Metadata = { title: "Contul meu" };
export default function Page() { return LIVE_SITE ? <Suspense><LiveAccount /></Suspense> : <Account />; }
