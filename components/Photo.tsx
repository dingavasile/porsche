import { photoUrl } from "@/lib/format";
/** Imagine responsivă: CDN-ul Unsplash pentru demo, data URL pentru pozele încărcate de vânzător. */
export default function Photo({ id, alt, sizes = "100vw", eager }: { id?: string; alt: string; sizes?: string; eager?: boolean }) {
  if (!id) return <div className="noimg" role="img" aria-label="Fără fotografie"><span aria-hidden="true">Fără fotografie</span></div>;
  const local = /^(data|https?):/.test(id);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photoUrl(id, 1200)} srcSet={local ? undefined : [480, 800, 1200, 1800, 2400].map((w) => `${photoUrl(id, w)} ${w}w`).join(", ")}
      sizes={local ? undefined : sizes} alt={alt} loading={eager || id.startsWith("data:") ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />
  );
}
