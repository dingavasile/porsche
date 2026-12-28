const I = ({ d }: { d: string }) => <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
export const Heart = () => <I d="M12 20.5C5 15.6 3 12.2 3 8.9A4.9 4.9 0 0 1 12 6a4.9 4.9 0 0 1 9 2.9c0 3.3-2 6.7-9 11.6z" />;
export const Menu = () => <I d="M3 7h18M3 12h18M3 17h18" />;
export const Close = () => <I d="M5 5l14 14M19 5L5 19" />;
export const User = () => <I d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6" />;
export const Chevron = () => <I d="M7 10l5 5 5-5" />;
export const Check = () => <I d="M5 12.5l4.5 4.5L19 7.5" />;
const CAR = "M20 21h24M12 21H4v";
/** Siluete simple pentru alegerea caroseriei, cu fața spre dreapta. */
const SHAPES: Record<string, string> = {
  Coupe: `${CAR}-6c8-2 13-9 23-9 8 0 12 2 17 6l11 2 5 2v5h-8M19 12h24M31 6v6`,
  Cabrio: `${CAR}-7l6-2h24l11 0 10 2 5 2v5h-8M44 12l-8-7M20 12c0-3 1-4 3-4M30 12c0-3 1-4 3-4`,
  Sedan: `${CAR}-7l5-2 8-1 7-6h13l8 6 11 2 4 2v6h-8M18 11h26M31 5v6`,
  Break: `${CAR}-10l3-6h30l8 6 11 2 4 2v6h-8M5 11h39M18 5v6M31 5v6`,
  SUV: `${CAR}-12l3-6h31l7 7 11 1 4 2v8h-8M5 10h39M18 3v7M31 3v7`,
};
export const BodyShape = ({ name }: { name: string }) => <svg width="72" height="32" viewBox="0 0 64 28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={SHAPES[name]} /><circle cx="16" cy="21" r="4" /><circle cx="48" cy="21" r="4" /></svg>;
const FUEL: Record<string, string> = {
  Benzină: "M3 22h12M4 9h10M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.8a2 2 0 0 0-.6-1.4L18 5",
  Diesel: "M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7z",
  Hibrid: "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10zM2 21c0-3 1.9-5.4 5.1-6 2.4-.5 4.9-2 5.9-3",
  Electric: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
};
export const FuelIcon = ({ name }: { name: string }) => <I d={FUEL[name]} />;
