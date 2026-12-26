import type { Metadata } from "next";
import { Suspense } from "react";
import Confirm from "@/components/Confirm";
export const metadata: Metadata = { title: "Confirmare", robots: { index: false }, referrer: "no-referrer" };
export default function Page() { return <Suspense><Confirm /></Suspense>; }
