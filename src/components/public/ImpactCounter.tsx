"use client";
import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";

export function ImpactCounter({ value, label, suffix = "", light = false, demo }: { value: number; label: string; suffix?: string; light?: boolean; demo?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? value : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, value, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, value, reduce]);
  return (
    <div className="text-center sm:text-left">
      <span ref={ref} className={`block font-display text-4xl font-semibold tabular-nums sm:text-5xl ${light ? "text-white" : "text-forest"}`}>
        {n.toLocaleString("en-IN")}{suffix}
      </span>
      <span className={`mt-2 block text-sm font-medium ${light ? "text-white/70" : "text-muted"}`}>{label}</span>
      {demo && <span className="mt-1.5 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-800">{demo}</span>}
    </div>
  );
}
