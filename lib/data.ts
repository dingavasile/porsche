export const FUELS = ["Benzină", "Diesel", "Hibrid", "Electric"] as const;
export const BODIES = ["Coupe", "Cabrio", "Sedan", "Break", "SUV"] as const;
export const DRIVES = ["Față", "Spate", "4x4"] as const;
export const EUROS = ["Euro 6", "Euro 5", "Euro 4", "Euro 3", "Euro 2", "Euro 1", "Non-euro"] as const;
export const SERVICE = ["Complet", "Parțial", "Lipsește"] as const;
export const DAMAGE = ["Fără daune", "Daune reparate", "Avariată"] as const;
/** Ce poate completa vânzătorul în plus. Lunile sunt „AAAA-LL”. */
export type Extra = { firstReg?: string; cc?: number; drive?: string; euro?: string; vat?: boolean; service?: string; damage?: string; itp?: string; warranty?: string; whatsapp?: boolean; equipment?: string[] };
export type Fuel = (typeof FUELS)[number];
export type Body = (typeof BODIES)[number];
export type Status = "activ" | "in_asteptare" | "respins" | "vandut";
export type SellerKind = "juridic" | "fizic";

export type HistoryItem = { year: number; km?: number; text: string };
export type Car = {
  id: string; make: string; model: string; trim: string; year: number; price: number; km: number;
  fuel: Fuel; body: Body; hp: number; accel?: number; gearbox: "Automată" | "Manuală"; color: string; city: string;
  sellerId: string; sellerName: string; sellerKind: SellerKind; phone: string;
  photos: string[]; text: string; vin?: string; owners?: number; history?: HistoryItem[];
  promoted?: boolean; example?: boolean; hidden?: boolean; sellerVerified?: boolean; status: Status; rejectReason?: string;
  auction?: { start: number; endsInHours: number }; createdAt: number;
} & Extra;
export type Dealer = { id: string; name: string; city: string; since: number; about: string; photo: string; verified: boolean };
export type Deal = { model: "abonament" | "comision" | "gratuit"; fee: number; commission: number; limit: number; promoted: number; note: string };

export const DEALERS: Dealer[] = [
  { id: "casa-nord", name: "Casa Nord Automobile", city: "București", since: 2009, verified: true, photo: "1740775525864-d8cc2ec1983e", about: "Sportive și grand tourere cu istoric complet, prezentate într-un showroom din nordul capitalei." },
  { id: "meridian", name: "Meridian Motors", city: "Cluj-Napoca", since: 2014, verified: true, photo: "1648413653877-ade5eefd2f1b", about: "SUV-uri și break-uri de performanță, cu inspecție tehnică înainte de listare." },
  { id: "atelier-64", name: "Atelier 64", city: "Brașov", since: 1998, verified: true, photo: "1748944187123-70b412d834e1", about: "Mașini clasice, restaurate și documentate piesă cu piesă." },
  { id: "vest-performance", name: "Vest Performance", city: "Timișoara", since: 2021, verified: false, photo: "1728060838443-691dc6279245", about: "Modele M, RS și AMG rulate, cu garanție comercială." },
];
export const DEFAULT_DEALS: Record<string, Deal> = {
  "casa-nord": { model: "abonament", fee: 490, commission: 0, limit: 40, promoted: 3, note: "Preț fix 12 luni." },
  meridian: { model: "comision", fee: 0, commission: 1.5, limit: 25, promoted: 1, note: "" },
  "atelier-64": { model: "abonament", fee: 190, commission: 0, limit: 10, promoted: 1, note: "Tarif pentru dealeri de clasice." },
  "vest-performance": { model: "gratuit", fee: 0, commission: 0, limit: 5, promoted: 0, note: "Perioadă de probă 60 de zile." },
};
export const PRIVATE_USER = { id: "p-demo", name: "Andrei M." };

const PHONE = "0700 000 000";
type Seed = Omit<Car, "sellerName" | "sellerKind" | "phone" | "status" | "createdAt"> & Partial<Pick<Car, "sellerName" | "status">>;
const h = (...x: [number, number, string][]): HistoryItem[] => x.map(([year, km, text]) => ({ year, km, text }));

