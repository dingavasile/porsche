import type { Metadata } from "next";
import { Suspense } from "react";
import Sell from "@/components/Sell";
export const metadata: Metadata = { title: "Vinde mașina" };
export default function Page() { return <Suspense fallback={<div className="wrap page"><h1>Vinde mașina</h1></div>}><Sell /></Suspense>; }
