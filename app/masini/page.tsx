import type { Metadata } from "next";
import { Suspense } from "react";
import Browse from "@/components/Browse";
export const metadata: Metadata = { title: "Mașini de vânzare" };
export default function Page() { return <Suspense fallback={<div className="wrap page"><h1>Mașini de vânzare</h1></div>}><Browse /></Suspense>; }