const seed: Seed[] = [
  { id: "porsche-911-gt3-rs-992", make: "Porsche", model: "911", trim: "GT3 RS", year: 2023, price: 329900, km: 6400, fuel: "Benzină", body: "Coupe", hp: 525, accel: 3.2, gearbox: "Automată", color: "Argintiu, jante roșii", city: "București", sellerId: "casa-nord", promoted: true, photos: ["1760288556040-6cdf3ab6c900"], vin: "WP0ZZZ99ZPS000101", owners: 1, text: "Motor aspirat de 4,0 litri și aerodinamică activă. Folosită pe șosea, fără zile de circuit. Folie de protecție pe toată caroseria și set complet de chei și documente.", history: h([2023, 12, "Livrată nouă, primul proprietar"], [2024, 3900, "Revizie anuală, ulei și filtre"], [2025, 6100, "Plăcuțe față înlocuite"]) },
  { id: "ferrari-roma-spider", make: "Ferrari", model: "Roma", trim: "Spider", year: 2024, price: 262000, km: 7800, fuel: "Benzină", body: "Cabrio", hp: 620, accel: 3.4, gearbox: "Automată", color: "Argintiu", city: "București", sellerId: "casa-nord", promoted: true, photos: ["1760040528216-ed7dc6eeb068"], vin: "ZFF00000000000102", owners: 1, text: "Decapotabilă cu acoperiș textil și linii curate. Întreținere la zi și interior fără urme de uzură.", history: h([2024, 20, "Livrată nouă"], [2025, 6100, "Revizie anuală"]) },
  { id: "mercedes-amg-gt-r", make: "Mercedes-AMG", model: "GT", trim: "R", year: 2019, price: 139900, km: 23100, fuel: "Benzină", body: "Coupe", hp: 585, accel: 3.6, gearbox: "Automată", color: "Gri mat", city: "Timișoara", sellerId: "vest-performance", photos: ["1618843479313-40f8afb4b4d8", "1618863099278-75222d755814"], vin: "WDD00000000000103", owners: 2, text: "Punte spate viratoare și control al tracțiunii în nouă trepte. Vopsea mată originală, fără retușuri.", history: h([2019, 15, "Livrată nouă"], [2022, 15400, "Anvelope noi"], [2025, 22800, "Revizie generală"]) },
  { id: "porsche-taycan-turbo", make: "Porsche", model: "Taycan", trim: "Turbo", year: 2022, price: 94900, km: 31200, fuel: "Electric", body: "Sedan", hp: 680, accel: 3.2, gearbox: "Automată", color: "Alb", city: "Cluj-Napoca", sellerId: "meridian", promoted: true, photos: ["1642911041553-297e5295276b", "1642911041079-13c39400413e"], vin: "WP0ZZZY1ZNS000104", owners: 1, text: "Baterie Performance Plus, stare de sănătate măsurată la 94%. Suspensie pneumatică și plafon panoramic.", history: h([2022, 10, "Livrată nouă"], [2024, 19800, "Verificare baterie, 96%"], [2026, 30900, "Verificare baterie, 94%"]) },
  { id: "audi-rs6-avant", make: "Audi", model: "RS6", trim: "Avant", year: 2021, price: 104500, km: 48700, fuel: "Benzină", body: "Break", hp: 600, accel: 3.6, gearbox: "Automată", color: "Gri", city: "Cluj-Napoca", sellerId: "meridian", promoted: true, photos: ["1648482845536-8882f465df95"], vin: "WUA00000000000105", owners: 1, text: "Break de familie cu V8 biturbo. Frâne ceramice, scaune cu masaj și cârlig de remorcare retractabil.", history: h([2021, 18, "Livrată nouă"], [2023, 27300, "Revizie, ulei cutie"], [2025, 44600, "Discuri verificate, 80%"]) },
  { id: "bmw-m4-competition", make: "BMW", model: "M4", trim: "Competition", year: 2022, price: 78900, km: 27900, fuel: "Benzină", body: "Coupe", hp: 510, accel: 3.9, gearbox: "Automată", color: "Roșu", city: "Timișoara", sellerId: "vest-performance", photos: ["1617531653332-bd46c24f2068"], vin: "WBS00000000000106", owners: 2, text: "Pachet M Carbon, scaune tip scoică și evacuare M Performance.", history: h([2022, 25, "Livrată nouă"], [2024, 18600, "Schimb de proprietar"], [2025, 26400, "Revizie anuală"]) },
  { id: "mercedes-g63", make: "Mercedes-AMG", model: "G 63", trim: "Magno", year: 2022, price: 184900, km: 19600, fuel: "Benzină", body: "SUV", hp: 585, accel: 4.5, gearbox: "Automată", color: "Negru", city: "Cluj-Napoca", sellerId: "meridian", photos: ["1648413653877-ade5eefd2f1b"], vin: "W1N00000000000107", owners: 1, text: "Trei diferențiale blocabile și interior din piele nappa. Iernată în garaj încălzit.", history: h([2022, 8, "Livrată nouă"], [2024, 12100, "Revizie anuală"], [2025, 18800, "Anvelope de iarnă noi"]) },
  { id: "bentley-continental-gt", make: "Bentley", model: "Continental GT", trim: "V8", year: 2020, price: 159000, km: 26300, fuel: "Benzină", body: "Coupe", hp: 550, accel: 4.0, gearbox: "Automată", color: "Albastru deschis", city: "București", sellerId: "casa-nord", photos: ["1749215530386-e011171450df"], vin: "SCB00000000000108", owners: 2, text: "Display rotativ, lemn natur și sistem audio Naim. Culoare rară, la comandă.", history: h([2020, 30, "Livrată nouă"], [2023, 17400, "Schimb de proprietar"], [2025, 25100, "Revizie completă"]) },
  { id: "lamborghini-urus", make: "Lamborghini", model: "Urus", trim: "V8", year: 2021, price: 214000, km: 33800, fuel: "Benzină", body: "SUV", hp: 650, accel: 3.6, gearbox: "Automată", color: "Negru", city: "Constanța", sellerId: "p-radu", sellerName: "Radu C.", photos: ["1748189285388-c8852b6a7ed6"], vin: "ZPB00000000000109", owners: 1, text: "Vând ca prim proprietar. Toate reviziile făcute la timp, facturi disponibile la vizionare.", history: h([2021, 14, "Livrată nouă"], [2023, 19900, "Revizie anuală"], [2025, 32500, "Plăcuțe și discuri față"]) },
  { id: "range-rover-l460", make: "Land Rover", model: "Range Rover", trim: "Autobiography", year: 2023, price: 128500, km: 29400, fuel: "Hibrid", body: "SUV", hp: 440, accel: 6.0, gearbox: "Automată", color: "Alb", city: "Iași", sellerId: "p-ioana", sellerName: "Ioana P.", photos: ["1767274592417-c986b7619c8c"], vin: "SAL00000000000110", owners: 1, text: "Plug-in hybrid, folosit zilnic în oraș aproape numai electric. Garanție de fabrică activă.", history: h([2023, 11, "Livrat nou"], [2025, 24700, "Revizie anuală"]) },
  { id: "aston-martin-dbs", make: "Aston Martin", model: "DBS", trim: "Superleggera", year: 2019, price: 189000, km: 17200, fuel: "Benzină", body: "Coupe", hp: 725, accel: 3.4, gearbox: "Automată", color: "Albastru", city: "București", sellerId: "casa-nord", photos: ["1785779104235-3cdceac570c5"], vin: "SCF00000000000111", owners: 2, text: "V12 biturbo și panouri din fibră de carbon. Pregătită pentru drumuri lungi.", history: h([2019, 22, "Livrată nouă"], [2022, 9800, "Schimb de proprietar"], [2025, 16700, "Revizie completă"]) },
  { id: "porsche-911-gt2-rs", make: "Porsche", model: "911", trim: "GT2 RS", year: 2018, price: 338000, km: 11900, fuel: "Benzină", body: "Coupe", hp: 700, accel: 2.8, gearbox: "Automată", color: "Gri închis", city: "Brașov", sellerId: "p-demo", sellerName: "Andrei M.", photos: ["1778432999466-1f0a0705d481"], vin: "WP0ZZZ99ZJS000112", owners: 1, text: "Mașina mea de weekend, condusă mai ales pe Transfăgărășan. Lift pe puntea față și scaune sport adaptive.", history: h([2018, 9, "Livrată nouă"], [2022, 7600, "Revizie completă"], [2026, 11500, "Anvelope noi"]) },
  { id: "porsche-911-clasic", make: "Porsche", model: "911", trim: "Clasic", year: 1978, price: 112000, km: 94000, fuel: "Benzină", body: "Coupe", hp: 180, gearbox: "Manuală", color: "Gri închis", city: "Brașov", sellerId: "atelier-64", photos: ["1748944187123-70b412d834e1"], owners: 4, text: "Restaurare completă în atelierul nostru, cu dosar foto pentru fiecare etapă. Motor și cutie refăcute.", history: h([1978, 0, "Prima înmatriculare"], [2019, 91000, "Începe restaurarea"], [2023, 91200, "Restaurare finalizată"]), auction: { start: 85000, endsInHours: 31 } },
  { id: "audi-rs7-sportback", make: "Audi", model: "RS7", trim: "Sportback", year: 2020, price: 89900, km: 52400, fuel: "Benzină", body: "Sedan", hp: 600, accel: 3.6, gearbox: "Automată", color: "Gri", city: "Cluj-Napoca", sellerId: "meridian", photos: ["1606152421802-db97b9c7a11b"], vin: "WUA00000000000114", owners: 2, text: "Pachet Dynamic Plus și sistem audio Bang & Olufsen. Licitație fără preț de rezervă.", history: h([2020, 16, "Livrată nouă"], [2023, 34000, "Schimb de proprietar"], [2025, 50900, "Revizie generală"]), auction: { start: 62000, endsInHours: 7 } },
  { id: "bmw-m3-competition", make: "BMW", model: "M3", trim: "Competition", year: 2021, price: 74900, km: 41800, fuel: "Benzină", body: "Sedan", hp: 510, accel: 3.9, gearbox: "Automată", color: "Verde", city: "Oradea", sellerId: "p-mihai", sellerName: "Mihai D.", photos: ["1622244588672-9290bf3cb1f7"], vin: "WBS00000000000115", owners: 1, text: "Isle of Man Green, prim proprietar. Două seturi de roți incluse.", history: h([2021, 20, "Livrată nouă"], [2023, 22700, "Revizie anuală"], [2025, 40100, "Revizie, ulei diferențial"]), auction: { start: 55000, endsInHours: 74 } },
  { id: "range-rover-sport-svr", make: "Land Rover", model: "Range Rover Sport", trim: "SVR", year: 2019, price: 67900, km: 71500, fuel: "Benzină", body: "SUV", hp: 575, accel: 4.5, gearbox: "Automată", color: "Albastru", city: "Sibiu", sellerId: "p-elena", sellerName: "Elena V.", photos: ["1604054094723-3a949e4a8993"], owners: 2, text: "V8 supraalimentat, întreținut anual. Se vinde pentru că trecem la o mașină electrică.", status: "in_asteptare" },
  { id: "porsche-taycan-4s", make: "Porsche", model: "Taycan", trim: "4S", year: 2021, price: 72900, km: 45200, fuel: "Electric", body: "Sedan", hp: 530, accel: 4.0, gearbox: "Automată", color: "Gri", city: "Timișoara", sellerId: "vest-performance", photos: ["1740098159737-73673d741ebb"], owners: 1, text: "Pompă de căldură și încărcător de bord de 22 kW.", status: "in_asteptare" },
];

