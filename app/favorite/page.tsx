import type { Metadata } from "next";
import Favorites from "@/components/Favorites";
export const metadata: Metadata = { title: "Favorite" };
export default function Page() { return <Favorites />; }
