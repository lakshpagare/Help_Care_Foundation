export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="h-64 animate-pulse bg-forest/90 sm:h-80" />
      <div className="container-x grid gap-6 py-16 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card overflow-hidden">
            <div className="skeleton aspect-[16/10] rounded-none" />
            <div className="space-y-3 p-5"><div className="skeleton h-5 w-2/3" /><div className="skeleton h-4 w-full" /><div className="skeleton h-4 w-4/5" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
