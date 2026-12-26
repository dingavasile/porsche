/** Cursul EUR publicat de BNR, păstrat 6 ore. Fără el, pagina ascunde prețul în lei. */
export const revalidate = 21600;
export async function GET() {
  try {
    const r = await fetch("https://curs.bnr.ro/nbrfxrates.xml", { next: { revalidate }, signal: AbortSignal.timeout(8000) });
    const x = await r.text(), rate = Number(/currency="EUR">([\d.]+)</.exec(x)?.[1]), date = /<Cube date="([\d-]+)"/.exec(x)?.[1];
    if (rate > 3 && rate < 20 && date) return Response.json({ rate, date });
  } catch { /* BNR nu răspunde */ }
  return Response.json({ rate: null }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
