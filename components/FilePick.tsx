export default function FilePick({ label, button, hint, accept, multiple, disabled, onFiles }: { label: string; button: string; hint?: string; accept: string; multiple?: boolean; disabled?: boolean; onFiles: (f: File[]) => void }) {
  return <div className="field"><span>{label}</span><label className="drop" aria-disabled={disabled} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!disabled) onFiles([...e.dataTransfer.files]); }}>
    <input type="file" accept={accept} multiple={multiple} disabled={disabled} onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ""; }} /><strong>{button}</strong>{hint && <span className="hint">{hint}</span>}</label></div>;
}
