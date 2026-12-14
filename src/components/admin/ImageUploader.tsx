"use client";
import Image from "next/image";
import { useState } from "react";
import { FileText, ImagePlus, Loader2, Video, X } from "lucide-react";
import { uploadFile } from "@/hooks/useApi";

const isImg = (u: string) => /\.(jpe?g|png|webp|avif)(\?|$)/i.test(u) || /\/image\/upload\//.test(u);
const isVid = (u: string) => /\.(mp4|webm|mov)(\?|$)/i.test(u) || /\/video\/upload\//.test(u);

function Preview({ url, onRemove, disabled }: { url: string; onRemove?: () => void; disabled?: boolean }) {
  return (
    <div className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-cream ring-1 ring-line">
      {isImg(url) ? <Image src={url} alt="" fill sizes="96px" className="object-cover" /> : isVid(url) ? <Video className="m-auto mt-8 h-8 w-8 text-muted" /> : (
        <a href={url} target="_blank" rel="noopener noreferrer" className="grid h-full place-items-center text-muted"><FileText className="h-8 w-8" /></a>
      )}
      {onRemove && !disabled && <button type="button" onClick={onRemove} aria-label="Remove file" className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white"><X className="h-3.5 w-3.5" /></button>}
    </div>
  );
}

/** Single or multiple upload to /api/uploads (Cloudinary or local dev storage). Value = URL(s). */
export function ImageUploader({ value, onChange, multiple, folder = "misc", kind = "image", privateUpload, disabled }: {
  value: string | string[] | undefined; onChange: (v: string | string[]) => void; multiple?: boolean; folder?: string; kind?: "image" | "document" | "media"; privateUpload?: boolean; disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const list = (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean);
  const accept = kind === "document" ? "application/pdf,image/jpeg,image/png,image/webp" : kind === "media" ? "image/*,video/mp4,video/webm,video/quicktime" : "image/jpeg,image/png,image/webp,image/avif";

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setErr("");
    const urls: string[] = [];
    for (const f of Array.from(files).slice(0, multiple ? 20 : 1)) {
      const r = await uploadFile("/api/uploads", f, { folder, kind: kind === "media" ? (f.type.startsWith("video/") ? "video" : "image") : kind, private: privateUpload ? "true" : "false" });
      if (r.ok) urls.push(r.data.url); else { setErr(r.error); break; }
    }
    setBusy(false);
    if (urls.length) onChange(multiple ? [...list, ...urls] : urls[0]);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {list.map((u) => <Preview key={u} url={u} disabled={disabled} onRemove={() => onChange(multiple ? list.filter((x) => x !== u) : "")} />)}
        {!disabled && (multiple || list.length === 0) && (
          <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-muted transition hover:border-leaf hover:text-leaf">
            {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
            <input type="file" className="sr-only" accept={accept} multiple={multiple} disabled={busy} onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </div>
      {err && <p className="field-error">{err}</p>}
    </div>
  );
}
