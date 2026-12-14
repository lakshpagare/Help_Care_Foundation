"use client";
import { useEffect } from "react";
import { RefreshCw } from "lucide-react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <section className="container-x grid min-h-[50vh] place-items-center py-24 text-center">
      <div className="max-w-md">
        <h1 className="h-display text-3xl">Something went wrong</h1>
        <p className="mt-3 text-muted">We couldn&apos;t load this page. Please try again. / पान लोड करता आले नाही. कृपया पुन्हा प्रयत्न करा.</p>
        <button onClick={reset} className="btn-primary mt-8"><RefreshCw className="h-4 w-4" />Try again</button>
      </div>
    </section>
  );
}
