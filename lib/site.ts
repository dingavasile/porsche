/** Numele e provizoriu: schimbă-l aici și se actualizează în tot site-ul. */
export const SITE = {
  name: "Dinga Auto",
  url: "https://auto.dingavasile.ro",
  description: "Mașini premium de la proprietari și dealeri verificați din România.",
};

/** Cine administrează site-ul. Se completează înainte de publicare; cât lipsește ceva, paginile legale se afișează ca ciornă. */
export const OPERATOR = { name: "DINGA SYSLOG", form: "firmă individuală din Danemarca (enkeltmandsvirksomhed), titular Vasile Dinga", cvr: "46468678", address: "c/o Vasile Dinga, Grønnegade 9, st. tv, 7800 Skive, Danemarca", email: "contact@dingavasile.ro", phone: "+45 71 89 71 62" };
/** Devine true numai după ce un jurist a verificat textele. */
export const LEGAL_REVIEWED = false;
export const LEGAL_DATE = "2026-12-26";
export const LEGAL_READY = !!(OPERATOR.name && OPERATOR.address && OPERATOR.email && LEGAL_REVIEWED);
export const operator = (k: keyof typeof OPERATOR) => OPERATOR[k] || "[de completat]";
