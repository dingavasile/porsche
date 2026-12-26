/** Numele e provizoriu: schimbă-l aici și se actualizează în tot site-ul. */
export const SITE = {
  name: "Dinga Auto",
  url: "https://auto.dingavasile.ro",
  description: "Mașini premium de la proprietari și dealeri verificați din România.",
};

/** Cine administrează site-ul. Se completează înainte de publicare; cât lipsește ceva, paginile legale se afișează ca ciornă. */
export const OPERATOR = { name: "", reg: "", cui: "", address: "", email: "", phone: "" };
export const LEGAL_DATE = "2026-12-26";
export const LEGAL_READY = !!(OPERATOR.name && OPERATOR.address && OPERATOR.email);
export const operator = (k: keyof typeof OPERATOR) => OPERATOR[k] || "[de completat]";
