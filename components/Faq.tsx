export default function Faq({ title = "Întrebări frecvente", items }: { title?: string; items: [string, string][] }) {
  return <section className="wrap band faq"><h2>{title}</h2><div>{items.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>;
}
