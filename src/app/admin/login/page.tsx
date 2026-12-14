import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { LogoMark } from "@/components/ui/Logo";
import { getSession } from "@/lib/auth";
import { features } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const dbReady = features.db() && !!process.env.AUTH_SECRET;
  if (dbReady && (await getSession())) redirect("/admin/dashboard");
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-forest-900 lg:block">
        <div className="leaf-pattern absolute inset-0" />
        <LogoMark className="absolute -bottom-24 -right-24 h-[520px] w-[520px] opacity-10" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3"><LogoMark className="h-12 w-12" /><span className="font-display text-xl font-semibold">Help Care Foundation</span></div>
          <div>
            <p className="font-display text-4xl font-semibold leading-tight">Together for Humanity.</p>
            <p className="mt-4 max-w-md text-white/70">Secure management for projects, donations, beneficiaries, volunteers and the public website.</p>
          </div>
          <p className="text-xs text-white/50">Authorised personnel only. All actions are audit-logged.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden"><LogoMark className="h-11 w-11" /><span className="font-display text-lg font-semibold text-forest">Help Care Foundation</span></div>
          <h1 className="font-display text-3xl font-semibold text-forest">Admin sign in</h1>
          <p className="mt-2 text-sm text-muted">Use the account created by your Super Admin.</p>
          {!dbReady && (
            <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
              Setup required: set <code>MONGODB_URI</code> and <code>AUTH_SECRET</code>, then run <code>npm run create-admin</code>. See README.
            </p>
          )}
          <Suspense><LoginForm /></Suspense>
        </div>
      </div>
    </div>
  );
}
