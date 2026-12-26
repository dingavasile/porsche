import { cleanVin, validVin } from "@/lib/format";
/** Decodare în baza publică NHTSA (SUA). Date complete doar pentru mașini vândute în America de Nord. */
export async function GET(req: Request) {
  const vin = cleanVin(new URL(req.url).searchParams.get("serie") ?? "");
  if (!validVin(vin)) return Response.json({ error: "serie" }, { status: 400 });
  try {
    const r = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues/${vin}?format=json`, { next: { revalidate: 604800 }, signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw new Error(String(r.status));
    const x = (await r.json()).Results?.[0] as Record<string, string> | undefined; if (!x) throw new Error("gol");
    // Fără decodare curată, anul și motorul pot fi greșite, deci nu le trimitem.
    const clean = x.ErrorCode === "0", pick = (k: string) => (x[k] && x[k] !== "Not Applicable" ? x[k] : undefined);
    return Response.json({ clean, maker: pick("Manufacturer"), make: pick("Make"), plant: [pick("PlantCity"), pick("PlantCountry")].filter(Boolean).join(", ") || undefined,
      ...(clean && { model: pick("Model"), year: pick("ModelYear"), body: pick("BodyClass"), cylinders: pick("EngineCylinders"), litres: pick("DisplacementL"), hp: pick("EngineHP"), fuel: pick("FuelTypePrimary") }) });
  } catch { return Response.json({ error: "indisponibil" }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
