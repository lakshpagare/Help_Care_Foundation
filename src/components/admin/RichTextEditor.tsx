"use client";
import { useRef } from "react";
import { Bold, Heading2, Italic, Link2, List, ListOrdered } from "lucide-react";

/**
 * Lightweight rich-text editor storing safe Markdown (rendered by our sanitising renderer).
 * Toolbar wraps the selection; no raw HTML is ever stored.
 */
export function RichTextEditor({ value, onChange, id, rows = 8, placeholder, lang }: { value: string; onChange: (v: string) => void; id?: string; rows?: number; placeholder?: string; lang?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const wrap = (before: string, after = before, linePrefix = false) => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const sel = value.slice(s, e) || "text";
    const insert = linePrefix ? sel.split("\n").map((l, i) => (before === "1. " ? `${i + 1}. ` : before) + l).join("\n") : before + sel + after;
    const next = value.slice(0, s) + insert + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s, s + insert.length); });
  };
  const tools: { Icon: typeof Bold; label: string; args: [string, string?, boolean?] }[] = [
    { Icon: Bold, label: "Bold", args: ["**"] },
    { Icon: Italic, label: "Italic", args: ["*"] },
    { Icon: Heading2, label: "Heading", args: ["## ", "", true] },
    { Icon: List, label: "Bulleted list", args: ["- ", "", true] },
    { Icon: ListOrdered, label: "Numbered list", args: ["1. ", "", true] },
    { Icon: Link2, label: "Link", args: ["[", "](https://)"] },
  ];
  return (
    <div className="overflow-hidden rounded-xl border border-line focus-within:border-leaf focus-within:ring-4 focus-within:ring-leaf/10">
      <div className="flex flex-wrap gap-0.5 border-b border-line bg-cream/60 p-1">
        {tools.map(({ Icon, label, args }) => <button key={label} type="button" onClick={() => wrap(...args)} title={label} aria-label={label} className="grid h-8 w-8 place-items-center rounded-lg text-ink/70 hover:bg-white hover:text-forest"><Icon className="h-4 w-4" /></button>)}
      </div>
      <textarea ref={ref} id={id} lang={lang} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="block w-full resize-y px-4 py-3 text-[15px] focus:outline-none" />
    </div>
  );
}
