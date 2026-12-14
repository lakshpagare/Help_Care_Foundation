import mongoose, { Schema, type Model } from "mongoose";

/** Bilingual text field { en, mr } */
export const LText = { en: { type: String, trim: true, default: "" }, mr: { type: String, trim: true, default: "" } };

/** Get existing model (hot-reload safe) or compile a new one. */
export function model<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

export const baseOpts = { timestamps: true, versionKey: false } as const;

/** Atomic sequence counter for human-readable IDs (e.g. HCF-DON-2026-000042). */
const CounterSchema = new Schema({ _id: { type: String, required: true }, seq: { type: Number, default: 0 } }, { versionKey: false });
export const Counter = model("Counter", CounterSchema as Schema);

export async function nextId(prefix: string, opts: { yearly?: boolean; pad?: number } = {}) {
  const year = new Date().getFullYear();
  const key = opts.yearly ? `${prefix}-${year}` : prefix;
  const c = await Counter.findOneAndUpdate({ _id: key }, { $inc: { seq: 1 } }, { upsert: true, new: true }).lean<{ seq: number }>();
  const n = String(c!.seq).padStart(opts.pad ?? 5, "0");
  return opts.yearly ? `HCF-${prefix}-${year}-${n}` : `HCF-${prefix}-${n}`;
}
