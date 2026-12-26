import type { Metadata } from "next";
import { Suspense } from "react";
import Contact from "@/components/Contact";
export const metadata: Metadata = { title: "Contact și sesizări" };
export default function Page() { return <Suspense><Contact /></Suspense>; }
