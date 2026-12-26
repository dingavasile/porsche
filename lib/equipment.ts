export const EQUIPMENT: [string, string[]][] = [
  ["Siguranță și asistență", ["ABS și control al stabilității", "Pilot automat adaptiv", "Menținerea benzii", "Frânare automată de urgență", "Avertizare unghi mort", "Senzori de parcare", "Cameră pentru marșarier", "Cameră 360°", "Parcare asistată", "Monitorizarea presiunii în anvelope", "Isofix"]],
  ["Confort", ["Climatizare automată", "Scaune încălzite", "Scaune ventilate", "Scaune cu masaj", "Scaune electrice cu memorie", "Volan încălzit", "Acces și pornire fără cheie", "Hayon electric", "Suspensie pneumatică", "Pompă de căldură", "Încălzire staționară", "Geamuri laminate"]],
  ["Interior și multimedia", ["Tapițerie din piele", "Scaune sport", "Plafon panoramic", "Iluminare ambientală", "Navigație", "Apple CarPlay și Android Auto", "Head-up display", "Ceasuri digitale", "Sunet premium", "Încărcare wireless"]],
  ["Exterior și performanță", ["Faruri LED", "Faruri matrix", "Jante din aliaj", "Cârlig de remorcare", "Frâne ceramice", "Evacuare sport", "Pachet carbon", "Lift pe puntea față", "Folie de protecție", "Set suplimentar de roți"]],
];
const known = new Set(EQUIPMENT.flatMap(([, x]) => x));
/** Dotările unei mașini, pe categorii; cele scrise liber ajung la „Altele”. */
export const grouped = (list: string[]): [string, string[]][] => [...EQUIPMENT.map(([t, x]) => [t, x.filter((e) => list.includes(e))] as [string, string[]]), ["Altele", list.filter((e) => !known.has(e))] as [string, string[]]].filter(([, x]) => x.length);
