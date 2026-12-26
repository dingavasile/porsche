"use client";
import { useState } from "react";
export default function Password({ name, label, hint, fresh, full }: { name: string; label: string; hint?: string; fresh?: boolean; full?: boolean }) {
  const [show, setShow] = useState(false);
  return <div className={`field ${full ? "full" : ""}`}><label htmlFor={`pw-${name}`}>{label}</label><span className="pass"><input id={`pw-${name}`} name={name} type={show ? "text" : "password"} autoComplete={fresh ? "new-password" : "current-password"} spellCheck={false} autoCapitalize="none" aria-describedby={hint ? `pw-${name}-h` : undefined} /><button type="button" aria-label={show ? `Ascunde: ${label}` : `Arată: ${label}`} onClick={() => setShow(!show)}>{show ? "Ascunde" : "Arată"}</button></span>{hint && <span id={`pw-${name}-h`} className="hint">{hint}</span>}</div>;
}