const A = ["ABS și control al stabilității", "Senzori de parcare", "Cameră pentru marșarier", "Scaune încălzite", "Climatizare automată", "Navigație", "Apple CarPlay și Android Auto", "Faruri LED"];
const X: Record<string, Extra> = {
  "porsche-911-gt3-rs-992": { firstReg: "2023-05", cc: 3996, drive: "Spate", euro: "Euro 6", vat: true, equipment: [...A, "Frâne ceramice", "Scaune sport", "Folie de protecție", "Lift pe puntea față"] },
  "ferrari-roma-spider": { firstReg: "2024-04", cc: 3855, drive: "Spate", euro: "Euro 6", vat: true, warranty: "2027-04", equipment: [...A, "Scaune electrice cu memorie", "Tapițerie din piele", "Head-up display"] },
  "mercedes-amg-gt-r": { firstReg: "2019-03", cc: 3982, drive: "Spate", euro: "Euro 6", equipment: [...A, "Scaune sport", "Evacuare sport"] },
  "porsche-taycan-turbo": { firstReg: "2022-02", drive: "4x4", vat: true, equipment: [...A, "Suspensie pneumatică", "Plafon panoramic", "Scaune electrice cu memorie", "Pompă de căldură"] },
  "audi-rs6-avant": { firstReg: "2021-03", cc: 3996, drive: "4x4", euro: "Euro 6", vat: true, equipment: [...A, "Frâne ceramice", "Scaune cu masaj", "Cârlig de remorcare", "Faruri matrix"] },
  "bmw-m4-competition": { firstReg: "2022-04", cc: 2993, drive: "Spate", euro: "Euro 6", equipment: [...A, "Scaune sport", "Pachet carbon", "Evacuare sport", "Head-up display"] },
  "mercedes-g63": { firstReg: "2022-01", cc: 3982, drive: "4x4", euro: "Euro 6", vat: true, equipment: [...A, "Tapițerie din piele", "Scaune ventilate", "Sunet premium"] },
  "bentley-continental-gt": { firstReg: "2020-05", cc: 3996, drive: "4x4", euro: "Euro 6", equipment: [...A, "Tapițerie din piele", "Scaune cu masaj", "Sunet premium"] },
  "lamborghini-urus": { firstReg: "2021-02", cc: 3996, drive: "4x4", euro: "Euro 6", whatsapp: true, equipment: [...A, "Suspensie pneumatică", "Scaune sport"] },
  "range-rover-l460": { firstReg: "2023-02", cc: 2996, drive: "4x4", euro: "Euro 6", warranty: "2027-02", equipment: [...A, "Suspensie pneumatică", "Scaune cu masaj", "Plafon panoramic"] },
  "aston-martin-dbs": { firstReg: "2019-05", cc: 5204, drive: "Spate", euro: "Euro 6", equipment: [...A, "Frâne ceramice", "Tapițerie din piele", "Pachet carbon"] },
  "porsche-911-gt2-rs": { firstReg: "2018-02", cc: 3800, drive: "Spate", euro: "Euro 6", equipment: [...A, "Frâne ceramice", "Scaune sport", "Lift pe puntea față"] },
  "porsche-911-clasic": { firstReg: "1978-06", cc: 2994, drive: "Spate", euro: "Non-euro", equipment: ["Tapițerie din piele", "Jante din aliaj"] },
  "audi-rs7-sportback": { firstReg: "2020-03", cc: 3996, drive: "4x4", euro: "Euro 6", equipment: [...A, "Faruri matrix", "Sunet premium", "Suspensie pneumatică"] },
  "bmw-m3-competition": { firstReg: "2021-05", cc: 2993, drive: "Spate", euro: "Euro 6", equipment: [...A, "Scaune sport", "Set suplimentar de roți"] },
};
const T0 = Date.UTC(2026, 11, 1);
export const SEED_CARS: Car[] = seed.map((c, i) => {
  const d = DEALERS.find((x) => x.id === c.sellerId);
  const x = X[c.id], declared: Extra = x ? { service: "Complet", damage: "Fără daune", itp: "2027-06", ...x } : {};
  return { status: "activ", ...declared, ...c, sellerName: d?.name ?? c.sellerName ?? "Proprietar", sellerKind: d ? "juridic" : "fizic", phone: PHONE, createdAt: T0 - i * 864e5 };
});

export const PHOTO_CREDITS: [string, string][] = [
  ["Porsche 911 GT3 RS", "anbinhpho"], ["Ferrari Roma Spider", "jonathan_rthg"], ["Mercedes-AMG GT R", "aahubs"], ["Porsche Taycan Turbo", "rmvisuals"],
  ["Audi RS6 Avant", "martzzl"], ["BMW M4", "huntleytography"], ["Mercedes G-Class", "dpanyukov"], ["Bentley Continental GT", "eric_soubeyrand"],
  ["Lamborghini Urus și Porsche Taycan 4S", "samuel_hagger"], ["Range Rover", "cartist_sarvam"], ["Aston Martin DBS", "coltphotos"], ["Porsche 911 GT2 RS", "nssaremi"],
  ["Porsche 911 clasic", "anwaltzzz"], ["Audi RS7", "lovesyautopics"], ["BMW M3", "eugene_tkachenko"], ["Range Rover Sport", "jacklucassmith"],
  ["Showroom", "tikva_99"], ["BMW, detaliu far", "martuflex"],
];
