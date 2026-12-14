import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="grid min-h-svh place-items-center p-8 text-center">
      <div><p className="font-display text-6xl text-gold">404</p><h1 className="mt-2 text-xl font-semibold text-forest">Admin page not found</h1><Link href="/admin/dashboard" className="btn-primary mt-6">Back to dashboard</Link></div>
    </div>
  );
}
