"use client";
export default function Tabs({ items, value, set }: { items: [string, string][]; value: string; set: (v: string) => void }) {
  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
    const i = (items.findIndex(([k]) => k === value) + d + items.length) % items.length;
    set(items[i][0]); (e.currentTarget.children[i] as HTMLElement).focus();
  };
  return <div className="tabs" role="tablist" onKeyDown={move}>{items.map(([k, t]) => <button key={k} role="tab" aria-selected={k === value} tabIndex={k === value ? 0 : -1} onClick={() => set(k)}>{t}</button>)}</div>;
}
