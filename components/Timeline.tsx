import type { HistoryItem } from "@/lib/data";
import { km } from "@/lib/format";
/** Istoricul pe ani, așa cum l-a scris vânzătorul. */
export default function Timeline({ items }: { items: HistoryItem[] }) {
  return <ol className="time">{items.map((x, i) => <li key={i}><strong className="num">{x.year}</strong><span>{x.text}</span>{x.km !== undefined && <span className="num soft">{km(x.km)}</span>}</li>)}</ol>;
}
